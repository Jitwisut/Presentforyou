import { createHash } from "node:crypto";

interface Receiver {
  accountType: string;
  accountNumber: string;
  accountNameTH: string;
}

/** Values saved in the admin panel. They win over the env vars; null/undefined falls back to env. */
export interface PaymentOverride { enabled?: boolean | null; id?: string | null; name?: string | null }

export function paymentConfig(override: PaymentOverride = {}) {
  const id = (override.id ?? process.env.PROMPTPAY_ID ?? "").trim().replace(/[ -]/g, "");
  const name = (override.name ?? process.env.PROMPTPAY_NAME_TH)?.trim();
  const enabled = override.enabled ?? process.env.ASK_PAYMENTS_ENABLED === "true";
  const key = process.env.SLIP2GO_SECRET_KEY?.trim();
  const origin = process.env.SLIP2GO_API_URL?.trim().replace(/\/$/, "") ?? "";
  const type = id.length === 13 ? "02003" : "02001";
  if (!enabled || !key || !name || !process.env.SUPABASE_SERVICE_ROLE_KEY ||
      !/^https:\/\/[a-z0-9-]+\.slip2go\.com$/.test(origin) ||
      !/^(0[689]\d{8}|\d{13})$/.test(id)) return null;
  return { key, origin, receiver: { accountNumber: id, accountNameTH: name, accountType: type } };
}

const errors: Record<string, string> = {
  "200401": "บัญชีปลายทางไม่ตรงกับผู้รับเงิน",
  "200402": "ยอดโอนไม่ตรงกับราคาแพ็กเกจ",
  "200403": "เวลาโอนไม่ตรงกับรายการนี้",
  "200404": "ธนาคารยังไม่พบรายการ รอสักครู่แล้วลองส่งสลิปเดิมอีกครั้ง",
  "200500": "ตรวจสอบความถูกต้องของสลิปไม่ได้",
  "200501": "สลิปนี้เคยผ่านการตรวจแล้ว กรุณาตรวจสถานะในของขวัญของฉัน",
};

interface SlipResponse {
  code?: string;
  data?: { transRef?: string; dateTime?: string; amount?: number };
}

export function validateSlip(result: SlipResponse | null, amount: number, created: string, now = Date.now()) {
  // 200000 means only "found". Only 200200 confirms ALL conditions sent with the image.
  const data = result?.data;
  if (result?.code !== "200200" || !data) {
    const code = result?.code;
    return { error: code && Object.hasOwn(errors, code) ? errors[code] : "ยังยืนยันสลิปไม่ได้ ลองใหม่อีกครั้ง" };
  }
  if (data.amount !== amount) return { error: errors["200402"] };
  const time = Date.parse(data.dateTime ?? "");
  const start = Date.parse(created);
  // Some banks report only minute precision.
  if (!Number.isFinite(time) || !Number.isFinite(start) || time < Math.floor(start / 60000) * 60000 ||
      time > now + 60000 || time > start + 86400000) return { error: errors["200403"] };
  const ref = typeof data.transRef === "string" ? data.transRef.trim() : "";
  if (!ref || ref.length > 128) return { error: "ไม่พบเลขอ้างอิงธนาคาร" };
  return { hash: createHash("sha256").update(ref).digest("hex"), transferred: new Date(time).toISOString() };
}

export async function checkSlip(file: File, amount: number, created: string, config: {
  key: string; origin: string; receiver: Receiver;
}) {
  const form = new FormData();
  form.set("file", file, file.type === "image/png" ? "slip.png" : "slip.jpg");
  form.set("payload", JSON.stringify({
    checkDuplicate: true,
    checkReceiver: [config.receiver],
    checkAmount: { type: "eq", amount: amount.toFixed(2) },
  }));
  const response = await fetch(config.origin + "/api/verify-slip/qr-image/info", {
    method: "POST", body: form, redirect: "error", cache: "no-store",
    headers: { Authorization: "Bearer " + config.key },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error("provider unavailable");
  return validateSlip(await response.json(), amount, created);
}
