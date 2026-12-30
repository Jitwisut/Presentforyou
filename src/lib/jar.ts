import { choice } from "./ornaments";
import { newNook, normalizeNook, type Nook } from "./nook";
import { scenes } from "./scenes";

/** "ขวดโหลเปิดเมื่อ…": up to 12 letters in a glass jar, each with its own optional unlock time. */
export const JAR_MAX = 12;
export const LABEL_MAX = 24;
export const TEXT_MAX = 1000;

// A jar stores positions in every list below, so new choices go at the end and nothing is ever moved.
export const letterColors = ["#f698c8", "#ffbf47", "#95dced", "#ae96ee", "#62d8ac", "#fa8947", "#e94c59", "#fff6de", "#5f90ee", "#8ecb5e", "#ffb79e", "#8060d2", "#ad7a55", "#f3ecf8", "#ffe676", "#2fb4ae"];
export const letterColorNames = ["ชมพู", "ทอง", "ฟ้า", "ม่วง", "มิ้นต์", "ส้ม", "แดง", "ครีม", "น้ำเงิน", "เขียวใบไม้", "พีช", "องุ่น", "ช็อกโกแลต", "ขาวมุก", "เหลืองเลมอน", "เขียวทะเล"];
export const glasses = [
  { name: "ใส", tint: "#e3f4ff", sky: "#ffe9f1", ground: "#fff6e6" },
  { name: "ชมพู", tint: "#ffd6e5", sky: "#ffe0ec", ground: "#fff1e4" },
  { name: "มิ้นต์", tint: "#d2f4e3", sky: "#dff6ec", ground: "#fff7e3" },
  { name: "ลาเวนเดอร์", tint: "#e4daff", sky: "#ece4ff", ground: "#fff1f4" },
  { name: "น้ำผึ้ง", tint: "#ffe3a6", sky: "#fff0cf", ground: "#ffe6bf" },
  { name: "น้ำทะเล", tint: "#b9e1ff", sky: "#dcf0ff", ground: "#fdf0d8" },
  { name: "พีช", tint: "#ffd3bd", sky: "#ffe8dc", ground: "#fff4e2" },
  { name: "เชอร์รี", tint: "#ffb3c1", sky: "#ffdfe4", ground: "#ffece6" },
  { name: "ชาเขียว", tint: "#dbe8ae", sky: "#eef5d8", ground: "#fbf3dc" },
  { name: "องุ่น", tint: "#cdb2f3", sky: "#e8dcfb", ground: "#f8eafa" },
  { name: "ควันเทา", tint: "#d3d2dc", sky: "#ebe9f1", ground: "#f4eee9" },
  { name: "เทอร์ควอยซ์", tint: "#a9ebe6", sky: "#d8f6f3", ground: "#fff3df" },
];
export const ribbons = [
  { name: "ไม่มี", color: "" },
  { name: "ชมพู", color: "#f698c8" },
  { name: "ทอง", color: "#e8b94a" },
  { name: "ฟ้า", color: "#7bbfe8" },
  { name: "แดง", color: "#e2475a" },
  { name: "ขาว", color: "#fffaf4" },
  { name: "ม่วง", color: "#a98be8" },
  { name: "มิ้นต์", color: "#74cfae" },
  { name: "ส้ม", color: "#ff9a5c" },
  { name: "กรมท่า", color: "#3f5088" },
  { name: "น้ำตาล", color: "#a57650" },
  { name: "เขียวสน", color: "#3f8f68" },
];
export const TAG_MAX = 20;
export const lids = ["จุกไม้ก๊อก", "ฝาทองเหลือง", "ผูกโบว์", "ลูกไม้กลม", "ผ้าคลุมลายตาราง", "หมวกเห็ด", "แมวเหมียว", "หัวใจแก้ว", "สตรอว์เบอร์รี", "มงกุฎทอง", "ก้อนเมฆ", "น้องหมี", "คัปเค้ก", "ดาวทอง", "หลังคาบ้าน", "ดอกเดซี่"];
export const shapes = ["คลาสสิก", "กลมป้อม", "ทรงสูง", "หยดน้ำ", "ฟักทอง", "หกเหลี่ยม", "ลายเกลียว", "เอวคอด"];
/** What the letters are folded into; the last one takes turns through the others. */
export const folds = ["ดาว", "หัวใจ", "นกกระเรียน", "ม้วนผูกโบว์", "ซองจดหมาย", "ดอกไม้", "ผีเสื้อ", "ลูกกวาด", "คละแบบ"];
export const MIXED = 8;
export const foldAt = (fold: number, letter: number) => (fold === MIXED ? letter % MIXED : fold);
/** What to call the things in the jar when asking someone to tap one. */
export const foldNoun = (fold: number) => (fold === MIXED ? "จดหมาย" : folds[fold]);
/** Around the neck, in the ribbon's colour. */
export const necks = ["โบว์ผ้า", "เชือกป่าน", "ลูกไม้", "สร้อยมุก", "ปอมปอม", "มาลัยดอกไม้", "ธงราว", "กระดิ่ง", "ผ้าพันคอ"];
export const fillings = ["ไม่ใส่", "น้ำตาลสี", "ทรายสีรุ้ง", "ลูกปัดแก้ว", "กลีบดอกไม้", "เปลือกหอย", "ปุยเมฆ", "ใบไม้แห้ง", "คอนเฟตติ"];
export const lamps = ["ไม่ใส่", "ไฟอุ่น", "ไฟหลากสี", "หิ่งห้อย", "ไฟดาว", "ไฟหัวใจ"];
export const stickers = ["ไม่ติด", "หัวใจ", "ดาว", "เดซี่", "อุ้งเท้าแมว", "สายรุ้ง", "โบว์", "ผลไม้", "ผีเสื้อ"];
export const tagStyles = ["กระดาษครีม", "กระดาษคราฟต์", "ริบบิ้นแดง", "กระดานดำ", "ก้อนเมฆ", "ตั๋วทอง", "หัวใจชมพู"];

/** Ready-made looks: one tap sets these, every one of them can still be changed. */
export const jarSets: { name: string; look: Partial<JarLook> }[] = [
  { name: "เรียบง่าย", look: {} },
  { name: "ทะเลหน้าร้อน", look: { shape: 1, glass: 5, lid: 0, ribbon: 5, neck: 1, fold: 6, filling: 5, sticker: 2, left: 19, right: 4, base: 6, scene: 13 } },
  { name: "คืนดาว", look: { shape: 0, glass: 9, lid: 13, ribbon: 2, neck: 3, fold: 0, lamp: 1, sticker: 2, left: 5, right: 15, base: 4, scene: 2, tagStyle: 5 } },
  { name: "คาเฟ่เช้า", look: { shape: 2, glass: 4, lid: 3, ribbon: 10, neck: 1, fold: 4, filling: 7, left: 10, right: 11, base: 1, scene: 6, tagStyle: 1 } },
  { name: "สวนดอกไม้", look: { shape: 3, glass: 2, lid: 15, ribbon: 1, neck: 5, fold: 5, filling: 4, sticker: 3, left: 2, right: 18, base: 7, scene: 15 } },
  { name: "ปาร์ตี้", look: { shape: 7, glass: 1, lid: 12, ribbon: 3, neck: 6, fold: 7, filling: 1, lamp: 2, left: 13, right: 12, base: 9, scene: 11, tagStyle: 2 } },
  { name: "รักหวาน", look: { shape: 1, glass: 7, lid: 7, ribbon: 4, neck: 0, fold: 1, filling: 3, lamp: 5, sticker: 1, left: 1, right: 20, base: 9, scene: 8, tagStyle: 6 } },
  { name: "บ้านอบอุ่น", look: { shape: 4, glass: 6, lid: 14, ribbon: 8, neck: 8, fold: 3, filling: 6, left: 3, right: 8, base: 3, scene: 10 } },
];
/** "เปิดเมื่อ…" quick picks. */
export const moods = ["เหนื่อย", "คิดถึง", "เสียใจ", "ท้อ", "เหงา", "ดีใจ", "นอนไม่หลับ", "ครบรอบ", "ทะเลาะกัน", "ต้องการกำลังใจ"];

export interface Letter {
  id: string;
  /** "เปิดเมื่อ{label}" */
  label: string;
  color: number;
  text: string;
  photo: string;
  voice: string;
  /** ISO time the letter opens, "" = open as soon as the jar is. */
  unlockAt: string;
  /** Set by the server for a letter that is still locked: its text and media are not sent at all. */
  locked?: boolean;
}

export function newLetter(label = "", color = 0): Letter {
  return { id: crypto.randomUUID(), label, color, text: "", photo: "", voice: "", unlockAt: "" };
}

export function newJar() {
  return {
    from: "",
    to: "",
    intro: "ฉันเขียนจดหมายใส่ขวดโหลนี้ไว้ให้เธอ เปิดใบที่ตรงกับความรู้สึกตอนนี้ได้เลยนะ",
    glass: 0,
    lid: 0,
    ribbon: 0,
    tag: "",
    scene: 0,
    letters: [] as Letter[],
    ...newLook(),
  };
}
export type JarDoc = ReturnType<typeof newJar>;
/** The newer choices. Always written down, 0 for the look jars had before them. */
function newLook() {
  return { shape: 0, fold: 0, neck: 0, filling: 0, lamp: 0, sticker: 0, tagStyle: 0, ...newNook() };
}
export type JarLook = Pick<JarDoc, "glass" | "lid" | "ribbon" | "scene"> & ReturnType<typeof newLook> & Nook;
/** A ready-made look with everything it does not name back to plain. */
export const dress = (look: Partial<JarLook>): JarLook => ({ glass: 0, lid: 0, ribbon: 0, scene: 0, ...newLook(), ...look });

const mediaBase = () => process.env.NEXT_PUBLIC_SUPABASE_URL;
const ownMedia = (v: unknown) => {
  const base = mediaBase();
  return typeof v === "string" && !!base && v.startsWith(base + "/storage/v1/object/public/gift-media/") && v.length < 400 ? v : "";
};
const str = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : "");
const isoOrEmpty = (s: unknown) => {
  if (typeof s !== "string" || !s) return "";
  const t = new Date(s).getTime();
  return Number.isFinite(t) ? new Date(t).toISOString() : "";
};

export function normalizeJar(raw: Partial<JarDoc> | null | undefined): JarDoc {
  const list = Array.isArray(raw?.letters) ? (raw!.letters as Partial<Letter>[]) : [];
  const seen = new Set<string>();
  const letters = list.slice(0, JAR_MAX).map((l, i): Letter => {
    let id = str(l?.id, 40) || `l${i}`;
    if (seen.has(id)) id = `${id}-${i}`;
    seen.add(id);
    const locked = l?.locked === true;
    return {
      id,
      label: str(l?.label, LABEL_MAX),
      color: choice(l?.color, letterColors.length),
      text: locked ? "" : str(l?.text, TEXT_MAX),
      photo: locked ? "" : ownMedia(l?.photo),
      voice: locked ? "" : ownMedia(l?.voice),
      unlockAt: isoOrEmpty(l?.unlockAt),
      ...(locked ? { locked: true } : {}),
    };
  });
  return {
    from: str(raw?.from, 60),
    to: str(raw?.to, 60),
    intro: str(raw?.intro, 300),
    glass: choice(raw?.glass, glasses.length),
    lid: choice(raw?.lid, lids.length),
    ribbon: choice(raw?.ribbon, ribbons.length),
    tag: str(raw?.tag, TAG_MAX),
    scene: choice(raw?.scene, scenes.length),
    letters,
    shape: choice(raw?.shape, shapes.length),
    fold: choice(raw?.fold, folds.length),
    neck: choice(raw?.neck, necks.length),
    filling: choice(raw?.filling, fillings.length),
    lamp: choice(raw?.lamp, lamps.length),
    sticker: choice(raw?.sticker, stickers.length),
    tagStyle: choice(raw?.tagStyle, tagStyles.length),
    ...normalizeNook(raw),
  };
}

/** Content a letter needs before it can be sent. */
export const letterReady = (l: Letter) => !!l.label.trim() && !!(l.text.trim() || l.photo || l.voice);

export const isLocked = (l: Letter, now: number) => !!l.unlockAt && new Date(l.unlockAt).getTime() > now;

const HOUR = 3_600_000, DAY = 24 * HOUR;
/** How long a link lives after it unlocks, per package / paid tier. Mirrors tier_duration() in the database. */
export const PACKAGE_MS = { starter: HOUR, lover: 15 * DAY, darling: 30 * DAY, forever: 365 * DAY } as const;
export const TIER_MS: Record<string, number> = { free: HOUR, days_7: 7 * DAY, days_15: 15 * DAY, month: 30 * DAY, year: 365 * DAY };

/** "2 วัน 3 ชม." / "4 ชม. 10 นาที" / "35 นาที" / "20 วินาที" */
export function untilText(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
  if (d) return `${d} วัน${h ? ` ${h} ชม.` : ""}`;
  if (h) return `${h} ชม.${m ? ` ${m} นาที` : ""}`;
  if (m) return `${m} นาที`;
  return `${s} วินาที`;
}
