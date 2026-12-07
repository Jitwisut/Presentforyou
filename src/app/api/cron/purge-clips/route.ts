import { createClient } from "@supabase/supabase-js";

// Deletes บอกรัก reaction clips once their gift link has expired (the clip lives only as long as the link).
// Access already stops at expiry through the storage policy; this removes the files themselves.
// Scheduled daily in vercel.json; Vercel Cron sends `Authorization: Bearer $CRON_SECRET` when that env var is set.

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("unauthorized", { status: 401 });
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return new Response("SUPABASE_SERVICE_ROLE_KEY is not set", { status: 500 });
  const sb = createClient(process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });

  const { data, error } = await sb
    .from("answers")
    .select("gift_id, clip_path, gifts!inner(expires_at)")
    .not("clip_path", "is", null)
    .lt("gifts.expires_at", new Date().toISOString())
    .limit(500);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const rows = (data ?? []) as { gift_id: string; clip_path: string }[];
  if (!rows.length) return Response.json({ deleted: 0 });

  const { error: eRm } = await sb.storage.from("ask-clips").remove(rows.map((r) => r.clip_path));
  if (eRm) return Response.json({ error: eRm.message }, { status: 500 });
  const { error: eUp } = await sb.from("answers").update({ clip_path: null }).in("gift_id", rows.map((r) => r.gift_id));
  if (eUp) return Response.json({ error: eUp.message }, { status: 500 });
  return Response.json({ deleted: rows.length });
}
