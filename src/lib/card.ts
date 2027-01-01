// Greeting card gift: a folded card with a cover, an inside-left page and an inside-right page.
// Every face is a list of free-placed layers (text / sticker / photo) plus handwriting strokes.
// Positions are percentages of the face, so the editor, the 3D card and exports all match at any size.
import type { StartDesign } from "./start";
import { isGiftMediaUrl } from "./ownMedia";
import { musicTrack } from "./music";
import { FONTS, FRAMES, PATTERNS as TILES, type FontId, type FrameId, type PatternId, type ShapeId } from "./strip";
import { PAGE_FRAMES, PROP_BY_ID, SKINS, STAGES, TIES, type PageFrame, type PropId, type SkinId, type StageId, type TieId } from "./ask";
import { DOODLES } from "./doodles";
import { isScene, type SceneKey } from "./skies";

export const FACE_ASPECT = 4 / 3; // height / width
export type FaceKey = "cover" | "left" | "right";
export const FACE_KEYS: FaceKey[] = ["cover", "left", "right"];
export const FACE_TH: Record<FaceKey, string> = { cover: "หน้าปก", left: "ด้านในซ้าย", right: "ด้านในขวา" };

export const CARD_FONTS = FONTS.filter((f) => f.id !== "mono");
/** Saved by number: the first seven are drawn in cardRender.ts, the rest are the photo strip's repeating papers. Append only. */
const TILE_IDS: PatternId[] = ["checker", "diamonds", "waves", "scales", "patchwork", "blossoms", "leaves", "clouds", "bows", "paws", "cherries", "berries", "sparkles", "fish", "notes", "moons"];
export const PATTERNS = ["เรียบ", "จุด", "ลายทาง", "หัวใจ", "หิมะ", "ตาราง", "คอนเฟตติ", ...TILE_IDS.map((id) => TILES.find((t) => t.id === id)!.th)];
export const tileOf = (pattern: number): PatternId | undefined => TILE_IDS[pattern - 7];
export const PEN_COLORS = ["#3B2F4A", "#E5566F", "#F48FB1", "#FFB13B", "#7FC8A9", "#6FA8F5", "#9F86E8", "#FFFFFF"];
export const BG_PRESETS: [string, string][] = [
  ["#FFE3EA", "#FFD0DE"], ["#E7DEFF", "#D2C4FF"], ["#DCEBFF", "#BFD9FF"], ["#DDF3E8", "#BDE8D2"],
  ["#FFF2C6", "#FFE49A"], ["#FFE4D1", "#FFC9A6"], ["#C73E55", "#8E2440"], ["#1F5C4A", "#123C31"],
  ["#2A2350", "#14102E"], ["#FFFFFF", "#FFF6EC"],
  ["#FFD3C4", "#F6A6B8"], ["#C9E9F2", "#A9C8F0"], ["#E9D8F4", "#F9CFE0"], ["#F3E3CC", "#E2C49E"], ["#D9E4B8", "#A9C58E"],
  ["#FFB88A", "#F27C74"], ["#6E7FD0", "#3E3F8F"], ["#8A3A63", "#4E1D42"], ["#F6C95C", "#E79A3C"], ["#3E3A46", "#1F1C26"],
];

export const SHAPES = ["heart", "star", "sparkle", "flower", "cloud", "moon", "snowflake", "balloon", "gift", "tree"] as const;
export const SHAPE_TH: Record<(typeof SHAPES)[number], string> = {
  heart: "หัวใจ", star: "ดาว", sparkle: "ประกาย", flower: "ดอกไม้", cloud: "เมฆ", moon: "จันทร์",
  snowflake: "เกล็ดหิมะ", balloon: "ลูกโป่ง", gift: "กล่องของขวัญ", tree: "ต้นสน",
};
export const EMOJIS = [
  "🎄", "🎅", "⭐", "❄️", "🎁", "☃️", "🦌", "🔔", "🎂", "🎈", "🎉", "🥳", "🍰", "🕯️", "🎆", "🎇", "✨", "🥂",
  "💌", "❤️", "💕", "🌹", "🧸", "🌸", "💐", "🌺", "🌻", "🙏", "💙", "🥺", "🎓", "🏆", "💦", "🐘", "🐣", "🧧",
  "💍", "🍼", "👶", "🌈", "☀️", "🌙", "☁️", "🍀", "🍓", "🍩", "🧋", "🍜", "🎵", "📷", "✈️", "🏖️", "🐶", "🐱", "🐰", "🐼", "🦋", "💪", "👑", "🎀",
];
export const STICKER_COLORS = ["#F48FB1", "#E5566F", "#FFB13B", "#FFE066", "#7FC8A9", "#6FA8F5", "#9F86E8", "#FFFFFF", "#3B2F4A"];

/** Ways to dress up lettering. */
export const INKS = { outline: "ขอบขาว", shadow: "เงานุ่ม", pop: "ตัวนูน", gold: "ฟอยล์ทอง", rose: "โรสโกลด์", silver: "ฟอยล์เงิน", rainbow: "สายรุ้ง", neon: "ไฟนีออน" } as const;
export type InkId = keyof typeof INKS;
export const PHOTO_CUTS = {
  rect: "เหลี่ยม", round: "มุมมน", oval: "วงรี", heart: "หัวใจ", arch: "ซุ้มโค้ง", star: "ดาว", flower: "ดอกไม้", cloud: "ก้อนเมฆ", cat: "แมว",
} as const satisfies Partial<Record<ShapeId, string>>;
export type PhotoCut = keyof typeof PHOTO_CUTS;
/** How the paper's edge is cut; the fold always stays straight. */
export const CUTS = { round: "มุมมน", scallop: "หยักลอน", wave: "คลื่น", zigzag: "ฟันปลา", notch: "มุมเว้า", stamp: "แสตมป์", arch: "ซุ้มโค้ง", ticket: "ตั๋ว", cloud: "ก้อนเมฆ", deckle: "ขอบฉีก" } as const;
export type CutId = keyof typeof CUTS;
export interface Pop { stage?: StageId; items: PropId[] }
export const POP_LIMIT = 5;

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
  /** text: special lettering */
  ink?: InkId;
  /** sticker: a SHAPES id, "e:<emoji>", "d:<doodle>" (one colour) or "p:<paper cut-out>" */
  kind?: string;
  /** photo: data: URL while editing, storage URL once saved */
  src?: string;
  /** photo: cut to a shape instead of printed on white card, and the line around it */
  cut?: PhotoCut;
  rim?: FrameId;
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
  /* everything below came later: a card without it looks as it always did */
  /** colour of the pattern (white when absent) */
  tint?: string;
  /** what the paper is made of */
  skin?: SkinId;
  /** a landscape along the bottom */
  art?: Exclude<StageId, "none">;
  frame?: Exclude<PageFrame, "clean">;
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
  /* the whole card; all optional, absent = the plain card */
  cut?: CutId;
  tie?: TieId;
  scene?: SceneKey;
  /** the page behind the card, once a sky or a colour is chosen */
  background?: string;
  /** paper pieces that rise over the fold when the card opens */
  pop?: Pop;
}

export const LAYER_LIMIT = 24;
export const PHOTO_LIMIT = 4;
export const STROKE_LIMIT = 60;
export const POINT_LIMIT = 1600;

const HEX = /^#[0-9a-fA-F]{6}$/;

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
  { id: "love", th: "ครบรอบ", emoji: "💞", main: false },
  { id: "wedding", th: "แต่งงาน", emoji: "💍", main: false },
  { id: "baby", th: "รับขวัญหลาน", emoji: "🍼", main: false },
  { id: "getwell", th: "หายไว ๆ", emoji: "🍀", main: false },
  { id: "cheer", th: "ให้กำลังใจ", emoji: "💪", main: false },
  { id: "chinese", th: "ตรุษจีน", emoji: "🧧", main: false },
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
  /** newer designs also dress the lettering, the pages and the whole card */
  look?: { ink?: InkId; cover?: FaceLook; inner?: FaceLook; card?: Pick<CardDoc, "cut" | "tie" | "scene" | "background" | "pop"> };
}
type FaceLook = Pick<Face, "tint" | "skin" | "art" | "frame">;
const T = (occasion: string, name: string, cover: Template["cover"], inner: Template["inner"], title: string, titleColor: string, font: FontId, deco: Deco[], message: string, look?: Template["look"]): Template =>
  ({ occasion, name, cover, inner, title, titleColor, font, deco, message, ...(look && { look }) });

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
  // ---- append below only: cards remember their design by number
  T("christmas", "หมู่บ้านหิมะ", ["#6E7FD0", "#3E3F8F", 0], ["#FFFFFF", "#E6EEFB", 0], "Merry\nChristmas", "#FFFFFF", "pacifico",
    [["p:moon", "#FFFFFF", 80, 13, 22, 0], ["p:bear", "#FFFFFF", 33, 73, 32, -3], ["p:xmas", "#FFFFFF", 63, 69, 44, 0]],
    "ขอให้คริสต์มาสปีนี้อบอุ่น\nเหมือนได้กอดกันอยู่ใกล้ ๆ", { cover: { art: "snow", tint: "#FFFFFF" }, inner: { frame: "snow" }, card: { scene: "snow", background: "#E6EEFB", pop: { stage: "snow", items: ["bear", "xmas", "gift"] } } }),
  T("christmas", "ริบบิ้นแดงฟอยล์ทอง", ["#8A2437", "#5E1526", 19], ["#FFF9EF", "#FBE9D0", 0], "เมอร์รี่\nคริสต์มาส", "#FFE9A6", "chonburi",
    [["d:snowflake", "#F6D98E", 18, 52, 13, 10], ["d:star", "#F6D98E", 50, 48, 16, 0], ["d:snowflake", "#F6D98E", 82, 52, 13, -10]],
    "สุขสันต์วันคริสต์มาส\nให้ปีนี้จบด้วยเรื่องดี ๆ", { ink: "gold", cover: { skin: "foil", tint: "#F6D98E" }, inner: { frame: "double" }, card: { cut: "scallop", tie: "bow", background: "#F7E4DD" } }),
  T("birthday", "ปาร์ตี้หมี", ["#FFE7AE", "#FFC9A6", 6], ["#FFFDF7", "#FFF1D6", 0], "HBD\nนะคนเก่ง", "#E5566F", "mali",
    [["p:balloon", "#FFFFFF", 19, 52, 26, -8], ["p:bear", "#FFFFFF", 45, 71, 44, 0], ["p:cake", "#FFFFFF", 74, 76, 32, 0], ["p:partyhat", "#FFFFFF", 81, 50, 20, 12]],
    "ขอให้วันเกิดปีนี้\nมีแต่เสียงหัวเราะและเค้ก", { ink: "pop", cover: { art: "party" }, inner: { frame: "party" }, card: { scene: "confetti", background: "#FFF3DF", pop: { stage: "party", items: ["cake", "gift", "cat"] } } }),
  T("birthday", "สวนดอกไม้วันเกิด", ["#FFE3EA", "#E9D8F4", 12], ["#FFFFFF", "#FFF2F6", 0], "Happy\nBirthday", "#B4406A", "pacifico",
    [["p:butterfly", "#FFFFFF", 80, 14, 20, 12], ["p:cupcake", "#FFFFFF", 50, 60, 41, 0]],
    "เบ่งบานในแบบของตัวเองนะ\nทุกวันของปีนี้", { ink: "rose", cover: { art: "meadow", frame: "flowers" }, inner: { frame: "ivy" }, card: { cut: "round", tie: "lace", scene: "petals", background: "#FDEBF1" } }),
  T("newyear", "เมืองข้ามปี", ["#2A2350", "#6B4A8E", 0], ["#FFFDF6", "#FFF0CC", 0], "Happy\nNew Year", "#FFFFFF", "pacifico",
    [["d:sparkle", "#FFE066", 20, 44, 14, 0], ["d:sparkle", "#FFFFFF", 80, 47, 10, 0], ["p:cheers", "#FFFFFF", 50, 59, 38, 0]],
    "ขอบคุณที่อยู่ด้วยกันมา\nปีหน้าไปต่อด้วยกันนะ", { ink: "gold", cover: { art: "city" }, inner: { frame: "stars" }, card: { scene: "night", background: "#EFE6F6", pop: { stage: "city", items: ["cheers", "crown"] } } }),
  T("valentine", "ซุ้มกุหลาบ", ["#FFC4D3", "#F27C97", 3], ["#FFFFFF", "#FFE9EF", 0], "I ♥ You", "#FFFFFF", "pacifico",
    [["p:hearts", "#FFFFFF", 50, 62, 51, 0], ["p:rose", "#FFFFFF", 19, 66, 26, -10], ["p:rose", "#FFFFFF", 81, 66, 26, 10]],
    "ถ้าให้เลือกใหม่อีกกี่ครั้ง\nก็จะเลือกเธอเหมือนเดิม", { ink: "shadow", cover: { frame: "hearts", tint: "#FFFFFF" }, inner: { frame: "hearts" }, card: { cut: "scallop", tie: "seal", scene: "hearts", background: "#FDE8EF", pop: { stage: "hearts", items: ["heart", "wings"] } } }),
  T("mother", "สวนของแม่", ["#CDE9DA", "#A9D6C1", 13], ["#FFFFFF", "#EEF8F0", 0], "รักแม่\nที่สุดเลย", "#1F5C4A", "mali",
    [["p:daisy", "#FFFFFF", 24, 58, 28, -8], ["p:heart", "#FFFFFF", 50, 58, 36, 0], ["p:tulip", "#FFFFFF", 77, 58, 28, 8]],
    "ขอบคุณสำหรับทุกมื้อ ทุกอ้อมกอด\nรักแม่ทุกวันเลยนะ", { ink: "outline", cover: { art: "meadow" }, inner: { frame: "flowers" }, card: { cut: "round", tie: "pearls", scene: "petals", background: "#EEF8F0" } }),
  T("father", "ออกเดินทางกับพ่อ", ["#BFD9FF", "#FFE4C8", 0], ["#FFFFFF", "#EEF5FF", 0], "พ่อคือ\nฮีโร่ของเรา", "#23405A", "itim",
    [["p:trophy", "#FFFFFF", 50, 57, 38, 0], ["p:sun", "#FFFFFF", 82, 14, 23, 0]],
    "ขอบคุณที่พาเราไปทุกที่\nและเป็นที่ให้กลับมาเสมอ", { cover: { art: "camp" }, inner: { frame: "ivy" }, card: { tie: "belt", scene: "morning", background: "#FFF3DF" } }),
  T("thanks", "กล่องขนมขอบคุณ", ["#F3E3CC", "#E2C49E", 11], ["#FFFDF8", "#FBF0E0", 0], "Thank\nYou", "#6B4A3A", "caveat",
    [["p:coffee", "#FFFFFF", 33, 65, 35, -5], ["p:donut", "#FFFFFF", 67, 66, 35, 6], ["d:heart", "#E5566F", 50, 47, 11, 0]],
    "ขอบคุณสำหรับทุกความใจดี\nเล็ก ๆ น้อย ๆ แต่จำได้หมดเลย", { cover: { skin: "kraft" }, inner: { skin: "linen" }, card: { cut: "stamp", tie: "seal", background: "#F6EDE0" } }),
  T("sorry", "น้องแมวขอโทษ", ["#DCEBFF", "#C9C4F2", 16], ["#FFFFFF", "#F0F2FF", 0], "ดีกันนะ", "#4A4C8E", "mali",
    [["p:cat", "#FFFFFF", 50, 63, 56, 0], ["p:flower", "#FFFFFF", 78, 76, 24, 10]],
    "ขอโทษจริง ๆ นะ\nคืนดีกันได้ไหม", { ink: "outline", cover: { frame: "clouds" }, inner: { frame: "hearts" }, card: { cut: "cloud", scene: "bubbles", background: "#EDF2FF", pop: { stage: "clouds", items: ["cat", "heart", "bunny"] } } }),
  T("graduation", "บัณฑิตน้อย", ["#FFF8E6", "#FFE3A8", 19], ["#FFFFFF", "#FFF6DF", 0], "Congrats\nGrad!", "#8A5A12", "pacifico",
    [["p:bear", "#FFFFFF", 50, 72, 49, 0], ["p:gradcap", "#FFFFFF", 50, 53, 41, -6], ["p:trophy", "#FFFFFF", 81, 78, 23, 6]],
    "ภูมิใจในตัวเธอมาก ๆ เลย\nไปลุยก้าวต่อไปกัน", { ink: "gold", cover: { tint: "#E9B65A", frame: "stars" }, inner: { frame: "double" }, card: { tie: "bow", scene: "confetti", background: "#FFF6DF", pop: { stage: "party", items: ["gradcap", "trophy", "crown"] } } }),
  T("songkran", "ทะเลหน้าร้อน", ["#C9E9F2", "#FFF1C9", 0], ["#FFFFFF", "#E9F7FB", 0], "สุขสันต์\nวันสงกรานต์", "#1F6F8B", "mali",
    [["p:elephant", "#FFFFFF", 36, 64, 41, 0], ["p:mango", "#FFFFFF", 68, 70, 31, 6], ["d:raindrop", "#6FB9E8", 62, 50, 9, 18], ["d:raindrop", "#8FD0F0", 72, 53, 7, 28]],
    "ปีใหม่ไทยปีนี้\nขอให้เย็นใจ สนุกให้สุด", { ink: "outline", cover: { art: "sea" }, inner: { frame: "sea" }, card: { cut: "wave", scene: "bubbles", background: "#E9F7FB", pop: { stage: "sea", items: ["elephant", "palm", "mango"] } } }),
  T("love", "วันของเรา", ["#FFD3C4", "#F6A6B8", 3], ["#FFFFFF", "#FFF0EC", 0], "Happy\nAnniversary", "#FFFFFF", "pacifico",
    [["p:arrowheart", "#FFFFFF", 50, 64, 49, 0], ["p:lock", "#FFFFFF", 80, 80, 22, 10]],
    "ขอบคุณที่จับมือกันมา\nแล้วก็วันต่อ ๆ ไปด้วย", { ink: "shadow", cover: { frame: "lace" }, inner: { frame: "hearts" }, card: { cut: "round", tie: "pearls", scene: "sunset", background: "#FFF0EA", pop: { stage: "fair", items: ["hearts", "bear", "bunny"] } } }),
  T("love", "คืนที่มีดาว", ["#2A2350", "#8A5A9E", 0], ["#FBF7FF", "#EDE4FA", 0], "รักเธอ\nถึงดวงจันทร์", "#FFFFFF", "sriracha",
    [["p:moon", "#FFFFFF", 50, 52, 49, 0], ["d:star", "#FFE066", 18, 44, 9, 10], ["d:star", "#FFE066", 82, 60, 7, -10]],
    "ไม่ว่าคืนไหน\nเธอก็เป็นดาวดวงโปรดของเรา", { ink: "neon", cover: { art: "clouds" }, inner: { frame: "stars" }, card: { scene: "night", background: "#EDE4FA", tie: "seal" } }),
  T("wedding", "วันวิวาห์", ["#FFFFFF", "#FBF1EA", 0], ["#FFFFFF", "#FFFAF5", 0], "Happy\nWedding", "#B8792B", "pacifico",
    [["p:ring", "#FFFFFF", 50, 63, 44, 0], ["d:leaf", "#A9C5A0", 26, 66, 16, -30], ["d:leaf", "#A9C5A0", 74, 66, 16, 120]],
    "ขอให้รักกันยาวนาน\nเป็นบ้านอุ่น ๆ ของกันและกัน", { ink: "gold", cover: { frame: "flowers" }, inner: { frame: "flowers" }, card: { cut: "arch", tie: "pearls", scene: "petals", background: "#FBF1EC" } }),
  T("baby", "ต้อนรับเบบี๋", ["#CFE6F7", "#E7DEFF", 14], ["#FFFFFF", "#F3F7FF", 0], "ยินดีต้อนรับ\nตัวเล็ก", "#4E6A9E", "mali",
    [["p:bunny", "#FFFFFF", 31, 65, 36, -4], ["p:cloud", "#FFFFFF", 78, 15, 26, 0], ["p:duck", "#FFFFFF", 67, 67, 36, 4]],
    "ขอให้หลับสบาย ยิ้มเก่ง\nและเติบโตอย่างมีความสุขนะ", { cover: { art: "clouds" }, inner: { frame: "clouds" }, card: { cut: "cloud", tie: "bow", scene: "bubbles", background: "#EEF4FF", pop: { stage: "clouds", items: ["bear", "rainbow", "duck"] } } }),
  T("getwell", "โคลเวอร์นำโชค", ["#D9E4B8", "#BFE3D0", 13], ["#FFFFFF", "#F2F8E8", 0], "หายไว ๆ\nนะ", "#3F7A4E", "mali",
    [["p:clover", "#FFFFFF", 27, 60, 33, -8], ["p:frog", "#FFFFFF", 56, 68, 49, 0], ["p:rice", "#FFFFFF", 82, 80, 26, 0]],
    "พักเยอะ ๆ กินของอร่อย ๆ\nเดี๋ยวก็กลับมาแข็งแรง", { ink: "outline", cover: { frame: "ivy" }, inner: { frame: "ivy" }, card: { cut: "round", scene: "morning", background: "#F4F8E6" } }),
  T("cheer", "สายรุ้งหลังฝน", ["#DCEBFF", "#FFE3EA", 0], ["#FFFFFF", "#FFF8E6", 0], "สู้ ๆ นะ\nอยู่ตรงนี้เสมอ", "#6A4FC0", "mali",
    [["p:rainbow", "#FFFFFF", 50, 55, 64, 0], ["p:sun", "#FFFFFF", 83, 13, 22, 0], ["p:penguin", "#FFFFFF", 50, 72, 32, 0]],
    "วันนี้อาจจะเหนื่อยหน่อย\nแต่เธอเก่งมากแล้วจริง ๆ", { ink: "outline", cover: { art: "meadow" }, inner: { frame: "stars" }, card: { cut: "round", scene: "morning", background: "#FFF6E4", pop: { stage: "meadow", items: ["rainbow", "bear", "sun"] } } }),
  T("chinese", "โคมแดงมงคล", ["#C73E55", "#8E2440", 10], ["#FFF9EF", "#FDE9D2", 0], "ซินเจียยู่อี่\nซินนี้ฮวดไช้", "#FFE9A6", "chonburi",
    [["p:lantern", "#FFFFFF", 20, 55, 32, 0], ["p:angpao", "#FFFFFF", 50, 66, 38, -5], ["p:lantern", "#FFFFFF", 80, 55, 32, 0]],
    "ขอให้ร่ำรวยเงินทอง\nสุขภาพแข็งแรงตลอดปี", { ink: "gold", cover: { tint: "#F6C95C", frame: "double" }, inner: { frame: "double" }, card: { cut: "notch", tie: "seal", background: "#FBE3DA", pop: { stage: "temple", items: ["lantern", "angpao", "mango"] } } }),
];

export const templatesOf = (occasion: string) => TEMPLATES.map((t, i) => ({ t, i })).filter(({ t }) => t.occasion === occasion);

function faceFrom(bg: [string, string, number], layers: Layer[] = [], look?: FaceLook): Face {
  return { c1: bg[0], c2: bg[1], pattern: bg[2], layers, ink: [], ...look };
}

/** The choices that cover the whole card, checked, in one fixed order. Nothing is written down for a choice not made. */
function cardLook(raw: Partial<CardDoc> | undefined): Pick<CardDoc, "cut" | "tie" | "scene" | "background" | "pop"> {
  if (!raw) return {};
  const stage = STAGES.find((s) => s.id === raw.pop?.stage && s.id !== "none")?.id;
  const items = (Array.isArray(raw.pop?.items) ? raw.pop.items : []).filter((id) => typeof id === "string" && Object.hasOwn(PROP_BY_ID, id)).slice(0, POP_LIMIT);
  return {
    ...(typeof raw.cut === "string" && Object.hasOwn(CUTS, raw.cut) && { cut: raw.cut }),
    ...(TIES.some((t) => t.id === raw.tie) && { tie: raw.tie }),
    ...(isScene(raw.scene) && raw.scene !== "studio" && { scene: raw.scene }),
    ...(typeof raw.background === "string" && HEX.test(raw.background) && { background: raw.background }),
    ...((stage || items.length > 0) && { pop: { ...(stage && { stage }), items } }),
  };
}

/** The design each season opens with. By name, because numbers say nothing when they are wrong. */
const OPENERS = { christmas: "หมู่บ้านหิมะ", newyear: "เมืองข้ามปี", valentine: "ซุ้มกุหลาบ", birthday: "ปาร์ตี้หมี" } as const;
export const openerOf = (occasion: keyof typeof OPENERS) => TEMPLATES.findIndex((t) => t.occasion === occasion && t.name === OPENERS[occasion]);

/** A fresh card from a template: title + decorations on the cover, the suggested wish inside on the right. */
export function newCard(index = 0): CardDoc {
  const tpl = TEMPLATES[index] ?? TEMPLATES[0];
  const { look } = tpl, right = { x: 50, y: look?.card?.pop ? 30 : 40 };
  const deco: Layer[] = tpl.deco.map(([kind, color, x, y, size, turn]) => ({ t: "sticker", kind, color, x, y, size, turn }));
  return {
    occasion: tpl.occasion,
    template: TEMPLATES.indexOf(tpl),
    to: "",
    from: "",
    faces: {
      cover: faceFrom(tpl.cover, [{ t: "text", text: tpl.title, font: tpl.font, color: tpl.titleColor, x: 50, y: look ? 24 : 26, size: look ? 12.5 : 11, w: look ? 92 : 84, turn: 0, ...(look?.ink && { ink: look.ink }) }, ...deco], look?.cover),
      left: look?.card?.pop ? faceFrom(tpl.inner, [], look.inner) : faceFrom(tpl.inner, [{ t: "sticker", kind: tpl.deco[0]?.[0] ?? "heart", color: tpl.deco[0]?.[1] ?? "#F48FB1", x: 50, y: 50, size: 34, turn: 0 }], look?.inner),
      right: faceFrom(tpl.inner, [{ t: "text", text: tpl.message, font: tpl.font === "pacifico" || tpl.font === "chonburi" ? "mali" : tpl.font, color: "#3B2F4A", ...right, size: look ? 6 : 6.4, w: look ? 88 : 80, turn: 0 }], look?.inner),
    },
    song: { kind: "none" },
    voice: "",
    ...cardLook(look?.card),
  };
}

/** Swap the look of the chosen template onto the card while keeping the sender's text. */
export function applyTemplate(doc: CardDoc, index: number): CardDoc {
  const fresh = newCard(index);
  // words and photos the sender put inside stay; the sample words of the design before this one do not
  const sample = normalizeCard(newCard(doc.template)), same = (key: FaceKey) => JSON.stringify(normalizeCard(doc).faces[key].layers) === JSON.stringify(sample.faces[key].layers);
  const keep = (key: FaceKey) => !same(key) && doc.faces[key].layers.some((l) => l.t === "photo" || (l.t === "text" && key === "right"));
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
const str = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : "");
const num = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const hex = (v: unknown, fallback: string) => (typeof v === "string" && HEX.test(v) ? v : fallback);
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Only our own storage (or, in the editor, a local data: image) may be drawn or played. */
const isPhoto = (u: unknown): u is string =>
  isGiftMediaUrl(u) || (typeof u === "string" && u.startsWith("data:image/jpeg;base64,") && u.length < 900_000);

const isSticker = (kind: string) => {
  const [set, id] = [kind.slice(0, 2), kind.slice(2)];
  return (SHAPES as readonly string[]).includes(kind) || (set === "e:" && EMOJIS.includes(id)) || (set === "d:" && Object.hasOwn(DOODLES, id)) || (set === "p:" && Object.hasOwn(PROP_BY_ID, id));
};

function layer(raw: Partial<Layer> | null | undefined): Layer | null {
  if (!raw || typeof raw !== "object") return null;
  const base = { x: round1(num(raw.x, 0, 100, 50)), y: round1(num(raw.y, 0, 100, 50)), turn: Math.round(num(raw.turn, -180, 180, 0)) };
  if (raw.t === "text") {
    const font = FONTS.some((f) => f.id === raw.font) ? raw.font! : "mali";
    return { t: "text", ...base, size: round1(num(raw.size, 3, 24, 7)), w: Math.round(num(raw.w, 20, 96, 80)), text: str(raw.text, 400), font, color: hex(raw.color, "#3B2F4A"), ...(typeof raw.ink === "string" && Object.hasOwn(INKS, raw.ink) && { ink: raw.ink }) };
  }
  if (raw.t === "sticker") {
    const kind = typeof raw.kind === "string" && isSticker(raw.kind) ? raw.kind : null;
    return kind ? { t: "sticker", ...base, size: round1(num(raw.size, 4, 80, 20)), kind, color: hex(raw.color, "#F48FB1") } : null;
  }
  if (raw.t === "photo" && isPhoto(raw.src)) return { t: "photo", ...base, size: round1(num(raw.size, 10, 90, 44)), src: raw.src,
    ...(typeof raw.cut === "string" && Object.hasOwn(PHOTO_CUTS, raw.cut) && { cut: raw.cut }), ...(FRAMES.some((f) => f.id === raw.rim) && { rim: raw.rim }) };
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
    ...(typeof raw.tint === "string" && HEX.test(raw.tint) && { tint: raw.tint }),
    ...(SKINS.some((k) => k.id === raw.skin) && { skin: raw.skin }),
    ...(STAGES.some((k) => k.id !== "none" && k.id === raw.art) && { art: raw.art }),
    ...(PAGE_FRAMES.some((k) => k.id !== "clean" && k.id === raw.frame) && { frame: raw.frame }),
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
    ...cardLook(raw),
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

export const valentineCard: StartDesign<CardDoc> = {
  make: () => newCard(openerOf("valentine")),
  is: (doc) => doc.occasion === "valentine",
  untouched: (doc) => JSON.stringify(normalizeCard(doc)) === JSON.stringify(normalizeCard(newCard(doc.template))),
};
