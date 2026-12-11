import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "@/models/User";
import UserPreferences from "@/models/UserPreferences";
import { isArtistUnderReview, UNDER_REVIEW_MESSAGE } from "@/utils/artistReview";

// Creates a user for a social login (Google, Apple). The password hash is random, so the
// account has no usable password until the user sets one with "Forgot password".
export async function createOAuthUser(fields: { email: string; full_name: string; profile_picture_url?: string; google_id?: string }): Promise<User> {
  const password_hash = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);
  const username = fields.email.split("@")[0].replace(/[^a-zA-Z0-9]/g, "_");
  const base = { ...fields, password_hash, is_verified: true };
  try {
    return await User.create({ ...base, username });
  } catch {
    return await User.create({ ...base, username: username + "_" + Math.floor(Math.random() * 10000) });
  }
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
