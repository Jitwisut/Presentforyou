// Photobooth strip document: one JSON doc drives the editor preview, every export, and the 3D booth texture.

export type ShapeId = "rect" | "round" | "oval" | "heart" | "arch";
export type FilterId = "none" | "mono" | "warm" | "faded" | "rosy" | "cool" | "vintage" | "dreamy";
export type PatternId = "none" | "dots" | "grid" | "stripes" | "gingham" | "hearts" | "confetti" | "stars";
export type EdgeId = "plain" | "rounded" | "scallop" | "zigzag" | "torn" | "stamp";
export type LayoutId = "strip4" | "strip3" | "grid4" | "polaroids" | "film" | "ticket" | "heart" | "postcard";
export type BoothId = "candy" | "retro" | "garden" | "cloud" | "arcade";

export interface SlotDef { x: number; y: number; w: number; h: number; rot?: number; shape?: ShapeId; frame?: "polaroid" | "tape" | "none" }
export interface LayoutDef {
  id: LayoutId; th: string; W: number; H: number; slots: SlotDef[];
  /** where the caption sits */
  caption: { x: number; y: number; w: number; size: number };
  film?: boolean;
}

export interface SlotState { photo: string | null; zoom: number; panX: number; panY: number; by?: string }

export type ItemKind = "sticker" | "stamp" | "text";
export interface StripItem {
  id: string; kind: ItemKind;
  /** sticker key, stamp key, or the text itself */
  key: string;
  x: number; y: number; rot: number; scale: number;
  color?: string; font?: FontId;
}

export type FontId = "mali" | "itim" | "sriracha" | "chonburi" | "plex" | "caveat" | "pacifico" | "mono";

export interface StripDoc {
  v: 1;
  booth: BoothId;
  layout: LayoutId;
  slots: SlotState[];
  filter: FilterId;
  paper: { color: string; pattern: PatternId; patternColor: string; edge: EdgeId };
  items: StripItem[];
  caption: { text: string; font: FontId; color: string; date: boolean };
  card: { to: string; from: string; text: string };
  media: { voice: string | null; music: string | null };
}

/* ------------------------------------------------------------------ layouts (canvas px at scale 1) */
const strip = (n: number): SlotDef[] => {
  const W = 600, pad = 40, gap = 28, top = 40;
  const h = 400;
  return Array.from({ length: n }, (_, i) => ({ x: pad, y: top + i * (h + gap), w: W - pad * 2, h }));
};

export const LAYOUTS: LayoutDef[] = [
  { id: "strip4", th: "แถบ 4 รูป", W: 600, H: 1900, slots: strip(4), caption: { x: 300, y: 1800, w: 520, size: 46 } },
  { id: "strip3", th: "แถบ 3 รูป", W: 600, H: 1480, slots: strip(3), caption: { x: 300, y: 1380, w: 520, size: 46 } },
  {
    id: "grid4", th: "ตาราง 4 ช่อง", W: 1080, H: 1350,
    slots: [
      { x: 50, y: 50, w: 475, h: 520, shape: "round" }, { x: 555, y: 50, w: 475, h: 520, shape: "round" },
      { x: 50, y: 600, w: 475, h: 520, shape: "round" }, { x: 555, y: 600, w: 475, h: 520, shape: "round" },
    ],
    caption: { x: 540, y: 1240, w: 960, size: 60 },
  },
  {
    id: "polaroids", th: "โพลารอยด์", W: 1080, H: 1920,
    slots: [
      { x: 120, y: 260, w: 560, h: 560, rot: -6, frame: "polaroid" },
      { x: 420, y: 760, w: 560, h: 560, rot: 5, frame: "polaroid" },
      { x: 160, y: 1260, w: 520, h: 520, rot: -3, frame: "tape" },
    ],
    caption: { x: 540, y: 160, w: 960, size: 72 },
  },
  {
    id: "film", th: "ฟิล์ม", W: 640, H: 1900, film: true,
    slots: [0, 1, 2, 3].map((i) => ({ x: 90, y: 60 + i * 440, w: 460, h: 400 })),
    caption: { x: 320, y: 1840, w: 560, size: 34 },
  },
  {
    id: "ticket", th: "ตั๋ว", W: 1600, H: 760,
    slots: [{ x: 60, y: 60, w: 560, h: 560, shape: "round" }, { x: 650, y: 60, w: 560, h: 560, shape: "round" }],
    caption: { x: 1400, y: 380, w: 300, size: 54 },
  },
  {
    id: "heart", th: "หัวใจ", W: 1080, H: 1350,
    slots: [
      { x: 190, y: 90, w: 700, h: 640, shape: "heart" },
      { x: 90, y: 790, w: 420, h: 380, shape: "oval", rot: -4 },
      { x: 570, y: 790, w: 420, h: 380, shape: "oval", rot: 4 },
    ],
    caption: { x: 540, y: 1270, w: 960, size: 58 },
  },
  {
    id: "postcard", th: "โปสการ์ด", W: 1500, H: 1050,
    slots: [
      { x: 50, y: 50, w: 900, h: 950, shape: "arch" },
      { x: 990, y: 50, w: 460, h: 460, shape: "round" },
      { x: 990, y: 540, w: 460, h: 330, shape: "round" },
    ],
    caption: { x: 1220, y: 960, w: 460, size: 50 },
  },
];
export const LAYOUT_BY_ID = Object.fromEntries(LAYOUTS.map((l) => [l.id, l])) as Record<LayoutId, LayoutDef>;

/* ------------------------------------------------------------------ booths (our own themes) */
export interface BoothDef {
  id: BoothId; th: string; tagline: string;
  body: string; trim: string; curtain: string; sign: string; accent: string;
  defaults: { layout: LayoutId; filter: FilterId; paper: StripDoc["paper"]; caption: Partial<StripDoc["caption"]> };
}
export const BOOTHS: BoothDef[] = [
  {
    id: "candy", th: "ตู้ลูกกวาด", tagline: "ชมพูมิ้นต์ หวานฉ่ำ", body: "#FFB7C9", trim: "#FFFFFF", curtain: "#7FC8A9", sign: "#FFF2C6", accent: "#F48FB1",
    defaults: { layout: "strip4", filter: "rosy", paper: { color: "#FFE3EA", pattern: "dots", patternColor: "#FFFFFF", edge: "scallop" }, caption: { font: "mali", color: "#E5566F" } },
  },
  {
    id: "retro", th: "ตู้ยุค 70", tagline: "ส้มอิฐ ฟิล์มอุ่น", body: "#E9895B", trim: "#5B3A29", curtain: "#C2452D", sign: "#FFE0B0", accent: "#FFC93C",
    defaults: { layout: "film", filter: "warm", paper: { color: "#2E2320", pattern: "none", patternColor: "#FFC93C", edge: "plain" }, caption: { font: "mono", color: "#FF9A3C", date: true } },
  },
  {
    id: "garden", th: "ตู้สวนดอกไม้", tagline: "เขียวเสจ ดอกไม้เลื้อย", body: "#9CC9B4", trim: "#FFF9F4", curtain: "#F7B6D2", sign: "#FFFFFF", accent: "#7FC8A9",
    defaults: { layout: "postcard", filter: "faded", paper: { color: "#F3F7EE", pattern: "gingham", patternColor: "#BDEBD8", edge: "torn" }, caption: { font: "caveat", color: "#3B6B50" } },
  },
  {
    id: "cloud", th: "ตู้ก้อนเมฆ", tagline: "ฟ้าพาสเทล ฝันหวาน", body: "#A9C5FF", trim: "#FFFFFF", curtain: "#E7DEFF", sign: "#FFFFFF", accent: "#9F86E8",
    defaults: { layout: "polaroids", filter: "dreamy", paper: { color: "#DCEBFF", pattern: "stars", patternColor: "#FFFFFF", edge: "rounded" }, caption: { font: "pacifico", color: "#6A5ACD" } },
  },
  {
    id: "arcade", th: "ตู้เกมกระต่าย", tagline: "ม่วงนีออน พิกเซล", body: "#3B2F6B", trim: "#FF6FB5", curtain: "#9F86E8", sign: "#1E1A33", accent: "#5CE1E6",
    defaults: { layout: "grid4", filter: "cool", paper: { color: "#2A2350", pattern: "grid", patternColor: "#4B3F86", edge: "stamp" }, caption: { font: "mono", color: "#5CE1E6" } },
  },
];
export const BOOTH_BY_ID = Object.fromEntries(BOOTHS.map((b) => [b.id, b])) as Record<BoothId, BoothDef>;

/* ------------------------------------------------------------------ catalogs */
export const FILTERS: { id: FilterId; th: string }[] = [
  { id: "none", th: "ไม่ใส่" }, { id: "mono", th: "ขาวดำ" }, { id: "warm", th: "ฟิล์มอุ่น" }, { id: "faded", th: "ซีดจาง" },
  { id: "rosy", th: "ชมพูริโซ่" }, { id: "cool", th: "โทนเย็น" }, { id: "vintage", th: "วินเทจ" }, { id: "dreamy", th: "ฝันหวาน" },
];
export const PATTERNS: { id: PatternId; th: string }[] = [
  { id: "none", th: "เรียบ" }, { id: "dots", th: "จุด" }, { id: "grid", th: "ตาราง" }, { id: "stripes", th: "ทาง" },
  { id: "gingham", th: "กิงแฮม" }, { id: "hearts", th: "หัวใจ" }, { id: "confetti", th: "คอนเฟตติ" }, { id: "stars", th: "ดาว" },
];
export const EDGES: { id: EdgeId; th: string }[] = [
  { id: "plain", th: "เรียบ" }, { id: "rounded", th: "มุมมน" }, { id: "scallop", th: "หยักลอน" },
  { id: "zigzag", th: "ฟันปลา" }, { id: "torn", th: "ฉีก" }, { id: "stamp", th: "แสตมป์" },
];
export const PAPER_COLORS = ["#FFFFFF", "#FFF6EC", "#FFE3EA", "#E7DEFF", "#DDF3E8", "#DCEBFF", "#FFF2C6", "#2E2320", "#2A2350"];
export const INK_COLORS = ["#E5566F", "#F48FB1", "#9F86E8", "#6FA8F5", "#7FC8A9", "#FFB13B", "#FF9A3C", "#3B2F4A", "#FFFFFF", "#5CE1E6"];

export const FONTS: { id: FontId; label: string; cssVar: string; fallback: string; weight: number }[] = [
  { id: "mali", label: "มะลิ", cssVar: "--font-display", fallback: "sans-serif", weight: 700 },
  { id: "itim", label: "อิ่ม", cssVar: "--font-itim", fallback: "sans-serif", weight: 400 },
  { id: "sriracha", label: "ศรีราชา", cssVar: "--font-sriracha", fallback: "cursive", weight: 400 },
  { id: "chonburi", label: "ชลบุรี", cssVar: "--font-chonburi", fallback: "serif", weight: 400 },
  { id: "plex", label: "เรียบหรู", cssVar: "--font-body", fallback: "sans-serif", weight: 600 },
  { id: "caveat", label: "Caveat", cssVar: "--font-caveat", fallback: "cursive", weight: 700 },
  { id: "pacifico", label: "Pacifico", cssVar: "--font-pacifico", fallback: "cursive", weight: 400 },
  { id: "mono", label: "Date '26", cssVar: "--font-mono", fallback: "monospace", weight: 400 },
];

export const STAMP_WORDS = ["รักนะ", "คิดถึง", "ขอบคุณ", "HBD!", "เก่งมาก", "สู้ๆ นะ", "BFF", "xoxo"];
export const STAMP_SHAPES = ["s:heart", "s:star", "s:flower", "s:sparkle", "s:smile", "s:paw"];

/* ------------------------------------------------------------------ factory helpers */
let seq = 0;
export const itemId = () => `i${Date.now().toString(36)}${(seq++).toString(36)}`;

export function emptySlots(layout: LayoutId, keep: SlotState[] = []): SlotState[] {
  return LAYOUT_BY_ID[layout].slots.map((_, i) => keep[i] ?? { photo: null, zoom: 1, panX: 0, panY: 0 });
}

export function newStrip(booth: BoothId): StripDoc {
  const b = BOOTH_BY_ID[booth];
  return {
    v: 1,
    booth,
    layout: b.defaults.layout,
    slots: emptySlots(b.defaults.layout),
    filter: b.defaults.filter,
    paper: { ...b.defaults.paper },
    items: [],
    caption: { text: "", font: "mali", color: "#3B2F4A", date: false, ...b.defaults.caption },
    card: { to: "", from: "", text: "" },
    media: { voice: null, music: null },
  };
}

/** Switching booth keeps photos, stickers, caption text and message — only the look changes. */
export function applyBooth(doc: StripDoc, booth: BoothId): StripDoc {
  const fresh = newStrip(booth);
  const photos = doc.slots.filter((s) => s.photo);
  return {
    ...fresh,
    slots: fresh.slots.map((s, i) => photos[i] ?? s),
    items: doc.items,
    caption: { ...fresh.caption, text: doc.caption.text },
    card: doc.card,
    media: doc.media,
  };
}

/** Friends' shots (group co-shoot) fill the slots they claimed. */
export function mergeShots(doc: StripDoc, shots: { name: string; flower: Record<string, unknown> }[]): StripDoc {
  if (!shots?.length) return doc;
  const slots = doc.slots.map((s) => ({ ...s }));
  for (const c of shots) {
    const i = Number(c.flower?.slot);
    const photo = c.flower?.photo;
    if (Number.isInteger(i) && slots[i] && !slots[i].photo && typeof photo === "string") {
      slots[i] = { photo, zoom: 1, panX: 0, panY: 0, by: c.name };
    }
  }
  return { ...doc, slots };
}

/** Switching layout keeps photos in order (extra photos beyond the new slot count are dropped). */
export function applyLayout(doc: StripDoc, layout: LayoutId): StripDoc {
  const photos = doc.slots.filter((s) => s.photo);
  return { ...doc, layout, slots: emptySlots(layout, photos) };
}
