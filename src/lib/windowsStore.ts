"use client";
import type { LiveMe } from "./liveRoom";
import { cleanCity, LAST_STEP, newWindows, normalizeWindows, type Seat, type Stage, type WindowsState } from "./windows";

// localStorage remembers the room when the page is closed; sessionStorage tells two tabs of one browser apart.
// Private mode can refuse both: the game then still works until the page is closed.
const PREFIX = "windows:";
const read = (store: () => Storage, key: string): unknown => {
  try { return JSON.parse(store().getItem(PREFIX + key) ?? "null"); } catch { return null; }
};
const write = (store: () => Storage, key: string, value: unknown) => {
  try { store().setItem(PREFIX + key, JSON.stringify(value)); } catch { /* see above */ }
};
const local = () => localStorage, session = () => sessionStorage;

/** Rooms opened on this page and the stage each starts at, in case storage is refused. */
const opened = new Map<string, Stage>();

const token = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16).padStart(2, "0")).join("");

export interface Saved { host: boolean; seat: Seat | null; state: WindowsState }

export function openWindows(room: string, from: Stage = 1) {
  opened.set(room, from);
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
  } catch { /* see above */ }
  saveWindows(room, { host: true, seat: 0, state: newWindows(1, from) });
}

export function enterWindows(room: string): Saved & { me: LiveMe } {
  const saved = read(local, room) as { [K in keyof Saved]?: unknown } | null;
  let mine = read(session, `me:${room}`) as { id?: unknown; joined?: unknown } | null;
  if (typeof mine?.id !== "string" || typeof mine.joined !== "number") {
    mine = { id: `p${token()}`, joined: Date.now() };
    write(session, `me:${room}`, mine);
  }
  // outside the prefix: opening another window clears the old ones, not who we are
  let who = "";
  try {
    who = localStorage.getItem("windows-who") ?? "";
    if (!who) localStorage.setItem("windows-who", (who = token()));
  } catch { who ||= token(); }
  const host = saved?.host === true || opened.has(room);
  return {
    me: { id: mine.id as string, who, joined: mine.joined as number, host }, host,
    seat: saved?.seat === 0 || saved?.seat === 1 ? saved.seat : null,
    state: normalizeWindows(saved?.state) ?? newWindows(1, opened.get(room)),
  };
}

export function saveWindows(room: string, saved: Saved) {
  write(local, room, saved);
}

/** How many briefings and reveals were tapped away in this tab (see screenFor), so a reload lands back in the game. */
export function readPassed(room: string, game: number) {
  const n = read(session, `passed:${room}:${game}`);
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= LAST_STEP ? n : 0;
}
export const savePassed = (room: string, game: number, passed: number) => write(session, `passed:${room}:${game}`, passed);

/** The city typed last on this phone, for the next game. Outside the prefix, like "windows-who". */
let lastCity = "";
export function readCity() {
  try { return cleanCity(localStorage.getItem("windows-city") ?? lastCity); } catch { return lastCity; }
}
export function saveCity(city: string) {
  lastCity = cleanCity(city);
  try { localStorage.setItem("windows-city", lastCity); } catch { /* see above */ }
}
