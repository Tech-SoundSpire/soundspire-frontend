import { NextRequest, NextResponse } from "next/server";
import { User } from "@/models/User";
import { UserVerification } from "@/models/UserVerification";
import { connectionTestingAndHelper } from "@/utils/dbConnection";
import { verifyAppleIdToken, exchangeAppleCode } from "@/utils/appleAuth";
import { createOAuthUser, issueMobileSession } from "@/utils/mobileSession";

const FAR_FUTURE = () => new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000);

// POST /api/auth/apple/mobile - native Sign in with Apple (iOS).
// Body: { idToken, authorizationCode?, fullName? }. Apple sends the name only on the first sign-in.
export async function POST(request: NextRequest) {
  try {
    await connectionTestingAndHelper();
    const { idToken, authorizationCode, fullName } = await request.json();
    if (typeof idToken !== "string" || !idToken) {
      return NextResponse.json({ error: "Missing idToken" }, { status: 400 });
    }

    let claims;
    try {
      claims = await verifyAppleIdToken(idToken);
    } catch {
      return NextResponse.json({ error: "Invalid Apple token" }, { status: 401 });
    }
    const sub = claims.sub;
    if (!sub) return NextResponse.json({ error: "Invalid Apple token" }, { status: 401 });
    // Only an Apple-verified email may link to an existing account.
    const emailVerified = claims.email_verified === true || claims.email_verified === "true";
    const email = emailVerified && typeof claims.email === "string" ? claims.email : null;

    // The Apple user id (sub) is the stable key; the email can be a private relay address.
    const link = await UserVerification.findOne({ where: { verification_type: "oauth_apple", verification_token: sub } });
    let user = link ? await User.findByPk(link.user_id) : null;
    if (!user && email) user = await User.findOne({ where: { email } });

    let isNewUser = false;
    if (!user) {
      if (!email) {
        return NextResponse.json({ error: "Your Apple ID did not share an email. Sign up with email instead." }, { status: 400 });
      }
      isNewUser = true;
      const name = typeof fullName === "string" && fullName.trim() ? fullName.trim().slice(0, 100) : email.split("@")[0];
      user = await createOAuthUser({ email, full_name: name });
    } else if (!user.is_verified) {
      await user.update({ is_verified: true });
    }
    if (!link || link.user_id !== user.user_id) {
      await UserVerification.create({ user_id: user.user_id, verification_type: "oauth_apple", verification_token: sub, is_used: true, expires_at: FAR_FUTURE() });
    }

    // Keep a refresh token so account deletion can revoke Apple access (skipped if the key is not set).
    if (typeof authorizationCode === "string" && authorizationCode) {
      const refreshToken = await exchangeAppleCode(authorizationCode);
      if (refreshToken) {
        await UserVerification.destroy({ where: { user_id: user.user_id, verification_type: "apple_refresh_token" } });
        await UserVerification.create({ user_id: user.user_id, verification_type: "apple_refresh_token", verification_token: refreshToken, is_used: true, expires_at: FAR_FUTURE() });
      }
    }

    return await issueMobileSession(user, isNewUser);
  } catch (error) {
    console.error("Mobile Apple sign-in error:", error);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
