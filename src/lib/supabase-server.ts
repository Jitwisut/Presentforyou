import "server-only";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";

/** Anonymous server client: only calls the public, side-effect-free RPCs (peek_gift, get_group). */
export function serverSupabase(next?: { tags: string[]; revalidate: number }) {
  return createClient(
    process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { persistSession: false },
      // for cached pages: lets the change that made an answer old also drop it from the cache
      ...(next && { global: { fetch: (url: RequestInfo | URL, init?: RequestInit) => fetch(url, { ...init, next }) } }),
    },
  );
}

export interface GiftPeek {
  type: string;
  sender_name: string | null;
  recipient_name: string | null;
  unlock_at: string;
  expires_at: string;
  locked: boolean;
  expired: boolean;
  server_now: string;
  /** Until when the sender can still upgrade it, even after the link ended; null when there is nothing to upgrade. */
  keep_until?: string | null;
  /** The special box of a Forever gift, else null. */
  extras?: unknown;
}

// Metadata and page share one lookup within this request only.
export const peekGift = cache(async (slug: string): Promise<GiftPeek | null | "unavailable"> => {
  const { data, error } = await serverSupabase().rpc("peek_gift", { p_slug: slug });
  if (error) return "unavailable";
  return (data as GiftPeek) ?? null;
});
