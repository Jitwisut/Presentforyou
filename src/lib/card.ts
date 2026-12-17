// Greeting card gift: a folded card with a cover, an inside-left page and an inside-right page.
// Every face is a list of free-placed layers (text / sticker / photo) plus handwriting strokes.
// Positions are percentages of the face, so the editor, the 3D card and exports all match at any size.
import { musicTrack } from "./music";
import { FONTS, type FontId } from "./strip";

export const FACE_ASPECT = 4 / 3; // height / width
export type FaceKey = "cover" | "left" | "right";
export const FACE_KEYS: FaceKey[] = ["cover", "left", "right"];
export const FACE_TH: Record<FaceKey, string> = { cover: "หน้าปก", left: "ด้านในซ้าย", right: "ด้านในขวา" };

export const CARD_FONTS = FONTS.filter((f) => f.id !== "mono");
export const PATTERNS = ["เรียบ", "จุด", "ลายทาง", "หัวใจ", "หิมะ", "ตาราง", "คอนเฟตติ"];
export const PEN_COLORS = ["#3B2F4A", "#E5566F", "#F48FB1", "#FFB13B", "#7FC8A9", "#6FA8F5", "#9F86E8", "#FFFFFF"];
export const BG_PRESETS: [string, string][] = [
  ["#FFE3EA", "#FFD0DE"], ["#E7DEFF", "#D2C4FF"], ["#DCEBFF", "#BFD9FF"], ["#DDF3E8", "#BDE8D2"],
  ["#FFF2C6", "#FFE49A"], ["#FFE4D1", "#FFC9A6"], ["#C73E55", "#8E2440"], ["#1F5C4A", "#123C31"],
  ["#2A2350", "#14102E"], ["#FFFFFF", "#FFF6EC"],
];

export const SHAPES = ["heart", "star", "sparkle", "flower", "cloud", "moon", "snowflake", "balloon", "gift", "tree"] as const;
export const SHAPE_TH: Record<(typeof SHAPES)[number], string> = {
  heart: "หัวใจ", star: "ดาว", sparkle: "ประกาย", flower: "ดอกไม้", cloud: "เมฆ", moon: "จันทร์",
  snowflake: "เกล็ดหิมะ", balloon: "ลูกโป่ง", gift: "กล่องของขวัญ", tree: "ต้นสน",
};
export const EMOJIS = [
  "🎄", "🎅", "⭐", "❄️", "🎁", "☃️", "🦌", "🔔", "🎂", "🎈", "🎉", "🥳", "🍰", "🕯️", "🎆", "🎇", "✨", "🥂",
  "💌", "❤️", "💕", "🌹", "🧸", "🌸", "💐", "🌺", "🌻", "🙏", "💙", "🥺", "🎓", "🏆", "💦", "🐘", "🐣", "🧧",
];
export const STICKER_COLORS = ["#F48FB1", "#E5566F", "#FFB13B", "#FFE066", "#7FC8A9", "#6FA8F5", "#9F86E8", "#FFFFFF", "#3B2F4A"];

export interface Layer {
  t: "text" | "sticker" | "photo";
  /** centre, % of the face */
  x: number;
  y: number;
  /** text: font size · sticker/photo: width — % of the face width */
  size: number;
  turn: number;
  text?: string;
  font?: FontId;
  color?: string;
  /** text box width, % of the face */
  w?: number;
  /** sticker: a SHAPES id or "e:<emoji>" */
  kind?: string;
  /** photo: data: URL while editing, storage URL once saved */
  src?: string;
}
export interface Stroke {
  c: string;
  /** line width in 1/1000 of the face width */
  w: number;
  /** x0,y0,x1,y1… in 1/1000 of the face width (y also relative to the width, so strokes keep their shape) */
  p: number[];
}
export interface Face {
  c1: string;
  c2: string;
  pattern: number;
  layers: Layer[];
  ink: Stroke[];
}
export type Song = { kind: "none" } | { kind: "track"; value: string } | { kind: "upload"; value: string; title: string };
export interface CardDoc {
  occasion: string;
  template: number;
  to: string;
  from: string;
  faces: Record<FaceKey, Face>;
  song: Song;
  voice: string;
}

export const LAYER_LIMIT = 24;
export const PHOTO_LIMIT = 4;
export const STROKE_LIMIT = 60;
export const POINT_LIMIT = 1600;

/* ------------------------------------------------------------------ occasions + templates */
export interface Occasion { id: string; th: string; emoji: string; main: boolean }
export const OCCASIONS: Occasion[] = [
  { id: "christmas", th: "คริสต์มาส", emoji: "🎄", main: true },
  { id: "birthday", th: "วันเกิด", emoji: "🎂", main: true },
  { id: "newyear", th: "ปีใหม่", emoji: "🎆", main: true },
  { id: "valentine", th: "วาเลนไทน์", emoji: "💌", main: true },
  { id: "mother", th: "วันแม่", emoji: "🌸", main: false },
  { id: "father", th: "วันพ่อ", emoji: "💙", main: false },
  { id: "thanks", th: "ขอบคุณ", emoji: "🙏", main: false },
  { id: "sorry", th: "ขอโทษ", emoji: "🥺", main: false },
  { id: "graduation", th: "จบการศึกษา", emoji: "🎓", main: false },
  { id: "songkran", th: "สงกรานต์", emoji: "💦", main: false },
];

type Deco = [kind: string, color: string, x: number, y: number, size: number, turn: number];
export interface Template {
  occasion: string;
  name: string;
  cover: [c1: string, c2: string, pattern: number];
  inner: [c1: string, c2: string, pattern: number];
  title: string;
  titleColor: string;
  font: FontId;
  deco: Deco[];
  message: string;
}
const T = (occasion: string, name: string, cover: Template["cover"], inner: Template["inner"], title: string, titleColor: string, font: FontId, deco: Deco[], message: string): Template =>
  ({ occasion, name, cover, inner, title, titleColor, font, deco, message });

export const TEMPLATES: Template[] = [
  T("christmas", "ต้นสนอบอุ่น", ["#1F5C4A", "#123C31", 4], ["#FFF6EC", "#FFE8D6", 0], "Merry\nChristmas", "#FFFFFF", "pacifico",
    [["tree", "#7FC8A9", 50, 70, 38, 0], ["star", "#FFE066", 50, 49, 12, 8], ["snowflake", "#FFFFFF", 16, 14, 11, 0], ["snowflake", "#FFFFFF", 84, 20, 8, 20]],
    "สุขสันต์วันคริสต์มาสนะ\nขอให้เป็นวันที่อบอุ่นและมีความสุขที่สุด"),
  T("christmas", "ของขวัญหน้าหนาว", ["#C73E55", "#8E2440", 4], ["#FFFFFF", "#FFE3EA", 0], "เมอร์รี่\nคริสต์มาส", "#FFF2C6", "mali",
    [["gift", "#FFE066", 50, 68, 30, -6], ["star", "#FFFFFF", 18, 18, 9, 0], ["star", "#FFE066", 82, 26, 7, 14], ["snowflake", "#FFFFFF", 70, 85, 10, 0]],
    "ขอบคุณที่อยู่ข้างกันมาตลอดปีนี้\nสุขสันต์วันคริสต์มาสนะ"),
  T("birthday", "ลูกโป่งสดใส", ["#FFF2C6", "#FFE49A", 6], ["#FFFFFF", "#FFF6EC", 0], "Happy\nBirthday!", "#E5566F", "pacifico",
    [["balloon", "#F48FB1", 22, 64, 20, -8], ["balloon", "#6FA8F5", 50, 72, 22, 4], ["balloon", "#7FC8A9", 78, 62, 20, 10], ["star", "#FFB13B", 84, 14, 9, 12]],
    "สุขสันต์วันเกิดนะ\nขอให้ปีนี้มีแต่เรื่องดี ๆ เข้ามา"),
  T("birthday", "เค้กพาสเทล", ["#FFE3EA", "#FFD0DE", 1], ["#FFF9F4", "#FFE3EA", 0], "วันเกิดปีนี้\nต้องมีเค้ก", "#8E2440", "mali",
    [["e:🎂", "#FFFFFF", 50, 68, 34, 0], ["sparkle", "#FFB13B", 20, 20, 10, 0], ["sparkle", "#FFB13B", 80, 30, 8, 0], ["heart", "#F48FB1", 30, 86, 8, -10]],
    "ขอให้เป็นวันที่ดีที่สุดของเธอเลย\nอายุยืนยาว สุขภาพแข็งแรง"),
  T("newyear", "พลุฉลองปีใหม่", ["#2A2350", "#14102E", 4], ["#FFF6EC", "#FFF2C6", 0], "Happy\nNew Year", "#FFE066", "pacifico",
    [["e:🎆", "#FFFFFF", 30, 66, 28, 0], ["e:🎇", "#FFFFFF", 72, 74, 22, 0], ["sparkle", "#FFFFFF", 80, 18, 9, 0], ["star", "#FFE066", 18, 20, 8, 12]],
    "สวัสดีปีใหม่นะ\nขอให้ทุกวันของปีใหม่เต็มไปด้วยรอยยิ้ม"),
  T("newyear", "ตรุษจีน/ปีใหม่มงคล", ["#C73E55", "#8E2440", 1], ["#FFF6EC", "#FFE4D1", 0], "สวัสดี\nปีใหม่", "#FFE066", "chonburi",
    [["e:🧧", "#FFFFFF", 50, 68, 30, -6], ["star", "#FFE066", 20, 16, 9, 0], ["star", "#FFE066", 82, 24, 7, 0], ["cloud", "#FFFFFF", 78, 88, 20, 0]],
    "ขอให้ปีนี้โชคดี สุขภาพแข็งแรง\nเงินทองไหลมาเทมา"),
  T("valentine", "หัวใจหวาน", ["#FFD0DE", "#F8A8C0", 3], ["#FFFFFF", "#FFE3EA", 0], "Be Mine", "#B72F68", "pacifico",
    [["heart", "#E5566F", 50, 66, 32, -8], ["heart", "#F48FB1", 24, 82, 12, 12], ["heart", "#FFFFFF", 78, 30, 10, 10], ["sparkle", "#FFFFFF", 20, 20, 9, 0]],
    "ขอบคุณที่เข้ามาในชีวิตกันนะ\nรักเธอมากกว่าเมื่อวาน"),
  T("valentine", "จดหมายรัก", ["#E7DEFF", "#D2C4FF", 1], ["#FFF9F4", "#FFE3EA", 0], "ถึงคนที่\nรัก", "#6A4FC0", "sriracha",
    [["e:💌", "#FFFFFF", 50, 66, 30, 0], ["heart", "#F48FB1", 80, 22, 10, 10], ["heart", "#E5566F", 20, 80, 9, -12]],
    "มีเรื่องอยากบอกเธอมาตลอด\nว่าเธอคือคนสำคัญของฉันเสมอ"),
  T("mother", "ดอกมะลิถึงแม่", ["#DDF3E8", "#BDE8D2", 0], ["#FFFFFF", "#DDF3E8", 0], "สุขสันต์\nวันแม่", "#2F7F63", "mali",
    [["flower", "#FFFFFF", 30, 66, 22, 0], ["flower", "#FFFFFF", 66, 74, 26, 20], ["flower", "#F8D7E3", 80, 52, 14, 0], ["heart", "#F48FB1", 20, 20, 9, -10]],
    "ขอบคุณแม่ที่ดูแลมาตลอด\nรักแม่ที่สุดในโลกเลย"),
  T("father", "ท้องฟ้าของพ่อ", ["#DCEBFF", "#BFD9FF", 2], ["#FFFFFF", "#DCEBFF", 0], "สุขสันต์\nวันพ่อ", "#2F5DA8", "mali",
    [["cloud", "#FFFFFF", 28, 68, 28, 0], ["cloud", "#FFFFFF", 72, 80, 22, 0], ["star", "#FFE066", 78, 22, 10, 10], ["e:💙", "#FFFFFF", 22, 24, 11, 0]],
    "ขอบคุณพ่อที่เป็นเสาหลักของบ้านเสมอ\nขอให้พ่อสุขภาพแข็งแรงนะ"),
  T("thanks", "ขอบคุณจากใจ", ["#FFF2C6", "#FFE49A", 1], ["#FFFFFF", "#FFF6EC", 0], "ขอบคุณ\nนะ", "#B8860B", "mali",
    [["e:🌻", "#FFFFFF", 50, 68, 30, 0], ["heart", "#F48FB1", 22, 20, 10, -8], ["sparkle", "#FFB13B", 82, 28, 9, 0]],
    "ขอบคุณที่ช่วยเหลือกันเสมอ\nมีเธออยู่ข้าง ๆ แล้วอุ่นใจมาก"),
  T("sorry", "ขอโทษนะ", ["#E7DEFF", "#D2C4FF", 0], ["#FFFFFF", "#E7DEFF", 0], "ขอโทษ\nนะ", "#6A4FC0", "sriracha",
    [["e:🥺", "#FFFFFF", 50, 68, 26, 0], ["cloud", "#FFFFFF", 24, 24, 20, 0], ["heart", "#F48FB1", 80, 82, 10, 10]],
    "ขอโทษที่ทำให้เสียใจ\nอยากให้เราดีกันเหมือนเดิมนะ"),
  T("graduation", "วันรับปริญญา", ["#2A2350", "#14102E", 0], ["#FFF6EC", "#FFF2C6", 0], "ยินดีด้วย\nบัณฑิต", "#FFE066", "chonburi",
    [["e:🎓", "#FFFFFF", 50, 68, 32, 0], ["star", "#FFE066", 20, 18, 10, 0], ["star", "#FFE066", 80, 22, 8, 14], ["sparkle", "#FFFFFF", 78, 86, 9, 0]],
    "ยินดีด้วยกับความสำเร็จนะ\nคนเก่งที่ทำได้แล้วจริง ๆ"),
  T("songkran", "สาดน้ำสงกรานต์", ["#DCEBFF", "#8EC5FF", 1], ["#FFFFFF", "#DCEBFF", 0], "สุขสันต์\nวันสงกรานต์", "#1F5FA8", "mali",
    [["e:💦", "#FFFFFF", 50, 68, 30, 0], ["flower", "#FFE066", 22, 24, 14, 0], ["flower", "#F48FB1", 80, 20, 12, 10], ["cloud", "#FFFFFF", 76, 86, 20, 0]],
    "สุขสันต์วันสงกรานต์\nขอให้ชุ่มฉ่ำ สดชื่น และโชคดีตลอดปี"),
];

export const templatesOf = (occasion: string) => TEMPLATES.map((t, i) => ({ t, i })).filter(({ t }) => t.occasion === occasion);

function faceFrom(bg: [string, string, number], layers: Layer[] = []): Face {
  return { c1: bg[0], c2: bg[1], pattern: bg[2], layers, ink: [] };
}

/** A fresh card from a template: title + decorations on the cover, the suggested wish inside on the right. */
export function newCard(index = 0): CardDoc {
  const tpl = TEMPLATES[index] ?? TEMPLATES[0];
  const deco: Layer[] = tpl.deco.map(([kind, color, x, y, size, turn]) => ({ t: "sticker", kind, color, x, y, size, turn }));
  return {
    occasion: tpl.occasion,
    template: TEMPLATES.indexOf(tpl),
    to: "",
    from: "",
    faces: {
      cover: faceFrom(tpl.cover, [{ t: "text", text: tpl.title, font: tpl.font, color: tpl.titleColor, x: 50, y: 26, size: 11, w: 84, turn: 0 }, ...deco]),
      left: faceFrom(tpl.inner, [{ t: "sticker", kind: tpl.deco[0]?.[0] ?? "heart", color: tpl.deco[0]?.[1] ?? "#F48FB1", x: 50, y: 50, size: 34, turn: 0 }]),
      right: faceFrom(tpl.inner, [{ t: "text", text: tpl.message, font: tpl.font === "pacifico" || tpl.font === "chonburi" ? "mali" : tpl.font, color: "#3B2F4A", x: 50, y: 40, size: 6.4, w: 80, turn: 0 }]),
    },
    song: { kind: "none" },
    voice: "",
  };
}

/** Swap the look of the chosen template onto the card while keeping the sender's text. */
export function applyTemplate(doc: CardDoc, index: number): CardDoc {
  const fresh = newCard(index);
  const keep = (key: FaceKey) => doc.faces[key].layers.some((l) => l.t === "photo" || (l.t === "text" && key === "right"));
  return {
    ...fresh,
    to: doc.to,
    from: doc.from,
    song: doc.song,
    voice: doc.voice,
    faces: {
      cover: fresh.faces.cover,
      left: keep("left") ? { ...fresh.faces.left, layers: doc.faces.left.layers, ink: doc.faces.left.ink } : fresh.faces.left,
      right: keep("right") ? { ...fresh.faces.right, layers: doc.faces.right.layers, ink: doc.faces.right.ink } : fresh.faces.right,
    },
  };
}

/* ------------------------------------------------------------------ validation */
const HEX = /^#[0-9a-fA-F]{6}$/;
const str = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : "");
const num = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const hex = (v: unknown, fallback: string) => (typeof v === "string" && HEX.test(v) ? v : fallback);
const round1 = (n: number) => Math.round(n * 10) / 10;

const SUPABASE_PUBLIC = () => {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return base ? base + "/storage/v1/object/public/gift-media/" : null;
};
/** Only our own storage (or, in the editor, a local data: image) may be drawn or played. */
export function isGiftMediaUrl(u: unknown): u is string {
  const prefix = SUPABASE_PUBLIC();
  return typeof u === "string" && !!prefix && u.startsWith(prefix) && u.length < 400 && !/[\s"'<>]/.test(u);
}
const isPhoto = (u: unknown): u is string =>
  isGiftMediaUrl(u) || (typeof u === "string" && u.startsWith("data:image/jpeg;base64,") && u.length < 900_000);

function layer(raw: Partial<Layer> | null | undefined): Layer | null {
  if (!raw || typeof raw !== "object") return null;
  const base = { x: round1(num(raw.x, 0, 100, 50)), y: round1(num(raw.y, 0, 100, 50)), turn: Math.round(num(raw.turn, -180, 180, 0)) };
  if (raw.t === "text") {
    const font = FONTS.some((f) => f.id === raw.font) ? raw.font! : "mali";
    return { t: "text", ...base, size: round1(num(raw.size, 3, 24, 7)), w: Math.round(num(raw.w, 20, 96, 80)), text: str(raw.text, 400), font, color: hex(raw.color, "#3B2F4A") };
  }
  if (raw.t === "sticker") {
    const kind = typeof raw.kind === "string" && ((SHAPES as readonly string[]).includes(raw.kind) || (raw.kind.startsWith("e:") && EMOJIS.includes(raw.kind.slice(2)))) ? raw.kind : null;
    return kind ? { t: "sticker", ...base, size: round1(num(raw.size, 4, 80, 20)), kind, color: hex(raw.color, "#F48FB1") } : null;
  }
  if (raw.t === "photo" && isPhoto(raw.src)) return { t: "photo", ...base, size: round1(num(raw.size, 10, 90, 44)), src: raw.src };
  return null;
}

function strokes(raw: unknown): Stroke[] {
  if (!Array.isArray(raw)) return [];
  const out: Stroke[] = [];
  let points = 0;
  for (const s of raw.slice(0, STROKE_LIMIT)) {
    const p = Array.isArray(s?.p) ? (s.p as unknown[]).filter((n): n is number => typeof n === "number" && Number.isFinite(n)).map((n) => Math.round(Math.min(1400, Math.max(-50, n)))) : [];
    const even = p.slice(0, p.length - (p.length % 2));
    if (even.length < 2 || points + even.length / 2 > POINT_LIMIT) continue;
    points += even.length / 2;
    out.push({ c: hex(s.c, "#3B2F4A"), w: Math.round(num(s.w, 2, 40, 8)), p: even });
  }
  return out;
}

function face(raw: Partial<Face> | null | undefined, fallback: Face): Face {
  if (!raw || typeof raw !== "object") return fallback;
  let photos = 0;
  const layers = (Array.isArray(raw.layers) ? raw.layers : [])
    .slice(0, LAYER_LIMIT)
    .map((l) => layer(l))
    .filter((l): l is Layer => !!l)
    .filter((l) => l.t !== "photo" || photos++ < PHOTO_LIMIT);
  return {
    c1: hex(raw.c1, fallback.c1),
    c2: hex(raw.c2, fallback.c2),
    pattern: Number.isInteger(raw.pattern) && raw.pattern! >= 0 && raw.pattern! < PATTERNS.length ? raw.pattern! : 0,
    layers,
    ink: strokes(raw.ink),
  };
}

function song(raw: unknown): Song {
  const s = raw as Partial<{ kind: string; value: string; title: string }> | null;
  if (s?.kind === "track" && typeof s.value === "string" && s.value.startsWith("pfy:") && s.value.length < 40) return { kind: "track", value: s.value };
  if (s?.kind === "upload" && isGiftMediaUrl(s.value)) return { kind: "upload", value: s.value, title: str(s.title, 80) || "เพลงของผู้ส่ง" };
  return { kind: "none" };
}

export function normalizeCard(raw: Partial<CardDoc> | null | undefined): CardDoc {
  const base = newCard(TEMPLATES.some((_, i) => i === raw?.template) ? raw!.template! : 0);
  if (!raw || typeof raw !== "object") return base;
  return {
    occasion: OCCASIONS.some((o) => o.id === raw.occasion) ? raw.occasion! : base.occasion,
    template: base.template,
    to: str(raw.to, 60),
    from: str(raw.from, 60),
    faces: {
      cover: face(raw.faces?.cover, base.faces.cover),
      left: face(raw.faces?.left, base.faces.left),
      right: face(raw.faces?.right, base.faces.right),
    },
    song: song(raw.song),
    voice: isGiftMediaUrl(raw.voice) ? raw.voice : "",
  };
}

/** The song to play for a card: a built-in loop or the sender's own validated upload. */
export function cardSong(s: Song): { src: string; title: string } | null {
  if (s.kind === "track") {
    const t = musicTrack(s.value);
    return t ? { src: t.src, title: t.title } : null;
  }
  return s.kind === "upload" && isGiftMediaUrl(s.value) ? { src: s.value, title: s.title } : null;
}

/** Signature a friend adds through the group link (kept tiny: add_contribution caps it at 2000 bytes). */
export interface Signature { kind: "sign"; color: string; font: FontId }
export function normalizeSignature(raw: unknown): Signature {
  const s = raw as Partial<Signature> | null;
  return { kind: "sign", color: hex(s?.color, "#3B2F4A"), font: FONTS.some((f) => f.id === s?.font) ? s!.font! : "mali" };
}
