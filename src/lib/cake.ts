// The cake document: one JSON payload drives the editor, the recipient's 3D cake, the showcase and exports.
// Everything placed on the cake is stored in shape-normalised coordinates so it survives size/shape changes:
//   top face  → (u, v) in [-1, 1], scaled by the tier's radius (v points toward the viewer, +z)
//   side face → (angle θ in radians, height fraction 0..1)

export type CakeShape = "round" | "square" | "heart";
export type CakeSize = "mini" | "1" | "2" | "3";
export type FrostStyle = "smooth" | "naked" | "ombre" | "stripes";
export type BorderKind = "none" | "shell" | "bead" | "star" | "rope" | "ruffle";
export type SideKind = "none" | "swag" | "spiral" | "dots" | "hearts";
export type TipKind = "round" | "star" | "shell" | "leaf" | "bead" | "rosette";
export type SprinkleKind = "jimmies" | "nonpareils" | "pearls" | "confetti" | "stars" | "hearts";
export type CandleKind = "none" | "stick" | "spiral" | "number";
export type CookieShape = "plaque" | "heart" | "star" | "cloud";
export type FlavorId = "vanilla" | "chocolate" | "matcha" | "thaitea" | "strawberry" | "redvelvet" | "butterflypea" | "pandan";
export type FillingId = "buttercream" | "jam" | "ganache" | "custard" | "blueberry" | "cream";
export type FontId = "mali" | "itim" | "sriracha" | "chonburi" | "caveat" | "pacifico";

/** face 0 = top, 1 = side */
export type Face = 0 | 1;

export interface Piping {
  tip: TipKind;
  color: string;
  tier: number;
  face: Face;
  /** flat [a0, b0, a1, b1, ...]; one pair = a single dollop, more = a piped line */
  pts: number[];
}

export interface SprinkleSpray {
  kind: SprinkleKind;
  tier: number;
  /** flat [u, v, rot, ...] */
  pts: number[];
}

export interface Topper {
  id: string;
  kind: TopperKind;
  color?: string;
  tier: number;
  u: number;
  v: number;
  rot: number;
  scale: number;
}

export interface CakeDoc {
  v: 1;
  shape: CakeShape;
  size: CakeSize;
  tiers: 1 | 2 | 3;
  /** cm, 8..16 per tier */
  height: number;
  flavor: FlavorId;
  filling: FillingId;
  frost: { style: FrostStyle; color: string; color2: string };
  drip: string | null;
  border: { top: BorderKind; bottom: BorderKind; color: string };
  side: { kind: SideKind; color: string };
  piping: Piping[];
  sprinkles: SprinkleSpray[];
  toppers: Topper[];
  writing: { text: string; color: string; font: FontId; u: number; v: number; size: number };
  cookie: { text: string; shape: CookieShape; color: string };
  candles: { kind: CandleKind; count: number; number: string; color: string; spots: [number, number][] | null };
  photo: string | null;
  board: string;
  background: string;
  card: { to: string; text: string; from: string };
  media: { photos: string[]; voice: string | null; music: string | null };
  floating: string;
}

/* ------------------------------------------------------------------ catalogs */

export const SHAPES: { id: CakeShape; th: string }[] = [
  { id: "round", th: "กลม" },
  { id: "square", th: "สี่เหลี่ยม" },
  { id: "heart", th: "หัวใจ" },
];

/** radius (world units) of the bottom tier */
export const SIZES: { id: CakeSize; th: string; r: number }[] = [
  { id: "mini", th: "มินิ", r: 0.6 },
  { id: "1", th: "1 ปอนด์", r: 0.78 },
  { id: "2", th: "2 ปอนด์", r: 0.95 },
  { id: "3", th: "3 ปอนด์", r: 1.1 },
];

export const FLAVORS: { id: FlavorId; th: string; sponge: string }[] = [
  { id: "vanilla", th: "วานิลลา", sponge: "#F6DFA4" },
  { id: "chocolate", th: "ช็อกโกแลต", sponge: "#6B4130" },
  { id: "matcha", th: "มัทฉะ", sponge: "#A9C47F" },
  { id: "thaitea", th: "ชาไทย", sponge: "#E9A25F" },
  { id: "strawberry", th: "สตรอว์เบอร์รี", sponge: "#F5B5C0" },
  { id: "redvelvet", th: "เรดเวลเวท", sponge: "#B23A48" },
  { id: "butterflypea", th: "อัญชัน", sponge: "#8E9BE0" },
  { id: "pandan", th: "ใบเตย", sponge: "#9FD08A" },
];

export const FILLINGS: { id: FillingId; th: string; color: string }[] = [
  { id: "buttercream", th: "บัตเตอร์ครีม", color: "#FFF6E5" },
  { id: "jam", th: "แยมสตรอว์เบอร์รี", color: "#D9455F" },
  { id: "ganache", th: "กานาช", color: "#4A2C21" },
  { id: "custard", th: "คัสตาร์ด", color: "#F7D774" },
  { id: "blueberry", th: "บลูเบอร์รี", color: "#5B5FA8" },
  { id: "cream", th: "วิปครีม", color: "#FFFFFF" },
];

export const FROST_STYLES: { id: FrostStyle; th: string }[] = [
  { id: "smooth", th: "ครีมเรียบ" },
  { id: "naked", th: "เค้กเปลือย" },
  { id: "ombre", th: "ไล่สี" },
  { id: "stripes", th: "ลายทาง" },
];

export const BORDERS: { id: BorderKind; th: string }[] = [
  { id: "none", th: "ไม่มี" },
  { id: "shell", th: "เปลือกหอย" },
  { id: "bead", th: "เม็ดกลม" },
  { id: "star", th: "ดาว" },
  { id: "rope", th: "เกลียวเชือก" },
  { id: "ruffle", th: "ระบาย" },
];

export const SIDES: { id: SideKind; th: string }[] = [
  { id: "none", th: "ไม่มี" },
  { id: "swag", th: "เส้นโค้ง" },
  { id: "spiral", th: "เกลียวโค้ง" },
  { id: "dots", th: "จุดไข่ปลา" },
  { id: "hearts", th: "หัวใจ" },
];

export const TIPS: { id: TipKind; th: string }[] = [
  { id: "round", th: "หัวกลม · เขียน" },
  { id: "star", th: "หัวดาว" },
  { id: "rosette", th: "กุหลาบครีม" },
  { id: "shell", th: "เปลือกหอย" },
  { id: "leaf", th: "ใบไม้" },
  { id: "bead", th: "เม็ดกลม" },
];

export const SPRINKLES: { id: SprinkleKind; th: string; colors: string[] }[] = [
  { id: "jimmies", th: "เส้นสายรุ้ง", colors: ["#FF8FAB", "#FFD166", "#8AD0B3", "#8EC5FF", "#C3A6FF", "#FFFFFF"] },
  { id: "nonpareils", th: "เม็ดจิ๋ว", colors: ["#FF8FAB", "#FFD166", "#8AD0B3", "#8EC5FF", "#FFFFFF"] },
  { id: "pearls", th: "มุกน้ำตาล", colors: ["#F2E3B3", "#FFFFFF", "#F8C8D4"] },
  { id: "confetti", th: "แผ่นกลม", colors: ["#FF8FAB", "#FFD166", "#8AD0B3", "#C3A6FF"] },
  { id: "stars", th: "ดาวจิ๋ว", colors: ["#FFD166", "#FFFFFF", "#FFB3C7"] },
  { id: "hearts", th: "หัวใจจิ๋ว", colors: ["#FF6B8B", "#FFB3C7", "#FFFFFF"] },
];

export type TopperKind =
  | "strawberry" | "blueberry" | "cherry" | "raspberry" | "kiwi" | "orange" | "macaron" | "chocolate"
  | "pearl" | "rose" | "babysbreath" | "daisy" | "bow" | "heartcookie" | "starcookie" | "crown"
  | "butterfly" | "mint";

export const TOPPERS: { id: TopperKind; th: string; colors?: string[]; group: "fruit" | "sweet" | "flower" | "deco" }[] = [
  { id: "strawberry", th: "สตรอว์เบอร์รี", group: "fruit" },
  { id: "blueberry", th: "บลูเบอร์รี", group: "fruit" },
  { id: "cherry", th: "เชอร์รี", group: "fruit" },
  { id: "raspberry", th: "ราสป์เบอร์รี", group: "fruit" },
  { id: "kiwi", th: "กีวีสไลซ์", group: "fruit" },
  { id: "orange", th: "ส้มสไลซ์", group: "fruit" },
  { id: "macaron", th: "มาการง", colors: ["#FFB3C7", "#B8E0C8", "#C9B8FF", "#FFE08A", "#A8D8FF"], group: "sweet" },
  { id: "chocolate", th: "ช็อกโกแลตชิ้น", group: "sweet" },
  { id: "pearl", th: "มุกใหญ่", colors: ["#F4E6C0", "#FFFFFF", "#F8C8D4"], group: "sweet" },
  { id: "heartcookie", th: "คุกกี้หัวใจ", colors: ["#FF8FAB", "#FFFFFF", "#C9B8FF"], group: "sweet" },
  { id: "starcookie", th: "คุกกี้ดาว", colors: ["#FFD166", "#FFFFFF", "#A8D8FF"], group: "sweet" },
  { id: "rose", th: "กุหลาบครีม", colors: ["#F48FB1", "#E5484D", "#FFFFFF", "#B39DDB", "#FFCC80"], group: "flower" },
  { id: "daisy", th: "เดซี่", colors: ["#FFFFFF", "#FFE08A", "#FFB3C7"], group: "flower" },
  { id: "babysbreath", th: "ยิปโซ", group: "flower" },
  { id: "mint", th: "ใบมินต์", group: "flower" },
  { id: "bow", th: "โบว์", colors: ["#FF8FAB", "#E5484D", "#FFFFFF", "#C9B8FF"], group: "deco" },
  { id: "crown", th: "มงกุฎ", colors: ["#F2C14E", "#E8E8F0", "#FFB3C7"], group: "deco" },
  { id: "butterfly", th: "ผีเสื้อ", colors: ["#A8D8FF", "#FFB3C7", "#C9B8FF", "#FFE08A"], group: "deco" },
];
export const TOPPER_BY_ID = Object.fromEntries(TOPPERS.map((t) => [t.id, t])) as Record<TopperKind, (typeof TOPPERS)[number]>;

export const CANDLES: { id: CandleKind; th: string }[] = [
  { id: "none", th: "ไม่มี" },
  { id: "stick", th: "แท่งเล็ก" },
  { id: "spiral", th: "เกลียว" },
  { id: "number", th: "ตัวเลข" },
];

export const COOKIE_SHAPES: { id: CookieShape; th: string }[] = [
  { id: "plaque", th: "ป้าย" },
  { id: "heart", th: "หัวใจ" },
  { id: "star", th: "ดาว" },
  { id: "cloud", th: "ก้อนเมฆ" },
];

export const CAKE_FONTS: { id: FontId; th: string; cssVar: string; weight: number }[] = [
  { id: "mali", th: "มะลิ", cssVar: "--font-display", weight: 700 },
  { id: "itim", th: "อิ่ม", cssVar: "--font-itim", weight: 400 },
  { id: "sriracha", th: "ลายมือ", cssVar: "--font-sriracha", weight: 400 },
  { id: "chonburi", th: "หัวเรื่อง", cssVar: "--font-chonburi", weight: 400 },
  { id: "caveat", th: "Caveat", cssVar: "--font-caveat", weight: 700 },
  { id: "pacifico", th: "Pacifico", cssVar: "--font-pacifico", weight: 400 },
];

export const CREAM_COLORS = ["#FFF8EE", "#FFE3EA", "#FFC8D6", "#F49AB4", "#FFF1C9", "#F7DD8B", "#DDF0DA", "#B9E2C8", "#DCE9FF", "#A9C9F5", "#E7DEFF", "#C3B0F0", "#6B4130", "#3B2F4A"];
export const PIPE_COLORS = ["#FFFFFF", "#FFC8D6", "#F06292", "#E5484D", "#FFD166", "#8AD0B3", "#6FA86B", "#8EC5FF", "#B39DDB", "#6B4130"];
export const DRIP_COLORS = ["#4A2C21", "#FFFFFF", "#F49AB4", "#F2C14E", "#8AD0B3", "#B39DDB"];
export const BOARD_COLORS = ["#F2D27A", "#FFFFFF", "#F4B7C8", "#C9B8FF", "#B9E2C8", "#E7E2DA"];
export const CAKE_BGS = ["#FFF1E6", "#FFE3EA", "#E7F7EE", "#E5F0FF", "#F1E9FF", "#FFF6D6", "#2E2440"];

/* ------------------------------------------------------------------ limits (payload < 200 KB) */

export const LIMITS = { piping: 120, pipingPoints: 2400, sprinkles: 80, sprinklePoints: 1800, toppers: 40, candles: 24 };

/* ------------------------------------------------------------------ geometry helpers (pure math, shared by editor & scene) */

function rawOutline(shape: CakeShape, n: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    if (shape === "round") pts.push([Math.cos(t), Math.sin(t)]);
    else if (shape === "square") {
      // rounded square (superellipse) so the frosting looks soft
      const c = Math.cos(t), s = Math.sin(t), e = 2 / 8;
      pts.push([Math.sign(c) * Math.pow(Math.abs(c), e) * 0.9, Math.sign(s) * Math.pow(Math.abs(s), e) * 0.9]);
    } else {
      // classic heart curve, lobes at the back (−z), point toward the viewer (+z)
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([x / 16.5, -(y + 2.5) / 16.5]);
    }
  }
  return pts;
}

/** Normalised outline (radius ≈ 1) in the XZ plane, evenly spaced by arc length, counter-clockwise from above. */
export function outline(shape: CakeShape, n = 96): [number, number][] {
  const raw = rawOutline(shape, n * 24);
  const cum = [0];
  for (let i = 1; i <= raw.length; i++) {
    const [ax, az] = raw[i - 1], [bx, bz] = raw[i % raw.length];
    cum.push(cum[i - 1] + Math.hypot(bx - ax, bz - az));
  }
  const total = cum[cum.length - 1];
  const out: [number, number][] = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const d = (i / n) * total;
    while (cum[j + 1] < d) j++;
    const f = (d - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
    const [ax, az] = raw[j], [bx, bz] = raw[(j + 1) % raw.length];
    out.push([ax + (bx - ax) * f, az + (bz - az) * f]);
  }
  return out;
}

/** Distance from the centre to the outline along angle θ (outlines are star-shaped from the centre). */
export function radiusAt(shape: CakeShape, theta: number): number {
  if (shape === "round") return 1;
  const pts = outlineCache(shape);
  const dx = Math.cos(theta), dz = Math.sin(theta);
  let best = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[(i + 1) % pts.length];
    // ray (0,0)+t(dx,dz) vs segment a→b
    const ex = bx - ax, ez = bz - az;
    const den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = (ax * ez - az * ex) / den;
    const s = (ax * dz - az * dx) / den;
    if (t > 0 && s >= 0 && s <= 1) best = Math.max(best, t);
  }
  return best || 1;
}

const _outlines = new Map<CakeShape, [number, number][]>();
export function outlineCache(shape: CakeShape) {
  let o = _outlines.get(shape);
  if (!o) {
    o = outline(shape);
    _outlines.set(shape, o);
  }
  return o;
}

/** Is (u, v) inside the normalised outline, with a margin (0..1) kept clear of the edge? */
export function insideTop(shape: CakeShape, u: number, v: number, margin = 0.08): boolean {
  const r = Math.hypot(u, v);
  if (r < 1e-6) return true;
  return r <= radiusAt(shape, Math.atan2(v, u)) * (1 - margin);
}

/** Pull a point back inside the outline. */
export function clampTop(shape: CakeShape, u: number, v: number, margin = 0.08): [number, number] {
  const r = Math.hypot(u, v);
  if (r < 1e-6) return [u, v];
  const max = radiusAt(shape, Math.atan2(v, u)) * (1 - margin);
  return r <= max ? [u, v] : [(u / r) * max, (v / r) * max];
}

/** World-space layout of each tier: radius, base y and height. */
export function tierLayout(doc: Pick<CakeDoc, "size" | "tiers" | "height">) {
  const base = SIZES.find((s) => s.id === doc.size)?.r ?? 0.78;
  const h = Math.max(8, Math.min(16, doc.height)) * 0.05;
  const out: { r: number; y: number; h: number }[] = [];
  let y = 0;
  for (let i = 0; i < doc.tiers; i++) {
    const r = base * Math.pow(0.7, i);
    const th = h * (i === 0 ? 1 : 0.9);
    out.push({ r, y, h: th });
    y += th;
  }
  return out;
}

/** Default candle spots (normalised top-face coords of the top tier). */
export function autoCandleSpots(count: number, shape: CakeShape): [number, number][] {
  if (count <= 0) return [];
  if (count === 1) return [[0, -0.1]];
  const out: [number, number][] = [];
  const ring = count > 8 ? 0.62 : 0.5;
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (i / count) * Math.PI * 2;
    const k = radiusAt(shape, a);
    out.push([Math.cos(a) * ring * k, Math.sin(a) * ring * k]);
  }
  return out;
}

/* ------------------------------------------------------------------ factories */

let _id = 0;
export const uid = () => `${Date.now().toString(36)}${(_id++).toString(36)}`;

export function newCake(): CakeDoc {
  return {
    v: 1,
    shape: "round",
    size: "1",
    tiers: 1,
    height: 10,
    flavor: "vanilla",
    filling: "buttercream",
    frost: { style: "smooth", color: "#FFF8EE", color2: "#FFC8D6" },
    drip: null,
    border: { top: "none", bottom: "none", color: "#FFFFFF" },
    side: { kind: "none", color: "#FFC8D6" },
    piping: [],
    sprinkles: [],
    toppers: [],
    writing: { text: "", color: "#6B4130", font: "mali", u: 0, v: 0.35, size: 1 },
    cookie: { text: "", shape: "plaque", color: "#FFC8D6" },
    candles: { kind: "none", count: 1, number: "", color: "#FFB3C7", spots: null },
    photo: null,
    board: "#F2D27A",
    background: "#FFF1E6",
    card: { to: "", text: "", from: "" },
    media: { photos: [], voice: null, music: null },
    floating: "",
  };
}

/** Fill in any missing keys (older payloads, friends' partial data). */
export function normalizeCake(p: Partial<CakeDoc> | null | undefined): CakeDoc {
  const base = newCake();
  if (!p) return base;
  return {
    ...base,
    ...p,
    frost: { ...base.frost, ...p.frost },
    border: { ...base.border, ...p.border },
    side: { ...base.side, ...p.side },
    writing: { ...base.writing, ...p.writing },
    cookie: { ...base.cookie, ...p.cookie },
    candles: { ...base.candles, ...p.candles },
    card: { ...base.card, ...p.card },
    media: { ...base.media, ...p.media },
    piping: p.piping ?? [],
    sprinkles: p.sprinkles ?? [],
    toppers: p.toppers ?? [],
  };
}

function ring(count: number, r: number, kind: TopperKind, color: string | undefined, tier: number, start = -Math.PI / 2): Topper[] {
  return Array.from({ length: count }, (_, i) => {
    const a = start + (i / count) * Math.PI * 2;
    return { id: uid(), kind, color, tier, u: Math.cos(a) * r, v: Math.sin(a) * r, rot: a, scale: 1 };
  });
}

function borderDots(n: number, r: number, tip: TipKind, color: string, tier: number): Piping[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { tip, color, tier, face: 0 as Face, pts: [Math.cos(a) * r, Math.sin(a) * r] };
  });
}

/** Five original starter designs. */
export const TEMPLATES: { id: string; th: string; make: () => CakeDoc }[] = [
  {
    id: "birthday",
    th: "วันเกิด",
    make: () => ({
      ...newCake(),
      frost: { style: "smooth", color: "#FFE3EA", color2: "#FFC8D6" },
      border: { top: "shell", bottom: "bead", color: "#FFFFFF" },
      side: { kind: "swag", color: "#F49AB4" },
      toppers: ring(8, 0.72, "strawberry", undefined, 0),
      sprinkles: [{ kind: "jimmies", tier: 0, pts: scatter(70, 0.5, 11) }],
      writing: { text: "HBD", color: "#E5484D", font: "pacifico", u: 0, v: 0.36, size: 1 },
      candles: { kind: "number", count: 1, number: "21", color: "#FF8FAB", spots: null },
    }),
  },
  {
    id: "anniversary",
    th: "ครบรอบ",
    make: () => ({
      ...newCake(),
      shape: "heart",
      frost: { style: "smooth", color: "#FFFFFF", color2: "#FFC8D6" },
      drip: "#F49AB4",
      border: { top: "none", bottom: "ruffle", color: "#FFC8D6" },
      toppers: [
        ...[[-0.35, -0.25], [0.35, -0.25], [0, 0.15]].map(([u, v], i) => ({ id: uid(), kind: "rose" as TopperKind, color: i === 2 ? "#E5484D" : "#F48FB1", tier: 0, u, v, rot: i, scale: 1.2 })),
        ...[[-0.15, -0.05], [0.18, -0.02]].map(([u, v]) => ({ id: uid(), kind: "babysbreath" as TopperKind, tier: 0, u, v, rot: 0, scale: 1 })),
      ],
      writing: { text: "รักนะ", color: "#E5484D", font: "sriracha", u: 0, v: 0.45, size: 0.9 },
      candles: { kind: "spiral", count: 2, number: "", color: "#FFFFFF", spots: null },
    }),
  },
  {
    id: "graduation",
    th: "รับปริญญา",
    make: () => ({
      ...newCake(),
      shape: "square",
      size: "2",
      tiers: 2,
      flavor: "chocolate",
      filling: "ganache",
      frost: { style: "smooth", color: "#FFF8EE", color2: "#F7DD8B" },
      drip: "#F2C14E",
      border: { top: "bead", bottom: "rope", color: "#F2C14E" },
      toppers: [...ring(8, 0.86, "macaron", "#FFB3C7", 0, -Math.PI / 4), { id: uid(), kind: "crown", color: "#F2C14E", tier: 1, u: 0, v: -0.1, rot: 0, scale: 1.2 }],
      cookie: { text: "ยินดีด้วย!", shape: "plaque", color: "#FFF1C9" },
      candles: { kind: "none", count: 1, number: "", color: "#FFD166", spots: null },
    }),
  },
  {
    id: "mom",
    th: "วันแม่",
    make: () => ({
      ...newCake(),
      flavor: "pandan",
      filling: "custard",
      frost: { style: "ombre", color: "#DCE9FF", color2: "#A9C9F5" },
      border: { top: "star", bottom: "star", color: "#FFFFFF" },
      side: { kind: "dots", color: "#FFFFFF" },
      piping: borderDots(10, 0.45, "rosette", "#A9C9F5", 0),
      toppers: [{ id: uid(), kind: "daisy", color: "#FFFFFF", tier: 0, u: 0, v: -0.05, rot: 0, scale: 1.6 }],
      writing: { text: "รักแม่ที่สุด", color: "#3B5BA9", font: "mali", u: 0, v: 0.55, size: 0.75 },
    }),
  },
  {
    id: "mini",
    th: "เค้กมินิ",
    make: () => ({
      ...newCake(),
      size: "mini",
      height: 12,
      flavor: "strawberry",
      filling: "jam",
      frost: { style: "naked", color: "#FFF8EE", color2: "#FFC8D6" },
      border: { top: "bead", bottom: "none", color: "#FFFFFF" },
      toppers: [
        { id: uid(), kind: "strawberry", tier: 0, u: -0.15, v: 0, rot: 0.4, scale: 1.2 },
        { id: uid(), kind: "blueberry", tier: 0, u: 0.2, v: -0.12, rot: 0, scale: 1 },
        { id: uid(), kind: "blueberry", tier: 0, u: 0.28, v: 0.08, rot: 0, scale: 1 },
        { id: uid(), kind: "mint", tier: 0, u: 0.02, v: 0.2, rot: 1, scale: 1 },
      ],
      candles: { kind: "stick", count: 1, number: "", color: "#8EC5FF", spots: null },
    }),
  },
];

/** Deterministic pseudo-random top-face scatter (for templates). */
export function scatter(n: number, maxR: number, seed: number) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * maxR;
    out.push(q(Math.cos(a) * r), q(Math.sin(a) * r), q(rnd() * Math.PI));
  }
  return out;
}

/** Quantise coordinates to keep payloads small. */
export const q = (n: number) => Math.round(n * 1000) / 1000;

export function randomCake(): CakeDoc {
  const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
  const d = newCake();
  d.shape = pick(SHAPES).id;
  d.size = pick(SIZES).id;
  d.tiers = pick([1, 1, 2] as const);
  d.flavor = pick(FLAVORS).id;
  d.filling = pick(FILLINGS).id;
  d.frost = { style: pick(FROST_STYLES).id, color: pick(CREAM_COLORS.slice(0, 12)), color2: pick(CREAM_COLORS.slice(0, 12)) };
  d.drip = Math.random() < 0.4 ? pick(DRIP_COLORS) : null;
  d.border = { top: pick(BORDERS).id, bottom: pick(BORDERS).id, color: pick(PIPE_COLORS) };
  d.side = { kind: pick(SIDES).id, color: pick(PIPE_COLORS) };
  const t = pick(TOPPERS);
  d.toppers = ring(6 + Math.floor(Math.random() * 4), 0.66, t.id, t.colors?.[0], d.tiers - 1);
  d.candles = { kind: pick(["stick", "spiral", "number"] as const), count: 3, number: "1", color: pick(PIPE_COLORS), spots: null };
  return d;
}

export const flavorOf = (id: FlavorId) => FLAVORS.find((f) => f.id === id) ?? FLAVORS[0];
export const fillingOf = (id: FillingId) => FILLINGS.find((f) => f.id === id) ?? FILLINGS[0];

/** What a friend puts on the cake (stored in contributions.flower, < 2 KB). */
export interface CandleGift {
  kind: "candle";
  color: string;
  style: "stick" | "spiral";
}
export const FRIEND_CANDLE_COLORS = ["#FFB3C7", "#8EC5FF", "#FFD166", "#8AD0B3", "#C3A6FF", "#FFFFFF", "#FF8A65"];

/** What the public showcase may show: the design only — no words, photos, names, card or media. (The server strips these again.) */
export function showcaseDesign(doc: CakeDoc): CakeDoc {
  return {
    ...doc,
    writing: { ...doc.writing, text: "" },
    cookie: { ...doc.cookie, text: "" },
    photo: null,
    card: { to: "", text: "", from: "" },
    media: { photos: [], voice: null, music: null },
    floating: "",
  };
}
