import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "@/models/User";
import UserPreferences from "@/models/UserPreferences";
import { isArtistUnderReview, UNDER_REVIEW_MESSAGE } from "@/utils/artistReview";
import { normalizeEmail } from "@/utils/emailMatch";

// A hash of a random value: the account has no usable password until "Forgot password" sets one.
export const randomPasswordHash = () => bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);

// Creates a user for a social login (Google, Apple), with a random password and lowercase email.
export async function createOAuthUser(fields: { email: string; full_name: string; profile_picture_url?: string; google_id?: string }): Promise<User> {
  const password_hash = await randomPasswordHash();
  const email = normalizeEmail(fields.email);
  const username = email.split("@")[0].replace(/[^a-zA-Z0-9]/g, "_");
  const base = { ...fields, email, password_hash, is_verified: true };
  try {
    return await User.create({ ...base, username });
  } catch {
    return await User.create({ ...base, username: username + "_" + Math.floor(Math.random() * 10000) });
  }
}

// A Google or Apple login proves the user owns the email. If the account was never verified,
// whoever registered it may not own the email, so their password is replaced (stops takeover
// of an account someone registered first with another person's email).
export async function verifyBySocialLogin(user: User) {
  if (user.is_verified) return;
  await user.update({ is_verified: true, password_hash: await randomPasswordHash() });
}

// Shared by the mobile social logins: applies the ban and artist-review gates, works out the
// onboarding state, and sets the 7-day session cookie.
export async function issueMobileSession(user: User, isNewUser: boolean) {
  if (user.is_banned) {
    return NextResponse.json({ message: "This account has been suspended.", error: "This account has been suspended." }, { status: 403 });
  }
  if (await isArtistUnderReview(user)) {
    return NextResponse.json({ message: UNDER_REVIEW_MESSAGE, error: UNDER_REVIEW_MESSAGE, underReview: true }, { status: 403 });
  }

  const role = user.is_artist ? "artist" : "user";
  const needsCompleteProfile = !user.full_name || !user.gender || !user.date_of_birth;
  let needsPreferences = false;
  if (!needsCompleteProfile) {
    const prefs = await UserPreferences.findOne({ where: { user_id: user.user_id } });
    needsPreferences = !prefs || (prefs.genres.length === 0 && prefs.languages.length === 0 && prefs.favorite_artists.length === 0);
  }

  const authToken = jwt.sign({ id: user.user_id, email: user.email, role }, process.env.JWT_SECRET!, { expiresIn: "7d" });
  const response = NextResponse.json({
    success: true,
    user: { id: user.user_id, name: user.full_name, email: user.email, role, isNewUser, needsCompleteProfile, needsPreferences },
  });
  response.cookies.set({ name: "token", value: authToken, httpOnly: true, path: "/", maxAge: 7 * 24 * 60 * 60 });
  return response;
}
