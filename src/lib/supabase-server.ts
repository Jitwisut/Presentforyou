import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Anonymous server client: only calls the public, side-effect-free RPCs (peek_gift, get_group). */
export function serverSupabase() {
  return createClient(
    process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } },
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
}

export async function peekGift(slug: string): Promise<GiftPeek | null> {
  const { data, error } = await serverSupabase().rpc("peek_gift", { p_slug: slug });
  if (error) return null;
  return (data as GiftPeek) ?? null;
}
