// Mock data for the /admin preview. Nothing here is read from or written to Supabase.
import { ASK_PLANS } from "./askPlans";
import { DOLL_PLANS } from "./dollPlans";
import type { GiftType } from "./gifts";

export const GIFT_TYPE_TH: Record<GiftType, string> = {
  bouquet: "ช่อดอกไม้ 3D",
  cake: "เค้กวันเกิด",
  crochet: "ตุ๊กตาถัก",
  photobooth: "โฟโต้บูธ",
  ask: "บอกรัก",
  christmas: "ต้นคริสต์มาส",
  snowglobe: "ลูกแก้วหิมะ 3D",
};

export const GIFT_TYPE_BG: Record<GiftType, string> = {
  bouquet: "bg-pink",
  cake: "bg-butter",
  crochet: "bg-peach",
  photobooth: "bg-sky",
  ask: "bg-lilac",
  christmas: "bg-mint",
  snowglobe: "bg-sky",
};

export const baht = (n: number) => `฿${n.toLocaleString("th-TH")}`;

/** Daily revenue for the last 30 days (deterministic, so server and client render the same). */
export const REVENUE_30 = Array.from({ length: 30 }, (_, i) => 240 + ((i * 37) % 11) * 42 + (i > 22 ? 180 : 0) + (i % 7 === 5 ? 160 : 0));

export const KPIS = [
  { label: "รายได้เดือนนี้", value: baht(REVENUE_30.reduce((a, b) => a + b, 0)), delta: "+18%", up: true, bg: "bg-mint" },
  { label: "ออเดอร์ที่ชำระแล้ว", value: "168", delta: "+12%", up: true, bg: "bg-butter" },
  { label: "ของขวัญที่สร้าง", value: "1,284", delta: "+34%", up: true, bg: "bg-pink" },
  { label: "ผู้รับเปิดดูแล้ว", value: "71%", delta: "-2%", up: false, bg: "bg-sky" },
] as const;

export const TYPE_SHARE: { type: GiftType; count: number }[] = [
  { type: "bouquet", count: 342 },
  { type: "cake", count: 251 },
  { type: "ask", count: 214 },
  { type: "snowglobe", count: 176 },
  { type: "crochet", count: 138 },
  { type: "christmas", count: 97 },
  { type: "photobooth", count: 66 },
];

export type OrderStatus = "paid" | "waiting" | "failed";
export const ORDER_STATUS_TH: Record<OrderStatus, string> = { paid: "ตรวจสลิปแล้ว", waiting: "รอสลิป", failed: "สลิปไม่ผ่าน" };
export const ORDER_STATUS_BG: Record<OrderStatus, string> = { paid: "bg-mint", waiting: "bg-butter", failed: "bg-pink" };

export interface OrderRow { id: string; at: string; product: string; plan: string; amount: number; status: OrderStatus }
export const ORDERS: OrderRow[] = [
  { id: "ORD-1048", at: "18 ธ.ค. 14:32", product: "ลูกแก้วหิมะ 3D", plan: "7 วัน", amount: 39, status: "paid" },
  { id: "ORD-1047", at: "18 ธ.ค. 13:05", product: "บอกรัก", plan: ASK_PLANS.ultimate.name, amount: ASK_PLANS.ultimate.price, status: "paid" },
  { id: "ORD-1046", at: "18 ธ.ค. 12:41", product: "ตุ๊กตาถัก", plan: DOLL_PLANS.duo.name, amount: DOLL_PLANS.duo.price, status: "waiting" },
  { id: "ORD-1045", at: "18 ธ.ค. 11:18", product: "บอกรัก", plan: ASK_PLANS.sweet.name, amount: ASK_PLANS.sweet.price, status: "paid" },
  { id: "ORD-1044", at: "18 ธ.ค. 10:02", product: "ลูกแก้วหิมะ 3D", plan: "7 วัน", amount: 39, status: "failed" },
  { id: "ORD-1043", at: "17 ธ.ค. 22:47", product: "บอกรัก", plan: ASK_PLANS.forever.name, amount: ASK_PLANS.forever.price, status: "paid" },
  { id: "ORD-1042", at: "17 ธ.ค. 21:30", product: "ตุ๊กตาถัก", plan: DOLL_PLANS.single.name, amount: DOLL_PLANS.single.price, status: "paid" },
  { id: "ORD-1041", at: "17 ธ.ค. 19:12", product: "ลูกแก้วหิมะ 3D", plan: "7 วัน", amount: 39, status: "waiting" },
  { id: "ORD-1040", at: "17 ธ.ค. 16:55", product: "บอกรัก", plan: ASK_PLANS.sweet.name, amount: ASK_PLANS.sweet.price, status: "paid" },
  { id: "ORD-1039", at: "17 ธ.ค. 09:20", product: "ตุ๊กตาถัก", plan: DOLL_PLANS.duo.name, amount: DOLL_PLANS.duo.price, status: "paid" },
];

export type GiftStatus = "live" | "scheduled" | "expired" | "draft";
export const GIFT_STATUS_TH: Record<GiftStatus, string> = { live: "ใช้งานอยู่", scheduled: "รอเวลาเปิด", expired: "หมดอายุ", draft: "ร่าง" };
export const GIFT_STATUS_BG: Record<GiftStatus, string> = { live: "bg-mint", scheduled: "bg-butter", expired: "bg-lilac", draft: "bg-white" };

export interface GiftRowMock { slug: string; type: GiftType; sender: string; recipient: string; created: string; expires: string; opened: boolean; status: GiftStatus }
export const GIFTS: GiftRowMock[] = [
  { slug: "k3m9xq", type: "snowglobe", sender: "ตัวอย่าง A", recipient: "แฟน", created: "18 ธ.ค.", expires: "25 ธ.ค.", opened: false, status: "live" },
  { slug: "p7d2wz", type: "ask", sender: "ตัวอย่าง B", recipient: "ที่รัก", created: "18 ธ.ค.", expires: "17 ม.ค.", opened: true, status: "live" },
  { slug: "n4c8vt", type: "christmas", sender: "ตัวอย่าง C", recipient: "แก๊งเพื่อน", created: "17 ธ.ค.", expires: "25 ธ.ค. 00:00", opened: false, status: "scheduled" },
  { slug: "h6f1rb", type: "bouquet", sender: "ตัวอย่าง D", recipient: "แม่", created: "17 ธ.ค.", expires: "18 ธ.ค.", opened: true, status: "live" },
  { slug: "q2j5ys", type: "cake", sender: "ตัวอย่าง E", recipient: "เพื่อนสนิท", created: "16 ธ.ค.", expires: "17 ธ.ค.", opened: true, status: "expired" },
  { slug: "w8s3ka", type: "crochet", sender: "ตัวอย่าง F", recipient: "น้อง", created: "16 ธ.ค.", expires: "31 ธ.ค.", opened: true, status: "live" },
  { slug: "z1x7gl", type: "photobooth", sender: "ตัวอย่าง G", recipient: "—", created: "15 ธ.ค.", expires: "—", opened: false, status: "draft" },
  { slug: "b5v9mn", type: "ask", sender: "ตัวอย่าง H", recipient: "คนพิเศษ", created: "14 ธ.ค.", expires: "13 ม.ค.", opened: false, status: "live" },
];

export interface ReportRow { id: string; item: string; reason: string; count: number; at: string; hidden: boolean }
export const REPORTS: ReportRow[] = [
  { id: "RPT-31", item: "เค้ก #c91f (ตู้โชว์)", reason: "ข้อความไม่เหมาะสม", count: 3, at: "18 ธ.ค.", hidden: true },
  { id: "RPT-30", item: "เค้ก #a07e (ตู้โชว์)", reason: "สแปม", count: 2, at: "17 ธ.ค.", hidden: false },
  { id: "RPT-29", item: "เค้ก #77bd (ตู้โชว์)", reason: "อื่น ๆ", count: 1, at: "16 ธ.ค.", hidden: false },
];

export interface AccountRow { id: string; label: string; holder: string; kind: "phone" | "taxid"; number: string; primary: boolean; active: boolean }
export const ACCOUNTS: AccountRow[] = [
  { id: "acc-1", label: "บัญชีร้านหลัก", holder: "ตัวอย่าง ใจดี", kind: "phone", number: "0812345678", primary: true, active: true },
  { id: "acc-2", label: "บัญชีสำรอง", holder: "ตัวอย่าง ใจดี", kind: "taxid", number: "1234567890123", primary: false, active: false },
];

export const maskNumber = (n: string) => `${n.slice(0, 3)}${"•".repeat(Math.max(0, n.length - 6))}${n.slice(-3)}`;
/** Same rule the server uses for PROMPTPAY_ID: 10-digit mobile (06/08/09) or 13-digit tax id. */
export const isValidPromptPayId = (id: string) => /^(0[689]\d{8}|\d{13})$/.test(id);

export const PLAN_GROUPS = [
  { name: "บอกรัก (หนังสือป๊อปอัพ)", rows: Object.values(ASK_PLANS).map((p) => ({ name: p.name, price: p.price, duration: p.duration, note: p.details })) },
  { name: "ตุ๊กตาถัก", rows: [{ name: "ฟรี", price: 0, duration: "24 ชม.", note: "1 ตัวจากหมวดฟรี" }, ...Object.values(DOLL_PLANS).map((p) => ({ name: p.name, price: p.price, duration: p.duration, note: "สัตว์พิเศษทั้ง 30 แบบ" }))] },
  { name: "ลูกแก้วหิมะ 3D", rows: [{ name: "ส่งลิงก์", price: 39, duration: "7 วัน", note: "แต่งฟรี จ่ายก่อนสร้างลิงก์" }] },
  { name: "ต้นคริสต์มาส / ช่อดอกไม้ / เค้ก / โฟโต้บูธ", rows: [{ name: "ฟรี", price: 0, duration: "24 ชม.", note: "ลิงก์ฟรีทุกชิ้น" }] },
];

export const ADMINS = [
  { name: "เจ้าของเว็บ", role: "เจ้าของ", note: "ทุกสิทธิ์" },
  { name: "ผู้ช่วย (ตัวอย่าง)", role: "ดูอย่างเดียว", note: "ดูรายงาน ไม่เห็นเลขบัญชี" },
];

export const TODO = [
  { text: "สลิปรอตรวจ 2 รายการ", href: "/admin/orders", bg: "bg-butter" },
  { text: "รายงานเนื้อหาที่ต้องดู 1 รายการ", href: "/admin/reports", bg: "bg-pink" },
  { text: "บัญชีรับเงินสำรองยังไม่ได้เปิดใช้งาน", href: "/admin/payments", bg: "bg-lilac" },
];
