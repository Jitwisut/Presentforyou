"use server";

import { revalidatePath, updateTag } from "next/cache";
import { adminDb, audit, requireAdmin } from "@/lib/adminAuth";
import { isReviewReason, type ReviewReason } from "@/lib/reviewLabels";
import type { Result } from "../payments/actions";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Publishes a review, or hides it for a stated reason. `seen` is the version the admin read: newer words are never published unread. */
export async function moderateReview(id: string, seen: string, reason: ReviewReason | null): Promise<Result> {
  const admin = await requireAdmin({ role: "owner" });
  if (!uuid.test(id) || typeof seen !== "string" || (reason !== null && !isReviewReason(reason))) return { error: "ไม่พบรายการ" };
  const { data, error } = await adminDb().from("reviews").update({ status: reason ? "hidden" : "published", reason })
    .eq("id", id).eq("updated_at", seen).select("id");
  if (error) return { error: "บันทึกไม่สำเร็จ" };
  revalidatePath("/admin/reviews");
  if (!data.length) return { error: "ผู้รีวิวแก้หรือลบรีวิวนี้ไปแล้ว กรุณาอ่านใหม่" };
  await audit(admin.id, reason ? "review.hide" : "review.publish", { id, ...(reason && { reason }) });
  updateTag("reviews"); // every page that shows reviews
  return { ok: reason ? "ไม่แสดงรีวิวนี้แล้ว" : "เผยแพร่รีวิวแล้ว" };
}
