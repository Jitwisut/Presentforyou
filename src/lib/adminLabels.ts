// Labels and formatting for the admin panel. Prices come from the same plan tables the checkout uses.
import { ASK_PLANS } from "./askPlans";
import { DOLL_PLANS } from "./dollPlans";
import type { GiftType } from "./gifts";

export const GIFT_TYPE_TH: Record<GiftType, string> = {
  bouquet: "ช่อดอกไม้ 3D", cake: "เค้กวันเกิด", crochet: "ตุ๊กตาถัก", photobooth: "โฟโต้บูธ",
  ask: "บอกรัก", christmas: "ต้นคริสต์มาส", snowglobe: "ลูกแก้วหิมะ 3D", card: "การ์ดอวยพร",
};
export const GIFT_TYPE_BG: Record<GiftType, string> = {
  bouquet: "bg-pink", cake: "bg-butter", crochet: "bg-peach", photobooth: "bg-sky", ask: "bg-lilac", christmas: "bg-mint", snowglobe: "bg-sky", card: "bg-pink",
};

export const baht = (n: number) => `฿${n.toLocaleString("th-TH")}`;

const FMT = new Intl.DateTimeFormat("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
const FMT_DAY = new Intl.DateTimeFormat("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short" });
export const fmtTime = (iso: string | null) => (iso ? FMT.format(new Date(iso)) : "—");
export const fmtDay = (iso: string | null) => (iso ? FMT_DAY.format(new Date(iso)) : "—");

export function pctChange(now: number, prev: number) {
  if (!prev) return now ? "ใหม่" : "—";
  const p = Math.round(((now - prev) / prev) * 100);
  return `${p >= 0 ? "+" : ""}${p}%`;
}

export const PLAN_NAME: Record<string, string> = {
  ...Object.fromEntries(Object.entries(ASK_PLANS).map(([k, v]) => [k, v.name])),
  single: DOLL_PLANS.single.name, duo: DOLL_PLANS.duo.name, snowglobe: "ลูกแก้วหิมะ 7 วัน", free: "ฟรี",
  days_7: "7 วัน", days_15: "15 วัน", month: "30 วัน", year: "1 ปี",
};
export const productOfPlan = (plan: string): GiftType => (plan === "snowglobe" ? "snowglobe" : plan === "single" || plan === "duo" ? "crochet" : "ask");

/** Only the last 3 digits are shown to viewers. Done on the server so the full number never reaches their browser. */
export const maskNumber = (n: string) => `${n.slice(0, 3)}${"•".repeat(Math.max(0, n.length - 6))}${n.slice(-3)}`;

export const PLAN_GROUPS = [
  { name: "บอกรัก (หนังสือป๊อปอัพ)", rows: Object.values(ASK_PLANS).map((p) => ({ name: p.name, price: p.price, duration: p.duration, note: p.details })) },
  { name: "ตุ๊กตาถัก", rows: [{ name: "ฟรี", price: 0, duration: "24 ชม.", note: "1 ตัวจากหมวดฟรี" }, ...Object.values(DOLL_PLANS).map((p) => ({ name: p.name, price: p.price, duration: p.duration, note: "สัตว์พิเศษทั้ง 30 แบบ" }))] },
  { name: "ลูกแก้วหิมะ 3D", rows: [{ name: "ส่งลิงก์", price: 39, duration: "7 วัน", note: "แต่งฟรี จ่ายก่อนสร้างลิงก์" }] },
  { name: "ต้นคริสต์มาส / ช่อดอกไม้ / เค้ก / โฟโต้บูธ", rows: [{ name: "ฟรี", price: 0, duration: "24 ชม.", note: "ลิงก์ฟรีทุกชิ้น" }] },
];
