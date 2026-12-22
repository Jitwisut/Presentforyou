"use client";
import { newKitchen, normalizeKitchen, NOTE_MAX, type KitchenState, type Seat } from "./kitchen";
import type { LiveMe } from "./liveRoom";

// localStorage remembers the room when the page is closed; sessionStorage tells two tabs of one browser apart.
// Private mode can refuse both: the game then still works until the page is closed.
const PREFIX = "kitchen:";
const read = (store: () => Storage, key: string): unknown => {
  try { return JSON.parse(store().getItem(PREFIX + key) ?? "null"); } catch { return null; }
};
const write = (store: () => Storage, key: string, value: unknown) => {
  try { store().setItem(PREFIX + key, JSON.stringify(value)); } catch { /* see above */ }
};
const local = () => localStorage, session = () => sessionStorage;

/** Rooms opened on this page, in case storage is refused. */
const opened = new Set<string>();

const token = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16).padStart(2, "0")).join("");

/** What this player wrote for one game, and who was in the other seat then: nobody else ever gets it. */
export interface Note { game: number; text: string; to: string | null }
export interface Saved { host: boolean; seat: Seat | null; state: KitchenState; note: Note | null }

export function openKitchen(room: string) {
  opened.add(room);
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
  } catch { /* see above */ }
  saveKitchen(room, { host: true, seat: 0, state: newKitchen(), note: null });
}

export function enterKitchen(room: string): Saved & { me: LiveMe } {
  const saved = read(local, room) as { [K in keyof Saved]?: unknown } | null;
  let mine = read(session, `me:${room}`) as { id?: unknown; joined?: unknown } | null;
  if (typeof mine?.id !== "string" || typeof mine.joined !== "number") {
    mine = { id: `p${token()}`, joined: Date.now() };
    write(session, `me:${room}`, mine);
  }
  // outside the prefix: opening another kitchen clears the old ones, not who we are
  let who = "";
  try {
    who = localStorage.getItem("kitchen-who") ?? "";
    if (!who) localStorage.setItem("kitchen-who", (who = token()));
  } catch { who ||= token(); }
  const host = saved?.host === true || opened.has(room), note = saved?.note as Partial<Note> | null | undefined;
  return {
    me: { id: mine.id as string, who, joined: mine.joined as number, host }, host,
    seat: saved?.seat === 0 || saved?.seat === 1 ? saved.seat : null,
    state: normalizeKitchen(saved?.state) ?? newKitchen(),
    note: note && typeof note.text === "string" && typeof note.game === "number" ? { game: note.game, text: note.text.slice(0, NOTE_MAX), to: typeof note.to === "string" ? note.to : null } : null,
  };
}

/** Notes that were opened stay readable after "another cake", until another kitchen is opened. */
export interface Letter { game: number; theirs: string; mine: string }
export function readLetters(room: string): Letter[] {
  const all = read(local, `letters:${room}`);
  return Array.isArray(all) ? all.filter((l): l is Letter => typeof l?.game === "number" && typeof l.theirs === "string" && typeof l.mine === "string") : [];
}
export function saveLetter(room: string, letter: Letter) {
  write(local, `letters:${room}`, [...readLetters(room).filter((l) => l.game !== letter.game), letter]);
}

/** The last briefing tapped away in this tab, so a reload lands back in the game and not in front of its rules. */
export const readBriefed = (room: string) => String(read(session, `seen:${room}`) ?? "");
export const saveBriefed = (room: string, chapter: string) => write(session, `seen:${room}`, chapter);

export function saveKitchen(room: string, saved: Saved) {
  write(local, room, saved);
}
