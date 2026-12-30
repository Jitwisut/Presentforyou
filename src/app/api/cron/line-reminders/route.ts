import { authDb } from "@/lib/authServer";
import { flushLine, linePushOn } from "@/lib/linePush";

// Queues reminders for important dates and sends them, plus anything a recipient's browser did not manage to send.
// Daily at 9:00 Bangkok time (vercel.json); Vercel Cron sends `Authorization: Bearer $CRON_SECRET`.

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("unauthorized", { status: 401 });
  if (!linePushOn()) return Response.json({ off: true });
  const { data: queued, error } = await authDb().rpc("queue_date_reminders");
  if (error) return Response.json({ error: "reminders_failed", step: "queue" }, { status: 500 });
  let claimed = 0, sent = 0;
  try {
    // a claimed row is not handed out again for two minutes, so this ends when nothing is left
    for (const until = Date.now() + 40_000; Date.now() < until;) {
      const batch = await flushLine();
      claimed += batch.claimed;
      sent += batch.sent;
      if (!batch.claimed) break;
    }
  } catch (e) {
    console.error("line reminders", e);
    return Response.json({ error: "reminders_failed", step: "send", queued, sent }, { status: 500 });
  }
  return Response.json({ queued, claimed, sent });
}
