import crypto from "crypto";
import jwt from "jsonwebtoken";

const APPLE = "https://appleid.apple.com";
// Native Sign in with Apple tokens use the iOS bundle id as the audience.
const APPLE_CLIENT_ID = process.env.APPLE_CLIENT_ID ?? "com.soundspire.ios";

// Verifies an Apple identity token: RS256 signature against Apple's published keys, issuer,
// audience and expiry. Throws on any failure.
export async function verifyAppleIdToken(idToken: string): Promise<jwt.JwtPayload> {
  const kid = jwt.decode(idToken, { complete: true })?.header.kid;
  const res = await fetch(`${APPLE}/auth/keys`);
  if (!kid || !res.ok) throw new Error("Invalid Apple token");
  const { keys } = (await res.json()) as { keys: (crypto.JsonWebKey & { kid?: string })[] };
  const jwk = keys.find((k) => k.kid === kid);
  if (!jwk) throw new Error("Invalid Apple token");
  const key = crypto.createPublicKey({ key: jwk, format: "jwk" });
  return jwt.verify(idToken, key, { algorithms: ["RS256"], issuer: APPLE, audience: APPLE_CLIENT_ID }) as jwt.JwtPayload;
}

// Calls Apple's REST API with a client secret signed by the Sign in with Apple key (.p8).
// Returns null when the key is not configured or the call fails.
async function appleForm(path: string, params: Record<string, string>): Promise<Response | null> {
  const { APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY } = process.env;
  if (!APPLE_TEAM_ID || !APPLE_KEY_ID || !APPLE_PRIVATE_KEY) return null;
  const clientSecret = jwt.sign({}, APPLE_PRIVATE_KEY.replace(/\\n/g, "\n"), {
    algorithm: "ES256", keyid: APPLE_KEY_ID, issuer: APPLE_TEAM_ID, subject: APPLE_CLIENT_ID, audience: APPLE, expiresIn: "5m",
  });
  const res = await fetch(`${APPLE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: APPLE_CLIENT_ID, client_secret: clientSecret, ...params }),
  });
  if (!res.ok) console.error(`Apple ${path} failed: ${res.status}`);
  return res.ok ? res : null;
}

// Exchanges the one-time authorization code for a refresh token, kept so it can be revoked later.
export async function exchangeAppleCode(code: string): Promise<string | null> {
  const res = await appleForm("/auth/token", { grant_type: "authorization_code", code });
  return res ? (((await res.json()) as { refresh_token?: string }).refresh_token ?? null) : null;
}

// Revokes the user's Apple tokens. App Store rule 5.1.1(v): required when the account is deleted.
export async function revokeAppleToken(refreshToken: string): Promise<boolean> {
  return !!(await appleForm("/auth/revoke", { token: refreshToken, token_type_hint: "refresh_token" }));
}
