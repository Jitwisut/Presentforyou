import { freeModeState, livePaymentConfig } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * Public site switches for every page (the free-mode banner and package prices).
 * Cached only at Vercel's edge (CDN-Cache-Control) so a busy page does not hit the database on every visit;
 * browsers never keep it, so an admin change shows up within about a minute.
 */
export async function GET() {
  const state = await freeModeState();
  if (!state) return Response.json({ error: "pricing_unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return Response.json({ free: state.on, payments: !state.on && !!(await livePaymentConfig()), ...(state.ends && { freeEnds: state.ends }) }, {
    headers: { "Cache-Control": "no-store", "CDN-Cache-Control": "public, s-maxage=30, stale-while-revalidate=30" },
  });
}
