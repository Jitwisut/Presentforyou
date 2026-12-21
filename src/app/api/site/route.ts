import { freeModeOn } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * Public site switches for every page (the free-mode banner and package prices).
 * Cached only at Vercel's edge (CDN-Cache-Control) so a busy page does not hit the database on every visit;
 * browsers never keep it, so an admin change shows up within about a minute.
 */
export async function GET() {
  return Response.json({ free: await freeModeOn() }, {
    headers: { "Cache-Control": "no-store", "CDN-Cache-Control": "public, s-maxage=30, stale-while-revalidate=30" },
  });
}
