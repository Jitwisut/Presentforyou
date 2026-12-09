// Bouquet data model + flower catalog. The payload stored in `gifts.payload` for type = 'bouquet'.

export type FlowerKind =
  | "rose" | "tulip" | "daisy" | "sunflower" | "carnation" | "lavender"
  | "hydrangea" | "babysbreath" | "lily" | "peony" | "cosmos" | "lisianthus"
  | "eucalyptus" | "fern";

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

export interface BouquetPayload {
  v: 1;
  wrap: { style: WrapStyle; paper: string; pattern: "plain" | "dots" | "stripes"; ribbon: string; size: BouquetSize };
  background: string;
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
}

export const FLOWERS: FlowerDef[] = [
  { kind: "rose", th: "กุหลาบ", en: "Rose", meaning: "ความรักและความใส่ใจ", colors: ["#F48FB1", "#E5566F", "#FFD1DC", "#FFF4E8", "#FFCB8E", "#C9A7F5"] },
  { kind: "tulip", th: "ทิวลิป", en: "Tulip", meaning: "รักที่สมบูรณ์แบบ", colors: ["#FF9AB0", "#FFD36E", "#F6F0FF", "#C3A3F7", "#FF8A65"] },
  { kind: "peony", th: "โบตั๋น", en: "Peony", meaning: "โชคดีและความสุข", colors: ["#FFB7C9", "#FFE3EA", "#F28DB2", "#FFF1E6"] },
  { kind: "daisy", th: "เดซี่", en: "Daisy", meaning: "ความบริสุทธิ์และการเริ่มต้นใหม่", colors: ["#FFFFFF", "#FFE7F0", "#FFF3B0"] },
  { kind: "sunflower", th: "ทานตะวัน", en: "Sunflower", meaning: "ความภักดีและพลังบวก", colors: ["#FFC93C", "#FFB13B"] },
  { kind: "carnation", th: "คาร์เนชั่น", en: "Carnation", meaning: "ความรักของแม่ ความผูกพัน", colors: ["#FF9EB5", "#FFFFFF", "#E5566F", "#FFC2A8"] },
  { kind: "lisianthus", th: "ลิเซียนทัส", en: "Lisianthus", meaning: "ความซาบซึ้งใจ", colors: ["#B9A3F0", "#FFFFFF", "#F7B6D2"] },
  { kind: "cosmos", th: "คอสมอส", en: "Cosmos", meaning: "ความสงบและความรักที่เรียบง่าย", colors: ["#FF8FB8", "#FFFFFF", "#E07BD8"] },
  { kind: "lily", th: "ลิลลี่", en: "Lily", meaning: "ความบริสุทธิ์และความภาคภูมิใจ", colors: ["#FFFFFF", "#FFC4D6", "#FFD08A"] },
  { kind: "hydrangea", th: "ไฮเดรนเยีย", en: "Hydrangea", meaning: "ความจริงใจจากหัวใจ", colors: ["#A9C5FF", "#C9B5F5", "#FFC1DA", "#BDEBD8"] },
  { kind: "lavender", th: "ลาเวนเดอร์", en: "Lavender", meaning: "ความสงบและความภักดี", colors: ["#A98BE8", "#C7B3F5"] },
  { kind: "babysbreath", th: "ยิปซี", en: "Baby's breath", meaning: "รักนิรันดร์", colors: ["#FFFFFF", "#FFE3EE"] },
  { kind: "eucalyptus", th: "ยูคาลิปตัส", en: "Eucalyptus", meaning: "การปกป้องและเยียวยา", colors: ["#9CC9B4"], green: true },
  { kind: "fern", th: "เฟิร์น", en: "Fern", meaning: "ความจริงใจ", colors: ["#7DBE8B"], green: true },
];

export const FLOWER_BY_KIND = Object.fromEntries(FLOWERS.map((f) => [f.kind, f])) as Record<FlowerKind, FlowerDef>;

export const SIZE_LIMIT: Record<BouquetSize, number> = { s: 9, m: 15, l: 24 };
export const SIZE_LABEL: Record<BouquetSize, string> = { s: "เล็ก", m: "กลาง", l: "ใหญ่" };

export const PAPER_COLORS = ["#FFE3EA", "#E7DEFF", "#DDF3E8", "#FFF2C6", "#DCEBFF", "#F3E6D6", "#FFFFFF"];
export const RIBBON_COLORS = ["#F48FB1", "#9F86E8", "#7FC8A9", "#FFB86B", "#6FA8F5", "#3B2F4A"];
export const BG_COLORS = ["#FFF6F0", "#F2EEFF", "#EAF8F1", "#FFF8DD", "#EAF3FF", "#FFEFF4"];

/** Flower pairings that "say" something together — shown as hints in the builder. */
export const COMBOS: { name: string; kinds: FlowerKind[]; says: string }[] = [
  { name: "สารภาพรัก", kinds: ["rose", "babysbreath"], says: "รักเธอตลอดไป" },
  { name: "ขอบคุณนะ", kinds: ["lisianthus", "daisy"], says: "ซาบซึ้งในทุกอย่างที่ทำให้" },
  { name: "สู้ ๆ นะ", kinds: ["sunflower", "eucalyptus"], says: "ส่งพลังบวกให้เต็มที่" },
  { name: "ขอโทษนะ", kinds: ["tulip", "lavender"], says: "อยากให้เราดีกันเหมือนเดิม" },
  { name: "ยินดีด้วย", kinds: ["peony", "hydrangea"], says: "ขอให้มีความสุขมาก ๆ" },
  { name: "คิดถึงแม่", kinds: ["carnation", "fern"], says: "รักแม่ที่สุด" },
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

/** Rebuild the outline while keeping the flowers, colors and scales already chosen. */
export function autoArrange(stems: Stem[], style: WrapStyle): Stem[] {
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
  const blooms = FLOWERS.filter((f) => !f.green);
  const main = blooms[Math.floor(Math.random() * blooms.length)];
  const accent = blooms[Math.floor(Math.random() * blooms.length)];
  const count = SIZE_LIMIT[size];
  const stems: Stem[] = [];
  for (let i = 0; i < count; i++) {
    let def: FlowerDef;
    if (i < count * 0.5) def = main;
    else if (i < count * 0.75) def = accent;
    else if (i < count * 0.88) def = FLOWER_BY_KIND.babysbreath;
    else def = FLOWER_BY_KIND[Math.random() > 0.5 ? "eucalyptus" : "fern"];
    stems.push(makeStem(def.kind, def.colors[Math.floor(Math.random() * def.colors.length)]));
  }
  return autoArrange(stems, style);
}

const SAMPLE_FLOWERS = [
  ["peony", "#F28DB2"], ["daisy", "#FFFFFF"], ["tulip", "#C3A3F7"], ["cosmos", "#E07BD8"],
  ["cosmos", "#FF8FB8"], ["daisy", "#FFF3B0"], ["tulip", "#FF9AB0"], ["peony", "#FFB7C9"],
  ["cosmos", "#E07BD8"], ["babysbreath", "#FFFFFF"], ["eucalyptus", "#9CC9B4"], ["daisy", "#FFE7F0"],
] as const;

export function bouquetSample(size: BouquetSize, style: WrapStyle): Stem[] {
  return autoArrange(SAMPLE_FLOWERS.slice(0, SIZE_LIMIT[size]).map(([kind, color], index) => ({
    id: `sample-${index}`, kind, color, theta: 0, r: 0, lift: 0, scale: 0.9,
  })), style);
}

/** Accepts youtube.com/watch?v=, youtu.be/, /shorts/, /embed/ or a bare 11-char id. */
export function youtubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/|music\.youtube\.com\/watch\?v=)([\w-]{11})/);
  return m ? m[1] : null;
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
