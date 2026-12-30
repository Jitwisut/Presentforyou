// Labels and formatting for the admin panel. Prices come from the same plan tables the checkout uses.
import { PACKAGES, PACKAGE_IDS, PACKAGE_ORDERS } from "./packages";
import { ASK_PLANS } from "./askPlans";
import { DOLL_PLANS } from "./dollPlans";
import type { GiftType } from "./gifts";

export const GIFT_TYPE_TH: Record<GiftType, string> = {
  bouquet: "ช่อดอกไม้ 3D", cake: "เค้กวันเกิด", crochet: "ตุ๊กตาถัก", photobooth: "โฟโต้บูธ",
  ask: "บอกรัก", christmas: "ต้นคริสต์มาส", snowglobe: "ลูกแก้วหิมะ 3D", card: "การ์ดอวยพร", jar: "ขวดโหลเปิดเมื่อ…", grow: "ต้นไม้ที่โตทุกวัน", countdown: "นับถอยหลัง",
};
export const GIFT_TYPE_BG: Record<GiftType, string> = {
  bouquet: "bg-pink", cake: "bg-butter", crochet: "bg-peach", photobooth: "bg-sky", ask: "bg-lilac", christmas: "bg-mint", snowglobe: "bg-sky", card: "bg-pink", jar: "bg-lilac", grow: "bg-mint", countdown: "bg-butter",
};

export const baht = (n: number) => `฿${n.toLocaleString("th-TH")}`;

const FMT = new Intl.DateTimeFormat("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
const FMT_DAY = new Intl.DateTimeFormat("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short" });
export const fmtTime = (iso: string | null) => (iso ? FMT.format(new Date(iso)) : "—");
export const fmtDay = (iso: string | null) => (iso ? FMT_DAY.format(new Date(iso)) : "—");

export function pctChange(now: number, prev: number) {
  if (!prev) return now ? "ใหม่" : "—";
  const p = Math.round(((now - prev) / prev) * 100);
  if (p > 999) return "> 999%";
  return `${p >= 0 ? "+" : ""}${p}%`;
}

export const PLAN_NAME: Record<string, string> = {
  ...Object.fromEntries(Object.entries(ASK_PLANS).map(([k, v]) => [k, v.name])),
  single: DOLL_PLANS.single.name, duo: DOLL_PLANS.duo.name, snowglobe: "ลูกแก้วหิมะ 7 วัน (เดิม)", free: "ฟรี",
  starter: "Starter", lover: "Lover", darling: "Darling", pkg_lover: `Lover ${PACKAGES.lover.price}฿`, pkg_forever: `Forever ${PACKAGES.forever.price}฿`,
  pkg_darling: `Darling ${PACKAGES.darling.price}฿`,
  pkg_forever_up: `Lover → Forever ${PACKAGE_ORDERS.pkg_forever_up.price}฿`,
  pkg_forever_from_darling: `Darling → Forever ${PACKAGE_ORDERS.pkg_forever_from_darling.price}฿`,
  days_7: "7 วัน", days_15: "15 วัน", month: "30 วัน", year: "1 ปี",
};
export const productOfPlan = (plan: string): GiftType => (plan === "snowglobe" ? "snowglobe" : plan === "single" || plan === "duo" ? "crochet" : "ask");

/** Only the last 3 digits are shown to viewers. Done on the server so the full number never reaches their browser. */
export const maskNumber = (n: string) => `${"•".repeat(Math.max(0, n.length - 3))}${n.slice(-3)}`;

export const PLAN_GROUPS = [
  { name: "แพ็กเกจปัจจุบัน", rows: PACKAGE_IDS.map(id => ({
    ...PACKAGES[id], note: PACKAGES[id].perks.join(" · "),
  })) },
  { name: "แพ็กเกจเดิม (ใช้กับของขวัญที่ซื้อไปก่อนหน้า)", rows: [
    ...Object.values(ASK_PLANS).filter((p) => p.price).map((p) => ({ name: "บอกรัก " + p.name, price: p.price, duration: p.duration, note: p.details })),
    ...Object.values(DOLL_PLANS).map((p) => ({ name: p.name, price: p.price, duration: p.duration, note: "สัตว์พิเศษทั้ง 30 แบบ" })),
    { name: "ลูกแก้วหิมะ 3D", price: 39, duration: "7 วัน", note: "แต่งฟรี จ่ายก่อนสร้างลิงก์" },
  ] },
];
