// Bouquet data model + flower catalog. The payload stored in `gifts.payload` for type = 'bouquet'.
import type { StartDesign } from "./start";
import { ownMedia, ownPhotos } from "./ownMedia";
import { isScene, type SceneKey } from "./skies";

export type FlowerKind =
  | "rose" | "tulip" | "daisy" | "sunflower" | "carnation" | "lavender"
  | "hydrangea" | "babysbreath" | "lily" | "peony" | "cosmos" | "lisianthus"
  | "eucalyptus" | "fern"
  | "ranunculus" | "anemone" | "orchid" | "lotus" | "calla" | "mum"
  | "jasmine" | "plumeria" | "marigold" | "cotton" | "berry"
  | "ruscus" | "pampas"
  | PickKind;

/** Decorations on a stick. They are stems too, so they can be dragged, resized and recoloured like a flower. */
export type PickKind =
  | "heart" | "star" | "moon" | "butterfly" | "bear" | "balloon"
  | "bow" | "pearls" | "lollipop" | "gradcap" | "crown" | "giftbox";

export interface Stem {
  id: string;
  kind: FlowerKind;
  color: string;
  /** angle around the bouquet axis, radians */
  theta: number;
  /** 0 = center top, 1 = outer rim */
  r: number;
  /** extra height offset */
  lift: number;
  scale: number;
  /** who added it (group gifts) */
  by?: string;
}

export const BOUQUET_SHAPES = {
  cone: { label: "ทรงกรวย", detail: "กระดาษพับทรงสูง ดอกไล่ระดับ" },
  round: { label: "ทรงกลม", detail: "ดอกเป็นโดมในกระดาษห่อเตี้ย" },
  bag: { label: "ทรงตะกร้า", detail: "ดอกแผ่ในตะกร้าวงรีมีหูหิ้ว" },
  open: { label: "ช่อเปิด", detail: "ดอกแผ่เป็นพัด เห็นก้านด้านหน้า" },
  handTied: { label: "ช่อมัดมือ", detail: "ก้านยาวรวบด้วยริบบิ้น" },
  heart: { label: "ทรงหัวใจ", detail: "ดอกเรียงเป็นหัวใจบนกระดาษซ้อน" },
  crescent: { label: "ทรงพระจันทร์เสี้ยว", detail: "ดอกไล่โค้ง ปลายช่อสูงต่ำต่างกัน" },
  cascade: { label: "ช่อระย้า", detail: "ดอกเต็มด้านบน ไล่ลงมาเป็นสาย" },
} as const;

export type WrapStyle = keyof typeof BOUQUET_SHAPES;
export type BouquetSize = "s" | "m" | "l";

export const PAPER_PATTERNS = {
  plain: "เรียบ", dots: "จุด", stripes: "ทาง", hearts: "หัวใจ", stars: "ดาว", gingham: "ตาราง",
  flowers: "ดอกไม้", letter: "จดหมาย", gold: "เกล็ดทอง", ombre: "ไล่สี",
} as const;
export type PaperPattern = keyof typeof PAPER_PATTERNS;

export const RIBBON_STYLES = {
  bow: "โบคลาสสิก", double: "โบซ้อน", long: "หางยาว", rosette: "โบกุหลาบ", twine: "เชือก",
} as const;
export type RibbonStyle = keyof typeof RIBBON_STYLES;

export interface BouquetPayload {
  v: 1;
  wrap: {
    style: WrapStyle; paper: string; pattern: PaperPattern; ribbon: string; size: BouquetSize;
    /** missing on gifts made before these existed: same colour as the paper, a classic bow */
    inner?: string; bow?: RibbonStyle;
  };
  background: string;
  /** missing = plain studio */
  scene?: SceneKey;
  stems: Stem[];
  card: { to: string; from: string; text: string };
  floating: string;
  media: { photos: string[]; voice: string | null; music?: string | null };
}

export interface FlowerDef {
  kind: FlowerKind;
  th: string;
  en: string;
  meaning: string;
  colors: string[];
  green?: boolean;
  group: "main" | "filler" | "green" | "pick";
}

// The first colour is the default. Add colours at the end.
export const FLOWERS: FlowerDef[] = [
  { kind: "rose", group: "main", th: "กุหลาบ", en: "Rose", meaning: "ความรักและความใส่ใจ", colors: ["#F48FB1", "#E5566F", "#FFD1DC", "#FFF4E8", "#FFCB8E", "#C9A7F5", "#B3173A", "#8FC7F5"] },
  { kind: "tulip", group: "main", th: "ทิวลิป", en: "Tulip", meaning: "รักที่สมบูรณ์แบบ", colors: ["#FF9AB0", "#FFD36E", "#F6F0FF", "#C3A3F7", "#FF8A65", "#E23B57", "#7B4FC9"] },
  { kind: "peony", group: "main", th: "โบตั๋น", en: "Peony", meaning: "โชคดีและความสุข", colors: ["#FFB7C9", "#FFE3EA", "#F28DB2", "#FFF1E6", "#FF9C86", "#C94A7C"] },
  { kind: "ranunculus", group: "main", th: "รานังคูลัส", en: "Ranunculus", meaning: "เสน่ห์ที่ทำให้หลงรัก", colors: ["#FFC1A6", "#FFE08C", "#FFFFFF", "#F58CB0", "#F0705A", "#D9B8F2"] },
  { kind: "lily", group: "main", th: "ลิลลี่", en: "Lily", meaning: "ความบริสุทธิ์และความภาคภูมิใจ", colors: ["#FFFFFF", "#FFC4D6", "#FFD08A", "#F58A6B", "#E86C9A"] },
  { kind: "sunflower", group: "main", th: "ทานตะวัน", en: "Sunflower", meaning: "ความภักดีและพลังบวก", colors: ["#FFC93C", "#FFB13B", "#F2803A", "#FFE9A8"] },
  { kind: "orchid", group: "main", th: "กล้วยไม้", en: "Orchid", meaning: "ความชื่นชมและความสง่างาม", colors: ["#F3D3F5", "#FFFFFF", "#D77FD0", "#FFE79A", "#A98BE8"] },
  { kind: "lotus", group: "main", th: "บัว", en: "Lotus", meaning: "ความเคารพและใจที่สงบ", colors: ["#F9A8C6", "#FFFFFF", "#C9B5F5", "#FFE7A3"] },
  { kind: "calla", group: "main", th: "คาลล่า", en: "Calla lily", meaning: "ความงามที่เรียบสง่า", colors: ["#FFFFFF", "#FFC9D8", "#F5D25E", "#8E4A86", "#F0926B"] },
  { kind: "anemone", group: "main", th: "อเนโมนี", en: "Anemone", meaning: "การรอคอยและความหวัง", colors: ["#FFFFFF", "#8C8FEA", "#E5566F", "#F3B7D8"] },
  { kind: "mum", group: "main", th: "เบญจมาศ", en: "Chrysanthemum", meaning: "ความยืนยาวและมิตรภาพ", colors: ["#FFE27A", "#FFFFFF", "#F2A7C6", "#B9E08F", "#C98BE0"] },
  { kind: "hydrangea", group: "main", th: "ไฮเดรนเยีย", en: "Hydrangea", meaning: "ความจริงใจจากหัวใจ", colors: ["#A9C5FF", "#C9B5F5", "#FFC1DA", "#BDEBD8", "#FFFFFF"] },
  { kind: "daisy", group: "filler", th: "เดซี่", en: "Daisy", meaning: "ความบริสุทธิ์และการเริ่มต้นใหม่", colors: ["#FFFFFF", "#FFE7F0", "#FFF3B0", "#D9C9FF", "#FF9EB5"] },
  { kind: "carnation", group: "filler", th: "คาร์เนชั่น", en: "Carnation", meaning: "ความรักของแม่ ความผูกพัน", colors: ["#FF9EB5", "#FFFFFF", "#E5566F", "#FFC2A8", "#D8B6F0"] },
  { kind: "lisianthus", group: "filler", th: "ลิเซียนทัส", en: "Lisianthus", meaning: "ความซาบซึ้งใจ", colors: ["#B9A3F0", "#FFFFFF", "#F7B6D2", "#CFE6B4"] },
  { kind: "cosmos", group: "filler", th: "คอสมอส", en: "Cosmos", meaning: "ความสงบและความรักที่เรียบง่าย", colors: ["#FF8FB8", "#FFFFFF", "#E07BD8", "#FFB347"] },
  { kind: "jasmine", group: "filler", th: "มะลิ", en: "Jasmine", meaning: "ความรักบริสุทธิ์ของแม่", colors: ["#FFFFFF", "#FFF6DC", "#FFE3EC"] },
  { kind: "plumeria", group: "filler", th: "ลีลาวดี", en: "Plumeria", meaning: "ความรักที่ยั่งยืน", colors: ["#FFFFFF", "#FFB3C4", "#FFD9A0"] },
  { kind: "marigold", group: "filler", th: "ดาวเรือง", en: "Marigold", meaning: "ความเจริญรุ่งเรือง", colors: ["#FFB52E", "#FFD84D", "#F58332"] },
  { kind: "lavender", group: "filler", th: "ลาเวนเดอร์", en: "Lavender", meaning: "ความสงบและความภักดี", colors: ["#A98BE8", "#C7B3F5", "#F0B9DA"] },
  { kind: "babysbreath", group: "filler", th: "ยิปซี", en: "Baby's breath", meaning: "รักนิรันดร์", colors: ["#FFFFFF", "#FFE3EE", "#CFE3FF", "#E3D3FF"] },
  { kind: "cotton", group: "filler", th: "ดอกฝ้าย", en: "Cotton", meaning: "ความอบอุ่นและการดูแล", colors: ["#FFFDF7", "#FFE1E8", "#E2ECFA"] },
  { kind: "berry", group: "filler", th: "ไฮเปอริคัม", en: "Hypericum", meaning: "กำลังใจและความสดใส", colors: ["#E2574C", "#F7A58B", "#FFF0D9", "#8FBF6A"] },
  { kind: "eucalyptus", group: "green", th: "ยูคาลิปตัส", en: "Eucalyptus", meaning: "การปกป้องและเยียวยา", colors: ["#9CC9B4", "#B7C9A8", "#7FAFA6"], green: true },
  { kind: "fern", group: "green", th: "เฟิร์น", en: "Fern", meaning: "ความจริงใจ", colors: ["#7DBE8B", "#A5C96F"], green: true },
  { kind: "ruscus", group: "green", th: "รัสคัส", en: "Ruscus", meaning: "ความมั่นคง", colors: ["#5FA36F", "#87B26B"], green: true },
  { kind: "pampas", group: "green", th: "หญ้าแพมพัส", en: "Pampas", meaning: "อิสระและความฝัน", colors: ["#F0DFC4", "#F7C9C9", "#D9C2A3"], green: true },
  { kind: "heart", group: "pick", th: "หัวใจ", en: "Heart", meaning: "บอกรักตรง ๆ", colors: ["#F2557E", "#FF9DB8", "#C9A7F5", "#FFFFFF"] },
  { kind: "star", group: "pick", th: "ดาว", en: "Star", meaning: "คนเก่งของเรา", colors: ["#FFC94D", "#E9C2CC", "#C9D3E6"] },
  { kind: "moon", group: "pick", th: "พระจันทร์", en: "Moon", meaning: "ฝันดีนะ", colors: ["#FFF0B8", "#E3DBFF", "#FFD3E0"] },
  { kind: "butterfly", group: "pick", th: "ผีเสื้อ", en: "Butterfly", meaning: "ความสุขที่บินมาหา", colors: ["#8CB9FF", "#FFA3C4", "#FFC857", "#B99CF2", "#7FD4BE"] },
  { kind: "bear", group: "pick", th: "น้องหมี", en: "Bear", meaning: "กอดแทนเรา", colors: ["#C98F5C", "#F3DEC2", "#FFB7C9", "#8C6A55"] },
  { kind: "balloon", group: "pick", th: "ลูกโป่ง", en: "Balloon", meaning: "ฉลองกันหน่อย", colors: ["#FF7FA3", "#7FB6FF", "#FFD34D", "#A98BE8", "#7FD4BE"] },
  { kind: "bow", group: "pick", th: "โบ", en: "Bow", meaning: "หวานขึ้นอีกนิด", colors: ["#FF9DB8", "#FFFFFF", "#E5566F", "#A9C5FF", "#3B2F4A"] },
  { kind: "pearls", group: "pick", th: "ช่อมุก", en: "Pearls", meaning: "ล้ำค่าเสมอ", colors: ["#FFF6EC", "#FFD9E4", "#DCD3F5"] },
  { kind: "lollipop", group: "pick", th: "อมยิ้ม", en: "Lollipop", meaning: "ยิ้มเยอะ ๆ นะ", colors: ["#FF6F91", "#8C7BE8", "#4FB8A8", "#FF9F45"] },
  { kind: "gradcap", group: "pick", th: "หมวกบัณฑิต", en: "Graduation cap", meaning: "ยินดีกับบัณฑิต", colors: ["#2E2B45", "#7A2339", "#23506B"] },
  { kind: "crown", group: "pick", th: "มงกุฎ", en: "Crown", meaning: "วันนี้เธอคือคนสำคัญ", colors: ["#F2BE4B", "#D5DCEA", "#EBB5A4"] },
  { kind: "giftbox", group: "pick", th: "กล่องของขวัญ", en: "Gift box", meaning: "มีเรื่องดีซ่อนอยู่", colors: ["#F48FB1", "#8FC7F5", "#B9A3F0", "#7FC8A9", "#E5566F"] },
];
export const FLOWER_GROUPS = { main: "ดอกเด่น", filler: "ดอกแซม", green: "ใบไม้", pick: "ของปัก" } as const;
export type FlowerGroup = keyof typeof FLOWER_GROUPS;

export const FLOWER_BY_KIND = Object.fromEntries(FLOWERS.map((f) => [f.kind, f])) as Record<FlowerKind, FlowerDef>;

export const isPick = (stem: { kind: FlowerKind }) => FLOWER_BY_KIND[stem.kind]?.group === "pick";
/** Flowers and leaves. Decorations have their own allowance and never take a flower's place. */
export const flowerCount = (stems: Stem[]) => stems.reduce((n, s) => n + (isPick(s) ? 0 : 1), 0);

export const SIZE_LIMIT: Record<BouquetSize, number> = { s: 9, m: 15, l: 24 };
export const PICK_LIMIT = 8;
export const SIZE_LABEL: Record<BouquetSize, string> = { s: "เล็ก", m: "กลาง", l: "ใหญ่" };

export const PAPER_COLORS = ["#FFE3EA", "#E7DEFF", "#DDF3E8", "#FFF2C6", "#DCEBFF", "#F3E6D6", "#FFFFFF",
  "#F7B2C4", "#FFC9A8", "#B9CFA6", "#A9C8F0", "#C2A8EA", "#CDA67C", "#B8324A", "#2F3F6B", "#2C2832"];
export const RIBBON_COLORS = ["#F48FB1", "#9F86E8", "#7FC8A9", "#FFB86B", "#6FA8F5", "#3B2F4A",
  "#FFFFFF", "#F6D8C6", "#E04360", "#D9A441", "#2F6B55", "#8F5F45"];
export const BG_COLORS = ["#FFF6F0", "#F2EEFF", "#EAF8F1", "#FFF8DD", "#EAF3FF", "#FFEFF4",
  "#FFFFFF", "#FFE4D4", "#DDF1F4", "#F3E0F5", "#EDE6DA", "#FFD9E3"];

/** Flower pairings that "say" something together — shown as hints in the builder. */
export const COMBOS: { name: string; kinds: FlowerKind[]; says: string }[] = [
  { name: "สารภาพรัก", kinds: ["rose", "babysbreath"], says: "รักเธอตลอดไป" },
  { name: "ขอบคุณนะ", kinds: ["lisianthus", "daisy"], says: "ซาบซึ้งในทุกอย่างที่ทำให้" },
  { name: "สู้ ๆ นะ", kinds: ["sunflower", "eucalyptus"], says: "ส่งพลังบวกให้เต็มที่" },
  { name: "ขอโทษนะ", kinds: ["tulip", "lavender"], says: "อยากให้เราดีกันเหมือนเดิม" },
  { name: "ยินดีด้วย", kinds: ["peony", "hydrangea"], says: "ขอให้มีความสุขมาก ๆ" },
  { name: "คิดถึงแม่", kinds: ["carnation", "fern"], says: "รักแม่ที่สุด" },
  { name: "วันแม่", kinds: ["jasmine", "orchid"], says: "รักแม่เสมอมา" },
  { name: "รับปริญญา", kinds: ["sunflower", "gradcap"], says: "เก่งที่สุดเลย" },
  { name: "ปีใหม่", kinds: ["ranunculus", "berry", "star"], says: "ขอให้ปีนี้เป็นปีที่ดี" },
  { name: "หายไว ๆ", kinds: ["anemone", "cotton", "bear"], says: "กอดให้หายป่วย" },
];

let idCounter = 0;
export const newId = () => `${Date.now().toString(36)}${(idCounter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

// The first few slots establish the outline even with a small bouquet.
const OUTLINE_SLOTS: Partial<Record<WrapStyle, readonly (readonly [number, number])[]>> = {
  heart: [[0, 0.17], [-0.48, 0.56], [0.48, 0.56], [0, -0.82], [-0.77, 0.25], [0.77, 0.25],
    [-0.5, -0.23], [0.5, -0.23], [0, -0.37], [-0.29, 0.36], [0.29, 0.36], [-0.27, -0.52], [0.27, -0.52]],
  crescent: [[-0.36, -0.43], [-0.59, 0.72], [0.84, -0.17], [-0.71, 0.38], [0.36, -0.55], [-0.74, 0.02],
    [-0.05, -0.59], [-0.61, -0.23], [0.65, -0.4], [-0.52, 0.47], [-0.46, 0.11], [0.18, -0.39], [-0.28, -0.22]],
  cascade: [[0, 0.55], [-0.64, 0.49], [0.64, 0.53], [0.06, -0.95], [-0.22, -0.45], [0.23, -0.13],
    [-0.36, 0.13], [0.38, 0.26], [0.05, -0.61], [0.27, 0.71], [-0.34, 0.73], [-0.07, -0.16], [0.01, 0.10]],
};

// Decorations stand among the back and upper flowers, where they show without hiding a face. [angle, r]
const PICK_SLOTS: Record<"dome" | "front", readonly (readonly [number, number])[]> = {
  dome: [[4.71, 0.3], [3.4, 0.62], [6.02, 0.62], [5.35, 0.86], [4.07, 0.86], [0.3, 0.98], [2.84, 0.98], [1.57, 0.3]],
  front: [[1.57, 0.62], [2.5, 0.86], [0.64, 0.86], [2.02, 0.95], [1.12, 0.95], [3.14, 0.74], [0, 0.74], [1.57, 0.12]],
};
const DOMES: readonly WrapStyle[] = ["cone", "round", "bag"];
export function pickSlot(stem: Stem, index: number, style: WrapStyle): Stem {
  const slots = PICK_SLOTS[DOMES.includes(style) ? "dome" : "front"];
  const [theta, r] = slots[index % slots.length];
  return { ...stem, theta: theta + 0.3 * Math.floor(index / slots.length), r, lift: index % 2 ? 0.02 : 0.08 };
}

/** Rebuild the outline while keeping the flowers, colors and scales already chosen. */
export function autoArrange(all: Stem[], style: WrapStyle): Stem[] {
  const stems = all.filter((s) => !isPick(s)), picks = all.filter(isPick);
  return [...arrangeFlowers(stems, style), ...picks.map((s, i) => pickSlot(s, i, style))];
}

function arrangeFlowers(stems: Stem[], style: WrapStyle): Stem[] {
  if (OUTLINE_SLOTS[style]) return stems.map((stem, index) => slotFor(stem, index, stems.length, style));

  const blooms = stems.filter((s) => !FLOWER_BY_KIND[s.kind]?.green);
  const greens = stems.filter((s) => FLOWER_BY_KIND[s.kind]?.green);
  const n = Math.max(blooms.length, 1);
  const out = blooms.map((s, i) => slotFor(s, i, n, style));
  greens.forEach((s, i) => {
    out.push({ ...s, theta: (i / Math.max(greens.length, 1)) * Math.PI * 2 + 0.3, r: 0.95, lift: -0.05 });
  });
  return out;
}

/** Give a newly added stem a free-ish slot without moving the ones the user already placed. */
export function slotFor(stem: Stem, index: number, capacity: number, style: WrapStyle): Stem {
  const slots = OUTLINE_SLOTS[style];
  if (slots) {
    const [x, y] = slots[index % slots.length];
    const layer = Math.floor(index / slots.length);
    return { ...stem, theta: Math.atan2(y, x) + 0.22 * layer, r: Math.hypot(x, y) / (1 + 0.25 * layer), lift: layer ? 0.03 : 0 };
  }
  if (FLOWER_BY_KIND[stem.kind]?.green) return { ...stem, theta: index * 2.1 + 0.3, r: 0.95, lift: -0.05 };
  return { ...stem, theta: index * GOLDEN, r: capacity <= 1 ? 0 : Math.sqrt((index + 0.5) / capacity) * 0.85, lift: 0 };
}

export function makeStem(kind: FlowerKind, color?: string, by?: string): Stem {
  const def = FLOWER_BY_KIND[kind];
  return {
    id: newId(),
    kind,
    color: color ?? def.colors[0],
    theta: Math.random() * Math.PI * 2,
    r: Math.random() * 0.8,
    lift: 0,
    scale: 0.92 + Math.random() * 0.16,
    by,
  };
}

export function randomBouquet(size: BouquetSize, style: WrapStyle): Stem[] {
  const blooms = FLOWERS.filter((f) => f.group === "main" || f.group === "filler");
  const main = blooms[Math.floor(Math.random() * blooms.length)];
  const accent = blooms[Math.floor(Math.random() * blooms.length)];
  const greens = FLOWERS.filter((f) => f.green);
  const count = SIZE_LIMIT[size];
  const stems: Stem[] = [];
  for (let i = 0; i < count; i++) {
    let def: FlowerDef;
    if (i < count * 0.5) def = main;
    else if (i < count * 0.75) def = accent;
    else if (i < count * 0.88) def = FLOWER_BY_KIND.babysbreath;
    else def = greens[Math.floor(Math.random() * greens.length)];
    stems.push(makeStem(def.kind, def.colors[Math.floor(Math.random() * def.colors.length)]));
  }
  return autoArrange(stems, style);
}

const SAMPLE_FLOWERS = [
  ["peony", "#F28DB2"], ["daisy", "#FFFFFF"], ["tulip", "#C3A3F7"], ["cosmos", "#E07BD8"],
  ["cosmos", "#FF8FB8"], ["daisy", "#FFF3B0"], ["tulip", "#FF9AB0"], ["peony", "#FFB7C9"],
  ["cosmos", "#E07BD8"], ["babysbreath", "#FFFFFF"], ["eucalyptus", "#9CC9B4"], ["daisy", "#FFE7F0"],
  ["peony", "#FDA5AB"], ["cosmos", "#FFF3DB"], ["daisy", "#FFFAEE"],
] as const;

export function bouquetSample(size: BouquetSize, style: WrapStyle): Stem[] {
  return autoArrange(SAMPLE_FLOWERS.slice(0, SIZE_LIMIT[size]).map(([kind, color], index) => ({
    id: `sample-${index}`, kind, color, theta: 0, r: 0, lift: 0, scale: 1,
  })), style);
}

export function emptyBouquet(): BouquetPayload {
  return {
    v: 1,
    wrap: { style: "cone", paper: PAPER_COLORS[0], pattern: "dots", ribbon: RIBBON_COLORS[0], size: "m" },
    background: BG_COLORS[0],
    stems: [],
    card: { to: "", from: "", text: "" },
    floating: "",
    media: { photos: [], voice: null, music: null },
  };
}

const isHex = (c: unknown): c is string => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
const number = (n: unknown, fallback: number) => (typeof n === "number" && Number.isFinite(n) ? n : fallback);
const known = <T extends object>(table: T, key: unknown): key is keyof T => typeof key === "string" && Object.hasOwn(table, key);

/** Gifts and drafts from any version. Whatever is missing or unknown falls back to how a bouquet looked before it existed. */
export function normalizeBouquet(raw: Partial<BouquetPayload> | null | undefined): BouquetPayload {
  const base = emptyBouquet(), w: Partial<BouquetPayload["wrap"]> = raw?.wrap ?? {};
  return {
    v: 1,
    floating: typeof raw?.floating === "string" ? raw.floating : "",
    ...(isScene(raw?.scene) && { scene: raw.scene }),
    wrap: {
      style: known(BOUQUET_SHAPES, w.style) ? w.style : base.wrap.style,
      paper: isHex(w.paper) ? w.paper : base.wrap.paper,
      pattern: known(PAPER_PATTERNS, w.pattern) ? w.pattern : "plain",
      ribbon: isHex(w.ribbon) ? w.ribbon : base.wrap.ribbon,
      size: known(SIZE_LIMIT, w.size) ? w.size : base.wrap.size,
      ...(isHex(w.inner) && { inner: w.inner }),
      ...(known(RIBBON_STYLES, w.bow) && { bow: w.bow }),
    },
    background: isHex(raw?.background) ? raw.background : base.background,
    stems: (Array.isArray(raw?.stems) ? raw.stems : []).filter((s) => known(FLOWER_BY_KIND, s?.kind)).map((s) => ({
      ...s, color: isHex(s.color) ? s.color : FLOWER_BY_KIND[s.kind].colors[0],
      theta: number(s.theta, 0), r: number(s.r, 0.5), lift: number(s.lift, 0), scale: number(s.scale, 1),
    })),
    card: { ...base.card, ...raw?.card },
    media: { ...base.media, ...raw?.media, photos: ownPhotos(raw?.media?.photos, 3), voice: ownMedia(raw?.media?.voice) },
  };
}

/** Red and pink roses in a heart, for 14 February. Every colour is one the editor offers. */
const VALENTINE_FLOWERS = [
  ["rose", "#B3173A"], ["rose", "#E5566F"], ["rose", "#E5566F"], ["rose", "#B3173A"], ["rose", "#F48FB1"],
  ["rose", "#F48FB1"], ["peony", "#FFB7C9"], ["peony", "#FFB7C9"], ["rose", "#E5566F"], ["rose", "#FFD1DC"],
  ["rose", "#FFD1DC"], ["babysbreath", "#FFFFFF"], ["babysbreath", "#FFFFFF"], ["rose", "#F48FB1"], ["babysbreath", "#FFE3EE"],
  ["heart", "#F2557E"],
] as const;
const VALENTINE_ID = "valentine-";

/** The Valentine flowers and wrapping around whatever the sender already wrote, recorded or added. */
export const withValentine = (p: BouquetPayload): BouquetPayload => ({
  ...p,
  wrap: { ...p.wrap, style: "heart", paper: "#F7B2C4", pattern: "hearts", ribbon: "#E04360", size: "m" },
  background: "#FFEFF4",
  stems: autoArrange(VALENTINE_FLOWERS.map(([kind, color], i) => ({ id: VALENTINE_ID + i, kind, color, theta: 0, r: 0, lift: 0, scale: 1 })), "heart"),
});

export const valentineBouquet: StartDesign<BouquetPayload> = {
  make: () => withValentine(emptyBouquet()),
  is: (p) => p.stems.some((s) => s.id.startsWith(VALENTINE_ID)),
  untouched: (p) => JSON.stringify(normalizeBouquet(p)) === JSON.stringify(normalizeBouquet(emptyBouquet())),
};
