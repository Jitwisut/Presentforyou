"use server";

import { revalidatePath } from "next/cache";
import { adminDb, audit, requireAdmin } from "@/lib/adminAuth";
import type { Result } from "../payments/actions";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setHidden(id: string, hidden: boolean): Promise<Result> {
  const admin = await requireAdmin({ role: "owner" });
  if (!uuid.test(id)) return { error: "ไม่พบรายการ" };
  const { error } = await adminDb().from("cake_showcase").update({ hidden }).eq("id", id).select("id").single();
  if (error) return { error: "บันทึกไม่สำเร็จ" };
  await audit(admin.id, hidden ? "showcase.hide" : "showcase.unhide", { id });
  revalidatePath("/admin/reports");
  return { ok: hidden ? "ซ่อนจากตู้โชว์แล้ว" : "คืนการแสดงแล้ว" };
}

export async function clearReports(id: string): Promise<Result> {
  const admin = await requireAdmin({ role: "owner" });
  if (!uuid.test(id)) return { error: "ไม่พบรายการ" };
  const { error } = await adminDb().rpc("dismiss_showcase_reports", { p_entry: id, p_admin: admin.id });
  if (error) return { error: "ล้างรายงานไม่สำเร็จ กรุณาลองใหม่" };
  revalidatePath("/admin/reports");
  return { ok: "ล้างรายงานแล้ว สถานะการแสดงยังเหมือนเดิม" };
}
