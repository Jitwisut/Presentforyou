import "server-only";
import { authDb } from "./authServer";

/** What LINE's /oauth2/v2.1/verify returns for a checked ID token (only the fields used here). */
export interface LineIdProfile {
  sub?: unknown;
  name?: unknown;
  picture?: unknown;
  nonce?: unknown;
}

/** Ask LINE whether an ID token is genuine and was issued to our LINE Login channel. Null when it is not. */
export async function verifyLineIdToken(idToken: string, nonce?: string): Promise<LineIdProfile | null> {
  const id = process.env.LINE_CHANNEL_ID;
  if (!id) return null;
  const body = new URLSearchParams({ id_token: idToken, client_id: id });
  if (nonce) body.set("nonce", nonce);
  const res = await fetch("https://api.line.me/oauth2/v2.1/verify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) return null;
  const profile = (await res.json()) as LineIdProfile;
  if (nonce && profile.nonce !== nonce) return null;
  return profile;
}

/**
 * Finds or creates the user for a verified LINE profile and returns a one-time magic-link token_hash
 * that the browser turns into a session (see /api/auth/line/session and lib/liff). Null on any failure.
 */
export async function lineSessionHash(profile: LineIdProfile): Promise<string | null> {
  const sub = profile.sub;
  if (typeof sub !== "string" || !/^U[0-9a-f]{32}$/.test(sub)) return null;
  const email = `line-${sub.toLowerCase()}@line.presentmellow.invalid`;
  const name = typeof profile.name === "string" ? profile.name.slice(0, 40) : "";
  const picture = typeof profile.picture === "string" && profile.picture.startsWith("https://") ? profile.picture.slice(0, 300) : "";
  const db = authDb();

  const { data: found } = await db.rpc("auth_user_by_email", { p_email: email });
  const existing = Array.isArray(found) ? found[0] : null;
  if (existing) {
    // a user with this placeholder address that the server did not create for this LINE id is never trusted
    if (existing.line_sub !== sub) return null;
  } else {
    const { error } = await db.auth.admin.createUser({
      email,
      email_confirm: true,
      app_metadata: { provider: "line", providers: ["line"], line_sub: sub },
      user_metadata: { username: name || "ผู้ใช้ LINE", avatar_url: picture },
    });
    if (error) return null;
  }

  const { data: link, error: linkError } = await db.auth.admin.generateLink({ type: "magiclink", email });
  const hash = link?.properties?.hashed_token;
  return linkError || !hash ? null : hash;
}
