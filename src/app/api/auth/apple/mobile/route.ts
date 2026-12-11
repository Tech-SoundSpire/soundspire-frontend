import { NextRequest, NextResponse } from "next/server";
import { connectionTestingAndHelper } from "@/utils/dbConnection";
import { verifyAppleIdToken, findOrCreateAppleUser, saveAppleRefreshToken, APPLE_IOS_CLIENT_ID } from "@/utils/appleAuth";
import { issueMobileSession } from "@/utils/mobileSession";

// POST /api/auth/apple/mobile - native Sign in with Apple (iOS).
// Body: { idToken, authorizationCode?, fullName? }. Apple sends the name only on the first sign-in.
export async function POST(request: NextRequest) {
  try {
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
    if (!claims.sub) return NextResponse.json({ error: "Invalid Apple token" }, { status: 401 });

    await connectionTestingAndHelper();
    const found = await findOrCreateAppleUser(claims, typeof fullName === "string" ? fullName : undefined);
    if (!found) {
      return NextResponse.json({ error: "Your Apple ID did not share an email. Sign up with email instead." }, { status: 400 });
    }

    if (typeof authorizationCode === "string" && authorizationCode) {
      await saveAppleRefreshToken(found.user.user_id, authorizationCode, APPLE_IOS_CLIENT_ID);
    }
    return await issueMobileSession(found.user, found.isNewUser);
  } catch (error) {
    console.error("Mobile Apple sign-in error:", error);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
