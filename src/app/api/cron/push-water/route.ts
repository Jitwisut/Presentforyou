import { authDb } from "@/lib/authServer";
import { cronAllowed, pushAll } from "@/lib/pushServer";
import { pushWords } from "@/lib/pushWords";
import type { Device } from "@/lib/webPush";

export const dynamic = "force-dynamic";

/** Every evening between 20:00 and 21:00 in Bangkok (vercel.json): trees somebody has not watered today. */
export async function GET(req: Request) {
  if (!cronAllowed(req)) return new Response("unauthorized", { status: 401 });
  const { data, error } = await authDb().rpc("push_due_water");
  if (error) return Response.json({ error: "not_read" }, { status: 500 });
  // three hours: a phone that is off until after midnight hears nothing
  return Response.json(await pushAll(data as (Device & { slug: string; trees: number })[], (d) => pushWords.water(d.slug, d.trees), 3 * 3600));
}
