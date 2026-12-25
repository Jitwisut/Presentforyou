/**
 * The three packages every gift can be sent with. A package is bought once per gift:
 * Starter is free (the link lives 1 hour), Lover and Forever are paid through the same PromptPay checkout.
 * Legacy paid gifts (the old per-product plans) keep their own tier and are shown as "แพ็กเกจเดิม".
 */
export type PackageId = "starter" | "lover" | "forever";
export type PaidPackage = Exclude<PackageId, "starter">;

export const minimumPackage = (type: string): PackageId =>
  type === "grow" || type === "snowglobe" ? "lover" : "starter";

export const PACKAGES = {
  starter: {
    name: "Starter", price: 0, duration: "1 ชั่วโมง",
    perks: ["ใช้ได้กับของขวัญพื้นฐาน 9 แบบ ลูกแก้วหิมะและต้นไม้ใช้ Lover หรือ Forever", "ลิงก์เปิดได้ 1 ชั่วโมง", "ตั้งเวลาส่งได้"],
    bg: "bg-white",
  },
  lover: {
    name: "Lover", price: 39, duration: "15 วัน",
    perks: ["ไม่มีโลโก้ presentmellow บนของขวัญ รูป และคลิป", "ลิงก์เปิดได้ 15 วัน", "ส่งลูกแก้วหิมะและต้นไม้ที่โตทุกวันได้"],
    bg: "bg-pink",
  },
  forever: {
    name: "Forever", price: 59, duration: "1 ปี",
    perks: ["ไม่มีโลโก้ presentmellow บนของขวัญ รูป และคลิป", "ลิงก์เปิดได้ 1 ปี", "กล่องของขวัญพิเศษให้ผู้รับแกะ ยกเว้นห้องนับถอยหลัง", "เอฟเฟกต์โปรยและของแต่งพิเศษทุกหมวด", "ตุ๊กตาถัก 30 แบบ + ตุ๊กตาคู่ และหนังสือบอกรักครบทุกของแถม"],
    bg: "bg-butter",
  },
} as const;

export const PACKAGE_IDS = ["starter", "lover", "forever"] as const;
export const isPaidPackage = (v: unknown): v is PaidPackage => v === "lover" || v === "forever";

/** DB order ids. 'forever' alone is already a legacy 79-baht book order, so packages use their own ids. */
export const orderPlan = (p: PaidPackage) => (p === "lover" ? "pkg_lover" : "pkg_forever") as "pkg_lover" | "pkg_forever";
export const PACKAGE_ORDERS = { pkg_lover: PACKAGES.lover, pkg_forever: PACKAGES.forever } as const;

/** The tier saved on the gift decides how long its link lives: a Forever gift from before the 1-year change keeps 30 days. */
const TIER_DURATION: Record<string, string> = { days_7: "7 วัน", days_15: "15 วัน", month: "30 วัน", year: "1 ปี" };

/** What the sender already paid for on this gift, or null while it is still Starter. */
export function paidPackage(g: { package?: PackageId; tier?: string; free_unlocked_at?: string | null } | null | undefined): { name: string; duration: string; free?: boolean } | null {
  if (!g) return null;
  if (g.package && g.package !== "starter") return { name: PACKAGES[g.package].name, duration: TIER_DURATION[g.tier ?? ""] ?? PACKAGES[g.package].duration, free: !!g.free_unlocked_at };
  if (g.tier && g.tier !== "free") return { name: "แพ็กเกจเดิม", duration: TIER_DURATION[g.tier] ?? "" };
  return null;
}

/** "ชำระแล้ว" for a paid package, "ปลดล็อกฟรีแล้ว" when free mode unlocked it. */
export const unlockedWord = (p: { free?: boolean } | null | undefined) => (p?.free ? "ปลดล็อกฟรีแล้ว" : "ชำระแล้ว");
