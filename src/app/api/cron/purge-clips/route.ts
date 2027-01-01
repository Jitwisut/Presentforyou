import { createClient } from "@supabase/supabase-js";

// Deletes บอกรัก reaction clips once their gift link has expired (the clip lives only as long as the link).
// Access already stops at expiry through the storage policy; this removes the files themselves.
// Also deletes the photos and voice notes of gifts their sender deleted (queued by the database, 20270101000000_audit_fixes.sql).
// Scheduled daily in vercel.json; Vercel Cron sends `Authorization: Bearer $CRON_SECRET` when that env var is set.

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("unauthorized", { status: 401 });
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return new Response("SUPABASE_SERVICE_ROLE_KEY is not set", { status: 500 });
  const sb = createClient(process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });

  const unavailable = (step: string) => Response.json({ error: "cleanup_failed", step }, { status: 500 });
  const { error } = await sb.rpc("retire_expired_clips");
  if (error) return unavailable("retire");
  const { data, error: readError } = await sb.from("clip_cleanup").select("path").order("queued_at").limit(500);
  if (readError) return unavailable("list");
  const paths = data.map(row => row.path);
  if (paths.length) {
    const { error: removal } = await sb.storage.from("ask-clips").remove(paths);
    if (removal) return unavailable("storage");
    const { error: eUp } = await sb.rpc("finish_clip_cleanup", { paths });
    if (eUp) return unavailable("finish");
  }

  let media = 0;
  for (let round = 0; round < 5; round++) {
    const { data: due, error: eDue } = await sb.rpc("media_cleanup_due", { p_limit: 500 });
    if (eDue) return unavailable("media_list");
    const files = (due ?? []) as string[];
    if (!files.length) break;
    const { error: eRemove } = await sb.storage.from("gift-media").remove(files);
    if (eRemove) return unavailable("media_storage");
    const { error: eDone } = await sb.rpc("finish_media_cleanup", { paths: files });
    if (eDone) return unavailable("media_finish");
    media += files.length;
    if (files.length < 500) break;
  }
  return Response.json({ deleted: paths.length, media });
}
