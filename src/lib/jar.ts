import { choice } from "./ornaments";
import { scenes } from "./scenes";

/** "ขวดโหลเปิดเมื่อ…": up to 12 letters in a glass jar, each with its own optional unlock time. */
export const JAR_MAX = 12;
export const LABEL_MAX = 24;
export const TEXT_MAX = 1000;

export const letterColors = ["#f698c8", "#ffbf47", "#95dced", "#ae96ee", "#62d8ac", "#fa8947", "#e94c59", "#fff6de"];
export const letterColorNames = ["ชมพู", "ทอง", "ฟ้า", "ม่วง", "มิ้นต์", "ส้ม", "แดง", "ครีม"];
export const glasses = [
  { name: "ใส", tint: "#e3f4ff", sky: "#ffe9f1", ground: "#fff6e6" },
  { name: "ชมพู", tint: "#ffd6e5", sky: "#ffe0ec", ground: "#fff1e4" },
  { name: "มิ้นต์", tint: "#d2f4e3", sky: "#dff6ec", ground: "#fff7e3" },
  { name: "ลาเวนเดอร์", tint: "#e4daff", sky: "#ece4ff", ground: "#fff1f4" },
];
export const ribbons = [
  { name: "ไม่มี", color: "" },
  { name: "ชมพู", color: "#f698c8" },
  { name: "ทอง", color: "#e8b94a" },
  { name: "ฟ้า", color: "#7bbfe8" },
  { name: "แดง", color: "#e2475a" },
];
export const TAG_MAX = 20;
export const lids = ["จุกไม้ก๊อก", "ฝาทองเหลือง", "ผูกโบว์"];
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
  };
}
export type JarDoc = ReturnType<typeof newJar>;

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
  };
}

/** Content a letter needs before it can be sent. */
export const letterReady = (l: Letter) => !!l.label.trim() && !!(l.text.trim() || l.photo || l.voice);

export const isLocked = (l: Letter, now: number) => !!l.unlockAt && new Date(l.unlockAt).getTime() > now;

const HOUR = 3_600_000, DAY = 24 * HOUR;
/** How long a link lives after it unlocks, per package / paid tier. Mirrors tier_duration() in the database. */
export const PACKAGE_MS = { starter: HOUR, lover: 15 * DAY, forever: 30 * DAY } as const;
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
