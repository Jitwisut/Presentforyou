/**
 * The three packages every gift can be sent with. A package is bought once per gift:
 * Starter is free (the link lives 1 hour), Lover and Forever are paid through the same PromptPay checkout.
 * Legacy paid gifts (the old per-product plans) keep their own tier and are shown as "แพ็กเกจเดิม".
 */
import type { GiftRow } from "./gifts";

export type PackageId = "starter" | "lover" | "forever";
export type PaidPackage = Exclude<PackageId, "starter">;

export const minimumPackage = (type: string): PackageId =>
  type === "grow" || type === "snowglobe" ? "lover" : "starter";

export const PACKAGES = {
  starter: {
    name: "Starter", price: 0, duration: "1 ชั่วโมง",
    perks: ["ใช้ได้กับของขวัญพื้นฐาน 9 แบบ ลูกแก้วหิมะและต้นไม้ใช้ Lover หรือ Forever", "ลิงก์เปิดได้ 1 ชั่วโมง", "ตั้งเวลาส่งได้", "ส่งแล้วค่อยอัปเกรดเพื่อเก็บลิงก์เดิมต่อได้"],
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
export const PACKAGE_ORDERS = {
  pkg_lover: PACKAGES.lover, pkg_forever: PACKAGES.forever,
  /** A Lover that was paid for moves to Forever for the difference. The amount is also fixed in the database (ask_price). */
  pkg_forever_up: { ...PACKAGES.forever, price: PACKAGES.forever.price - PACKAGES.lover.price },
} as const;
export type PackageOrder = keyof typeof PACKAGE_ORDERS;

type Buyer = Pick<GiftRow<unknown>, "status" | "tier" | "package" | "free_unlocked_at" | "ask_plan" | "doll_plan" | "expires_at">;
export const orderPlan = (p: PaidPackage, g?: Partial<Buyer> | null): PackageOrder =>
  p === "lover" ? "pkg_lover" : g?.package === "lover" && !g.free_unlocked_at ? "pkg_forever_up" : "pkg_forever";

/** A sent gift can still be upgraded for this long after its link ended (keep_until in the database). */
export const KEEP_DAYS = 7;
export const keepUntil = (g: Pick<Buyer, "expires_at">) => (g.expires_at ? Date.parse(g.expires_at) + KEEP_DAYS * 86_400_000 : 0);

/** A package taken in free mode has to be sent within this long after free mode ends (free_drafts_end in the database). */
export const FREE_DRAFT_DAYS = 7;

/** The packages above the one this gift has. The database decides at checkout whether it is still in time. */
export function movesUp(g: Omit<Buyer, "status" | "expires_at">): PaidPackage[] {
  if ((g.ask_plan ?? "free") !== "free" || (g.doll_plan ?? "free") !== "free") return [];
  if (g.package === "lover") return ["forever"];
  return (g.package ?? "starter") === "starter" && g.tier === "free" ? ["lover", "forever"] : [];
}

/** What can be offered now, as a draft or after sending. */
export const upgradesFor = (g: Buyer, now = Date.now()) => (g.status === "sent" && keepUntil(g) <= now ? [] : movesUp(g));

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

/** What the sender loses by deleting this gift, or null when no payment is at stake. Same terms as the refund policy. */
export function deleteWarning(g: Pick<Buyer, "status" | "package" | "tier" | "free_unlocked_at" | "expires_at">, now = Date.now()) {
  const paid = paidPackage(g);
  if (!paid || paid.free || (g.status === "sent" && g.expires_at && Date.parse(g.expires_at) <= now)) return null;
  return `ชิ้นนี้จ่ายเงินแล้ว (${paid.name}) ถ้าลบจะไม่ได้เงินคืน ย้ายสิทธิ์ไปชิ้นอื่นไม่ได้ และลิงก์จะใช้ไม่ได้อีก ยังอยากลบไหม?`;
}
