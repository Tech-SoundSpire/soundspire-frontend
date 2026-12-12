import crypto from "crypto";
import jwt from "jsonwebtoken";
import { User } from "@/models/User";
import { UserVerification } from "@/models/UserVerification";
import { createOAuthUser, verifyBySocialLogin } from "@/utils/mobileSession";
import { emailWhere, normalizeEmail } from "@/utils/emailMatch";

const APPLE = "https://appleid.apple.com";
// Native Sign in with Apple tokens use the iOS bundle id as the audience.
export const APPLE_IOS_CLIENT_ID = process.env.APPLE_CLIENT_ID ?? "com.soundspire.ios";
// Website login uses the Services ID. Public (it is in the Apple login URL); unset = web login off.
export const APPLE_WEB_CLIENT_ID = process.env.NEXT_PUBLIC_APPLE_WEB_CLIENT_ID;

const FAR_FUTURE = () => new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000);
// One stored refresh token per Apple client; a token can only be revoked by the client that got it.
const tokenType = (clientId: string) => (clientId === APPLE_IOS_CLIENT_ID ? "apple_refresh_token" : "apple_refresh_token_web");

// Verifies an Apple identity token: RS256 signature against Apple's published keys, issuer,
// audience and expiry. Throws on any failure.
export async function verifyAppleIdToken(idToken: string, audience: string = APPLE_IOS_CLIENT_ID): Promise<jwt.JwtPayload> {
  const kid = jwt.decode(idToken, { complete: true })?.header.kid;
  const res = await fetch(`${APPLE}/auth/keys`);
  if (!kid || !res.ok) throw new Error("Invalid Apple token");
  const { keys } = (await res.json()) as { keys: (crypto.JsonWebKey & { kid?: string })[] };
  const jwk = keys.find((k) => k.kid === kid);
  if (!jwk) throw new Error("Invalid Apple token");
  const key = crypto.createPublicKey({ key: jwk, format: "jwk" });
  return jwt.verify(idToken, key, { algorithms: ["RS256"], issuer: APPLE, audience }) as jwt.JwtPayload;
}

// Finds the account for verified Apple claims (by Apple user id, then by Apple-verified email)
// or creates one. Returns null when there is no account and Apple shared no email.
export async function findOrCreateAppleUser(claims: jwt.JwtPayload, fullName?: string): Promise<{ user: User; isNewUser: boolean } | null> {
  const sub = claims.sub!;
  const emailVerified = claims.email_verified === true || claims.email_verified === "true";
  const email = emailVerified && typeof claims.email === "string" ? normalizeEmail(claims.email) : null;

  // The Apple user id (sub) is the stable key; the email can be a private relay address.
  const link = await UserVerification.findOne({ where: { verification_type: "oauth_apple", verification_token: sub } });
  let user = link ? await User.findByPk(link.user_id) : null;
  if (!user && email) user = await User.findOne({ where: emailWhere(email) });

  let isNewUser = false;
  if (!user) {
    if (!email) return null;
    isNewUser = true;
    const name = fullName?.trim() ? fullName.trim().slice(0, 100) : email.split("@")[0];
    user = await createOAuthUser({ email, full_name: name });
  } else {
    await verifyBySocialLogin(user);
  }
  if (!link || link.user_id !== user.user_id) {
    await UserVerification.create({ user_id: user.user_id, verification_type: "oauth_apple", verification_token: sub, is_used: true, expires_at: FAR_FUTURE() });
  }
  return { user, isNewUser };
}

// The .p8 key from APPLE_PRIVATE_KEY, in any pasted form: with real or escaped line breaks, on one
// line, or only the base64 body. Env stores often mangle PEM line breaks.
function applePrivateKey(raw: string): crypto.KeyObject {
  const body = raw.replace(/\\n/g, "\n").replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "").replace(/\s+/g, "");
  const pem = `-----BEGIN PRIVATE KEY-----\n${body.match(/.{1,64}/g)?.join("\n")}\n-----END PRIVATE KEY-----\n`;
  return crypto.createPrivateKey({ key: pem, format: "pem" });
}

// Calls Apple's REST API with a client secret signed by the Sign in with Apple key (.p8).
// Returns null when the key is not configured or anything fails: this only serves token
// revocation, so it must never break a login or an account deletion.
async function appleForm(path: string, clientId: string, params: Record<string, string>): Promise<Response | null> {
  const { APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY } = process.env;
  if (!APPLE_TEAM_ID || !APPLE_KEY_ID || !APPLE_PRIVATE_KEY) return null;
  try {
    const clientSecret = jwt.sign({}, applePrivateKey(APPLE_PRIVATE_KEY), {
      algorithm: "ES256", keyid: APPLE_KEY_ID, issuer: APPLE_TEAM_ID, subject: clientId, audience: APPLE, expiresIn: "5m",
    });
    const res = await fetch(`${APPLE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...params }),
    });
    if (!res.ok) console.error(`Apple ${path} failed: ${res.status} ${await res.text()}`);
    return res.ok ? res : null;
  } catch (error) {
    console.error(`Apple ${path} skipped:`, error instanceof Error ? error.message : error);
    return null;
  }
}

// Exchanges the one-time authorization code for a refresh token and keeps it, so account
// deletion can revoke Apple access. Skipped when the key is not configured.
export async function saveAppleRefreshToken(userId: string, code: string, clientId: string, redirectUri?: string) {
  const res = await appleForm("/auth/token", clientId, { grant_type: "authorization_code", code, ...(redirectUri && { redirect_uri: redirectUri }) });
  const refreshToken = res ? ((await res.json().catch(() => ({}))) as { refresh_token?: string }).refresh_token : undefined;
  if (!refreshToken) return;
  const verification_type = tokenType(clientId);
  await UserVerification.destroy({ where: { user_id: userId, verification_type } });
  await UserVerification.create({ user_id: userId, verification_type, verification_token: refreshToken, is_used: true, expires_at: FAR_FUTURE() });
}

// Revokes every stored Apple token of the user. App Store rule 5.1.1(v): required on account deletion.
export async function revokeAppleTokens(userId: string) {
  const clients = [APPLE_IOS_CLIENT_ID, APPLE_WEB_CLIENT_ID].filter((c): c is string => !!c);
  for (const clientId of clients) {
    const row = await UserVerification.findOne({ where: { user_id: userId, verification_type: tokenType(clientId) } });
    if (row) await appleForm("/auth/revoke", clientId, { token: row.verification_token, token_type_hint: "refresh_token" }).catch(() => null);
  }
}
