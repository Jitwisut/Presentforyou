// บอกรัก (ask): a 3D pop-up book. Each page of the story is a spread (a standing "wall" page with the words,
// a flat "floor" page with paper pop-ups), and the last spread asks the big question with a Yes button
// and a No button that can never be pressed. One JSON payload drives the builder, the recipient's book and exports.

import type { StartDesign } from "./start";
import { ownMedia, ownPhotos } from "./ownMedia";
import { isScene, type SceneKey } from "./skies";
import { PATTERNS as TILES, TRIMS, type PatternId as TileId, type TrimId } from "./strip";

export type PageKind = "words" | "photo" | "quiz" | "count";
export type CoverId = "strawberry" | "lilac" | "mint" | "sky" | "butter" | "peach" | "cream" | "cherry"
  | "blush" | "coral" | "berry" | "wine" | "navy" | "teal" | "forest" | "cocoa" | "periwinkle" | "charcoal" | "snowy" | "latte";
export type PatternId = "plain" | "dots" | "hearts" | "stripes" | "gingham" | "stars" | NewTile;
type NewTile = Exclude<TileId, "none" | "dots" | "grid" | "stripes" | "gingham" | "hearts" | "confetti" | "stars">;
/** what the cover is bound in */
export type SkinId = "linen" | "denim" | "marble" | "glitter" | "kraft" | "velvet" | "foil";
/** the shape the title sits on */
export type LabelId = "heart" | "cloud" | "oval" | "scallop" | "banner" | "arch" | "ticket" | "none";
/** what is tied around the cover */
export type TieId = "bow" | "seal" | "lace" | "belt" | "pearls" | "washi";
export type PageFrame = "clean" | "double" | "lace" | TrimId;
export type StageId = "none" | "meadow" | "camp" | "sea" | "clouds" | "city" | "temple" | "cafe" | "fair" | "castle" | "woods" | "hearts" | "snow" | "space" | "party" | "lights";
/** paper shapes floating behind the book */
export type DriftId = "none" | "hearts" | "garden" | "night" | "sky" | "party" | "sweets";
/** what rains down after Yes */
export type RainId = "petals" | "stars" | "paper" | "gold" | "snow" | "bubbles";
export type FontId = "mali" | "itim" | "sriracha";
export type PropId =
  | "heart" | "hearts" | "flower" | "tulip" | "daisy" | "star" | "moon" | "sun" | "cloud" | "rainbow"
  | "balloon" | "gift" | "cake" | "cupcake" | "ring" | "letter" | "bear" | "cat" | "bunny" | "house"
  | "tree" | "xmas" | "snow" | "sparkle" | "music" | "rice" | "boba" | "coffee" | "gradcap" | "crown"
  | "butterfly" | "camera" | NewProp;
export type NewProp =
  | "arrowheart" | "lock" | "lips" | "wings" | "rose" | "sunflower" | "lavender" | "sakura" | "cactus" | "plant" | "mushroom" | "clover"
  | "dog" | "panda" | "penguin" | "duck" | "fox" | "frog" | "whale" | "elephant"
  | "icecream" | "donut" | "strawberry" | "pizza" | "noodles" | "mango" | "lollipop" | "popcorn"
  | "plane" | "tuktuk" | "tent" | "hotair" | "suitcase" | "palm" | "boat" | "cheers" | "lantern" | "partyhat" | "trophy" | "angpao";

export interface Quiz {
  choices: string[];
  answer: number;
  /** shown when they pick the right one */
  right: string;
  /** shown when they pick a wrong one (they can try again) */
  wrong: string;
}

export interface AskPage {
  id: string;
  kind: PageKind;
  title: string;
  body: string;
  /** photo pages: up to 3 photos, standing up as polaroids */
  photos: string[];
  /** paper pop-ups on the floor page (up to 5, or 2 beside photos) */
  props: PropId[];
  /** quiz pages: the title is the question */
  quiz: Quiz | null;
  /** count pages: "we've known each other for N days" since this date (YYYY-MM-DD) */
  since: string | null;
  /** scenery standing behind and in front of the pop-ups */
  stage?: StageId;
}

export interface Ticket {
  on: boolean;
  title: string;
  /** YYYY-MM-DD and HH:MM as the sender typed them (their local time) */
  date: string;
  time: string;
  /** the same moment as an absolute ISO time (computed in the sender's browser), null without a date */
  at: string | null;
  place: string;
  note: string;
}

export interface AskDoc {
  v: 1;
  template: TemplateId;
  cover: { title: string; color: CoverId; pattern: PatternId; skin?: SkinId; label?: LabelId; tie?: TieId; charms?: PropId[] };
  paper: string;
  font: FontId;
  background: string;
  /** The rest of the look is optional: a book without it is the plain one we have always made. */
  scene?: SceneKey;
  frame?: PageFrame;
  print?: NewTile;
  drift?: DriftId;
  rain?: RainId;
  pages: AskPage[];
  question: {
    text: string;
    yes: string;
    no: string;
    /** what the No button says as they keep trying (the app cycles through these) */
    pleas: string[];
    props: PropId[];
    stage?: StageId;
  };
  /** the last spread, after Yes */
  done: { title: string; body: string };
  ticket: Ticket;
  /** Draft preferences only. Access is determined by the server's ask_plan. */
  dateOptions?: { title: string; note: string }[];
  card: { to: string; from: string };
  media: { voice: string | null; music: string | null };
  /** ask the recipient (opt-in) to send back a short front-camera clip of them answering */
  clip: boolean;
}

/* ------------------------------------------------------------------ catalogs */

export const LIMITS = { pages: 8, title: 40, body: 160, choice: 24, plea: 24, props: 5, besidePhotos: 2, besideQuestion: 2, charms: 3, photos: 3, pleas: 10 };

export interface CoverDef { id: CoverId; th: string; color: string; accent: string; ink: string; /** too light to draw with: lines and tickets use the accent */ pale?: true }
export const COVERS: CoverDef[] = [
  { id: "strawberry", th: "สตรอว์เบอร์รี", color: "#FF9EB5", accent: "#FFFFFF", ink: "#5A2A3A" },
  { id: "cherry", th: "เชอร์รี", color: "#E8607A", accent: "#FFE3EA", ink: "#FFFFFF" },
  { id: "lilac", th: "ม่วงลาเวนเดอร์", color: "#C3A6FF", accent: "#FFFFFF", ink: "#3B2F4A" },
  { id: "mint", th: "มิ้นต์", color: "#9FDCC0", accent: "#FFFFFF", ink: "#24453A" },
  { id: "sky", th: "ฟ้า", color: "#9CCBF0", accent: "#FFFFFF", ink: "#23405A" },
  { id: "butter", th: "เนย", color: "#FFE08A", accent: "#FFFFFF", ink: "#5A4520" },
  { id: "peach", th: "พีช", color: "#FFC1A1", accent: "#FFFFFF", ink: "#5A3424" },
  { id: "cream", th: "ครีม", color: "#FFF3DC", accent: "#FF9EB5", ink: "#3B2F4A", pale: true },
  { id: "blush", th: "ชมพูกลีบบัว", color: "#FCE3E9", accent: "#EE86A2", ink: "#5A2A3A", pale: true },
  { id: "snowy", th: "ขาวหิมะ", color: "#FFFFFF", accent: "#8FB8E8", ink: "#33455E", pale: true },
  { id: "latte", th: "ลาเต้", color: "#EAD9C6", accent: "#B98A64", ink: "#4E3828", pale: true },
  { id: "coral", th: "ส้มปะการัง", color: "#FF9179", accent: "#FFF1EA", ink: "#5C2618" },
  { id: "berry", th: "เบอร์รี", color: "#C2527F", accent: "#FFE0EC", ink: "#FFFFFF" },
  { id: "wine", th: "ไวน์แดง", color: "#8E3B52", accent: "#F6CFA0", ink: "#FFF3E8" },
  { id: "cocoa", th: "โกโก้", color: "#9A6B52", accent: "#FFE9CF", ink: "#FFF6EC" },
  { id: "forest", th: "เขียวป่า", color: "#4C8069", accent: "#F3E3B4", ink: "#FBF6E4" },
  { id: "teal", th: "เขียวทะเล", color: "#64BDB6", accent: "#FFFFFF", ink: "#173F3C" },
  { id: "periwinkle", th: "ฟ้าม่วง", color: "#92A5EE", accent: "#FFFFFF", ink: "#26305C" },
  { id: "navy", th: "น้ำเงินคืนดาว", color: "#3D4A7A", accent: "#FFE3A0", ink: "#FFF8E4" },
  { id: "charcoal", th: "ชาร์โคล", color: "#544D63", accent: "#F7C6D4", ink: "#FFF5F8" },
];
export const COVER_BY_ID = Object.fromEntries(COVERS.map((c) => [c.id, c])) as Record<CoverId, CoverDef>;
/** The colour a cover lends to lines, badges and the ticket. */
export const tintOf = (c: CoverDef) => (c.pale ? c.accent : c.color);

export const PRINTS = TILES.slice(8) as { id: NewTile; th: string }[];
export const PATTERNS: { id: PatternId; th: string }[] = [
  { id: "plain", th: "เรียบ" }, { id: "dots", th: "จุด" }, { id: "hearts", th: "หัวใจ" },
  { id: "stripes", th: "ริ้ว" }, { id: "gingham", th: "ตาราง" }, { id: "stars", th: "ดาว" },
  ...PRINTS,
];

export const PAPERS = ["#FFFBF4", "#FFFFFF", "#FFEFF3", "#F4EEFF", "#EDF8F1", "#EEF5FF", "#FFF7DA",
  "#FFEDE0", "#F6E9DA", "#E6F6F4", "#FBE6F4", "#ECEBFB", "#F0F4DC"];
export const ASK_BGS = ["#FDE8EF", "#F3EDFF", "#EAF4FF", "#EEF8E8", "#FFF8D9", "#FFF1E6", "#F2E6DA", "#FFFFFF",
  "#F9D5DE", "#DDD3F7", "#CFE6F7", "#CDE9DA", "#FFE7AE", "#FFD6C2", "#D9DEE8", "#E9D3E6"];

export const SKINS: { id: SkinId; th: string }[] = [
  { id: "linen", th: "ผ้าลินิน" }, { id: "denim", th: "ยีนส์" }, { id: "velvet", th: "กำมะหยี่" }, { id: "marble", th: "หินอ่อน" },
  { id: "glitter", th: "กลิตเตอร์" }, { id: "foil", th: "ฟอยล์ทอง" }, { id: "kraft", th: "กระดาษคราฟต์" },
];
export const LABELS: { id: LabelId; th: string }[] = [
  { id: "heart", th: "หัวใจ" }, { id: "cloud", th: "ก้อนเมฆ" }, { id: "oval", th: "วงรี" }, { id: "scallop", th: "ขอบหยัก" },
  { id: "banner", th: "ริบบิ้น" }, { id: "arch", th: "ซุ้มโค้ง" }, { id: "ticket", th: "ตั๋ว" }, { id: "none", th: "พิมพ์บนปก" },
];
export const TIES: { id: TieId; th: string }[] = [
  { id: "bow", th: "โบว์ซาติน" }, { id: "seal", th: "ตราครั่ง" }, { id: "lace", th: "แถบลูกไม้" },
  { id: "belt", th: "สายหนัง" }, { id: "pearls", th: "สร้อยมุก" }, { id: "washi", th: "วาชิเทป" },
];
export const PAGE_FRAMES: { id: PageFrame; th: string }[] = [
  { id: "clean", th: "ไม่มีกรอบ" }, { id: "double", th: "เส้นคู่" }, { id: "lace", th: "ลูกไม้" }, ...TRIMS,
];
export const STAGES: { id: StageId; th: string }[] = [
  { id: "none", th: "ไม่มีฉาก" }, { id: "meadow", th: "ทุ่งดอกไม้" }, { id: "camp", th: "แคมป์ภูเขา" }, { id: "sea", th: "ชายทะเล" },
  { id: "clouds", th: "เหนือเมฆ" }, { id: "city", th: "เมืองกลางคืน" }, { id: "temple", th: "วัดกับโคมลอย" }, { id: "cafe", th: "ถนนคาเฟ่" },
  { id: "fair", th: "สวนสนุก" }, { id: "castle", th: "ปราสาท" }, { id: "woods", th: "ป่าสน" }, { id: "hearts", th: "ซุ้มหัวใจ" },
  { id: "snow", th: "หมู่บ้านหิมะ" }, { id: "space", th: "อวกาศ" }, { id: "party", th: "ปาร์ตี้วันเกิด" }, { id: "lights", th: "สวนไฟราว" },
];
export const DRIFTS: { id: DriftId; th: string; items: PropId[] }[] = [
  { id: "none", th: "ไม่มี", items: [] }, { id: "hearts", th: "หัวใจ", items: ["heart", "wings", "hearts", "arrowheart", "heart", "lips"] },
  { id: "garden", th: "ดอกไม้กับผีเสื้อ", items: ["butterfly", "flower", "sakura", "butterfly", "daisy", "clover"] }, { id: "night", th: "ดาวกับพระจันทร์", items: ["moon", "star", "sparkle", "star", "cloud", "sparkle"] },
  { id: "sky", th: "ท้องฟ้า", items: ["hotair", "cloud", "plane", "rainbow", "cloud", "balloon"] }, { id: "party", th: "ปาร์ตี้", items: ["balloon", "gift", "sparkle", "partyhat", "balloon", "cupcake"] },
  { id: "sweets", th: "ของหวาน", items: ["donut", "strawberry", "lollipop", "icecream", "cupcake", "strawberry"] },
];
export const RAINS: { id: RainId; th: string }[] = [
  { id: "petals", th: "กลีบดอกไม้" }, { id: "stars", th: "ดาว" }, { id: "paper", th: "กระดาษสี" }, { id: "gold", th: "แผ่นทอง" }, { id: "snow", th: "หิมะ" }, { id: "bubbles", th: "ฟองสบู่" },
];

export const FONTS: { id: FontId; th: string; cssVar: string; weight: number }[] = [
  { id: "mali", th: "มะลิ", cssVar: "--font-display", weight: 700 },
  { id: "itim", th: "อิ่ม", cssVar: "--font-itim", weight: 400 },
  { id: "sriracha", th: "ศรีราชา", cssVar: "--font-sriracha", weight: 400 },
];

export interface PropDef { id: PropId; th: string; emoji: string }
export const PROPS: PropDef[] = [
  { id: "heart", th: "หัวใจ", emoji: "💗" }, { id: "hearts", th: "หัวใจคู่", emoji: "💕" },
  { id: "flower", th: "ดอกไม้", emoji: "🌸" }, { id: "tulip", th: "ทิวลิป", emoji: "🌷" },
  { id: "daisy", th: "เดซี่", emoji: "🌼" }, { id: "star", th: "ดาว", emoji: "⭐" },
  { id: "moon", th: "พระจันทร์", emoji: "🌙" }, { id: "sun", th: "พระอาทิตย์", emoji: "☀️" },
  { id: "cloud", th: "ก้อนเมฆ", emoji: "☁️" }, { id: "rainbow", th: "รุ้ง", emoji: "🌈" },
  { id: "balloon", th: "ลูกโป่ง", emoji: "🎈" }, { id: "gift", th: "กล่องของขวัญ", emoji: "🎁" },
  { id: "cake", th: "เค้ก", emoji: "🎂" }, { id: "cupcake", th: "คัพเค้ก", emoji: "🧁" },
  { id: "ring", th: "แหวน", emoji: "💍" }, { id: "letter", th: "จดหมาย", emoji: "💌" },
  { id: "bear", th: "หมี", emoji: "🐻" }, { id: "cat", th: "แมว", emoji: "🐱" },
  { id: "bunny", th: "กระต่าย", emoji: "🐰" }, { id: "house", th: "บ้าน", emoji: "🏠" },
  { id: "tree", th: "ต้นไม้", emoji: "🌳" }, { id: "xmas", th: "ต้นคริสต์มาส", emoji: "🎄" },
  { id: "snow", th: "เกล็ดหิมะ", emoji: "❄️" }, { id: "sparkle", th: "ประกาย", emoji: "✨" },
  { id: "music", th: "ตัวโน้ต", emoji: "🎵" }, { id: "rice", th: "ข้าว", emoji: "🍚" },
  { id: "boba", th: "ชานม", emoji: "🧋" }, { id: "coffee", th: "กาแฟ", emoji: "☕" },
  { id: "gradcap", th: "หมวกบัณฑิต", emoji: "🎓" }, { id: "crown", th: "มงกุฎ", emoji: "👑" },
  { id: "butterfly", th: "ผีเสื้อ", emoji: "🦋" }, { id: "camera", th: "กล้อง", emoji: "📷" },
  { id: "arrowheart", th: "หัวใจปักศร", emoji: "💘" }, { id: "lock", th: "กุญแจหัวใจ", emoji: "🔐" }, { id: "lips", th: "จุ๊บ", emoji: "💋" }, { id: "wings", th: "หัวใจมีปีก", emoji: "💖" },
  { id: "rose", th: "กุหลาบ", emoji: "🌹" }, { id: "sunflower", th: "ทานตะวัน", emoji: "🌻" }, { id: "lavender", th: "ลาเวนเดอร์", emoji: "🪻" }, { id: "sakura", th: "ซากุระ", emoji: "🌸" },
  { id: "cactus", th: "กระบองเพชร", emoji: "🌵" }, { id: "plant", th: "กระถางใบไม้", emoji: "🪴" }, { id: "mushroom", th: "เห็ด", emoji: "🍄" }, { id: "clover", th: "โคลเวอร์สี่แฉก", emoji: "🍀" },
  { id: "dog", th: "หมา", emoji: "🐶" }, { id: "panda", th: "แพนด้า", emoji: "🐼" }, { id: "penguin", th: "เพนกวิน", emoji: "🐧" }, { id: "duck", th: "เป็ด", emoji: "🦆" },
  { id: "fox", th: "จิ้งจอก", emoji: "🦊" }, { id: "frog", th: "กบ", emoji: "🐸" }, { id: "whale", th: "วาฬ", emoji: "🐳" }, { id: "elephant", th: "ช้าง", emoji: "🐘" },
  { id: "icecream", th: "ไอศกรีม", emoji: "🍦" }, { id: "donut", th: "โดนัท", emoji: "🍩" }, { id: "strawberry", th: "สตรอว์เบอร์รี", emoji: "🍓" }, { id: "pizza", th: "พิซซ่า", emoji: "🍕" },
  { id: "noodles", th: "ก๋วยเตี๋ยว", emoji: "🍜" }, { id: "mango", th: "ข้าวเหนียวมะม่วง", emoji: "🥭" }, { id: "lollipop", th: "อมยิ้ม", emoji: "🍭" }, { id: "popcorn", th: "ป๊อปคอร์น", emoji: "🍿" },
  { id: "plane", th: "เครื่องบิน", emoji: "✈️" }, { id: "tuktuk", th: "ตุ๊กตุ๊ก", emoji: "🛺" }, { id: "tent", th: "เต็นท์", emoji: "⛺" }, { id: "hotair", th: "บอลลูน", emoji: "🎈" },
  { id: "suitcase", th: "กระเป๋าเดินทาง", emoji: "🧳" }, { id: "palm", th: "ต้นมะพร้าว", emoji: "🌴" }, { id: "boat", th: "เรือใบ", emoji: "⛵" }, { id: "cheers", th: "ชนแก้ว", emoji: "🥂" },
  { id: "lantern", th: "โคมลอย", emoji: "🏮" }, { id: "partyhat", th: "หมวกปาร์ตี้", emoji: "🥳" }, { id: "trophy", th: "ถ้วยรางวัล", emoji: "🏆" }, { id: "angpao", th: "อั่งเปา", emoji: "🧧" },
];
/** Shelves of the pop-up picker. */
export const PROP_SHELVES = { love: "ความรัก", flora: "ดอกไม้", animal: "สัตว์", food: "ของกิน", sky: "ท้องฟ้า", trip: "ไปเที่ยว", party: "ฉลอง", things: "ของใช้" } as const;
export type PropShelf = keyof typeof PROP_SHELVES;
export const SHELF_PROPS: Record<PropShelf, PropId[]> = {
  love: ["heart", "hearts", "arrowheart", "wings", "lock", "lips", "ring", "letter"],
  flora: ["flower", "tulip", "rose", "daisy", "sunflower", "lavender", "sakura", "clover", "cactus", "plant", "mushroom", "tree"],
  animal: ["bear", "cat", "bunny", "dog", "panda", "fox", "penguin", "duck", "frog", "whale", "elephant", "butterfly"],
  food: ["rice", "noodles", "pizza", "mango", "strawberry", "donut", "icecream", "lollipop", "popcorn", "boba", "coffee", "cupcake"],
  sky: ["sun", "moon", "star", "sparkle", "cloud", "rainbow", "snow", "hotair"],
  trip: ["plane", "suitcase", "tuktuk", "tent", "palm", "boat", "camera", "house"],
  party: ["cake", "gift", "balloon", "partyhat", "cheers", "xmas", "lantern", "angpao"],
  things: ["crown", "gradcap", "trophy", "music", "camera", "letter", "coffee", "gift"],
};
export const PROP_BY_ID = Object.fromEntries(PROPS.map((p) => [p.id, p])) as Record<PropId, PropDef>;

export const KIND_TH: Record<PageKind, string> = { words: "ข้อความ", photo: "รูปภาพ", quiz: "ควิซ", count: "นับวัน" };

/* ------------------------------------------------------------------ helpers */

let seq = 0;
export const pageId = () => `p${Date.now().toString(36)}${(seq++).toString(36)}`;

export function newPage(kind: PageKind, patch: Partial<AskPage> = {}): AskPage {
  return {
    id: pageId(),
    kind,
    title: "",
    body: "",
    photos: [],
    props: kind === "words" ? ["heart"] : [],
    quiz: kind === "quiz" ? { choices: ["", ""], answer: 0, right: "ใช่เลย!", wrong: "ผิดน้า ลองใหม่" } : null,
    since: null,
    ...patch,
  };
}

const DEFAULT_PLEAS = ["แน่ใจเหรอ?", "คิดอีกทีสิ", "จริงดิ", "ใจร้ายอะ", "กดไม่โดนหรอก", "ลองปุ่มข้าง ๆ ดู", "นะ นะ นะ", "ไม่ยอมแพ้ใช่ไหม"];

export const emptyTicket = (on = false, title = "ตั๋วนัด"): Ticket => ({ on, title, date: "", time: "", at: null, place: "", note: "" });

/** The number shown on a count page (whole days since the date, in the viewer's time zone). */
export function daysSince(since: string | null, now = Date.now()) {
  if (!since || !/^\d{4}-\d{2}-\d{2}$/.test(since)) return null;
  const [y, m, d] = since.split("-").map(Number);
  const start = new Date(y, m - 1, d).getTime();
  return Math.max(0, Math.floor((now - start) / 86_400_000));
}

/** Absolute time of the ticket from the sender's local date + time (all-day when there is no time). */
export function ticketAt(date: string, time: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const t = /^\d{2}:\d{2}$/.test(time) ? time : "00:00";
  const d = new Date(`${date}T${t}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/* ------------------------------------------------------------------ templates */

export type TemplateId =
  | "partner" | "crush" | "sorry" | "date" | "birthday" | "valentine" | "miss" | "anniversary"
  | "dinner" | "grad" | "newyear" | "cheer" | "propose" | "blank"
  | "friend" | "parents" | "trip" | "movein" | "job" | "goodnight";

interface TemplateDef {
  id: TemplateId;
  th: string;
  emoji: string;
  /** one line for the picker */
  blurb: string;
  make: () => AskDoc;
}

/** Finishing touches for the stories we started with: cover, borders and one or two sceneries each. */
const DRESS: Partial<Record<TemplateId, { cover?: Partial<AskDoc["cover"]>; look?: Pick<AskDoc, "scene" | "frame" | "drift" | "rain">; pages?: Record<number, StageId>; ask?: StageId }>> = {
  partner: { cover: { label: "heart", tie: "bow" }, pages: { 3: "lights" }, ask: "hearts", look: { rain: "petals" } },
  crush: { cover: { skin: "velvet", label: "cloud", tie: "seal" }, pages: { 0: "clouds" }, ask: "meadow", look: { rain: "stars" } },
  sorry: { cover: { label: "cloud", charms: ["bear"] }, pages: { 2: "meadow" }, ask: "clouds" },
  date: { cover: { label: "ticket", tie: "belt" }, pages: { 1: "cafe" }, ask: "fair", look: { rain: "paper" } },
  birthday: { cover: { skin: "glitter", label: "banner", charms: ["cake", "gift"] }, pages: { 0: "party" }, ask: "party", look: { drift: "party", rain: "paper" } },
  valentine: { cover: { skin: "velvet", label: "heart", tie: "lace" }, pages: { 0: "hearts" }, ask: "hearts", look: { drift: "hearts" } },
  miss: { cover: { skin: "linen", label: "oval", tie: "seal" }, pages: { 0: "city" }, ask: "clouds", look: { scene: "night", rain: "stars" } },
  anniversary: { cover: { skin: "foil", label: "oval", tie: "pearls" }, pages: { 0: "lights", 2: "woods" }, ask: "castle", look: { rain: "gold" } },
  dinner: { cover: { skin: "kraft", label: "scallop" }, pages: { 0: "cafe" }, ask: "cafe" },
  grad: { cover: { skin: "foil", label: "banner", charms: ["gradcap"] }, pages: { 0: "party" }, ask: "meadow", look: { rain: "gold" } },
  newyear: { cover: { label: "scallop", tie: "bow", charms: ["xmas"] }, pages: { 0: "snow" }, ask: "lights", look: { frame: "lights", scene: "snow", rain: "snow" } },
  cheer: { cover: { label: "cloud", charms: ["rainbow"] }, pages: { 0: "meadow" }, ask: "cafe" },
  propose: { cover: { skin: "marble", label: "oval", tie: "pearls" }, pages: { 2: "castle" }, ask: "lights", look: { frame: "lace", rain: "petals" } },
};
function base(p: Partial<AskDoc> & Pick<AskDoc, "template" | "pages" | "question" | "done">): AskDoc {
  const dress = DRESS[p.template];
  return {
    v: 1,
    paper: PAPERS[0],
    font: "mali",
    background: ASK_BGS[0],
    ticket: emptyTicket(),
    card: { to: "", from: "" },
    media: { voice: null, music: null },
    clip: true,
    ...dress?.look,
    ...p,
    cover: { title: "ฉบับพิเศษ", color: "strawberry", pattern: "hearts", ...p.cover, ...dress?.cover },
    pages: p.pages.map((page, i) => (dress?.pages?.[i] ? { ...page, stage: dress.pages[i] } : page)),
    question: dress?.ask ? { ...p.question, stage: dress.ask } : p.question,
  };
}

const q = (text: string, yes: string, no: string, props: PropId[], pleas = DEFAULT_PLEAS): AskDoc["question"] => ({ text, yes, no, pleas: [...pleas], props });

export const TEMPLATES: TemplateDef[] = [
  {
    id: "partner", th: "ขอเป็นแฟน", emoji: "💗", blurb: "เล่าเรื่องของเรา แล้วขอเป็นแฟน",
    make: () => base({
      template: "partner",
      cover: { title: "เรื่องของเรา", color: "strawberry", pattern: "hearts" },
      pages: [
        newPage("words", { title: "มีเรื่องอยากเล่าให้ฟัง", body: "ค่อย ๆ เปิดทีละหน้านะ ตั้งใจทำมาให้คนเดียวเลย", props: ["letter", "sparkle"] }),
        newPage("photo", { title: "จำวันนี้ได้ไหม", body: "วันที่เริ่มคุยกันจริงจังครั้งแรก", props: ["flower"] }),
        newPage("quiz", { title: "ชอบอะไรในตัวเธอที่สุด?", quiz: { choices: ["ตอนยิ้ม", "ทุกอย่างเลย", "ตอนบ่น"], answer: 1, right: "ถูกต้อง! ชอบทุกอย่างจริง ๆ", wrong: "ใกล้แล้ว แต่ยังไม่ใช่" } }),
        newPage("count", { title: "เรารู้จักกันมาแล้ว", body: "และอยากนับต่อไปเรื่อย ๆ", props: ["hearts"] }),
      ],
      question: q("เป็นแฟนกันนะ?", "ตกลง", "ไม่เอา", ["heart", "flower"]),
      done: { title: "เย้! เป็นแฟนกันแล้วนะ", body: "สัญญาว่าจะดูแลอย่างดีเลย" },
      ticket: emptyTicket(true, "เดทแรกของแฟนใหม่"),
    }),
  },
  {
    id: "crush", th: "แอบชอบ", emoji: "🫣", blurb: "สารภาพว่าแอบชอบมานาน",
    make: () => base({
      template: "crush",
      cover: { title: "ความลับเล็ก ๆ", color: "lilac", pattern: "stars" },
      pages: [
        newPage("words", { title: "มีความลับจะบอก", body: "เก็บไว้นานมากแล้ว วันนี้ขอกล้าสักครั้ง", props: ["moon", "star"] }),
        newPage("words", { title: "ทุกครั้งที่เจอเธอ", body: "ใจเต้นแรงจนต้องแกล้งทำเป็นมองไปทางอื่น", props: ["heart", "sparkle"] }),
        newPage("quiz", { title: "ทายสิว่าแอบชอบมานานแค่ไหน", quiz: { choices: ["เมื่อวาน", "นานมากแล้ว", "เพิ่งรู้ตัว"], answer: 1, right: "ใช่… นานมากจริง ๆ", wrong: "ไม่ใช่น้า นานกว่านั้นอีก" } }),
      ],
      question: q("ให้โอกาสเราดูแลเธอได้ไหม?", "ได้สิ", "ไม่ได้", ["butterfly", "tulip"]),
      done: { title: "ขอบคุณที่ให้โอกาสนะ", body: "จะไม่ทำให้ผิดหวังเลย" },
      ticket: emptyTicket(true, "นัดแรกของเรา"),
    }),
  },
  {
    id: "sorry", th: "ขอโทษนะ", emoji: "🥺", blurb: "ง้อให้หายงอน",
    make: () => base({
      template: "sorry",
      cover: { title: "ขอโทษนะ…", color: "sky", pattern: "dots" },
      pages: [
        newPage("words", { title: "รู้ตัวแล้วว่าผิด", body: "ขอโทษที่ทำให้เสียใจนะ", props: ["cloud", "bear"] }),
        newPage("words", { title: "สัญญาว่าจะปรับปรุง", body: "จะฟังให้มากขึ้น จะใจเย็นให้มากขึ้น", props: ["letter", "heart"] }),
        newPage("words", { title: "เก็บรอยยิ้มไว้ให้หน่อยนะ", body: "เพราะมันคือสิ่งที่ชอบที่สุดในวันนี้", props: ["sun", "rainbow"] }),
      ],
      question: q("หายงอนได้หรือยัง?", "หายแล้ว", "ยัง", ["rainbow", "heart"], ["ยังจริงเหรอ", "ขอโทษนะ", "นิดนึงก็ได้", "ใจอ่อนหน่อยน้า", "ซื้อชานมให้นะ", "ลองปุ่มข้าง ๆ สิ", "กดไม่ได้หรอก"]),
      done: { title: "เย้! หายงอนแล้ว", body: "รักนะ จะไม่ทำแบบนั้นอีกแล้ว" },
    }),
  },
  {
    id: "date", th: "ชวนไปเดท", emoji: "🎟️", blurb: "ชวนไปเที่ยวด้วยกัน จบด้วยตั๋วนัด",
    make: () => base({
      template: "date",
      cover: { title: "ว่างไหม?", color: "butter", pattern: "gingham" },
      pages: [
        newPage("words", { title: "สุดสัปดาห์นี้ว่างหรือเปล่า", body: "มีที่อยากพาไปมานานแล้ว", props: ["sun", "cloud"] }),
        newPage("quiz", { title: "ถ้าไปด้วยกัน อยากทำอะไรก่อน", quiz: { choices: ["กินของอร่อย", "ดูหนัง", "เดินเล่น"], answer: 0, right: "รู้ใจกันจริง ๆ", wrong: "ก็ดีนะ แต่เริ่มจากกินก่อนดีกว่า" } }),
        newPage("words", { title: "เตรียมแผนไว้หมดแล้ว", body: "แค่มาตัวเปล่าก็พอ", props: ["camera", "boba"] }),
      ],
      question: q("ไปเดทกันไหม?", "ไปสิ", "ไม่ว่าง", ["balloon", "heart"], ["ว่างแน่นอน", "เคลียร์ตารางให้หน่อย", "ไปนะ ๆ", "ไม่ว่างจริงเหรอ", "เลื่อนได้นะ", "ลองปุ่มข้าง ๆ"]),
      done: { title: "นัดแล้วนะ ห้ามเบี้ยว!", body: "เก็บตั๋วใบนี้ไว้ให้ดี" },
      ticket: emptyTicket(true, "ตั๋วเดท"),
    }),
  },
  {
    id: "birthday", th: "วันเกิด", emoji: "🎂", blurb: "อวยพรวันเกิดแล้วขอฉลองด้วย",
    make: () => base({
      template: "birthday",
      cover: { title: "Happy Birthday", color: "peach", pattern: "dots" },
      pages: [
        newPage("words", { title: "สุขสันต์วันเกิดนะ", body: "ขอให้ปีนี้ใจดีกับเธอมาก ๆ", props: ["cake", "balloon"] }),
        newPage("photo", { title: "ปีที่แล้วของเรา", body: "ขอบคุณที่อยู่ด้วยกันทุกวัน", props: ["sparkle"] }),
        newPage("words", { title: "คำอวยพรจากใจ", body: "ขอให้สุขภาพแข็งแรง ยิ้มเยอะ ๆ และได้ทุกอย่างที่อยากได้", props: ["gift", "star"] }),
      ],
      question: q("ขอเลี้ยงวันเกิดได้ไหม?", "ได้สิ", "ไม่", ["cupcake", "balloon"]),
      done: { title: "ไปฉลองกัน!", body: "วันนี้เป็นวันของเธอทั้งวัน" },
      ticket: emptyTicket(true, "ปาร์ตี้วันเกิด"),
    }),
  },
  {
    id: "valentine", th: "วาเลนไทน์", emoji: "💘", blurb: "ชวนเป็นวาเลนไทน์ของกันและกัน",
    make: () => base({
      template: "valentine",
      cover: { title: "Be Mine", color: "cherry", pattern: "hearts" },
      pages: [
        newPage("words", { title: "วันแห่งความรักปีนี้", body: "ไม่อยากใช้กับใครนอกจากเธอ", props: ["hearts", "flower"] }),
        newPage("quiz", { title: "ดอกไม้ที่เหมือนเธอที่สุดคือ", quiz: { choices: ["กุหลาบ", "ทานตะวัน", "ทุกดอกเลย"], answer: 2, right: "เพราะเธอน่ารักทุกแบบ", wrong: "ใกล้แล้ว ลองอีกที" } }),
      ],
      question: q("เป็นวาเลนไทน์ของเรานะ?", "เป็นสิ", "ไม่", ["heart", "tulip"]),
      done: { title: "Happy Valentine's", body: "ปีนี้มีเราสองคนนะ" },
      ticket: emptyTicket(true, "เดทวาเลนไทน์"),
    }),
  },
  {
    id: "miss", th: "คิดถึง", emoji: "🌙", blurb: "บอกว่าคิดถึงคนที่อยู่ไกล",
    make: () => base({
      template: "miss",
      cover: { title: "คิดถึงนะ", color: "sky", pattern: "stars" },
      pages: [
        newPage("words", { title: "วันนี้ก็คิดถึงอีกแล้ว", body: "ไม่ว่าจะอยู่ไกลแค่ไหน", props: ["moon", "star"] }),
        newPage("count", { title: "ไม่ได้เจอกันมา", body: "นานเกินไปแล้วนะ", props: ["cloud"] }),
      ],
      question: q("คิดถึงเหมือนกันไหม?", "คิดถึงที่สุด", "ไม่", ["moon", "heart"]),
      done: { title: "งั้นมาเจอกันนะ", body: "นับวันรอเลย" },
      ticket: emptyTicket(false, "วันที่จะได้เจอกัน"),
    }),
  },
  {
    id: "anniversary", th: "ครบรอบ", emoji: "💞", blurb: "นับวันที่อยู่ด้วยกัน",
    make: () => base({
      template: "anniversary",
      cover: { title: "ครบรอบของเรา", color: "lilac", pattern: "hearts" },
      pages: [
        newPage("count", { title: "เราอยู่ด้วยกันมาแล้ว", body: "ทุกวันมีความหมายหมดเลย", props: ["hearts"] }),
        newPage("photo", { title: "ความทรงจำโปรด", body: "", props: [] }),
        newPage("words", { title: "ขอบคุณที่อยู่ข้างกัน", body: "ทั้งวันที่ดีและวันที่เหนื่อย", props: ["house", "tree"] }),
      ],
      question: q("อยู่ด้วยกันไปอีกนาน ๆ นะ?", "สัญญา", "ไม่", ["ring", "flower"]),
      done: { title: "สุขสันต์วันครบรอบ", body: "ปีหน้าก็มาฉลองกันอีกนะ" },
      ticket: emptyTicket(true, "ฉลองครบรอบ"),
    }),
  },
  {
    id: "dinner", th: "ชวนกินข้าว", emoji: "🍚", blurb: "ชวนไปกินมื้อพิเศษ",
    make: () => base({
      template: "dinner",
      cover: { title: "หิวยัง?", color: "butter", pattern: "stripes" },
      pages: [
        newPage("words", { title: "เจอร้านอร่อยมา", body: "แต่กินคนเดียวไม่สนุกเลย", props: ["rice", "boba"] }),
        newPage("quiz", { title: "มื้อนี้ใครจ่าย?", quiz: { choices: ["เธอ", "เราเอง", "หารกัน"], answer: 1, right: "ใช่! มื้อนี้เลี้ยงเอง", wrong: "ผิด! มื้อนี้เราเลี้ยง" } }),
      ],
      question: q("ไปกินข้าวด้วยกันไหม?", "ไปสิ", "ไม่หิว", ["rice", "coffee"], ["หิวแน่ ๆ", "ของหวานด้วยนะ", "เลี้ยงเลย", "ไม่หิวจริงเหรอ", "ท้องร้องแล้วนั่น", "ลองปุ่มข้าง ๆ"]),
      done: { title: "ไปกันเลย!", body: "เตรียมท้องให้ว่างไว้นะ" },
      ticket: emptyTicket(true, "บัตรกินฟรี"),
    }),
  },
  {
    id: "grad", th: "ยินดีบัณฑิต", emoji: "🎓", blurb: "แสดงความยินดีวันรับปริญญา",
    make: () => base({
      template: "grad",
      cover: { title: "Congrats!", color: "mint", pattern: "stars" },
      pages: [
        newPage("words", { title: "เก่งที่สุดเลย", body: "ทุกคืนที่อ่านหนังสือ คุ้มค่าแล้วนะ", props: ["gradcap", "star"] }),
        newPage("photo", { title: "ตั้งแต่ปีหนึ่งจนวันนี้", body: "", props: [] }),
      ],
      question: q("ขอถ่ายรูปคู่บัณฑิตได้ไหม?", "ได้สิ", "ไม่", ["gradcap", "flower"]),
      done: { title: "เจอกันวันรับนะ", body: "จะเอาช่อใหญ่ ๆ ไปให้" },
      ticket: emptyTicket(true, "วันรับปริญญา"),
    }),
  },
  {
    id: "newyear", th: "คริสต์มาส & ปีใหม่", emoji: "🎄", blurb: "ส่งท้ายปี ขออยู่ด้วยกันต่อ",
    make: () => base({
      template: "newyear",
      cover: { title: "Merry & Happy", color: "mint", pattern: "gingham" },
      pages: [
        newPage("words", { title: "ปีนี้มีเธออยู่ด้วย", body: "เลยเป็นปีที่ดีที่สุด", props: ["xmas", "snow"] }),
        newPage("words", { title: "ขอบคุณทุกอย่างในปีนี้", body: "ทั้งเรื่องเล็กเรื่องใหญ่", props: ["gift", "sparkle"] }),
      ],
      question: q("ปีหน้าก็อยู่ด้วยกันนะ?", "อยู่สิ", "ไม่", ["star", "xmas"]),
      done: { title: "สวัสดีปีใหม่!", body: "ไปเคานต์ดาวน์ด้วยกันนะ" },
      ticket: emptyTicket(false, "เคานต์ดาวน์"),
    }),
  },
  {
    id: "cheer", th: "ให้กำลังใจ", emoji: "🌈", blurb: "ปลอบใจวันที่เหนื่อย",
    make: () => base({
      template: "cheer",
      cover: { title: "เหนื่อยไหม", color: "peach", pattern: "dots" },
      pages: [
        newPage("words", { title: "วันนี้เก่งมากแล้วนะ", body: "พักบ้างก็ได้ ไม่ต้องรีบ", props: ["sun", "rainbow"] }),
        newPage("words", { title: "อยู่ตรงนี้เสมอ", body: "อยากระบายเมื่อไหร่ก็โทรมาได้เลย", props: ["bear", "heart"] }),
      ],
      question: q("ไปหาของอร่อยกินกันไหม?", "ไป", "ไม่", ["boba", "cupcake"]),
      done: { title: "ไปชาร์จพลังกัน", body: "เดี๋ยวพาไปเอง" },
      ticket: emptyTicket(true, "ทริปชาร์จพลัง"),
    }),
  },
  {
    id: "propose", th: "ขอแต่งงาน", emoji: "💍", blurb: "คำถามที่สำคัญที่สุด",
    make: () => base({
      template: "propose",
      cover: { title: "Forever", color: "cream", pattern: "hearts" },
      paper: "#FFFFFF",
      pages: [
        newPage("count", { title: "เราเดินมาด้วยกันแล้ว", body: "และอยากเดินต่อไปจนแก่", props: ["hearts"] }),
        newPage("photo", { title: "ทุกความทรงจำของเรา", body: "", props: [] }),
        newPage("words", { title: "มีคำถามหนึ่งข้อ", body: "คิดมานานมาก และแน่ใจที่สุดในชีวิต", props: ["ring", "sparkle"] }),
      ],
      question: q("แต่งงานกันนะ?", "ยินดี", "ขอคิดก่อน", ["ring", "flower"], ["คิดนานไม่ได้นะ", "แหวนเตรียมแล้ว", "นะ", "ตอบใจตัวเองสิ", "ปุ่มข้าง ๆ เลย"]),
      done: { title: "ตลอดไปนะ", body: "ขอบคุณที่ตอบตกลง" },
    }),
  },
  {
    id: "friend", th: "เพื่อนสนิท", emoji: "🫶", blurb: "ขอบคุณเพื่อนที่อยู่ด้วยกันมาตลอด",
    make: () => base({
      template: "friend",
      cover: { title: "ถึงเพื่อนรัก", color: "teal", pattern: "paws", skin: "denim", label: "scallop", charms: ["dog", "cat"] },
      background: "#EAF4FF",
      pages: [
        newPage("words", { title: "มีเพื่อนแบบเธอโชคดีจัง", body: "หัวเราะด้วยกันมากี่รอบแล้วก็ไม่รู้", props: ["dog", "cat"], stage: "cafe" }),
        newPage("quiz", { title: "ใครมาสายบ่อยกว่ากัน?", quiz: { choices: ["เธอ", "เรา", "สายทั้งคู่"], answer: 2, right: "ฮ่า ๆ ยอมรับมาเถอะ", wrong: "ไม่จริ๊ง ลองใหม่" } }),
        newPage("words", { title: "ขอบคุณที่อยู่ตรงนี้", body: "ทั้งวันที่ดีและวันที่ร้องไห้", props: ["boba", "music", "pizza"], stage: "fair" }),
      ],
      question: q("เป็นเพื่อนกันไปจนแก่นะ?", "แน่นอน", "ขอคิดดูก่อน", ["panda", "penguin"]),
      done: { title: "สัญญาแล้วนะ!", body: "มื้อหน้าเธอเลี้ยงด้วย" },
      ticket: emptyTicket(true, "นัดเพื่อนซี้"), rain: "paper",
    }),
  },
  {
    id: "parents", th: "ขอบคุณพ่อแม่", emoji: "🌻", blurb: "บอกขอบคุณคนที่บ้าน แล้วชวนไปกินข้าว",
    make: () => base({
      template: "parents",
      cover: { title: "ถึงคนที่รักที่สุด", color: "latte", pattern: "blossoms", skin: "linen", label: "arch", tie: "lace", charms: ["sunflower"] },
      paper: "#FFF7DA", background: "#FFF1E6", frame: "flowers",
      pages: [
        newPage("words", { title: "ขอบคุณที่เลี้ยงดูมา", body: "ทุกอย่างที่เป็นวันนี้ เพราะมีพ่อกับแม่", props: ["house", "sunflower"] }),
        newPage("photo", { title: "รูปที่ชอบที่สุดของเรา", body: "", props: ["flower"] }),
        newPage("words", { title: "ดูแลสุขภาพด้วยนะ", body: "อยากให้อยู่ด้วยกันไปนาน ๆ", props: ["heart", "plant", "elephant"], stage: "meadow" }),
      ],
      question: q("ไปกินข้าวกันไหม?", "ไปสิลูก", "ไม่ว่างเลย", ["rice", "mango"], ["จองโต๊ะไว้แล้วนะ", "เลี้ยงเองเลย", "ไปนะ ๆ", "ร้านโปรดเลยนะ", "ลองปุ่มข้าง ๆ"]),
      done: { title: "รักพ่อแม่นะ", body: "เดี๋ยวไปรับถึงบ้านเลย" },
      ticket: emptyTicket(true, "มื้อพิเศษของครอบครัว"), rain: "petals",
    }),
  },
  {
    id: "trip", th: "ชวนเที่ยว", emoji: "🧳", blurb: "ชวนเก็บกระเป๋าไปเที่ยวด้วยกัน",
    make: () => base({
      template: "trip",
      cover: { title: "Trip ของเรา", color: "sky", pattern: "clouds", label: "ticket", tie: "washi", charms: ["plane", "suitcase"] },
      background: "#EAF4FF", scene: "morning", drift: "sky",
      pages: [
        newPage("words", { title: "เก็บกระเป๋ากันเถอะ", body: "มีที่หนึ่งที่อยากไปกับเธอมานาน", props: ["suitcase", "plane"] }),
        newPage("quiz", { title: "ทายสิจะพาไปไหน", quiz: { choices: ["ทะเล", "ภูเขา", "ไปหมดเลย"], answer: 2, right: "ใช่! ไปให้ครบเลย", wrong: "ใกล้แล้ว ทายอีกที" }, stage: "camp" }),
        newPage("words", { title: "แค่มีเธอก็สนุกแล้ว", body: "เดี๋ยวเรื่องแผนจัดการให้เอง", props: ["boat", "palm", "camera"], stage: "sea" }),
      ],
      question: { ...q("ไปเที่ยวด้วยกันไหม?", "ไปเลย!", "ยังไม่ว่าง", ["tuktuk", "tent"], ["ลางานได้นะ", "จองให้แล้ว", "ไปนะ ๆ", "ทะเลรออยู่", "ลองปุ่มข้าง ๆ"]), stage: "sea" },
      done: { title: "ออกเดินทางกัน!", body: "อย่าลืมครีมกันแดดนะ" },
      ticket: emptyTicket(true, "ตั๋วเที่ยวคู่"), rain: "paper",
    }),
  },
  {
    id: "movein", th: "มาอยู่ด้วยกัน", emoji: "🏠", blurb: "ชวนมาเริ่มบ้านหลังเดียวกัน",
    make: () => base({
      template: "movein",
      cover: { title: "บ้านของเรา", color: "forest", pattern: "leaves", skin: "linen", label: "oval", tie: "belt", charms: ["house"] },
      background: "#EEF8E8", frame: "ivy",
      pages: [
        newPage("words", { title: "อยากตื่นมาเจอเธอทุกวัน", body: "แค่คิดก็ยิ้มแล้ว", props: ["coffee", "sun"] }),
        newPage("quiz", { title: "บ้านเราควรมีอะไรก่อน?", quiz: { choices: ["แมว", "โซฟานุ่ม ๆ", "ทั้งสองอย่าง"], answer: 2, right: "ใจตรงกันเลย", wrong: "เอาทั้งหมดเลยไม่ได้เหรอ" } }),
        newPage("words", { title: "แบ่งตู้เสื้อผ้าไว้ให้แล้ว", body: "ครึ่งหนึ่งพอไหมนะ", props: ["house", "cat", "plant"], stage: "woods" }),
      ],
      question: { ...q("ย้ายมาอยู่ด้วยกันไหม?", "เก็บของเลย", "ขอคิดก่อน", ["lock", "plant"]), stage: "meadow" },
      done: { title: "ยินดีต้อนรับกลับบ้าน", body: "กุญแจอีกดอกเป็นของเธอ" },
      ticket: emptyTicket(true, "วันย้ายบ้าน"),
    }),
  },
  {
    id: "job", th: "ยินดีกับงานใหม่", emoji: "🏆", blurb: "ฉลองงานใหม่ เลื่อนขั้น หรือสอบผ่าน",
    make: () => base({
      template: "job",
      cover: { title: "เก่งที่สุดเลย!", color: "navy", pattern: "sparkles", skin: "foil", label: "banner", charms: ["trophy"] },
      background: "#FFF8D9", scene: "confetti",
      pages: [
        newPage("words", { title: "ในที่สุดก็ทำได้", body: "ความพยายามของเธอไม่เสียเปล่าเลย", props: ["trophy", "star"] }),
        newPage("words", { title: "ก้าวต่อไปก็ไหวแน่นอน", body: "มีคนเชียร์อยู่ตรงนี้เสมอ", props: ["crown", "cheers", "clover"], stage: "city" }),
      ],
      question: { ...q("ไปฉลองกันไหม?", "จัดไป!", "ขอพักก่อน", ["cheers", "cake"]), stage: "party" },
      done: { title: "ฉลองให้เต็มที่!", body: "มื้อนี้ห้ามจ่ายเองนะ" },
      ticket: emptyTicket(true, "มื้อฉลองความสำเร็จ"), rain: "gold",
    }),
  },
  {
    id: "goodnight", th: "ฝันดีนะ", emoji: "🌙", blurb: "ส่งเข้านอนด้วยคำอบอุ่น",
    make: () => base({
      template: "goodnight",
      cover: { title: "ก่อนนอนคืนนี้", color: "periwinkle", pattern: "moons", skin: "velvet", label: "cloud", charms: ["moon", "star"] },
      paper: "#ECEBFB", background: "#DDD3F7", scene: "night", drift: "night",
      pages: [
        newPage("words", { title: "วันนี้เหนื่อยไหม", body: "วางทุกอย่างลงก่อนนะ", props: ["bear", "cloud"], stage: "clouds" }),
        newPage("words", { title: "เก่งมากแล้ววันนี้", body: "พรุ่งนี้ค่อยว่ากันใหม่", props: ["bunny", "star"], stage: "lights" }),
      ],
      question: { ...q("คืนนี้ฝันถึงกันนะ?", "ฝันแน่นอน", "ไม่ง่วงเลย", ["moon", "heart"], ["หลับตาก่อนสิ", "ดึกแล้วนะ", "นับแกะกัน", "ลองปุ่มข้าง ๆ"]), stage: "clouds" },
      done: { title: "ฝันดีนะคนเก่ง", body: "ตื่นมาแล้วทักมาด้วย" },
      ticket: emptyTicket(false, "นัดคุยก่อนนอน"), rain: "stars",
    }),
  },
  {
    id: "blank", th: "เริ่มเอง", emoji: "📖", blurb: "หน้าว่าง แต่งเองทุกหน้า",
    make: () => base({
      template: "blank",
      cover: { title: "ถึงเธอ", color: "cream", pattern: "plain" },
      pages: [newPage("words", { title: "", body: "", props: ["heart"] })],
      question: q("", "ใช่", "ไม่", ["heart"]),
      done: { title: "เย้!", body: "" },
    }),
  },
];
export const TEMPLATE_BY_ID = Object.fromEntries(TEMPLATES.map((t) => [t.id, t])) as Record<TemplateId, TemplateDef>;

export const newAsk = () => TEMPLATE_BY_ID.partner.make();

/* ------------------------------------------------------------------ normalize (old / hand-edited payloads) */

const str = (v: unknown, max: number, fb = "") => (typeof v === "string" ? v.slice(0, max) : fb);
const oneOf = <T extends string>(v: unknown, list: readonly T[], fb: T): T => (list.includes(v as T) ? (v as T) : fb);
const PROP_IDS = PROPS.map((p) => p.id);
const props = (v: unknown, max = LIMITS.props) => (Array.isArray(v) ? v.filter((x) => PROP_IDS.includes(x)).slice(0, max) : []) as PropId[];
/** Optional looks are only written down when the sender picked one, so older books keep the exact shape they were saved in. */
const pick = <K extends string, T extends string>(key: K, v: unknown, list: readonly { id: T }[]) =>
  (list.some((x) => x.id === v) ? { [key]: v } : {}) as { [P in K]?: T };

export function normalizePage(p: Partial<AskPage>): AskPage {
  const kind = oneOf(p.kind, ["words", "photo", "quiz", "count"] as const, "words");
  const qz = p.quiz;
  const choices = Array.isArray(qz?.choices) ? qz.choices.map((c) => str(c, LIMITS.choice)).slice(0, 3) : ["", ""];
  while (choices.length < 2) choices.push("");
  return {
    id: str(p.id, 40) || pageId(),
    kind,
    title: str(p.title, LIMITS.title),
    body: str(p.body, LIMITS.body),
    photos: ownPhotos(p.photos, LIMITS.photos),
    props: props(p.props),
    quiz: kind === "quiz"
      ? { choices, answer: Math.min(choices.length - 1, Math.max(0, Number(qz?.answer) || 0)), right: str(qz?.right, 60, "ใช่เลย!"), wrong: str(qz?.wrong, 60, "ลองใหม่นะ") }
      : null,
    since: typeof p.since === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.since) ? p.since : null,
    ...pick("stage", p.stage, STAGES),
  };
}

export function normalizeAsk(d: Partial<AskDoc> | null | undefined): AskDoc {
  const fb = newAsk();
  if (!d || typeof d !== "object") return fb;
  const qn: Partial<AskDoc["question"]> = d.question ?? {};
  const t: Partial<Ticket> = d.ticket ?? {};
  const pages = Array.isArray(d.pages) ? d.pages.slice(0, LIMITS.pages).map(normalizePage) : fb.pages;
  return {
    v: 1,
    template: oneOf(d.template, TEMPLATES.map((x) => x.id), "blank"),
    cover: {
      title: str(d.cover?.title, 30),
      color: oneOf(d.cover?.color, COVERS.map((c) => c.id), "strawberry"),
      pattern: oneOf(d.cover?.pattern, PATTERNS.map((p) => p.id), "plain"),
      ...pick("skin", d.cover?.skin, SKINS), ...pick("label", d.cover?.label, LABELS), ...pick("tie", d.cover?.tie, TIES),
      ...(props(d.cover?.charms, LIMITS.charms).length ? { charms: props(d.cover?.charms, LIMITS.charms) } : {}),
    },
    paper: str(d.paper, 9) || PAPERS[0],
    font: oneOf(d.font, FONTS.map((f) => f.id), "mali"),
    background: str(d.background, 9) || ASK_BGS[0],
    ...(d.scene !== "studio" && isScene(d.scene) ? { scene: d.scene } : {}),
    ...pick("frame", d.frame, PAGE_FRAMES), ...pick("print", d.print, PRINTS), ...pick("drift", d.drift, DRIFTS), ...pick("rain", d.rain, RAINS),
    pages: pages.length ? pages : [newPage("words")],
    question: {
      text: str(qn.text, 60),
      yes: str(qn.yes, LIMITS.plea, "ใช่") || "ใช่",
      no: str(qn.no, LIMITS.plea, "ไม่") || "ไม่",
      pleas: (Array.isArray(qn.pleas) ? qn.pleas.map((x) => str(x, LIMITS.plea)).filter(Boolean) : DEFAULT_PLEAS).slice(0, LIMITS.pleas),
      props: props(qn.props, LIMITS.besideQuestion),
      ...pick("stage", qn.stage, STAGES),
    },
    done: { title: str(d.done?.title, LIMITS.title), body: str(d.done?.body, LIMITS.body) },
    ticket: {
      on: !!t.on,
      title: str(t.title, 30, "ตั๋วนัด"),
      date: typeof t.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : "",
      time: typeof t.time === "string" && /^\d{2}:\d{2}$/.test(t.time) ? t.time : "",
      at: typeof t.at === "string" && !Number.isNaN(Date.parse(t.at)) ? t.at : null,
      place: str(t.place, 60),
      note: str(t.note, 80),
    },
    card: { to: str(d.card?.to, 60), from: str(d.card?.from, 60) },
    media: {
      voice: ownMedia(d.media?.voice),
      music: typeof d.media?.music === "string" ? d.media.music : null,
    },
    dateOptions: Array.isArray(d.dateOptions)
      ? d.dateOptions.slice(0, 3).map(o => ({ title: str(o?.title, 24), note: str(o?.note, 80) }))
      : undefined,
    clip: d.clip !== false,
  };
}

/** Swap the story for another template, keeping who it's for, the look the sender picked and their media. */
export function withTemplate(cur: AskDoc, id: TemplateId): AskDoc {
  const t = TEMPLATE_BY_ID[id].make();
  return { ...t, card: cur.card, media: cur.media, clip: cur.clip, dateOptions: cur.dateOptions };
}

/** All spreads of the book in order: the story pages, the question, then the page after Yes. */
export type Spread =
  | { kind: "page"; page: AskPage; index: number }
  | { kind: "question" }
  | { kind: "done" };

export function spreadsOf(doc: AskDoc): Spread[] {
  return [...doc.pages.map((page, index) => ({ kind: "page" as const, page, index })), { kind: "question" as const }, { kind: "done" as const }];
}

/** The book without its page ids, which are new every time a template is made. */
const words = (doc: AskDoc) => JSON.stringify(normalizeAsk({ ...doc, pages: doc.pages.map((p) => ({ ...p, id: "" })) }), (key, value) => (key === "id" ? undefined : value));

export const valentineAsk: StartDesign<AskDoc> = {
  make: () => TEMPLATE_BY_ID.valentine.make(),
  is: (doc) => doc.template === "valentine",
  untouched: (doc) => words(doc) === words(TEMPLATE_BY_ID[doc.template]?.make() ?? newAsk()),
};
