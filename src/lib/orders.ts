import { supabase } from "./supabase";

export interface GiftOrder { id: string; plan: string; baht: number; paid_at: string | null; created_at: string }
export class SignedOutError extends Error {}

export const orderName = (plan: string) => (plan.startsWith("pkg_forever") ? "Forever" : plan === "pkg_darling" ? "Darling" : plan === "pkg_lover" ? "Lover" : "แพ็กเกจเดิม");
/** A QR can be paid, and its slip handed in, for 24 hours. */
export const orderEnds = (o: GiftOrder) => Date.parse(o.created_at) + 86_400_000;

/** The newest payment order of the sender's own gift, or null. Throws when it cannot be checked. */
export async function latestOrder(giftId: string): Promise<GiftOrder | null> {
  const token = (await supabase().auth.getSession()).data.session?.access_token;
  if (!token) throw new SignedOutError();
  const response = await fetch("/api/ask/payment?gift=" + encodeURIComponent(giftId), {
    signal: AbortSignal.timeout(12000), headers: { Authorization: "Bearer " + token }, cache: "no-store",
  });
  if (response.status === 401) throw new SignedOutError();
  if (!response.ok) throw new Error();
  return (await response.json()).order;
}
