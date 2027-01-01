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

// ---- LINE sign-in: the one-time token travels in an httpOnly cookie, never in an address. A link somebody sends can therefore
// not sign the person who taps it in to the sender's account.
const LINE_SESSION_COOKIE = "pfy_line_session";
export const lineSessionCookie = (hash: string) =>
  `${LINE_SESSION_COOKIE}=${encodeURIComponent(hash)}; Path=/api/auth/line; HttpOnly; SameSite=Lax; Max-Age=${hash ? 120 : 0}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
export const readLineSession = (req: Request) => decodeURIComponent(cookieOf(req, LINE_SESSION_COOKIE) ?? "");

// ---- sign-up brake
/** The caller's address as the host reports it (Vercel overwrites these headers, so a browser cannot choose its own). */
export function clientIp(req: Request) {
  const h = req.headers;
  return (h.get("x-vercel-forwarded-for") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "").trim() || "unknown";
}

// Fallback when the database is unreachable or the migration is missing: per server instance only, but never lets sign-ups through unchecked.
const local = new Map<string, number[]>();
function localAllow(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const recent = (local.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  local.set(key, recent);
  if (local.size > 5000) for (const [k, v] of local) if (!v.some((t) => now - t < windowMs)) local.delete(k);
  return recent.length <= limit;
}

const SIGNUPS_PER_IP = 8; // per hour, counting rejected attempts too
const SIGNUPS_ALL = 300; // per hour for the whole site: a backstop against many addresses
const HOUR_S = 3600;

async function allow(key: string, limit: number) {
  const { data, error } = await authDb().rpc("signup_allow", { p_key: key, p_limit: limit, p_window_seconds: HOUR_S });
  if (error || typeof data !== "boolean") {
    console.error("signup_allow failed, using the in-memory limit", error?.message);
    return localAllow(key, limit, HOUR_S * 1000);
  }
  return data;
}

/**
 * Counts this attempt against the caller's address and then against the whole site; false means "too many".
 * An address that is already over its own limit does not use up the site's, or one visitor could close sign-up for everybody.
 */
export async function signupAllowed(req: Request) {
  const who = createHmac("sha256", secret()).update("signup:" + clientIp(req)).digest("base64url").slice(0, 32);
  return (await allow("ip:" + who, SIGNUPS_PER_IP)) && (await allow("all", SIGNUPS_ALL));
}

// ---- optional Cloudflare Turnstile: on when TURNSTILE_SECRET_KEY (server) and NEXT_PUBLIC_TURNSTILE_SITE_KEY (browser) are set
export const captchaOn = () => !!process.env.TURNSTILE_SECRET_KEY;
export async function captchaPassed(token: unknown) {
  const key = process.env.TURNSTILE_SECRET_KEY;
  if (!key) return true;
  if (typeof token !== "string" || token.length < 10 || token.length > 2048) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: key, response: token }),
      signal: AbortSignal.timeout(8000),
    });
    const out = (await res.json()) as { success?: boolean };
    return out.success === true;
  } catch {
    return false; // configured but unreachable: refuse rather than let bots through
  }
}
