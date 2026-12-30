import { randomBytes } from "node:crypto";
import { safeNext, siteOrigin } from "@/lib/authServer";

const LINE_COOKIE = "pfy_line";

/** Step 1 of "Log in with LINE": remember a one-time state + nonce, then send the visitor to LINE. */
export async function GET(req: Request) {
  const origin = siteOrigin(req);
  const id = process.env.LINE_CHANNEL_ID;
  if (!id || !process.env.LINE_CHANNEL_SECRET) return Response.redirect(`${origin}/login?error=line_off`, 302);
  const url = new URL(req.url);
  const state = randomBytes(16).toString("hex");
  const nonce = randomBytes(16).toString("hex");
  const next = safeNext(url.searchParams.get("next"));
  const auth = new URL("https://access.line.me/oauth2/v2.1/authorize");
  auth.search = new URLSearchParams({
    response_type: "code",
    client_id: id,
    redirect_uri: `${origin}/api/auth/line/callback`,
    state,
    scope: "profile openid",
    nonce,
  }).toString();
  // an installed iPhone app: do not jump to the LINE app, which comes back to Safari where this sign-in was never started
  if (url.searchParams.get("app") === "1") auth.searchParams.set("disable_auto_login", "true");
  const res = new Response(null, { status: 302, headers: { Location: auth.toString(), "Cache-Control": "no-store" } });
  const value = encodeURIComponent(JSON.stringify({ state, nonce, next }));
  res.headers.append(
    "Set-Cookie",
    `${LINE_COOKIE}=${value}; Path=/api/auth/line; HttpOnly; SameSite=Lax; Max-Age=600${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
  );
  return res;
}
