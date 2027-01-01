import { timingSafeEqual } from "node:crypto";
import { cookieOf, lineSessionCookie, safeNext, siteOrigin } from "@/lib/authServer";
import { lineSessionHash, verifyLineIdToken } from "@/lib/lineAuth";

const COOKIE = "pfy_line";
const clear = `${COOKIE}=; Path=/api/auth/line; HttpOnly; SameSite=Lax; Max-Age=0`;
function same(a: string, b: string) {
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && timingSafeEqual(x, y);
}

function back(origin: string, to: string, session?: string) {
  const res = new Response(null, { status: 302, headers: { Location: origin + to, "Cache-Control": "no-store" } });
  res.headers.append("Set-Cookie", clear);
  if (session) res.headers.append("Set-Cookie", lineSessionCookie(session));
  return res;
}

/**
 * Step 2: LINE sends the visitor back with a code. The server swaps it for an id_token, checks it with LINE,
 * finds or creates the matching user and leaves a one-time token in a cookie, which /auth/callback turns into a session.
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

    const profile = await verifyLineIdToken(tokens.id_token, saved.nonce);
    const hash = profile && (await lineSessionHash(profile));
    if (!hash) return fail("line_failed");
    return back(origin, `/auth/callback?line=1&next=${encodeURIComponent(safeNext(saved.next))}`, hash);
  } catch {
    return fail("line_failed");
  }
}
