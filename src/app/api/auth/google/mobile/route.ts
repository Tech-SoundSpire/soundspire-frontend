import { NextRequest, NextResponse } from "next/server";
import { User } from "@/models/User";
import { UserVerification } from "@/models/UserVerification";
import { createOAuthUser, issueMobileSession, verifyBySocialLogin } from "@/utils/mobileSession";
import { emailWhere, normalizeEmail } from "@/utils/emailMatch";

export async function POST(request: NextRequest) {
  try {
    const { idToken } = await request.json();
    if (!idToken) {
      return NextResponse.json({ error: "Missing idToken" }, { status: 400 });
    }

    // Verify the Google ID token
    const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`);
    if (!verifyRes.ok) {
      return NextResponse.json({ error: "Invalid Google token" }, { status: 401 });
    }
    const tokenData = await verifyRes.json();

    // Reject tokens minted for any other Google app. tokeninfo confirms the token is a valid
    // Google token but not that it was issued for *us* — without this an attacker could replay
    // a token from a different client to sign in as its email. Client ids are public (they ship
    // in the Android APK / iOS Info.plist), so the known ids are safe defaults; env vars override.
    const ALLOWED_AUDIENCES = [
      process.env.GOOGLE_CLIENT_ID ?? "421253082792-2fc4cd0v0r1pep0i3is5dcj2u8k47a0e.apps.googleusercontent.com",
      process.env.GOOGLE_ANDROID_CLIENT_ID ?? "421253082792-lku45fmvbf8a7q7i5rtihj3f04i7jcrt.apps.googleusercontent.com",
      process.env.GOOGLE_IOS_CLIENT_ID ?? "421253082792-1fsa935t66ci1ka08duh087058sg9i3d.apps.googleusercontent.com",
    ].filter(Boolean);
    if (!tokenData.aud || !ALLOWED_AUDIENCES.includes(tokenData.aud)) {
      return NextResponse.json({ error: "Invalid token audience" }, { status: 401 });
    }

    const email = normalizeEmail(tokenData.email);
    const name = tokenData.name || email.split("@")[0];
    const picture = tokenData.picture || null;
    const googleId = tokenData.sub;

    if (!email) {
      return NextResponse.json({ error: "Token missing email" }, { status: 400 });
    }

    // Find or create user (same logic as callback route)
    let userInDb = await User.findOne({ where: emailWhere(email) });
    let isNewUser = false;

    if (!userInDb) {
      isNewUser = true;
      userInDb = await createOAuthUser({ email, full_name: name, profile_picture_url: picture ?? undefined, google_id: googleId });
      await UserVerification.create({
        user_id: userInDb.user_id,
        verification_type: "oauth_google",
        is_used: true,
        verification_token: "google-oauth-mobile",
        expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      });
    } else {
      await verifyBySocialLogin(userInDb);
      if (!userInDb.google_id) await userInDb.update({ google_id: googleId });
    }

    return await issueMobileSession(userInDb, isNewUser);
  } catch (error) {
    console.error("Mobile Google OAuth error:", error);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
