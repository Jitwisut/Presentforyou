import { ownMedia } from "./ownMedia";
import type { SceneKey } from "./skies";

// Photobooth strip document: one JSON doc drives the editor preview, every export, and the 3D booth texture.

export type ShapeId = "rect" | "round" | "oval" | "heart" | "arch"
  | "star" | "flower" | "cloud" | "hex" | "badge" | "squircle" | "cat" | "slantL" | "slantR";
export type FilterId = "none" | "mono" | "warm" | "faded" | "rosy" | "cool" | "vintage" | "dreamy"
  | "honey" | "mint" | "sunset" | "neon" | "night" | "candy" | "chrome" | "comic" | "pixel" | "sketch";
export type PatternId = "none" | "dots" | "grid" | "stripes" | "gingham" | "hearts" | "confetti" | "stars"
  | "checker" | "waves" | "scales" | "diamonds" | "blossoms" | "leaves" | "clouds" | "bows" | "paws" | "cherries" | "sparkles" | "berries" | "fish" | "notes" | "moons" | "patchwork";
export type EdgeId = "plain" | "rounded" | "scallop" | "zigzag" | "torn" | "stamp" | "wave" | "cloud" | "notch" | "ticket" | "lace" | "tag";
export type LayoutId = "strip4" | "strip3" | "grid4" | "polaroids" | "film" | "ticket" | "heart" | "postcard"
  | "solo" | "duo" | "cover" | "grid6" | "arches" | "cinema" | "diary" | "orbit"
  | "strip2" | "wide3" | "grid9" | "mag" | "bloom" | "clouds" | "stars" | "comic" | "cats" | "badges" | "scrap" | "window" | "honey" | "locket" | "stamps";
export type BoothId = "candy" | "retro" | "garden" | "cloud" | "arcade" | "instant" | "cafe" | "cat" | "rocket" | "castle"
  | "berry" | "frog" | "circus" | "aqua" | "fair" | "snow";
/** A frame around every photo, on top of whatever the layout already has. */
export type FrameId = "white" | "gold" | "double" | "stitch" | "neon" | "pearls" | "lace" | "candy" | "rainbow" | "corners" | "hearts";
/** Things growing in from the corners of the paper. */
export type TrimId = "flowers" | "hearts" | "bows" | "stars" | "lights" | "flags" | "ivy" | "clouds" | "sea" | "snow" | "fruit" | "party";
/** Light falling on the photos. */
export type LightId = "sun" | "pink" | "prism" | "window" | "bokeh" | "hearts" | "twinkle" | "snow" | "dust" | "corner";

export interface SlotDef { x: number; y: number; w: number; h: number; rot?: number; shape?: ShapeId; frame?: "polaroid" | "tape" | "none" | "clip" | "pin" | "stamp" }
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
  paper: {
    color: string; pattern: PatternId; patternColor: string; edge: EdgeId;
    /** the paper fades into this colour towards the bottom */
    fade?: string;
  };
  // Strips made before these existed have none of them and look the way they always did.
  frame?: { id: FrameId; color: string };
  trim?: TrimId;
  light?: LightId;
  /** what is around the booth when the gift opens */
  scene?: SceneKey;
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
  {
    id: "solo", th: "ภาพเดี่ยว", W: 1080, H: 1350,
    slots: [{ x: 60, y: 60, w: 960, h: 1020 }],
    caption: { x: 540, y: 1200, w: 930, size: 72 },
  },
  {
    id: "duo", th: "คู่บนล่าง", W: 800, H: 1440,
    slots: [50, 675].map(y => ({ x: 50, y, w: 700, h: 590, shape: "round" })),
    caption: { x: 400, y: 1345, w: 700, size: 52 },
  },
  {
    id: "cover", th: "ปกอัลบั้ม", W: 1080, H: 1350,
    slots: [
      { x: 50, y: 50, w: 980, h: 780 },
      ...[50, 385, 720].map(x => ({ x, y: 855, w: 310, h: 310 })),
    ],
    caption: { x: 540, y: 1250, w: 980, size: 58 },
  },
  {
    id: "grid6", th: "มินิ 6 ช่อง", W: 1080, H: 1620,
    slots: Array.from({ length: 6 }, (_, i) => ({
      x: 50 + (i % 2) * 505, y: 50 + Math.floor(i / 2) * 475, w: 475, h: 445, shape: "round",
    })),
    caption: { x: 540, y: 1520, w: 980, size: 56 },
  },
  {
    id: "arches", th: "ซุ้มคู่", W: 1500, H: 1050,
    slots: [60, 770].map(x => ({ x, y: 55, w: 670, h: 810, shape: "arch" })),
    caption: { x: 750, y: 950, w: 1380, size: 56 },
  },
  {
    id: "cinema", th: "ซีนหนัง", W: 1080, H: 1920,
    slots: [48, 633, 1218].map(y => ({ x: 48, y, w: 984, h: 554 })),
    caption: { x: 540, y: 1838, w: 980, size: 48 },
  },
  {
    id: "diary", th: "ไดอารี่", W: 1080, H: 1620,
    slots: [
      { x: 65, y: 80, w: 450, h: 420, rot: -4, frame: "tape" },
      { x: 565, y: 80, w: 450, h: 420, rot: 4, frame: "tape" },
      { x: 55, y: 550, w: 970, h: 420, shape: "round" },
      { x: 65, y: 1030, w: 450, h: 420, rot: 3, frame: "tape" },
      { x: 565, y: 1030, w: 450, h: 420, rot: -3, frame: "tape" },
    ],
    caption: { x: 540, y: 1535, w: 960, size: 50 },
  },
  {
    id: "orbit", th: "วงโคจร", W: 1080, H: 1350,
    slots: [
      { x: 60, y: 50, w: 660, h: 660, shape: "oval" },
      { x: 630, y: 560, w: 400, h: 400, shape: "oval" },
      { x: 150, y: 750, w: 420, h: 420, shape: "oval" },
    ],
    caption: { x: 540, y: 1250, w: 950, size: 54 },
  },
  // The bottom 50 px in the middle stay empty on every layout: our mark is printed there.
  { id: "strip2", th: "แถบ 2 รูป", W: 600, H: 1060, slots: strip(2).map((s) => ({ ...s, shape: "round" as const })), caption: { x: 300, y: 950, w: 520, size: 46 } },
  {
    id: "wide3", th: "แถบนอน 3 รูป", W: 1700, H: 780,
    slots: [50, 590, 1130].map((x) => ({ x, y: 50, w: 520, h: 550, shape: "round" })),
    caption: { x: 850, y: 675, w: 1500, size: 60 },
  },
  {
    id: "grid9", th: "9 ช่อง", W: 1080, H: 1380,
    slots: Array.from({ length: 9 }, (_, i) => ({ x: 50 + (i % 3) * 335, y: 50 + Math.floor(i / 3) * 375, w: 310, h: 350, shape: "round" })),
    caption: { x: 540, y: 1255, w: 960, size: 58 },
  },
  {
    id: "mag", th: "ปกนิตยสาร", W: 1080, H: 1440,
    slots: [{ x: 50, y: 230, w: 980, h: 1110 }],
    caption: { x: 540, y: 130, w: 960, size: 120 },
  },
  {
    id: "bloom", th: "ดอกไม้บาน", W: 1080, H: 1350,
    slots: [
      { x: 370, y: 400, w: 340, h: 340, shape: "oval" },
      ...[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return { x: Math.round(540 + Math.sin(a) * 332 - 172), y: Math.round(570 - Math.cos(a) * 332 - 172), w: 344, h: 344, shape: "oval" as const };
      }),
    ],
    caption: { x: 540, y: 1185, w: 960, size: 62 },
  },
  {
    id: "clouds", th: "ก้อนเมฆ", W: 1080, H: 1500,
    slots: [{ x: 50, y: 60, w: 760, h: 500, shape: "cloud" }, { x: 290, y: 500, w: 740, h: 490, shape: "cloud" }, { x: 60, y: 920, w: 620, h: 410, shape: "cloud" }],
    caption: { x: 540, y: 1390, w: 940, size: 56 },
  },
  {
    id: "stars", th: "ดาวสามดวง", W: 1080, H: 1440,
    slots: [{ x: 190, y: 40, w: 700, h: 680, shape: "star" }, { x: 40, y: 700, w: 520, h: 510, shape: "star" }, { x: 520, y: 700, w: 520, h: 510, shape: "star" }],
    caption: { x: 540, y: 1310, w: 940, size: 58 },
  },
  {
    id: "comic", th: "คอมิก", W: 1080, H: 1620,
    slots: [
      { x: 50, y: 50, w: 540, h: 440, shape: "slantL" }, { x: 513, y: 50, w: 517, h: 440, shape: "slantR" },
      { x: 50, y: 510, w: 980, h: 460 },
      { x: 50, y: 990, w: 600, h: 440, shape: "slantL" }, { x: 562, y: 990, w: 468, h: 440, shape: "slantR" },
    ],
    caption: { x: 540, y: 1515, w: 960, size: 60 },
  },
  {
    id: "cats", th: "แก๊งแมว", W: 1080, H: 1500,
    slots: [{ x: 60, y: 50, w: 620, h: 590, shape: "cat" }, { x: 480, y: 560, w: 550, h: 520, shape: "cat" }, { x: 60, y: 850, w: 480, h: 450, shape: "cat" }],
    caption: { x: 540, y: 1390, w: 940, size: 56 },
  },
  {
    id: "badges", th: "เข็มกลัด", W: 1080, H: 1380,
    slots: [[45, 45], [550, 45], [45, 575], [550, 575]].map(([x, y], i) => ({ x, y, w: 485, h: 485, shape: "badge", rot: i % 3 ? 6 : -6 })),
    caption: { x: 540, y: 1210, w: 940, size: 62 },
  },
  {
    id: "scrap", th: "สแครปบุ๊ก", W: 1080, H: 1700,
    slots: [
      { x: 90, y: 100, w: 500, h: 560, rot: -5, frame: "clip" },
      { x: 590, y: 240, w: 400, h: 400, rot: 6, frame: "stamp" },
      { x: 110, y: 800, w: 400, h: 400, rot: 4, frame: "pin" },
      { x: 560, y: 780, w: 430, h: 430, rot: -4, frame: "polaroid" },
    ],
    caption: { x: 540, y: 1480, w: 900, size: 76 },
  },
  {
    id: "window", th: "หน้าต่าง", W: 1080, H: 1440,
    slots: [
      { x: 80, y: 60, w: 450, h: 610, shape: "arch" }, { x: 550, y: 60, w: 450, h: 610, shape: "arch" },
      { x: 80, y: 690, w: 450, h: 500 }, { x: 550, y: 690, w: 450, h: 500 },
    ],
    caption: { x: 540, y: 1310, w: 940, size: 58 },
  },
  {
    id: "honey", th: "รังผึ้ง", W: 1080, H: 1380,
    slots: [[205, 40], [545, 40], [35, 335], [375, 335], [715, 335], [205, 630], [545, 630]].map(([x, y]) => ({ x, y, w: 330, h: 380, shape: "hex" })),
    caption: { x: 540, y: 1185, w: 940, size: 62 },
  },
  {
    id: "locket", th: "ล็อกเกตหัวใจ", W: 1500, H: 1050,
    slots: [{ x: 60, y: 70, w: 680, h: 690, shape: "heart", rot: -5 }, { x: 760, y: 70, w: 680, h: 690, shape: "heart", rot: 5 }],
    caption: { x: 750, y: 900, w: 1300, size: 66 },
  },
  {
    id: "stamps", th: "ชุดแสตมป์", W: 1080, H: 1500,
    slots: [
      { x: 90, y: 100, w: 400, h: 500, rot: -3, frame: "stamp" }, { x: 590, y: 100, w: 400, h: 500, rot: 3, frame: "stamp" },
      { x: 90, y: 720, w: 400, h: 500, rot: 2, frame: "stamp" }, { x: 590, y: 720, w: 400, h: 500, rot: -2, frame: "stamp" },
    ],
    caption: { x: 540, y: 1370, w: 940, size: 60 },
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
  {
    id: "instant", th: "ตู้กล้อง", tagline: "พีชครีม เลนส์กลม", body: "#FF9B91", trim: "#FFF3DB", curtain: "#8DD8CC", sign: "#FFDB86", accent: "#B34254",
    defaults: { layout: "solo", filter: "vintage", paper: { color: "#FFF6EC", pattern: "none", patternColor: "#FFD0C5", edge: "plain" }, caption: { font: "caveat", color: "#924442", date: true } },
  },
  {
    id: "cafe", th: "ตู้คาเฟ่", tagline: "กันสาดลายทาง", body: "#FFC798", trim: "#FFF4D5", curtain: "#89C9B0", sign: "#FFF4D5", accent: "#BD534B",
    defaults: { layout: "diary", filter: "warm", paper: { color: "#FFF3DE", pattern: "gingham", patternColor: "#FFCFB2", edge: "torn" }, caption: { font: "itim", color: "#884532" } },
  },
  {
    id: "cat", th: "ตู้แมว", tagline: "ม่วงนม อุ้งเท้านุ่ม", body: "#D4B2F0", trim: "#FFF2FA", curtain: "#FFB0BD", sign: "#FFEEE0", accent: "#784C93",
    defaults: { layout: "duo", filter: "rosy", paper: { color: "#F7ECFF", pattern: "hearts", patternColor: "#E3C3F9", edge: "scallop" }, caption: { font: "mali", color: "#714090" } },
  },
  {
    id: "rocket", th: "ตู้จรวด", tagline: "ท่องอวกาศ", body: "#769BEB", trim: "#FFECC6", curtain: "#374884", sign: "#283869", accent: "#FF805C",
    defaults: { layout: "orbit", filter: "cool", paper: { color: "#202E57", pattern: "stars", patternColor: "#5979BC", edge: "rounded" }, caption: { font: "plex", color: "#FFDE89" } },
  },
  {
    id: "castle", th: "ตู้ปราสาท", tagline: "หอคอยสีชมพู", body: "#FFB6DA", trim: "#FFF4D9", curtain: "#A18ADC", sign: "#FFE6AD", accent: "#973E79",
    defaults: { layout: "arches", filter: "dreamy", paper: { color: "#FFECF2", pattern: "confetti", patternColor: "#E6B9DD", edge: "stamp" }, caption: { font: "chonburi", color: "#934774" } },
  },
  {
    id: "berry", th: "ตู้สตรอว์เบอร์รี", tagline: "แดงฉ่ำ หวานอมเปรี้ยว", body: "#F2607A", trim: "#FFF6E6", curtain: "#8CC98C", sign: "#FFF6E6", accent: "#D23B58",
    defaults: { layout: "strip2", filter: "candy", paper: { color: "#FFE9EC", pattern: "berries", patternColor: "#FFB3C0", edge: "scallop" }, caption: { font: "mali", color: "#D23B58" } },
  },
  {
    id: "frog", th: "ตู้กบน้อย", tagline: "ใบบัวกลางบึง", body: "#8FD08A", trim: "#F6FBE4", curtain: "#FFB9CE", sign: "#FFF6D8", accent: "#3F8F5B",
    defaults: { layout: "badges", filter: "mint", paper: { color: "#E6F7DF", pattern: "leaves", patternColor: "#B9E3AE", edge: "wave" }, caption: { font: "itim", color: "#33774B" } },
  },
  {
    id: "circus", th: "ตู้ละครสัตว์", tagline: "เต็นท์ลายทาง ไฟดวงโต", body: "#F9D98C", trim: "#FFF7E3", curtain: "#D94F4F", sign: "#D94F4F", accent: "#3E6FB5",
    defaults: { layout: "stars", filter: "honey", paper: { color: "#FFF3D6", pattern: "diamonds", patternColor: "#FBD489", edge: "zigzag" }, caption: { font: "chonburi", color: "#C23F3F" } },
  },
  {
    id: "aqua", th: "ตู้ใต้ทะเล", tagline: "วาฬพ่นน้ำ ฟองใส", body: "#6EC3E0", trim: "#F1FBFF", curtain: "#2F7FA8", sign: "#FFF1D6", accent: "#FF8E76",
    defaults: { layout: "clouds", filter: "cool", paper: { color: "#DDF3FB", pattern: "waves", patternColor: "#B5E2F2", edge: "wave" }, caption: { font: "pacifico", color: "#2F7FA8" } },
  },
  {
    id: "fair", th: "ตู้งานวัด", tagline: "ชิงช้าสวรรค์ ธงราว", body: "#7E5BB5", trim: "#FFE9B8", curtain: "#F0567A", sign: "#FFD257", accent: "#C2335C",
    defaults: { layout: "comic", filter: "sunset", paper: { color: "#FFF0C9", pattern: "checker", patternColor: "#FFDF97", edge: "ticket" }, caption: { font: "chonburi", color: "#B8325B" } },
  },
  {
    id: "snow", th: "ตู้บ้านหิมะ", tagline: "ขนมปังขิงใต้หิมะ", body: "#C98B5B", trim: "#FFFFFF", curtain: "#C94456", sign: "#FFF7EC", accent: "#3F8A68",
    defaults: { layout: "window", filter: "faded", paper: { color: "#E9F1FB", pattern: "sparkles", patternColor: "#FFFFFF", edge: "lace" }, caption: { font: "itim", color: "#B53C4D" } },
  },
];
/** Two pages of booths, so each fits a phone without scrolling. */
export const BOOTH_GROUPS: Record<string, { th: string; ids: BoothId[] }> = {
  sweet: { th: "หวานน่ารัก", ids: ["candy", "cloud", "cat", "castle", "garden", "berry", "frog", "snow"] },
  play: { th: "เที่ยวสนุก", ids: ["retro", "arcade", "instant", "cafe", "rocket", "circus", "aqua", "fair"] },
};
export const BOOTH_BY_ID = Object.fromEntries(BOOTHS.map((b) => [b.id, b])) as Record<BoothId, BoothDef>;

/* ------------------------------------------------------------------ catalogs */
export const FILTERS: { id: FilterId; th: string }[] = [
  { id: "none", th: "ไม่ใส่" }, { id: "mono", th: "ขาวดำ" }, { id: "warm", th: "ฟิล์มอุ่น" }, { id: "faded", th: "ซีดจาง" },
  { id: "rosy", th: "ชมพูริโซ่" }, { id: "cool", th: "โทนเย็น" }, { id: "vintage", th: "วินเทจ" }, { id: "dreamy", th: "ฝันหวาน" },
  { id: "honey", th: "น้ำผึ้ง" }, { id: "mint", th: "มิ้นต์" }, { id: "sunset", th: "ยามเย็น" }, { id: "neon", th: "นีออน" },
  { id: "night", th: "กลางคืน" }, { id: "candy", th: "ลูกกวาด" }, { id: "chrome", th: "ฟิล์มสด" }, { id: "comic", th: "คอมิก" },
  { id: "pixel", th: "พิกเซล" }, { id: "sketch", th: "ดินสอ" },
];
export const PATTERNS: { id: PatternId; th: string }[] = [
  { id: "none", th: "เรียบ" }, { id: "dots", th: "จุด" }, { id: "grid", th: "ตาราง" }, { id: "stripes", th: "ทาง" },
  { id: "gingham", th: "กิงแฮม" }, { id: "hearts", th: "หัวใจ" }, { id: "confetti", th: "คอนเฟตติ" }, { id: "stars", th: "ดาว" },
  { id: "checker", th: "หมากรุก" }, { id: "diamonds", th: "ข้าวหลามตัด" }, { id: "waves", th: "คลื่น" }, { id: "scales", th: "เกล็ดปลา" },
  { id: "patchwork", th: "ผ้าต่อ" }, { id: "blossoms", th: "ดอกไม้" }, { id: "leaves", th: "ใบไม้" }, { id: "clouds", th: "เมฆ" },
  { id: "bows", th: "โบว์" }, { id: "paws", th: "อุ้งเท้า" }, { id: "cherries", th: "เชอร์รี" }, { id: "berries", th: "สตรอว์เบอร์รี" },
  { id: "sparkles", th: "ประกาย" }, { id: "fish", th: "ปลา" }, { id: "notes", th: "ตัวโน้ต" }, { id: "moons", th: "พระจันทร์" },
];
export const EDGES: { id: EdgeId; th: string }[] = [
  { id: "plain", th: "เรียบ" }, { id: "rounded", th: "มุมมน" }, { id: "scallop", th: "หยักลอน" },
  { id: "zigzag", th: "ฟันปลา" }, { id: "torn", th: "ฉีก" }, { id: "stamp", th: "แสตมป์" },
  { id: "wave", th: "คลื่น" }, { id: "cloud", th: "ก้อนเมฆ" }, { id: "notch", th: "มุมเว้า" },
  { id: "ticket", th: "ตั๋ว" }, { id: "lace", th: "ลูกไม้" }, { id: "tag", th: "ป้าย" },
];
export const PAPER_COLORS = ["#FFFFFF", "#FFF6EC", "#FFE3EA", "#E7DEFF", "#DDF3E8", "#DCEBFF", "#FFF2C6", "#2E2320", "#2A2350",
  "#FFD9C7", "#FFC4D3", "#C9B8F2", "#BFE3D0", "#B9D8F5", "#FFE08F", "#E9DCC9", "#7A2E45", "#1F4B43", "#1D3A5F"];
export const INK_COLORS = ["#E5566F", "#F48FB1", "#9F86E8", "#6FA8F5", "#7FC8A9", "#FFB13B", "#FF9A3C", "#3B2F4A", "#FFFFFF", "#5CE1E6",
  "#C2335C", "#B8792B", "#3F8F5B", "#2F6FA8", "#6B4A3A", "#FFE08F"];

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

export const STAMP_WORDS = ["รักนะ", "คิดถึง", "ขอบคุณ", "HBD!", "เก่งมาก", "สู้ๆ นะ", "BFF", "xoxo",
  "คนเก่งของฉัน", "ยิ้มหน่อย", "ไปเที่ยวกัน", "แฟนฉัน", "ครบรอบ", "จบแล้ว!", "ของจริง", "ห้ามลบ", "Love", "Best day"];
export const STAMP_SHAPES = ["s:heart", "s:star", "s:flower", "s:sparkle", "s:smile", "s:paw",
  "s:bow", "s:daisy", "s:tulip", "s:clover", "s:butterfly", "s:moon", "s:sun", "s:cloud", "s:snowflake", "s:bolt",
  "s:cat", "s:bunny", "s:bear", "s:duck", "s:fish", "s:cherry", "s:strawberry", "s:mushroom", "s:icecream", "s:crown",
  "s:gift", "s:note", "s:lips", "s:lock", "s:plane", "s:camera", "s:ghost", "s:shell"];
export const FRAMES: { id: FrameId; th: string }[] = [
  { id: "white", th: "ขอบขาว" }, { id: "gold", th: "เส้นทอง" }, { id: "double", th: "เส้นคู่" }, { id: "stitch", th: "ฝีเข็ม" }, { id: "neon", th: "นีออน" },
  { id: "pearls", th: "ไข่มุก" }, { id: "lace", th: "ลูกไม้" }, { id: "candy", th: "ลูกกวาด" }, { id: "rainbow", th: "สายรุ้ง" },
  { id: "corners", th: "มุมอัลบั้ม" }, { id: "hearts", th: "หัวใจล้อม" },
];
export const TRIMS: { id: TrimId; th: string }[] = [
  { id: "flowers", th: "ช่อดอกไม้" }, { id: "ivy", th: "เถาใบไม้" }, { id: "hearts", th: "หัวใจ" }, { id: "bows", th: "โบว์" },
  { id: "stars", th: "ดาว" }, { id: "lights", th: "ไฟราว" }, { id: "flags", th: "ธงราว" }, { id: "party", th: "ปาร์ตี้" },
  { id: "clouds", th: "เมฆ" }, { id: "sea", th: "ทะเล" }, { id: "snow", th: "หิมะ" }, { id: "fruit", th: "ผลไม้" },
];
export const LIGHTS: { id: LightId; th: string }[] = [
  { id: "sun", th: "แสงรั่วส้ม" }, { id: "pink", th: "แสงรั่วชมพู" }, { id: "prism", th: "ปริซึม" }, { id: "window", th: "แดดหน้าต่าง" }, { id: "bokeh", th: "โบเก้" },
  { id: "hearts", th: "หัวใจลอย" }, { id: "twinkle", th: "วิบวับ" }, { id: "snow", th: "หิมะ" }, { id: "dust", th: "ฟิล์มเก่า" }, { id: "corner", th: "ขอบมืด" },
];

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
  const keepLayout = photos.length > fresh.slots.length;
  return {
    ...fresh,
    layout: keepLayout ? doc.layout : fresh.layout,
    slots: keepLayout ? doc.slots : emptySlots(fresh.layout, photos),
    items: doc.items,
    caption: { ...fresh.caption, text: doc.caption.text },
    card: doc.card,
    media: doc.media,
    ...(doc.frame && { frame: doc.frame }),
    ...(doc.trim && { trim: doc.trim }),
    ...(doc.light && { light: doc.light }),
    ...(doc.scene && { scene: doc.scene }),
  };
}

/** Friends' shots (group co-shoot) fill the slots they claimed. */
export function mergeShots(doc: StripDoc, shots: { name: string; flower: Record<string, unknown> }[]): StripDoc {
  if (!shots?.length) return doc;
  const slots = doc.slots.map((s) => ({ ...s }));
  for (const c of shots) {
    const i = Number(c.flower?.slot);
    const photo = ownMedia(c.flower?.photo);
    if (Number.isInteger(i) && slots[i] && !slots[i].photo && photo) {
      slots[i] = { photo, zoom: 1, panX: 0, panY: 0, by: c.name };
    }
  }
  return { ...doc, slots };
}

/** The strip as the recipient may load it: only photos and voice from our own storage. (The editor also holds local blob: photos.) */
export const sentStrip = (doc: StripDoc): StripDoc => ({
  ...doc,
  slots: doc.slots.map((s) => ({ ...s, photo: ownMedia(s.photo) })),
  media: { ...doc.media, voice: ownMedia(doc.media?.voice) },
});

/** Switching layout keeps photos in order (extra photos beyond the new slot count are dropped). */
export function applyLayout(doc: StripDoc, layout: LayoutId): StripDoc {
  const photos = doc.slots.filter((s) => s.photo);
  return { ...doc, layout, slots: emptySlots(layout, photos) };
}
