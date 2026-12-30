import "server-only";
import { createClient } from "@supabase/supabase-js";
import { FREE_DRAFT_DAYS } from "./packages";
import { paymentConfig, type PaymentOverride } from "./slip2go";

/**
 * Payment config as the checkout should see it: the admin panel's saved primary account and on/off switch,
 * falling back to the PROMPTPAY_* / ASK_PAYMENTS_ENABLED env vars when no settings have been saved. A failed lookup must not change the QR receiver.
 */
export async function livePaymentConfig() {
  return paymentConfig(await savedOverride());
}

/** Free mode (admin switch): every paid package unlocks for 0 baht. A failed read must never be interpreted as permission to charge. */
export const freeModeOn = async () => (await freeModeState())?.on ?? null;

/** `ends`: when free packages on unsent drafts stop working (free_drafts_end in the database), once free mode is off. */
export async function freeModeState(): Promise<{ on: boolean; ends: string | null } | null> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  try {
    const db = createClient(process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await db.from("site_settings").select("value,updated_at").eq("key", "free_mode").abortSignal(AbortSignal.timeout(4000)).maybeSingle();
    if (error || (data && typeof data.value !== "boolean")) return null;
    const off = data?.value === false ? Date.parse(data.updated_at) : NaN;
    return { on: data?.value === true, ends: off ? new Date(off + FREE_DRAFT_DAYS * 86_400_000).toISOString() : null };
  } catch {
    return null;
  }
}

async function savedOverride(): Promise<PaymentOverride> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return {};
  try {
    const db = createClient(process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const [account, setting] = await Promise.all([
      db.from("payment_accounts").select("number,holder_name").eq("is_primary", true).eq("active", true).maybeSingle(),
      db.from("site_settings").select("value").eq("key", "payments_enabled").maybeSingle(),
    ]);
    if (account.error || setting.error) return { enabled: false };
    return {
      enabled: typeof setting.data?.value === "boolean" ? setting.data.value : null,
      id: account.data?.number ?? null,
      name: account.data?.holder_name ?? null,
    };
  } catch {
    return { enabled: false };
  }
}
