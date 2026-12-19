import { choice } from "./ornaments";
import { scenes } from "./scenes";

/** "ต้นไม้ที่โตทุกวัน": a plant the sender and the recipient water together. */
export const GROW_NEED = 7; // grown days until it blooms; mirrors grow_need() in the database
export const MESSAGE_MAX = 600;
export const NAME_MAX = 30;

export const species = [
  { name: "ซากุระ", note: "ออกดอกสีชมพูฟู", trunk: "#8a6048", leaf: "#8fcf9a", bloom: "#ffb7cf", mode: "round" },
  { name: "ทานตะวัน", note: "ดอกใหญ่หันหาแสง", trunk: "#6fae5b", leaf: "#5fa84f", bloom: "#ffc93c", mode: "flower" },
  { name: "ส้ม", note: "ออกผลสีส้มกลม ๆ", trunk: "#8a6048", leaf: "#4f9e5c", bloom: "#ff9a3c", mode: "round" },
  { name: "บอนไซ", note: "ทรงเตี้ยเรียบร้อย", trunk: "#7a5a46", leaf: "#5aa876", bloom: "#fff1f4", mode: "flat" },
] as const;
export const pots = [
  { name: "ดินเผา", color: "#d98a5f" },
  { name: "ครีม", color: "#f3e3c3" },
  { name: "ชมพู", color: "#f4a6c0" },
  { name: "ฟ้า", color: "#9ccfe8" },
];
/** One decoration unlocks per grown day, in this order; the petals at bloom are the seventh surprise. */
export const decorNames = ["เห็ดน้อย", "ผีเสื้อ", "ไฟประดับ", "นกน้อย", "ป้ายหัวใจ", "หิ่งห้อย"];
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
  };
}
export type GrowDoc = ReturnType<typeof newGrow>;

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
