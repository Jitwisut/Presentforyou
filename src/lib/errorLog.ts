import "server-only";
import { createClient } from "@supabase/supabase-js";

export interface ErrorEntry {
  source: "browser" | "server";
  message: string;
  path?: string | null;
  digest?: string | null;
  stack?: string | null;
  userAgent?: string | null;
}

/** A path safe to store: no query string, and private gift / invite ids replaced. */
export function safePath(value: unknown) {
  if (typeof value !== "string" || !value) return null;
  let path = value;
  try {
    path = new URL(value, "https://x.invalid").pathname;
  } catch {
    return null;
  }
  return path.replace(/^\/(g|join)\/[^/]+/, "/$1/:id").slice(0, 200);
}

/** Query strings and tokens can appear inside stack traces too (URLs of the failing script). */
const scrub = (text: string) => text.replace(/\?[^\s)]*/g, "").replace(/\/(g|join)\/[A-Za-z0-9_-]+/g, "/$1/:id");

/** Writes one row to app_errors (see the migration). Never throws: logging must not break the request. */
export async function logError(e: ErrorEntry) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return false;
  try {
    const db = createClient(process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await db.rpc("app_error_add", {
      p_source: e.source,
      p_message: scrub(e.message || "(no message)").slice(0, 500),
      p_path: safePath(e.path),
      p_digest: e.digest?.slice(0, 64) ?? null,
      p_stack: e.stack ? scrub(e.stack).slice(0, 2000) : null,
      p_user_agent: e.userAgent?.slice(0, 200) ?? null,
    });
    return !error && data === true;
  } catch {
    return false;
  }
}
