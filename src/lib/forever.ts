"use client";

import { useSyncExternalStore } from "react";
import type { GiftType } from "./gifts";
import { normalizeSecond, type Second } from "./second";

/** What a Forever gift can carry on top of the gift itself. The database only shows it to the recipient of a Forever gift. */
export const BOXES = [
  { id: "ribbon", name: "กล่องริบบิ้นกุหลาบ", note: "ดึงโบว์แล้วกลีบกุหลาบฟุ้ง" },
  { id: "chest", name: "หีบดวงดาว", note: "ฝาเปิดพร้อมแสงดาว" },
  { id: "wax", name: "ซองตราครั่งทอง", note: "ตราครั่งแตกแล้วจดหมายเลื่อนขึ้น" },
  { id: "balloon", name: "พัสดุลอยฟ้า", note: "ลูกโป่งหัวใจพากล่องมาส่ง" },
] as const;
export const EFFECTS = [
  { id: "petals", name: "กลีบกุหลาบ" },
  { id: "stars", name: "ดาวทอง" },
  { id: "snow", name: "หิมะ" },
  { id: "hearts", name: "หัวใจ" },
  { id: "bubbles", name: "ฟองสบู่" },
] as const;
/** One special item per kind of gift. All are 3D except the countdown's, which is a firework. */
export const ITEMS: Record<GiftType, { name: string; note: string }> = {
  bouquet: { name: "ผีเสื้อทองคำ", note: "สามตัวบินวนรอบช่อ" },
  cake: { name: "ไฟเย็นดาวทอง", note: "ปักบนเค้ก มีประกายพุ่ง" },
  crochet: { name: "ลูกโป่งหัวใจทอง", note: "ลอยอยู่ข้างตุ๊กตา" },
  photobooth: { name: "ป้ายไฟหัวใจ", note: "กะพริบอยู่บนหลังคาตู้" },
  ask: { name: "ดาวหางทอง", note: "โคจรรอบหนังสือ" },
  christmas: { name: "กวางเรนเดียร์ทอง", note: "ลากเลื่อนบินวนรอบต้น" },
  snowglobe: { name: "บอลลูนลอยฟ้า", note: "ลอยวนอยู่ในลูกแก้ว" },
  card: { name: "นกกระเรียนทอง", note: "พับกระดาษ บินข้างการ์ด" },
  jar: { name: "พระจันทร์เสี้ยวทอง", note: "ลอยเหนือขวดพร้อมดาวห้อย" },
  grow: { name: "สายรุ้งกับก้อนเมฆ", note: "พาดอยู่หลังต้นไม้" },
  countdown: { name: "พลุหัวใจทอง", note: "จุดตอนถึงเวลา" },
};

export type BoxId = (typeof BOXES)[number]["id"];
export type EffectId = (typeof EFFECTS)[number]["id"];
export interface Extras { box: BoxId | null; seal: string; effect: EffectId | null; item: boolean;
  /** the gift found after the first one: Darling and Forever */ second: Second | null }
export const SEAL_MAX = 6;
const NONE: Extras = { box: null, seal: "", effect: null, item: false, second: null };

export function normalizeExtras(v: unknown): Extras {
  const x = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const pick = <T extends string>(list: readonly { id: T }[], id: unknown) => list.find((o) => o.id === id)?.id ?? null;
  return {
    box: pick(BOXES, x.box),
    seal: typeof x.seal === "string" ? Array.from(x.seal.trim()).slice(0, SEAL_MAX).join("") : "",
    effect: pick(EFFECTS, x.effect),
    item: x.item === true,
    second: normalizeSecond(x.second),
  };
}
/** The box, effect or item: Forever only. The second gift is not one of these. */
export const hasExtras = (e: Extras) => !!(e.box || e.effect || e.item);
/** Only what was picked, so an ordinary gift keeps an empty object. */
const compact = (e: Extras) => ({
  ...(e.box && { box: e.box }), ...(e.box && e.seal.trim() && { seal: e.seal.trim() }), ...(e.effect && { effect: e.effect }), ...(e.item && { item: true }),
  ...(e.second && { second: { ...e.second, note: e.second.note.trim() } }),
});

/* One gift is on the screen at a time: the draft being made or the gift being opened. Scenes and savers read it from here. */
interface State { extras: Extras; type: GiftType | null }
const EMPTY: State = { extras: NONE, type: null };
let state = EMPTY;
let storage = "";
let saved = "{}";
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};
export const useForever = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);
/** Whether this gift's scene shows its special item. */
export const useForeverItem = (type: GiftType) => {
  const s = useForever();
  return s.type === type && s.extras.item;
};

type Row = { status: string; updated_at?: string; extras?: unknown };

/** Load what the draft carries: the copy in this browser while it is the newest, else the saved one (same rule as the clock). */
export function bindForever(type: GiftType, scope: string, row: Row | null, version?: string) {
  storage = scope + ":forever";
  saved = JSON.stringify(compact(normalizeExtras(row?.extras)));
  let extras = normalizeExtras(row?.extras);
  try {
    const local = localStorage.getItem(storage);
    if (local && (!row || (row.status === "draft" && row.updated_at === version))) extras = normalizeExtras(JSON.parse(local));
  } catch { /* private browsing: the saved copy is used */ }
  set({ type, extras });
}
export function changeExtras(patch: Partial<Extras>) {
  const extras = { ...state.extras, ...patch };
  set({ extras });
  try {
    if (storage) localStorage.setItem(storage, JSON.stringify(compact(extras)));
  } catch { /* still in memory, and saved with the gift */ }
}
/** For saving a draft. Nothing is sent when nothing changed, so ordinary gifts save exactly as before. */
export function extrasPatch(): { extras?: object } {
  const now = compact(normalizeExtras(state.extras));
  return JSON.stringify(now) === saved ? {} : { extras: now };
}
export function extrasSaved(row: Row) {
  saved = JSON.stringify(compact(normalizeExtras(row.extras)));
}
/** After sending: the sender still sees what was sent, but the next draft starts empty. */
export function forgetExtras() {
  try {
    if (storage) localStorage.removeItem(storage);
  } catch { /* nothing was stored */ }
}
export function newExtras() {
  forgetExtras();
  saved = "{}";
  set({ extras: NONE });
}
/** A recipient opened a gift. `extras` is null unless it was sent with Darling or Forever. */
export function openForever(type: GiftType, extras: unknown) {
  storage = "";
  set({ type, extras: normalizeExtras(extras) });
}
export function closeForever() {
  storage = "";
  saved = "{}";
  set(EMPTY);
}
