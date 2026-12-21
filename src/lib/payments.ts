import "server-only";
import { createClient } from "@supabase/supabase-js";
import { paymentConfig, type PaymentOverride } from "./slip2go";

/**
 * Payment config as the checkout should see it: the admin panel's saved primary account and on/off switch,
 * falling back to the PROMPTPAY_* / ASK_PAYMENTS_ENABLED env vars when no settings have been saved. A failed lookup must not change the QR receiver.
 */
export async function livePaymentConfig() {
  return paymentConfig(await savedOverride());
}

/** Free mode (admin switch): Lover and Forever unlock for 0 baht. A failed read must never be interpreted as permission to charge. */
export async function freeModeOn() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  try {
    const db = createClient(process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await db.from("site_settings").select("value").eq("key", "free_mode").abortSignal(AbortSignal.timeout(4000)).maybeSingle();
    return error || (data && typeof data.value !== "boolean") ? null : data?.value === true;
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
