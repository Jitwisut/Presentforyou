import { after } from "next/server";
import { authDb, reply } from "@/lib/authServer";
import { flushLine, linePushOn } from "@/lib/linePush";
import { pushAll } from "@/lib/pushServer";
import { pushWords } from "@/lib/pushWords";

/**
 * A recipient's page reports that a gift was opened or answered. The database believes it only when the gift shows it
 * and has not told the sender yet, so calling this by hand does nothing. The answer never says which it was.
 */
export async function POST(req: Request) {
  const { slug, kind } = (await req.json().catch(() => null)) ?? {};
  if (typeof slug !== "string" || !/^[\w-]{4,80}$/.test(slug) || (kind !== "opened" && kind !== "reply")) return reply({ error: "bad_event" }, 400);
  // LINE messages were queued by the gift itself (supabase line_outbox); this only sends what is waiting
  if (linePushOn()) after(() => flushLine().then(() => {}, (e) => console.error("flushLine", e)));
  const { data } = await authDb().rpc("push_event", { p_slug: slug, p_kind: kind });
  if (Array.isArray(data)) await pushAll(data, pushWords[kind as "opened" | "reply"], 86_400);
  return reply({ ok: true });
}
