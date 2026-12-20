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

  const { error } = await sb.rpc("retire_expired_clips");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const { data, error: readError } = await sb.from("clip_cleanup").select("path").order("queued_at").limit(500);
  if (readError) return Response.json({ error: readError.message }, { status: 500 });
  const paths = data.map(row => row.path);
  if (!paths.length) return Response.json({ deleted: 0 });
  const { error: removal } = await sb.storage.from("ask-clips").remove(paths);
  if (removal) return Response.json({ error: removal.message }, { status: 500 });
  const { error: eUp } = await sb.rpc("finish_clip_cleanup", { paths });
  if (eUp) return Response.json({ error: eUp.message }, { status: 500 });
  return Response.json({ deleted: paths.length });
}
