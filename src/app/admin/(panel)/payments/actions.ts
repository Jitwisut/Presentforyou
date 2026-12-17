"use server";

import { revalidatePath } from "next/cache";
import { adminDb, audit, requireAdmin } from "@/lib/adminAuth";

export interface Result { ok?: string; error?: string }
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const done = (ok: string): Result => { revalidatePath("/admin/payments"); revalidatePath("/admin"); return { ok }; };
const fail = (error: string): Result => ({ error });

// Every action re-checks the session and the owner role: Server Actions can be POSTed to directly.
export async function addAccount(_prev: Result, form: FormData): Promise<Result> {
  const admin = await requireAdmin({ role: "owner" });
  const label = String(form.get("label") ?? "").trim();
  const holder = String(form.get("holder") ?? "").trim();
  const number = String(form.get("number") ?? "").replace(/[ -]/g, "");
  if (!label || label.length > 40 || !holder || holder.length > 60) return fail("กรอกชื่อเรียกบัญชีและชื่อบัญชีให้ครบ");
  const kind = /^0[689]\d{8}$/.test(number) ? "phone" : /^\d{13}$/.test(number) ? "taxid" : null;
  if (!kind) return fail("เลขพร้อมเพย์ต้องเป็นเบอร์มือถือ 10 หลักที่ขึ้นต้น 06 08 09 หรือเลขผู้เสียภาษี 13 หลัก");
  const { error } = await adminDb().from("payment_accounts").insert({ label, holder_name: holder, kind, number });
  if (error) return fail("บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง");
  await audit(admin.id, "payment_account.add", { label, kind, last3: number.slice(-3) });
  return done("เพิ่มบัญชีแล้ว (ยังไม่ใช้งานจนกว่าจะตั้งเป็นบัญชีหลัก)");
}

export async function makePrimary(id: string): Promise<Result> {
  const admin = await requireAdmin({ role: "owner" });
  if (!uuid.test(id)) return fail("ไม่พบบัญชี");
  const { data, error } = await adminDb().rpc("admin_set_primary", { p_id: id });
  if (error || data !== true) return fail("ตั้งเป็นบัญชีหลักไม่สำเร็จ");
  await audit(admin.id, "payment_account.primary", { id });
  return done("เปลี่ยนบัญชีหลักแล้ว ผู้ซื้อจะเห็น QR ของบัญชีนี้ทันที");
}

export async function setActive(id: string, active: boolean): Promise<Result> {
  const admin = await requireAdmin({ role: "owner" });
  if (!uuid.test(id)) return fail("ไม่พบบัญชี");
  const { error } = await adminDb().from("payment_accounts").update({ active }).eq("id", id);
  if (error) return fail("บัญชีหลักต้องเปิดใช้งานอยู่เสมอ ตั้งบัญชีอื่นเป็นหลักก่อน");
  await audit(admin.id, "payment_account.active", { id, active });
  return done(active ? "เปิดใช้งานบัญชีแล้ว" : "ปิดใช้งานบัญชีแล้ว");
}

export async function removeAccount(id: string): Promise<Result> {
  const admin = await requireAdmin({ role: "owner" });
  if (!uuid.test(id)) return fail("ไม่พบบัญชี");
  const { data, error } = await adminDb().from("payment_accounts").delete().eq("id", id).eq("is_primary", false).select("id");
  if (error || !data?.length) return fail("ลบไม่ได้ บัญชีหลักต้องย้ายไปบัญชีอื่นก่อน");
  await audit(admin.id, "payment_account.remove", { id });
  return done("ลบบัญชีแล้ว");
}

export async function setPaymentsEnabled(enabled: boolean): Promise<Result> {
  const admin = await requireAdmin({ role: "owner" });
  const { error } = await adminDb().from("site_settings")
    .upsert({ key: "payments_enabled", value: enabled, updated_at: new Date().toISOString(), updated_by: admin.id });
  if (error) return fail("บันทึกไม่สำเร็จ");
  await audit(admin.id, "payments.enabled", { enabled });
  return done(enabled ? "เปิดรับชำระเงินแล้ว (ต้องตั้งค่า Slip2Go ครบด้วย)" : "ปิดรับชำระเงินแล้ว");
}
