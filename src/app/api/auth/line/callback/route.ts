import { timingSafeEqual } from "node:crypto";
import { authDb, cookieOf, safeNext, siteOrigin } from "@/lib/authServer";

const COOKIE = "pfy_line";
const clear = `${COOKIE}=; Path=/api/auth/line; HttpOnly; SameSite=Lax; Max-Age=0`;
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

function back(origin: string, to: string) {
  const res = new Response(null, { status: 302, headers: { Location: origin + to, "Cache-Control": "no-store" } });
  res.headers.append("Set-Cookie", clear);
  return res;
}

/**
 * Step 2: LINE sends the visitor back with a code. The server swaps it for an id_token, checks it with LINE,
 * finds or creates the matching user and hands the browser a one-time token_hash to turn into a session.
 */
export async function GET(req: Request) {
  const origin = siteOrigin(req);
  const url = new URL(req.url);
  const fail = (e: string) => back(origin, `/login?error=${e}`);
  let saved: { state?: string; nonce?: string; next?: string } = {};
  try {
    saved = JSON.parse(decodeURIComponent(cookieOf(req, COOKIE) ?? ""));
  } catch {
    return fail("line_failed");
  }
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state") ?? "";
  if (url.searchParams.get("error") || !code || !saved.state || !saved.nonce || !same(state, saved.state)) return fail("line_failed");

  const id = process.env.LINE_CHANNEL_ID;
  const secret = process.env.LINE_CHANNEL_SECRET;
  if (!id || !secret) return fail("line_off");

  try {
    const tokenRes = await fetch("https://api.line.me/oauth2/v2.1/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: `${origin}/api/auth/line/callback`, client_id: id, client_secret: secret }),
    });
    const tokens = await tokenRes.json();
    if (!tokenRes.ok || typeof tokens.id_token !== "string") return fail("line_failed");

    const verifyRes = await fetch("https://api.line.me/oauth2/v2.1/verify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ id_token: tokens.id_token, client_id: id, nonce: saved.nonce }),
    });
    const profile = await verifyRes.json();
    const sub: unknown = profile?.sub;
    if (!verifyRes.ok || typeof sub !== "string" || !/^U[0-9a-f]{32}$/.test(sub) || profile.nonce !== saved.nonce) return fail("line_failed");

    const email = `line-${sub.toLowerCase()}@line.presentmellow.invalid`;
    const name = typeof profile.name === "string" ? profile.name.slice(0, 40) : "";
    const picture = typeof profile.picture === "string" && profile.picture.startsWith("https://") ? profile.picture.slice(0, 300) : "";
    const db = authDb();

    const { data: found } = await db.rpc("auth_user_by_email", { p_email: email });
    const existing = Array.isArray(found) ? found[0] : null;
    if (existing) {
      // a user with this placeholder address that the server did not create for this LINE id is never trusted
      if (existing.line_sub !== sub) return fail("line_failed");
    } else {
      const { error } = await db.auth.admin.createUser({
        email,
        email_confirm: true,
        app_metadata: { provider: "line", providers: ["line"], line_sub: sub },
        user_metadata: { username: name || "ผู้ใช้ LINE", avatar_url: picture },
      });
      if (error) return fail("line_failed");
    }

    const { data: link, error: linkError } = await db.auth.admin.generateLink({ type: "magiclink", email });
    const hash = link?.properties?.hashed_token;
    if (linkError || !hash) return fail("line_failed");
    return back(origin, `/auth/callback?token_hash=${encodeURIComponent(hash)}&type=magiclink&next=${encodeURIComponent(safeNext(saved.next))}`);
  } catch {
    return fail("line_failed");
  }
}
