"use server";

import { revalidatePath } from "next/cache";
import { adminDb, audit, requireAdmin } from "@/lib/adminAuth";
import type { Result } from "@/app/admin/(panel)/payments/actions";

// Re-checks the session and the owner role: Server Actions can be POSTed to directly.
export async function setFreeMode(enabled: boolean): Promise<Result> {
  const admin = await requireAdmin({ role: "owner" });
  if (typeof enabled !== "boolean") return { error: "ค่าที่ส่งมาไม่ถูกต้อง" };
  const { error } = await adminDb().from("site_settings")
    .upsert({ key: "free_mode", value: enabled, updated_at: new Date().toISOString(), updated_by: admin.id });
  if (error) return { error: "บันทึกไม่สำเร็จ" };
  await audit(admin.id, "free_mode.enabled", { enabled });
  revalidatePath("/admin/settings");
  return { ok: enabled ? "เปิดโหมดส่งฟรีแล้ว หน้าเว็บจะเปลี่ยนภายในประมาณ 1 นาที" : "ปิดโหมดส่งฟรีแล้ว ราคาปกติกลับมาภายในประมาณ 1 นาที" };
}
