import { choice } from "./ornaments";

/** "นับถอยหลังด้วยกัน": every wish becomes a firework for the whole room at the same moment. */
export const WISH_MAX = 120;
export const TITLE_MAX = 40;
export const HEADLINE_MAX = 30;

/** The next New Year in Thailand, so the page is still right next December. */
export function nextNewYear(now = Date.now()) {
  const year = new Date(now + 7 * 3_600_000).getUTCFullYear() + 1;
  return { year, at: `${year}-01-01T00:00:00+07:00` };
}

export const shapes = ["พลุกลม", "หัวใจ", "ดาว", "กลีบดอก", "สายฝนทอง"];
export const colors = [
  { name: "ชมพู", main: "#ff8fb8", spark: "#ffe1ec" },
  { name: "ทอง", main: "#ffc85a", spark: "#fff3cf" },
  { name: "ฟ้า", main: "#7fd0ff", spark: "#e3f6ff" },
  { name: "ม่วง", main: "#b9a0ff", spark: "#efe8ff" },
  { name: "เขียว", main: "#86e6ae", spark: "#e4fff0" },
  { name: "ส้ม", main: "#ff9d6b", spark: "#ffe8da" },
];
export const countdownScenes = ["ทะเลสาบบนเขา", "ริมแม่น้ำในเมือง", "ชายทะเล"];

export function occasions(): { name: string; title: string; headline: string; at?: string }[] {
  const { year, at } = nextNewYear();
  return [
    { name: `ปีใหม่ ${year}`, title: `เคาต์ดาวน์ ${year}`, headline: `สวัสดีปีใหม่ ${year}`, at },
    { name: "วันเกิด", title: "นับถอยหลังวันเกิด", headline: "สุขสันต์วันเกิด" },
    { name: "วันครบรอบ", title: "นับถอยหลังวันครบรอบ", headline: "สุขสันต์วันครบรอบ" },
  ];
}

export function newCountdown() {
  const { title, headline } = occasions()[0];
  return {
    title,
    headline,
    scene: 0,
    from: "",
    wish: "",
    shape: 1,
    color: 0,
  };
}
export type CountdownDoc = ReturnType<typeof newCountdown>;

export interface Wish { name: string; text: string; shape: number; color: number }
export interface Lantern { name: string; color: number }

const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");

export function normalizeCountdown(raw: Partial<CountdownDoc> | null | undefined): CountdownDoc {
  return {
    title: str(raw?.title, TITLE_MAX),
    headline: str(raw?.headline, HEADLINE_MAX),
    scene: choice(raw?.scene, countdownScenes.length),
    from: str(raw?.from, 40),
    wish: str(raw?.wish, WISH_MAX),
    shape: choice(raw?.shape, shapes.length),
    color: choice(raw?.color, colors.length),
  };
}

/** The host's wish first, then friends in the order they wrote: the same order on every phone. */
export function wishesOf(doc: CountdownDoc, contributions: { name: string; message?: string; flower: Record<string, unknown> }[] | null | undefined): Wish[] {
  return [
    { name: doc.from, text: doc.wish, shape: doc.shape, color: doc.color },
    ...(contributions ?? []).filter((c) => c.flower?.kind === "firework").map((c) => ({
      name: str(c.name, 40),
      text: str(c.message, WISH_MAX),
      shape: choice(c.flower.shape, shapes.length),
      color: choice(c.flower.color, colors.length),
    })),
  ];
}

export function normalizeLanterns(raw: unknown): Lantern[] {
  return Array.isArray(raw) ? raw.map((l) => ({ name: str(l?.name, 40), color: choice(l?.color, colors.length) })) : [];
}

export const thaiTime = (at: string | number) =>
  `${new Date(at).toLocaleString("th-TH", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Bangkok" })} น. (เวลาไทย)`;
