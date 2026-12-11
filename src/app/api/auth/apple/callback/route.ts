import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import UserPreferences from "@/models/UserPreferences";
import { connectionTestingAndHelper } from "@/utils/dbConnection";
import { isArtistUnderReview } from "@/utils/artistReview";
import { verifyAppleIdToken, findOrCreateAppleUser, saveAppleRefreshToken, APPLE_WEB_CLIENT_ID } from "@/utils/appleAuth";

export const dynamic = "force-dynamic";

// POST /api/auth/apple/callback - Apple posts the website login result here (response_mode=form_post).
export async function POST(request: NextRequest) {
  const base = process.env.NEXT_PUBLIC_BASE_URL;
  const redirectUri = `${base}/api/auth/apple/callback`;
  // 303 so the browser follows with GET; the one-time cookies are cleared on every outcome.
  const go = (path: string) => {
    const res = NextResponse.redirect(`${base}${path}`, 303);
    for (const name of ["apple_state", "apple_nonce"]) res.cookies.set(name, "", { path: "/api/auth/apple", maxAge: 0 });
    return res;
  };

  try {
    if (!APPLE_WEB_CLIENT_ID) return go("/login?error=apple_unavailable");
    const form = await request.formData();
    if (form.get("error")) return go("/login"); // user cancelled

    const state = form.get("state");
    const idToken = form.get("id_token");
    const savedState = request.cookies.get("apple_state")?.value;
    const savedNonce = request.cookies.get("apple_nonce")?.value;
    if (!savedState || state !== savedState || typeof idToken !== "string") return go("/login?error=invalid_state");

    let claims;
    try {
      claims = await verifyAppleIdToken(idToken, APPLE_WEB_CLIENT_ID);
    } catch {
      return go("/login?error=apple_failed");
    }
    if (!claims.sub || !savedNonce || claims.nonce !== savedNonce) return go("/login?error=apple_failed");

    // Apple sends the user's name only on the first authorization, as JSON in the "user" field.
    let fullName: string | undefined;
    try {
      const name = JSON.parse(String(form.get("user") ?? "{}"))?.name;
      fullName = [name?.firstName, name?.lastName].filter(Boolean).join(" ") || undefined;
    } catch {
      fullName = undefined;
    }

    await connectionTestingAndHelper();
    const found = await findOrCreateAppleUser(claims, fullName);
    if (!found) return go("/login?error=apple_no_email");
    const { user, isNewUser } = found;

    const code = form.get("code");
    if (typeof code === "string" && code) await saveAppleRefreshToken(user.user_id, code, APPLE_WEB_CLIENT_ID, redirectUri);

    // Same gates and landing pages as the website Google login.
    if (user.is_banned) return go("/?error=account_suspended");
    if (await isArtistUnderReview(user)) return go("/under-review");
    const role = user.is_artist ? "artist" : "user";
    let path = "/feed";
    if (role === "artist") path = "/artist/dashboard";
    else if (isNewUser) path = "/complete-profile";
    else {
      const prefs = await UserPreferences.findOne({ where: { user_id: user.user_id } });
      if (!prefs || (prefs.genres.length === 0 && prefs.languages.length === 0 && prefs.favorite_artists.length === 0)) {
        path = "/PreferenceSelectionPage";
      }
    }

    const response = go(path);
    const authToken = jwt.sign({ id: user.user_id, email: user.email, role }, process.env.JWT_SECRET!, { expiresIn: "7d" });
    response.cookies.set({
      name: "token",
      value: authToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
    });
    return response;
  } catch (error) {
    console.error("Apple web sign-in error:", error);
    return go("/login?error=apple_failed");
  }
}
