import { authDb } from "@/lib/authServer";
import { cronAllowed, pushAll } from "@/lib/pushServer";
import { pushWords } from "@/lib/pushWords";
import type { Device } from "@/lib/webPush";

export const dynamic = "force-dynamic";

/** Every morning between 9:00 and 10:00 in Bangkok (vercel.json): special days that are 7 days or 1 day away. */
export async function GET(req: Request) {
  if (!cronAllowed(req)) return new Response("unauthorized", { status: 401 });
  const { data, error } = await authDb().rpc("push_due_dates");
  if (error) return Response.json({ error: "not_read" }, { status: 500 });
  return Response.json(await pushAll(data as (Device & { days: number })[], (d) => pushWords.date(d.days), 12 * 3600));
}
