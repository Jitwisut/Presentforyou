import { choice } from "./ornaments";
import { newNook, normalizeNook, type Nook } from "./nook";
import { scenes } from "./scenes";

/** "ต้นไม้ที่โตทุกวัน": a plant the sender and the recipient water together. */
export const GROW_NEED = 7; // grown days until it blooms; mirrors grow_need() in the database
export const MESSAGE_MAX = 600;
export const NAME_MAX = 30;

/** How a plant is built and how it grows; the first three are the old ones. */
export type Habit = "round" | "flower" | "flat" | "bush" | "tuft" | "palm";
// A gift stores positions in every list below: new choices go at the end and nothing is ever moved.
export const species: { name: string; note: string; trunk: string; leaf: string; bloom: string; mode: Habit }[] = [
  { name: "ซากุระ", note: "ออกดอกสีชมพูฟู", trunk: "#8a6048", leaf: "#8fcf9a", bloom: "#ffb7cf", mode: "round" },
  { name: "ทานตะวัน", note: "ดอกใหญ่หันหาแสง", trunk: "#6fae5b", leaf: "#5fa84f", bloom: "#ffc93c", mode: "flower" },
  { name: "ส้ม", note: "ออกผลสีส้มกลม ๆ", trunk: "#8a6048", leaf: "#4f9e5c", bloom: "#ff9a3c", mode: "round" },
  { name: "บอนไซ", note: "ทรงเตี้ยเรียบร้อย", trunk: "#7a5a46", leaf: "#5aa876", bloom: "#fff1f4", mode: "flat" },
  { name: "กุหลาบ", note: "พุ่มดอกแดงซ้อน", trunk: "#6d7a4a", leaf: "#4f9a5b", bloom: "#ef4d6b", mode: "bush" },
  { name: "ลาเวนเดอร์", note: "ช่อม่วงหอม ๆ", trunk: "#7fae7a", leaf: "#86b98a", bloom: "#a184ea", mode: "tuft" },
  { name: "แอปเปิล", note: "ออกผลแดงฉ่ำ", trunk: "#8a6048", leaf: "#62b05c", bloom: "#ee4550", mode: "round" },
  { name: "เมเปิล", note: "ใบเปลี่ยนเป็นสีแดงทอง", trunk: "#7d5a48", leaf: "#9cc46a", bloom: "#f0733c", mode: "round" },
  { name: "ทิวลิป", note: "บานพร้อมกันหลายสี", trunk: "#69b368", leaf: "#6dbb72", bloom: "#ff7f9f", mode: "tuft" },
  { name: "กระบองเพชร", note: "ยิ้มแก้มแดง มีมงกุฎดอกไม้", trunk: "#69b368", leaf: "#6cc084", bloom: "#ff8fb4", mode: "tuft" },
  { name: "มะพร้าว", note: "ชายทะเลในกระถาง", trunk: "#a9825c", leaf: "#58b36a", bloom: "#8b5a3a", mode: "palm" },
  { name: "ไฮเดรนเยีย", note: "ช่อกลมฟ้าอมม่วง", trunk: "#7a8a5a", leaf: "#5ba765", bloom: "#8fa8f5", mode: "bush" },
  { name: "ลีลาวดี", note: "ดอกขาวใจเหลือง", trunk: "#a08a78", leaf: "#58a862", bloom: "#fffaf0", mode: "round" },
  { name: "ต้นหัวใจ", note: "ออกดอกเป็นหัวใจ", trunk: "#8d5f5a", leaf: "#8fd0a0", bloom: "#ff6f91", mode: "round" },
  { name: "ราชพฤกษ์", note: "ช่อเหลืองห้อยระย้า", trunk: "#8a6a4c", leaf: "#7cbb5c", bloom: "#ffd23f", mode: "round" },
  { name: "วิสทีเรีย", note: "ม่านดอกสีม่วง", trunk: "#7a6058", leaf: "#93c97f", bloom: "#b99cf2", mode: "round" },
];
export const pots = [
  { name: "ดินเผา", color: "#d98a5f" },
  { name: "ครีม", color: "#f3e3c3" },
  { name: "ชมพู", color: "#f4a6c0" },
  { name: "ฟ้า", color: "#9ccfe8" },
  { name: "ขาว", color: "#fbf8f4" },
  { name: "มิ้นต์", color: "#a6dcc3" },
  { name: "ม่วง", color: "#c0a8ee" },
  { name: "เหลือง", color: "#ffd86b" },
  { name: "แดง", color: "#e9606c" },
  { name: "กรมท่า", color: "#4d5f98" },
  { name: "เขียวป่า", color: "#6b9a6e" },
  { name: "โอวัลติน", color: "#a3785a" },
];
export const potShapes = ["คลาสสิก", "กลมป้อม", "มีขาตั้ง", "ถ้วยชา", "ตะกร้าสาน", "แมวเหมียว", "น้องหมี", "เหลี่ยมมน", "ถังไม้", "กลีบดอกไม้"];
export const potArts = ["ไม่มีลาย", "จุด", "ลายทาง", "หัวใจ", "ดาว", "หน้ายิ้ม", "ดอกไม้", "สายรุ้ง", "โบว์", "คลื่น"];
export const soils = ["ดิน", "มอสนุ่ม", "กรวดขาว", "หิมะ", "กลีบดอกไม้", "ลูกแก้วสี"];
/** Hung in the plant; they grow up with it. */
export const hangs = ["ไม่แขวน", "ไฟดวงเล็ก", "หัวใจ", "ดาวทอง", "โคมกระดาษ", "โบว์", "ลูกบอลสี", "กระดิ่ง", "นกกระดาษ", "ป้ายขอพร", "หยดคริสตัล"];
/** One decoration unlocks per grown day, in this order; the petals at bloom are the seventh surprise. */
export const decorNames = ["เห็ดน้อย", "ผีเสื้อ", "ไฟประดับ", "นกน้อย", "ป้ายหัวใจ", "หิ่งห้อย"];
/** What unlocks day by day, in the same six places for every theme. The first theme is the old one. */
export const decorSets: { name: string; items: string[] }[] = [
  { name: "สวนน้อย", items: decorNames },
  { name: "ใต้ทะเล", items: ["เปลือกหอยกับปะการัง", "ปลาน้อย", "ไข่มุกเรืองแสง", "ปูตัวจิ๋ว", "ป้ายคลื่น", "ฟองแสง"] },
  { name: "อวกาศ", items: ["ดาวเคราะห์มีวงแหวน", "จรวด", "ดาวเรืองแสง", "เพื่อนต่างดาว", "ธงดวงดาว", "ละอองดาว"] },
  { name: "ขนมหวาน", items: ["คัปเค้ก", "ลูกกวาดมีปีก", "เยลลี่บีนเรืองแสง", "หมีเยลลี่", "อมยิ้มยักษ์", "ผงน้ำตาล"] },
];
export const decorOf = (grown: number) => Math.max(0, Math.min(decorNames.length, Math.floor(grown)));
/** A representative grown-day count for a visual stage, used by the sender's preview slider. */
export const grownOfStage = (stage: number, need = GROW_NEED) => Math.round((stage / 4) * need);
export const stageNames = ["เมล็ด", "ต้นอ่อน", "โตขึ้นนิด ๆ", "ใกล้ออกดอก", "ออกดอกแล้ว"];

export function newGrow() {
  return {
    species: 0,
    pot: 0,
    scene: 0,
    name: "",
    from: "",
    to: "",
    message: "",
    photo: "",
    ...newLook(),
  };
}
export type GrowDoc = ReturnType<typeof newGrow>;
/** The newer choices. Always written down, 0 for the look plants had before them. */
function newLook() {
  return { potShape: 0, potArt: 0, soil: 0, hang: 0, set: 0, ...newNook() };
}
export type GrowLook = Pick<GrowDoc, "species" | "pot" | "scene"> & ReturnType<typeof newLook> & Nook;
/** Ready-made looks: one tap sets these, every one of them can still be changed. */
export const growSets: { name: string; look: Partial<GrowLook> }[] = [
  { name: "เรียบง่าย", look: {} },
  { name: "ทะเลหน้าร้อน", look: { species: 10, pot: 3, potShape: 4, potArt: 0, soil: 2, set: 1, left: 19, right: 4, base: 6, scene: 13 } },
  { name: "คืนอวกาศ", look: { species: 13, pot: 9, potShape: 1, potArt: 4, soil: 5, hang: 3, set: 2, left: 5, right: 15, base: 4, scene: 14 } },
  { name: "ร้านขนม", look: { species: 11, pot: 2, potShape: 3, potArt: 3, soil: 4, hang: 6, set: 3, left: 11, right: 21, base: 2, scene: 9 } },
  { name: "สวนกุหลาบ", look: { species: 4, pot: 4, potShape: 9, potArt: 0, soil: 1, hang: 5, left: 2, right: 20, base: 7, scene: 8 } },
  { name: "ใบไม้เปลี่ยนสี", look: { species: 7, pot: 11, potShape: 8, soil: 1, hang: 4, left: 5, right: 10, base: 1, scene: 10 } },
  { name: "ลานขอพร", look: { species: 15, pot: 6, potShape: 2, potArt: 6, soil: 3, hang: 9, left: 7, right: 8, base: 8, scene: 7 } },
  { name: "แคคตัสอารมณ์ดี", look: { species: 9, pot: 7, potShape: 5, soil: 2, hang: 0, left: 3, right: 14, base: 3, scene: 6 } },
];
/** A ready-made look with everything it does not name back to plain. */
export const dress = (look: Partial<GrowLook>): GrowLook => ({ species: 0, pot: 0, scene: 0, ...newLook(), ...look });

const str = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : "");
const ownMedia = (v: unknown) => {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return typeof v === "string" && !!base && v.startsWith(base + "/storage/v1/object/public/gift-media/") && v.length < 400 ? v : "";
};

export function normalizeGrow(raw: Partial<GrowDoc> | null | undefined): GrowDoc {
  return {
    species: choice(raw?.species, species.length),
    pot: choice(raw?.pot, pots.length),
    scene: choice(raw?.scene, scenes.length),
    name: str(raw?.name, NAME_MAX),
    from: str(raw?.from, 60),
    to: str(raw?.to, 60),
    message: str(raw?.message, MESSAGE_MAX),
    photo: ownMedia(raw?.photo),
    potShape: choice(raw?.potShape, potShapes.length),
    potArt: choice(raw?.potArt, potArts.length),
    soil: choice(raw?.soil, soils.length),
    hang: choice(raw?.hang, hangs.length),
    set: choice(raw?.set, decorSets.length),
    ...normalizeNook(raw),
  };
}

/** What the server tells a visitor about the plant (see grow_state() in the database). */
export interface GrowState {
  grown: number;
  need: number;
  role: "owner" | "recipient";
  owner_today: boolean;
  recipient_today: boolean;
  today?: string;
  notes?: LeafNote[];
}

/** Visual stage 0..4 from grown days: seed → sprout → small → almost → bloom. */
export function stageOf(grown: number, need = GROW_NEED) {
  if (grown >= need) return 4;
  if (grown <= 0) return 0;
  return Math.min(3, 1 + Math.floor(((grown - 1) * 3) / Math.max(1, need - 1)));
}

export interface LeafNote {
  day: string;
  role: GrowState["role"];
  text: string;
}
