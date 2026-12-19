import { reply } from "@/lib/authServer";

/** Which sign-in methods are switched on, so the login page never shows a button that cannot work. */
export async function GET() {
  let google = false;
  try {
    const base = process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const res = await fetch(`${base}/auth/v1/settings`, { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! }, cache: "no-store" });
    google = !!(await res.json())?.external?.google;
  } catch {
    // treat as off; the page still offers email
  }
  return reply({ google, line: !!(process.env.LINE_CHANNEL_ID && process.env.LINE_CHANNEL_SECRET) });
}
