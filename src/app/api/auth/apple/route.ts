import crypto from "crypto";
import { NextResponse } from "next/server";
import { APPLE_WEB_CLIENT_ID } from "@/utils/appleAuth";

export const dynamic = "force-dynamic";

// GET /api/auth/apple - starts website Sign in with Apple. Apple posts the result to /callback.
export async function GET() {
  const base = process.env.NEXT_PUBLIC_BASE_URL;
  if (!APPLE_WEB_CLIENT_ID) return NextResponse.redirect(`${base}/login?error=apple_unavailable`);

  const state = crypto.randomBytes(32).toString("hex");
  const nonce = crypto.randomBytes(32).toString("hex");
  const query = new URLSearchParams({
    client_id: APPLE_WEB_CLIENT_ID,
    redirect_uri: `${base}/api/auth/apple/callback`,
    response_type: "code id_token",
    response_mode: "form_post",
    scope: "name email",
    state,
    nonce,
  }).toString().replace(/\+/g, "%20");

  const response = NextResponse.redirect(`https://appleid.apple.com/auth/authorize?${query}`);
  // Apple posts the callback from its own site, so these one-time cookies must be SameSite=None.
  for (const [name, value] of [["apple_state", state], ["apple_nonce", nonce]]) {
    response.cookies.set(name, value, { httpOnly: true, secure: true, sameSite: "none", path: "/api/auth/apple", maxAge: 600 });
  }
  return response;
}
