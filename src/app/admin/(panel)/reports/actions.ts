"use server";

import { revalidatePath } from "next/cache";
import { adminDb, audit, requireAdmin } from "@/lib/adminAuth";
import type { Result } from "../payments/actions";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setHidden(id: string, hidden: boolean): Promise<Result> {
  const admin = await requireAdmin({ role: "owner" });
  if (!uuid.test(id)) return { error: "ไม่พบรายการ" };
  const { error } = await adminDb().from("cake_showcase").update({ hidden }).eq("id", id);
  if (error) return { error: "บันทึกไม่สำเร็จ" };
  await audit(admin.id, hidden ? "showcase.hide" : "showcase.unhide", { id });
  revalidatePath("/admin/reports");
  return { ok: hidden ? "ซ่อนจากตู้โชว์แล้ว" : "คืนการแสดงแล้ว" };
}

/** Dismiss: the reports were wrong. Clears the report rows so the entry shows again and can be re-reported. */
export async function clearReports(id: string): Promise<Result> {
  const admin = await requireAdmin({ role: "owner" });
  if (!uuid.test(id)) return { error: "ไม่พบรายการ" };
  const db = adminDb();
  const del = await db.from("showcase_reports").delete().eq("entry_id", id);
  const upd = await db.from("cake_showcase").update({ reports: 0, hidden: false }).eq("id", id);
  if (del.error || upd.error) return { error: "บันทึกไม่สำเร็จ" };
  await audit(admin.id, "showcase.clear_reports", { id });
  revalidatePath("/admin/reports");
  return { ok: "ปัดตกรายงานแล้ว" };
}
