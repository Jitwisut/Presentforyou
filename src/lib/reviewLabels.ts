export type ReviewStatus = "pending" | "published" | "hidden";
export type ReviewReason = "personal" | "abusive" | "spam" | "unrelated";

/** The only reasons a review is not shown. /reviews lists the same ones, and a low rating is not among them. */
export const REVIEW_REASONS: Record<ReviewReason, string> = {
  personal: "มีข้อมูลส่วนตัว",
  abusive: "ใช้คำหยาบหรือคุกคาม",
  spam: "เป็นโฆษณาหรือสแปม",
  unrelated: "ไม่เกี่ยวกับการใช้งานเว็บ",
};
export const isReviewReason = (v: unknown): v is ReviewReason => typeof v === "string" && Object.hasOwn(REVIEW_REASONS, v);
