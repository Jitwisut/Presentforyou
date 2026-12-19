import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

/** Service-role client for the sign-in routes. Never hand its result to the browser. */
export function authDb() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient(process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export const bearer = (req: Request) => req.headers.get("Authorization")?.match(/^Bearer (\S+)$/)?.[1] ?? null;

/** The public origin used in redirect URLs (LINE needs it to match exactly what is registered). */
export const siteOrigin = (req: Request) => (process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin).replace(/\/$/, "");

/** Only same-site paths, so a login link can never send people to another site. */
export function safeNext(n: unknown) {
  return typeof n === "string" && /^\/(?!\/)[\w\-./?=&%#]{0,200}$/.test(n) ? n : "/my";
}

// ---- merge ticket: proves "this browser held guest account X a moment ago" without exposing X's token
export const TICKET_COOKIE = "pfy_merge";
const TICKET_TTL_S = 30 * 60;
const secret = () => {
  const s = process.env.AUTH_TICKET_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("no secret for merge tickets");
  return s;
};
const sign = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");

export function makeTicket(guestId: string) {
  const body = `${guestId}.${Math.floor(Date.now() / 1000) + TICKET_TTL_S}`;
  return `${body}.${sign(body)}`;
}
export function readTicket(value: string | undefined | null) {
  const m = value?.match(/^([0-9a-f-]{36})\.(\d{1,12})\.([\w-]{43})$/);
  if (!m) return null;
  const expected = Buffer.from(sign(`${m[1]}.${m[2]}`));
  const given = Buffer.from(m[3]);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return Number(m[2]) > Date.now() / 1000 ? m[1] : null;
}
export const ticketCookie = (value: string, maxAge = TICKET_TTL_S) =>
  `${TICKET_COOKIE}=${value}; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
export const cookieOf = (req: Request, name: string) =>
  req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(name + "="))?.slice(name.length + 1) ?? null;
