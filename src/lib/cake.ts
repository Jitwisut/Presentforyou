// The cake document: one JSON payload drives the editor, the recipient's 3D cake, the showcase and exports.
// Everything placed on the cake is stored in shape-normalised coordinates so it survives size/shape changes:
//   top face  → (u, v) in [-1, 1], scaled by the tier's radius (v points toward the viewer, +z)
//   side face → (angle θ in radians, height fraction 0..1)
import { ownMedia, ownPhotos } from "./ownMedia";
import { CAKE_SHAPES, contourPoint, type CakeShape } from "./cakeShapes";
import { isScene, type SceneKey } from "./skies";

export type { CakeShape } from "./cakeShapes";
export type CakeSize = "mini" | "1" | "2" | "3";
export type FrostStyle = "smooth" | "naked" | "ombre" | "stripes"
  | "rustic" | "comb" | "waves" | "ruffles" | "pleats" | "bands" | "candy" | "marble" | "rainbow";
export type BorderKind = "none" | "shell" | "bead" | "star" | "rope" | "ruffle" | "pearl" | "swirl" | "flower" | "cloud" | "leaf" | "heart";
export type SideKind = "none" | "swag" | "spiral" | "dots" | "hearts" | "pearls" | "bows" | "flowers" | "stars" | "frills" | "vine";
export type TipKind = "round" | "star" | "shell" | "leaf" | "bead" | "rosette" | "swirl" | "flower" | "grass" | "heart" | "cloud";
export type SprinkleKind = "jimmies" | "nonpareils" | "pearls" | "confetti" | "stars" | "hearts" | "gold" | "petals" | "flowers" | "chips" | "snow" | "sugar";
export type CandleKind = "none" | "stick" | "spiral" | "number" | "taper" | "heart" | "star" | "sparkler";
export type CookieShape = "plaque" | "heart" | "star" | "cloud" | "round" | "bear" | "flower" | "arch";
/** missing on cakes made before it existed: the gold scalloped board */
export type BoardStyle = "scallop" | "plate" | "stand" | "wood" | "doily";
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
  boardStyle?: BoardStyle;
  background: string;
  /** missing = plain studio */
  scene?: SceneKey;
  card: { to: string; text: string; from: string };
  media: { photos: string[]; voice: string | null; music: string | null };
  floating: string;
}

/* ------------------------------------------------------------------ catalogs */

export const SHAPES = CAKE_SHAPES;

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
  { id: "rustic", th: "ปาดหยาบ" },
  { id: "comb", th: "หวีร่อง" },
  { id: "waves", th: "หวีคลื่น" },
  { id: "ruffles", th: "ระบายซ้อน" },
  { id: "pleats", th: "จีบตั้ง" },
  { id: "bands", th: "ไล่สีเป็นชั้น" },
  { id: "candy", th: "ลูกกวาดเฉียง" },
  { id: "marble", th: "หินอ่อน" },
  { id: "rainbow", th: "สายรุ้งพาสเทล" },
];

export const BORDERS: { id: BorderKind; th: string }[] = [
  { id: "none", th: "ไม่มี" },
  { id: "shell", th: "เปลือกหอย" },
  { id: "bead", th: "เม็ดกลม" },
  { id: "star", th: "ดาว" },
  { id: "rope", th: "เกลียวเชือก" },
  { id: "ruffle", th: "ระบาย" },
  { id: "pearl", th: "มุกคู่" },
  { id: "swirl", th: "วิปครีม" },
  { id: "flower", th: "ดอกไม้" },
  { id: "cloud", th: "ก้อนเมฆ" },
  { id: "leaf", th: "ใบไม้" },
  { id: "heart", th: "หัวใจ" },
];

export const SIDES: { id: SideKind; th: string }[] = [
  { id: "none", th: "ไม่มี" },
  { id: "swag", th: "เส้นโค้ง" },
  { id: "spiral", th: "เกลียวโค้ง" },
  { id: "dots", th: "จุดไข่ปลา" },
  { id: "hearts", th: "หัวใจ" },
  { id: "pearls", th: "สร้อยมุก" },
  { id: "bows", th: "โบว์ระย้า" },
  { id: "flowers", th: "ดอกไม้" },
  { id: "stars", th: "ดาว" },
  { id: "frills", th: "ชายระบาย" },
  { id: "vine", th: "เถาไม้เลื้อย" },
];

export const TIPS: { id: TipKind; th: string }[] = [
  { id: "round", th: "หัวกลม · เขียน" },
  { id: "star", th: "หัวดาว" },
  { id: "rosette", th: "กุหลาบครีม" },
  { id: "shell", th: "เปลือกหอย" },
  { id: "leaf", th: "ใบไม้" },
  { id: "bead", th: "เม็ดกลม" },
  { id: "swirl", th: "วิปทรงสูง" },
  { id: "flower", th: "ดอกไม้จิ๋ว" },
  { id: "heart", th: "หัวใจ" },
  { id: "cloud", th: "ก้อนเมฆ" },
  { id: "grass", th: "หญ้า" },
];

/** Each grain takes the next colour in turn: never add colours to a kind that sent cakes already use. */
export const SPRINKLES: { id: SprinkleKind; th: string; colors: string[] }[] = [
  { id: "jimmies", th: "เส้นสายรุ้ง", colors: ["#FF8FAB", "#FFD166", "#8AD0B3", "#8EC5FF", "#C3A6FF", "#FFFFFF"] },
  { id: "nonpareils", th: "เม็ดจิ๋ว", colors: ["#FF8FAB", "#FFD166", "#8AD0B3", "#8EC5FF", "#FFFFFF"] },
  { id: "pearls", th: "มุกน้ำตาล", colors: ["#F2E3B3", "#FFFFFF", "#F8C8D4"] },
  { id: "confetti", th: "แผ่นกลม", colors: ["#FF8FAB", "#FFD166", "#8AD0B3", "#C3A6FF"] },
  { id: "stars", th: "ดาวจิ๋ว", colors: ["#FFD166", "#FFFFFF", "#FFB3C7"] },
  { id: "hearts", th: "หัวใจจิ๋ว", colors: ["#FF6B8B", "#FFB3C7", "#FFFFFF"] },
  { id: "gold", th: "ทองคำเปลว", colors: ["#F2C14E", "#F7D98A", "#E3A93A"] },
  { id: "petals", th: "กลีบกุหลาบ", colors: ["#F48FB1", "#FFC8D6", "#E5667F", "#FFE3EA"] },
  { id: "flowers", th: "ดอกไม้จิ๋ว", colors: ["#FFFFFF", "#FFC8D6", "#C9B8FF", "#A8D8FF", "#FFE08A"] },
  { id: "chips", th: "ช็อกชิพ", colors: ["#4A2C21", "#6B4130", "#FFF1DC"] },
  { id: "snow", th: "เกล็ดหิมะ", colors: ["#FFFFFF", "#DCEBFF", "#BFDDF7"] },
  { id: "sugar", th: "น้ำตาลใส", colors: ["#FFFFFF", "#FFDCE6", "#DDF1FF", "#FFF3C9"] },
];

export type TopperKind =
  | "strawberry" | "blueberry" | "cherry" | "raspberry" | "kiwi" | "orange" | "macaron" | "chocolate"
  | "pearl" | "rose" | "babysbreath" | "daisy" | "bow" | "heartcookie" | "starcookie" | "crown"
  | "butterfly" | "mint"
  | "grape" | "peach" | "mango" | "lemon" | "watermelon" | "blackberry" | "lychee"
  | "donut" | "cupcake" | "icecream" | "lollipop" | "sandwich" | "marshmallow" | "wafer" | "pudding" | "chocball"
  | "peony" | "tulip" | "sunflower" | "hydrangea" | "lavender" | "orchid" | "plumeria" | "eucalyptus"
  | "bear" | "bunny" | "cat" | "chick" | "star" | "heart" | "moon" | "cloud" | "rainbow" | "balloon" | "giftbox" | "gradcap" | "ring" | "mushroom";

export type TopperGroup = "fruit" | "sweet" | "flower" | "deco" | "friend";
export const TOPPER_GROUPS: { id: TopperGroup; th: string }[] = [
  { id: "fruit", th: "ผลไม้" }, { id: "sweet", th: "ขนม" }, { id: "flower", th: "ดอกไม้" }, { id: "friend", th: "สัตว์" }, { id: "deco", th: "ของแต่ง" },
];

export const TOPPERS: { id: TopperKind; th: string; colors?: string[]; group: TopperGroup }[] = [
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
  { id: "grape", th: "องุ่น", colors: ["#7B5BB5", "#9CCB6B", "#B23A5E"], group: "fruit" },
  { id: "peach", th: "พีช", group: "fruit" },
  { id: "mango", th: "มะม่วง", group: "fruit" },
  { id: "lemon", th: "เลมอน", group: "fruit" },
  { id: "watermelon", th: "แตงโม", group: "fruit" },
  { id: "blackberry", th: "แบล็กเบอร์รี", group: "fruit" },
  { id: "lychee", th: "ลิ้นจี่", group: "fruit" },
  { id: "donut", th: "โดนัท", colors: ["#FF9DBB", "#6B4130", "#FFFFFF", "#A8D8FF", "#C9B8FF"], group: "sweet" },
  { id: "cupcake", th: "คัปเค้ก", colors: ["#FFC8D6", "#FFFFFF", "#C9B8FF", "#B8E0C8", "#6B4130"], group: "sweet" },
  { id: "icecream", th: "ไอศกรีมคว่ำ", colors: ["#FFB3C7", "#B8E0C8", "#FFF1C9", "#8A5A44", "#C9B8FF"], group: "sweet" },
  { id: "lollipop", th: "อมยิ้ม", colors: ["#FF6F96", "#7FB6FF", "#FFC341", "#9BD6B4", "#B39DDB"], group: "sweet" },
  { id: "sandwich", th: "คุกกี้แซนด์วิช", colors: ["#3B2A2A", "#D9A066", "#F48FB1"], group: "sweet" },
  { id: "marshmallow", th: "มาร์ชแมลโลว์", colors: ["#FFFFFF", "#FFC8D6", "#CDE6FF"], group: "sweet" },
  { id: "wafer", th: "เวเฟอร์สติ๊ก", colors: ["#6B4130", "#F48FB1", "#8AD0B3"], group: "sweet" },
  { id: "pudding", th: "พุดดิ้ง", group: "sweet" },
  { id: "chocball", th: "ช็อกบอลทอง", colors: ["#E3B04B", "#F48FB1", "#6B4130"], group: "sweet" },
  { id: "peony", th: "พีโอนี", colors: ["#FFB7C9", "#FFFFFF", "#F48FB1", "#FFD9C2"], group: "flower" },
  { id: "tulip", th: "ทิวลิป", colors: ["#FF9AB0", "#FFD166", "#C3A3F7", "#FFFFFF", "#E5484D"], group: "flower" },
  { id: "sunflower", th: "ทานตะวัน", colors: ["#FFC93C", "#FFE08A"], group: "flower" },
  { id: "hydrangea", th: "ไฮเดรนเยีย", colors: ["#A9C5FF", "#FFC8D6", "#C9B8FF", "#FFFFFF"], group: "flower" },
  { id: "lavender", th: "ลาเวนเดอร์", colors: ["#A98BE8", "#C9B8FF"], group: "flower" },
  { id: "orchid", th: "กล้วยไม้", colors: ["#FFFFFF", "#F3A6CF", "#C79BEA"], group: "flower" },
  { id: "plumeria", th: "ลีลาวดี", colors: ["#FFFFFF", "#FFC8D6", "#FFE08A"], group: "flower" },
  { id: "eucalyptus", th: "ใบยูคาลิปตัส", group: "flower" },
  { id: "bear", th: "หมี", colors: ["#C98F62", "#F6E3C8", "#8A5A44", "#FFC8D6"], group: "friend" },
  { id: "bunny", th: "กระต่าย", colors: ["#FFFFFF", "#FFD6E0", "#D9B99B", "#CFC7DA"], group: "friend" },
  { id: "cat", th: "แมว", colors: ["#F3B274", "#FFFFFF", "#8D8A99", "#4A4550"], group: "friend" },
  { id: "chick", th: "ลูกเจี๊ยบ", colors: ["#FFDB5C", "#FFFFFF"], group: "friend" },
  { id: "star", th: "ดาวตั้ง", colors: ["#F2C14E", "#FFFFFF", "#FFB3C7", "#A8D8FF"], group: "deco" },
  { id: "heart", th: "หัวใจตั้ง", colors: ["#E5484D", "#FF8FAB", "#FFFFFF", "#F2C14E"], group: "deco" },
  { id: "moon", th: "พระจันทร์", colors: ["#FFE9A8", "#FFFFFF", "#C9B8FF"], group: "deco" },
  { id: "cloud", th: "ก้อนเมฆ", colors: ["#FFFFFF", "#DCE9FF", "#FFE3EA"], group: "deco" },
  { id: "rainbow", th: "สายรุ้ง", group: "deco" },
  { id: "balloon", th: "ลูกโป่ง", colors: ["#FF8FAB", "#8EC5FF", "#FFD166", "#C9B8FF", "#8AD0B3"], group: "deco" },
  { id: "giftbox", th: "กล่องของขวัญ", colors: ["#FF8FAB", "#8EC5FF", "#FFD166", "#8AD0B3", "#E5484D"], group: "deco" },
  { id: "gradcap", th: "หมวกรับปริญญา", colors: ["#3B2F4A", "#2F3F6B", "#7A2E3A"], group: "deco" },
  { id: "ring", th: "แหวนเพชร", colors: ["#F2C14E", "#E3E3EC", "#EDB3A2"], group: "deco" },
  { id: "mushroom", th: "เห็ด", colors: ["#E5484D", "#FFB3C7", "#C98F62"], group: "deco" },
];
export const TOPPER_BY_ID = Object.fromEntries(TOPPERS.map((t) => [t.id, t])) as Record<TopperKind, (typeof TOPPERS)[number]>;

export const CANDLES: { id: CandleKind; th: string }[] = [
  { id: "none", th: "ไม่มี" },
  { id: "stick", th: "แท่งเล็ก" },
  { id: "spiral", th: "เกลียว" },
  { id: "number", th: "ตัวเลข" },
  { id: "taper", th: "เรียวสีทอง" },
  { id: "heart", th: "หัวใจ" },
  { id: "star", th: "ดาว" },
  { id: "sparkler", th: "ไฟเย็น" },
];

export const COOKIE_SHAPES: { id: CookieShape; th: string }[] = [
  { id: "plaque", th: "ป้าย" },
  { id: "heart", th: "หัวใจ" },
  { id: "star", th: "ดาว" },
  { id: "cloud", th: "ก้อนเมฆ" },
  { id: "round", th: "วงกลม" },
  { id: "arch", th: "ป้ายโค้ง" },
  { id: "bear", th: "หน้าหมี" },
  { id: "flower", th: "ดอกไม้" },
];

export const BOARD_STYLES: { id: BoardStyle; th: string }[] = [
  { id: "scallop", th: "ฐานหยัก" },
  { id: "plate", th: "จานเรียบ" },
  { id: "stand", th: "แท่นสูง" },
  { id: "wood", th: "แผ่นไม้" },
  { id: "doily", th: "กระดาษลูกไม้" },
];

export const CAKE_FONTS: { id: FontId; th: string; cssVar: string; weight: number }[] = [
  { id: "mali", th: "มะลิ", cssVar: "--font-display", weight: 700 },
  { id: "itim", th: "อิ่ม", cssVar: "--font-itim", weight: 400 },
  { id: "sriracha", th: "ลายมือ", cssVar: "--font-sriracha", weight: 400 },
  { id: "chonburi", th: "หัวเรื่อง", cssVar: "--font-chonburi", weight: 400 },
  { id: "caveat", th: "Caveat", cssVar: "--font-caveat", weight: 700 },
  { id: "pacifico", th: "Pacifico", cssVar: "--font-pacifico", weight: 400 },
];

export const CREAM_COLORS = ["#FFF8EE", "#FFE3EA", "#FFC8D6", "#F49AB4", "#FFF1C9", "#F7DD8B", "#DDF0DA", "#B9E2C8", "#DCE9FF", "#A9C9F5", "#E7DEFF", "#C3B0F0", "#6B4130", "#3B2F4A", "#FFD9C2", "#F7A072", "#E5667F", "#8FB996", "#5E7FC4", "#8C7DB9"];
export const PIPE_COLORS = ["#FFFFFF", "#FFC8D6", "#F06292", "#E5484D", "#FFD166", "#8AD0B3", "#6FA86B", "#8EC5FF", "#B39DDB", "#6B4130", "#F2C14E", "#FFF1C9", "#F7A072", "#5E7FC4", "#3B2F4A"];
export const DRIP_COLORS = ["#4A2C21", "#FFFFFF", "#F49AB4", "#F2C14E", "#8AD0B3", "#B39DDB", "#C98B4F", "#E5484D", "#8EC5FF", "#2F2740"];
export const BOARD_COLORS = ["#F2D27A", "#FFFFFF", "#F4B7C8", "#C9B8FF", "#B9E2C8", "#E7E2DA", "#A9C9F5", "#C89B6D", "#3B2F4A"];
export const CAKE_BGS = ["#FFF1E6", "#FFE3EA", "#E7F7EE", "#E5F0FF", "#F1E9FF", "#FFF6D6", "#2E2440", "#FFD9C2", "#DDEBE3", "#2F3F6B"];

/* ------------------------------------------------------------------ limits (payload < 200 KB) */

export const LIMITS = { piping: 120, pipingPoints: 2400, sprinkles: 80, sprinklePoints: 1800, toppers: 40, candles: 24 };

/* ------------------------------------------------------------------ geometry helpers (pure math, shared by editor & scene) */

/** Normalised outline (radius ≈ 1) in the XZ plane, evenly spaced by arc length, counter-clockwise from above. */
export function outline(shape: CakeShape, n = 96): [number, number][] {
  const samples = n * 24;
  const raw = Array.from({ length: samples }, (_, i) => contourPoint(shape, i / samples));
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
    boardStyle: BOARD_STYLES.find(({ id }) => id === p.boardStyle)?.id,
    scene: isScene(p.scene) ? p.scene : undefined,
    shape: SHAPES.find(({ id }) => id === p.shape)?.id ?? base.shape,
    frost: { ...base.frost, ...p.frost },
    border: { ...base.border, ...p.border },
    side: { ...base.side, ...p.side },
    writing: { ...base.writing, ...p.writing },
    cookie: { ...base.cookie, ...p.cookie },
    candles: { ...base.candles, ...p.candles },
    card: { ...base.card, ...p.card },
    photo: ownMedia(p.photo),
    media: { ...base.media, ...p.media, photos: ownPhotos(p.media?.photos, 4), voice: ownMedia(p.media?.voice) },
    piping: p.piping ?? [],
    sprinkles: p.sprinkles ?? [],
    toppers: (p.toppers ?? []).filter((t) => Object.hasOwn(TOPPER_BY_ID, t.kind)),
  };
}

function ring(count: number, r: number, kind: TopperKind, color: string | undefined, tier: number, start = -Math.PI / 2): Topper[] {
  return Array.from({ length: count }, (_, i) => {
    const a = start + (i / count) * Math.PI * 2;
    return { id: uid(), kind, color, tier, u: Math.cos(a) * r, v: Math.sin(a) * r, rot: a, scale: 1 };
  });
}

const one = (kind: TopperKind, color: string | undefined, u: number, v: number, scale: number, tier = 0): Topper => ({ id: uid(), kind, color, tier, u, v, rot: 0, scale });

function borderDots(n: number, r: number, tip: TipKind, color: string, tier: number): Piping[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { tip, color, tier, face: 0 as Face, pts: [Math.cos(a) * r, Math.sin(a) * r] };
  });
}

/** Original starter designs. */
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
  {
    id: "garden",
    th: "สวนดอกไม้",
    make: () => ({
      ...newCake(),
      height: 12,
      boardStyle: "stand",
      board: "#FFFFFF",
      frost: { style: "waves", color: "#FFF8EE", color2: "#FFC8D6" },
      border: { top: "leaf", bottom: "pearl", color: "#FFFFFF" },
      side: { kind: "vine", color: "#FFC8D6" },
      toppers: [
        one("peony", "#FFB7C9", -0.3, -0.12, 1.15), one("hydrangea", "#A9C5FF", 0.18, -0.3, 1.1), one("rose", "#F48FB1", 0.32, 0.12, 1.1),
        one("lavender", "#A98BE8", -0.02, -0.48, 1.1), one("daisy", "#FFFFFF", -0.02, 0.2, 1), one("eucalyptus", undefined, -0.5, 0.2, 1), one("butterfly", "#FFE08A", 0.5, -0.3, 1),
      ],
    }),
  },
  {
    id: "bear",
    th: "หมีน้อยบนเมฆ",
    make: () => ({
      ...newCake(),
      scene: "night",
      frost: { style: "bands", color: "#FFFFFF", color2: "#A9C9F5" },
      border: { top: "cloud", bottom: "cloud", color: "#FFFFFF" },
      side: { kind: "stars", color: "#F2C14E" },
      sprinkles: [{ kind: "snow", tier: 0, pts: scatter(40, 0.7, 23) }],
      toppers: [one("bear", "#F6E3C8", 0, 0.16, 1.6), one("moon", "#FFE9A8", -0.3, -0.28, 1.5), one("cloud", "#FFFFFF", 0.42, -0.16, 1.2), one("star", "#F2C14E", 0.12, -0.46, 1)],
    }),
  },
  {
    id: "fruit",
    th: "ผลไม้เต็มหน้า",
    make: () => ({
      ...newCake(),
      frost: { style: "comb", color: "#FFFFFF", color2: "#FFC8D6" },
      border: { top: "swirl", bottom: "shell", color: "#FFFFFF" },
      boardStyle: "plate",
      board: "#FFFFFF",
      toppers: [
        ...ring(5, 0.44, "strawberry", undefined, 0), one("mango", undefined, 0, 0, 1.3), one("kiwi", undefined, -0.24, 0.22, 1), one("orange", undefined, 0.24, 0.22, 1),
        one("grape", "#9CCB6B", -0.2, -0.2, 0.9), one("blackberry", undefined, 0.22, -0.18, 1), one("mint", undefined, 0.02, 0.32, 1),
      ],
    }),
  },
  {
    id: "wedding",
    th: "แต่งงาน",
    make: () => ({
      ...newCake(),
      size: "2",
      tiers: 3,
      height: 11,
      boardStyle: "stand",
      board: "#FFFFFF",
      frost: { style: "rustic", color: "#FFFFFF", color2: "#FFC8D6" },
      border: { top: "none", bottom: "pearl", color: "#FFF1DC" },
      side: { kind: "pearls", color: "#FFFFFF" },
      toppers: [
        one("ring", "#F2C14E", 0, 0.1, 1.7, 2), one("orchid", "#FFFFFF", -0.68, 0.46, 0.9, 1), one("rose", "#FFFFFF", -0.45, 0.72, 0.9, 1),
        one("peony", "#FFFFFF", 0.62, 0.6, 0.9, 0), one("rose", "#FFCC80", 0.82, 0.3, 0.9, 0), one("eucalyptus", undefined, 0.36, 0.8, 0.9, 0),
      ],
    }),
  },
  {
    id: "party",
    th: "ปาร์ตี้สายรุ้ง",
    make: () => ({
      ...newCake(),
      scene: "confetti",
      height: 12,
      frost: { style: "rainbow", color: "#FFFFFF", color2: "#FFC8D6" },
      border: { top: "cloud", bottom: "swirl", color: "#FFFFFF" },
      sprinkles: [{ kind: "confetti", tier: 0, pts: scatter(50, 0.7, 31) }],
      toppers: [one("rainbow", undefined, 0, -0.28, 1.9), one("balloon", "#8EC5FF", -0.5, -0.1, 1.3), one("lollipop", "#FF6F96", 0.5, -0.08, 1.1), one("donut", "#C9B8FF", -0.24, 0.32, 1), one("cupcake", "#FFC8D6", 0.24, 0.32, 1)],
      candles: { kind: "sparkler", count: 1, number: "", color: "#FFD166", spots: [[0, 0.08]] },
    }),
  },
  {
    id: "choco",
    th: "ช็อกโกแลตล้วน",
    make: () => ({
      ...newCake(),
      flavor: "chocolate",
      filling: "ganache",
      boardStyle: "wood",
      board: "#C98F62",
      frost: { style: "pleats", color: "#8A5A44", color2: "#6B4130" },
      drip: "#4A2C21",
      border: { top: "swirl", bottom: "bead", color: "#FFF1DC" },
      sprinkles: [{ kind: "gold", tier: 0, pts: scatter(26, 0.6, 41) }],
      toppers: [one("chocball", "#E3B04B", -0.2, 0.12, 1.2), one("sandwich", "#3B2A2A", 0.22, -0.1, 1.2), one("wafer", "#6B4130", -0.12, -0.26, 1.2), one("chocolate", undefined, 0.2, 0.26, 1.1), one("strawberry", undefined, 0.02, 0.02, 1.2)],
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
  d.boardStyle = pick(BOARD_STYLES).id;
  // small things in a ring, sometimes one big thing in the middle
  const t = pick(TOPPERS.filter((x) => x.group === "fruit" || x.group === "sweet")), big = pick(TOPPERS.filter((x) => x.group === "friend" || x.group === "deco"));
  d.toppers = ring(6 + Math.floor(Math.random() * 4), 0.66, t.id, t.colors?.[0], d.tiers - 1);
  if (Math.random() < 0.6) d.toppers.push(one(big.id, big.colors?.[0], 0, 0.12, 1.5, d.tiers - 1));
  d.candles = { kind: pick(["stick", "spiral", "number", "taper", "heart", "star"] as const), count: 3, number: "1", color: pick(PIPE_COLORS), spots: null };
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

export interface CandleSpec {
  id: string;
  type: Exclude<CandleKind, "none" | "number"> | "digit";
  ch?: string;
  color: string;
  tier: number;
  u: number;
  v: number;
  /** friend's name for wish candles */
  by?: string;
}

/** Every flame on the cake, the sender's own candles first, then one per friend. */
export function candleList(doc: CakeDoc, friends: { name: string; flower: CandleGift }[] = []): CandleSpec[] {
  const top = doc.tiers - 1;
  const out: CandleSpec[] = [];
  const c = doc.candles;
  if (c.kind === "number") {
    const chars = (c.number || "").replace(/\D/g, "").slice(0, 3).split("");
    const [cu, cv] = c.spots?.[0] ?? [0, -0.32];
    const tier = tierLayout(doc)[top];
    const w = 0.21 / tier.r;
    chars.forEach((ch, i) => out.push({ id: `n${i}`, type: "digit", ch, color: c.color, tier: top, u: cu + (i - (chars.length - 1) / 2) * w, v: cv }));
  } else if (c.kind !== "none") {
    const spots = c.spots ?? autoCandleSpots(c.count, doc.shape);
    spots.forEach(([u, v], i) => out.push({ id: `c${i}`, type: c.kind as CandleSpec["type"], color: c.color, tier: top, u, v }));
  }
  const n = friends.length;
  friends.forEach((f, i) => {
    // first friend's candle at the front, the rest spread evenly around
    const a = Math.PI / 2 + (i / Math.max(n, 1)) * Math.PI * 2 + (n > 1 ? 0.3 : 0);
    const k = radiusAt(doc.shape, a) * (n > 10 ? 0.8 : 0.74);
    out.push({ id: `f${i}`, type: f.flower.style === "spiral" ? "spiral" : "stick", color: f.flower.color, tier: top, u: Math.cos(a) * k, v: Math.sin(a) * k, by: f.name });
  });
  return out;
}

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
