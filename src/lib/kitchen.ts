// "ครัวสองเรา": a game for two phones. One player sees the jar that is needed, the other sees a tray of look-alikes,
// so nothing gets onto the cake unless they talk. Pure rules only: no React, no network (tested by scripts/kitchen-rules-test.mjs).

/** seat 0 opened the kitchen, seat 1 joined by link */
export type Seat = 0 | 1;
export interface Jar { shape: number; face: number; lid: number; color: number }

export const JAR_SHAPES = ["ขวดกลม", "ขวดสูง", "ขวดเหลี่ยม"] as const;
export const JAR_FACES = ["หน้ายิ้ม", "หน้าหลับ", "หน้าตกใจ", "หน้างอน", "หน้าขยิบตา"] as const;
export const JAR_LIDS = ["ฝาโบว์", "ฝาหัวใจ", "ฝาดาว", "ฝาใบไม้"] as const;
export const JAR_COLORS = [
  { th: "สีชมพู", hex: "#F8B4C8", deep: "#E0708F" },
  { th: "สีม่วง", hex: "#CDBDF5", deep: "#8F78D6" },
  { th: "สีฟ้า", hex: "#A9D2F5", deep: "#5B9BD5" },
  { th: "สีเขียว", hex: "#B2DDB9", deep: "#6FAE7C" },
  { th: "สีเหลือง", hex: "#F9E08F", deep: "#E0A92E" },
] as const;
const COUNTS: Record<keyof Jar, number> = { shape: JAR_SHAPES.length, face: JAR_FACES.length, lid: JAR_LIDS.length, color: JAR_COLORS.length };
const TRAITS = Object.keys(COUNTS) as (keyof Jar)[];

export const jarName = (j: Jar) => `${JAR_SHAPES[j.shape]} ${JAR_COLORS[j.color].th} ${JAR_FACES[j.face]} ${JAR_LIDS[j.lid]}`;
export const sameJar = (a: Jar, b: Jar) => TRAITS.every((t) => a[t] === b[t]);

export const TRAY = 6;
/** picks in a solo round, and per player in the last round */
export const SOLO = 3;
export const PICKS = SOLO * 2;

/** What each pick puts on the cake, by the seat that picks. */
export const PARTS: readonly (readonly string[])[] = [
  ["ลายข้างเค้ก", "น้ำตาลโรย", "เทียน", "ของแต่งหน้าเค้ก", "ของแต่งหน้าเค้ก", "ของแต่งหน้าเค้ก"],
  ["ครีมทาเค้ก", "ซอสราด", "ครีมขอบเค้ก", "ของแต่งหน้าเค้ก", "ของแต่งหน้าเค้ก", "ของแต่งหน้าเค้ก"],
];

/* ------------------------------------------------------------------ trays */

function rng(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(list: T[], rnd: () => number) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Colour never decides alone: colour-blind players can still tell every jar apart. */
const outline = (j: Jar) => `${j.shape}${j.face}${j.lid}`;

/**
 * The tray for one pick, the same on both phones because it only depends on the room and the game number.
 * Every trait of the wanted jar is shared by at least one other jar, so a single word is never enough.
 * The same jar never comes twice in a row: the screen would look as if the last pick had not counted.
 */
export function trayFor(room: string, game: number, seat: Seat, k: number): { jars: Jar[]; answer: number } {
  const rnd = rng(`${room}:${game}:${seat}:${k}`);
  const any = (n: number) => Math.floor(rnd() * n);
  const before = k > 0 ? trayFor(room, game, seat, k - 1) : null;
  for (;;) {
    const target: Jar = { shape: any(COUNTS.shape), face: any(COUNTS.face), lid: any(COUNTS.lid), color: any(COUNTS.color) };
    if (before && sameJar(target, before.jars[before.answer])) continue;
    const jars = [target];
    const seen = new Set([outline(target)]);
    for (let tries = 0; jars.length < TRAY && tries < 200; tries++) {
      // the first round changes two traits at a time, later ones may differ in just one
      const changes = k === 0 || rnd() < 0.5 ? 2 : 1;
      const jar = { ...target };
      for (const t of shuffle([...TRAITS], rnd).slice(0, changes)) jar[t] = (jar[t] + 1 + any(COUNTS[t] - 1)) % COUNTS[t];
      if (seen.has(outline(jar))) continue;
      seen.add(outline(jar));
      jars.push(jar);
    }
    if (jars.length < TRAY || !TRAITS.every((t) => jars.some((j, i) => i > 0 && j[t] === target[t]))) continue;
    shuffle(jars, rnd);
    return { jars, answer: jars.indexOf(target) };
  }
}

/* ------------------------------------------------------------------ shared state */

/**
 * Both phones hold all of it and send it whole. Each seat only ever adds to its own `ready` and `picks`, so two copies
 * always merge to the same result, whatever was lost or arrived late, and even when both players pick at once.
 */
export interface KitchenState {
  game: number;
  ready: [boolean, boolean];
  /** tray positions chosen by each seat, in order */
  picks: [number[], number[]];
  /** how each seat held the whisk, one entry per bowl */
  whisk: [Hold[], Hold[]];
  /** stage 3: each seat dresses its own half */
  deco: [Deco, Deco];
  /** how each seat holds the button while blowing out the candles, and whether it saw them go out */
  blow: [Hold, Hold];
  out: [boolean, boolean];
  /** What each seat wrote to the other. It leaves its writer's phone only after the candles are out; until then it is null. */
  notes: [string | null, string | null];
}

export type Spot = [number, number];
/** `spots` holds where each of the six pieces stands, null = still in the box. Only its own seat writes it, and every write raises `v`. */
export interface Deco { v: number; spots: (Spot | null)[]; done: boolean }
export const NOTE_MAX = 200;

/** One hold of the button in server time; 0 = not (yet). Only its own seat writes it, and every write raises `v`. */
export interface Hold { v: number; down: number; up: number }
const noHolds = (): Hold[] => Array.from({ length: BOWLS }, () => ({ v: 0, down: 0, up: 0 }));

const noDeco = (): Deco => ({ v: 0, spots: Array.from({ length: PICKS }, () => null), done: false });
const noHold = (): Hold => ({ v: 0, down: 0, up: 0 });

export const newKitchen = (game = 1): KitchenState => ({
  game, ready: [false, false], picks: [[], []], whisk: [noHolds(), noHolds()],
  deco: [noDeco(), noDeco()], blow: [noHold(), noHold()], out: [false, false], notes: [null, null],
});

/** Anything can arrive from the network or old storage: keep only what the rules allow. */
export function normalizeKitchen(value: unknown): KitchenState | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<KitchenState>;
  if (!Number.isInteger(v.game) || v.game! < 1 || v.game! > 9999 || !Array.isArray(v.ready) || !Array.isArray(v.picks)) return null;
  const picks = (list: unknown): number[] | null =>
    Array.isArray(list) && list.length <= PICKS && list.every((n) => Number.isInteger(n) && n >= 0 && n < TRAY) ? [...list] : null;
  const a = picks(v.picks[0]), b = picks(v.picks[1]);
  const time = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0 && n < 1e14;
  const version = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 1e6;
  const hold = (h: Partial<Hold> | null | undefined): Hold | null => (h && version(h.v) && time(h.down) && time(h.up) ? { v: h.v, down: h.down, up: h.up } : null);
  const bowls = (list: unknown): Hold[] | null => {
    if (!Array.isArray(list) || list.length !== BOWLS) return null;
    const all = list.map(hold);
    return all.every((h) => h !== null) ? all : null;
  };
  const deco = (d: Partial<Deco> | null | undefined): Deco | null => {
    if (!d || !version(d.v) || !Array.isArray(d.spots) || d.spots.length !== PICKS) return null;
    const near = (n: unknown) => typeof n === "number" && Math.abs(n) <= 1;
    if (!d.spots.every((s) => s === null || (Array.isArray(s) && s.length === 2 && s.every(near)))) return null;
    return { v: d.v, spots: d.spots.map((s) => s && [s[0], s[1]]), done: d.done === true };
  };
  /** Both seats or nothing. A room saved before this stage existed has neither: it starts the stage from the beginning. */
  const pair = <T>(value: unknown, one: (x: never) => T | null, empty: () => T): [T, T] | null => {
    if (value === undefined) return [empty(), empty()];
    const x = one((value as never[])?.[0]), y = one((value as never[])?.[1]);
    return x && y ? [x, y] : null;
  };
  const whisk = pair(v.whisk, bowls, noHolds), decos = pair(v.deco, deco, noDeco), blow = pair(v.blow, hold, noHold);
  if (!a || !b || !whisk || !decos || !blow) return null;
  const note = (n: unknown) => (typeof n === "string" ? n.slice(0, NOTE_MAX) : null);
  return {
    game: v.game!, ready: [v.ready[0] === true, v.ready[1] === true], picks: [a, b], whisk, deco: decos, blow,
    out: [v.out?.[0] === true, v.out?.[1] === true], notes: [note(v.notes?.[0]), note(v.notes?.[1])],
  };
}

const further = (a: number[], b: number[]) => (a.length !== b.length ? (a.length > b.length ? a : b) : a.join() >= b.join() ? a : b);

const laterHold = (a: Hold, b: Hold) => (a.v !== b.v ? (a.v > b.v ? a : b) : a.down !== b.down ? (a.down > b.down ? a : b) : a.up >= b.up ? a : b);
function laterHolds(a: Hold[], b: Hold[]) {
  const next = a.map((h, i) => laterHold(h, b[i]));
  return next.every((h, i) => h === a[i]) ? a : next;
}

const laterDeco = (a: Deco, b: Deco) => (a.v !== b.v ? (a.v > b.v ? a : b) : JSON.stringify(a) >= JSON.stringify(b) ? a : b);
const fuller = (a: string | null, b: string | null) => (b === null || (a !== null && (a.length > b.length || (a.length === b.length && a >= b))) ? a : b);

/** Returns `mine` itself when `theirs` adds nothing, so React (and the network) can stay quiet. */
export function mergeKitchen(mine: KitchenState, theirs: KitchenState): KitchenState {
  if (theirs.game !== mine.game) return theirs.game > mine.game ? theirs : mine;
  let same = true;
  /** merges both seats of one field, keeping the old pair when nothing in it changed */
  const seats = <T>(a: [T, T], b: [T, T], one: (x: T, y: T) => T): [T, T] => {
    const next: [T, T] = [one(a[0], b[0]), one(a[1], b[1])];
    if (next[0] === a[0] && next[1] === a[1]) return a;
    same = false;
    return next;
  };
  const either = (a: boolean, b: boolean) => a || b;
  const next: KitchenState = {
    game: mine.game,
    ready: seats(mine.ready, theirs.ready, either),
    picks: seats(mine.picks, theirs.picks, further),
    whisk: seats(mine.whisk, theirs.whisk, laterHolds),
    deco: seats(mine.deco, theirs.deco, laterDeco),
    blow: seats(mine.blow, theirs.blow, laterHold),
    out: seats(mine.out, theirs.out, either),
    notes: seats(mine.notes, theirs.notes, fuller),
  };
  return same ? mine : next;
}

/** 0 = waiting for both; stage 1: 1 = the guest picks, 2 = the opener picks, 3 = both at once; stage 2: 4 = whisking; stage 3: 5 = each decorates a half, 6 = blowing out the candles; 7 = done */
export type Round = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export function roundOf(s: KitchenState): Round {
  if (!s.ready[0] || !s.ready[1]) return 0;
  if (s.picks[1].length < SOLO) return 1;
  if (s.picks[0].length < SOLO) return 2;
  if (s.picks[0].length < PICKS || s.picks[1].length < PICKS) return 3;
  if (bowlOf(s) < BOWLS) return 4;
  if (!s.deco[0].done || !s.deco[1].done) return 5;
  return s.out[0] || s.out[1] ? 7 : 6;
}

export function canPick(s: KitchenState, seat: Seat) {
  const round = roundOf(s);
  if (round === 1) return seat === 1;
  if (round === 2) return seat === 0;
  return round === 3 && s.picks[seat].length < PICKS;
}

export function pickJar(s: KitchenState, seat: Seat, k: number, jar: number): KitchenState {
  // `k` is the pick the player was looking at: a double tap must not answer the next tray too
  if (!canPick(s, seat) || s.picks[seat].length !== k || !Number.isInteger(jar) || jar < 0 || jar >= TRAY) return s;
  const picks: [number[], number[]] = [s.picks[0], s.picks[1]];
  picks[seat] = [...picks[seat], jar];
  return { ...s, picks };
}

export function setReady(s: KitchenState, seat: Seat): KitchenState {
  if (s.ready[seat]) return s;
  const ready: [boolean, boolean] = [s.ready[0], s.ready[1]];
  ready[seat] = true;
  return { ...s, ready };
}

export interface Slip { seat: Seat; part: string; asked: Jar; got: Jar; right: boolean }
export function slipFor(room: string, s: KitchenState, seat: Seat, k: number): Slip {
  const { jars, answer } = trayFor(room, s.game, seat, k);
  const chosen = s.picks[seat][k];
  return { seat, part: PARTS[seat][k], asked: jars[answer], got: jars[chosen], right: chosen === answer };
}
/** Every pick so far, in the order the rounds were played. */
export function slips(room: string, s: KitchenState): Slip[] {
  const of = (seat: Seat, from: number, to: number) => s.picks[seat].slice(from, to).map((_, i) => slipFor(room, s, seat, from + i));
  return [...of(1, 0, SOLO), ...of(0, 0, SOLO), ...of(1, SOLO, PICKS), ...of(0, SOLO, PICKS)];
}

/* ------------------------------------------------------------------ stage 2: whisking together */

export const BOWLS = 3;
/** marks painted on the bowl, from the bottom up; the pictures are the jar lids */
export const MARK_LEVELS = [0.38, 0.54, 0.7, 0.86] as const;
export const MARK_NAMES = ["โบว์", "หัวใจ", "ดาว", "ใบไม้"] as const;
/** time for a full bowl */
const FILL = [7000, 6500, 6000];
/** both phones have heard of both holds before the cream starts to rise */
export const LEAD = 700;
/** letting go sooner than this is a slip of the finger, not an answer */
const MIN_HOLD = 600;
/** past this the bowl has run over and the whisk stops by itself */
export const OVER = 1.08;
/** close enough: the height, and the time between the two hands (a phone call alone delays "now!" by a fifth of a second) */
const NEAR = 0.08;
export const TOGETHER = 700;

export interface Bowl { marks: number[]; target: number; level: number; fill: number; /** who knows the mark; the other one sees the cream. null = both see both */ knows: Seat | null }
export function bowlFor(room: string, game: number, b: number): Bowl {
  const rnd = rng(`${room}:${game}:bowl:${b}`);
  const marks = shuffle([0, 1, 2, 3], rnd);
  const target = Math.floor(rnd() * marks.length);
  return { marks, target, level: MARK_LEVELS[target], fill: FILL[b], knows: b === 0 ? null : b === 1 ? 0 : 1 };
}

/** When the cream starts to rise, once both hold. */
export const whiskStart = (a: Hold, b: Hold) => (a.down && b.down ? Math.max(a.down, b.down) + LEAD : null);
const counts = (h: Hold, start: number) => h.up >= start + MIN_HOLD;
function bowlDone(a: Hold, b: Hold) {
  const start = whiskStart(a, b);
  return start !== null && counts(a, start) && counts(b, start);
}
/** the bowl being whisked now, BOWLS when all are done */
export function bowlOf(s: KitchenState) {
  const b = s.whisk[0].findIndex((h, i) => !bowlDone(h, s.whisk[1][i]));
  return b < 0 ? BOWLS : b;
}
export const creamLevel = (start: number, fill: number, at: number) => Math.min(OVER, Math.max(0, (at - start) / fill));

function hold(s: KitchenState, seat: Seat, b: number, down: number, up: number): KitchenState {
  const whisk: [Hold[], Hold[]] = [s.whisk[0], s.whisk[1]];
  whisk[seat] = whisk[seat].map((h, i) => (i === b ? { v: h.v + 1, down, up } : h));
  return { ...s, whisk };
}
const whisking = (s: KitchenState, b: number) => roundOf(s) === 4 && bowlOf(s) === b;

export function pressWhisk(s: KitchenState, seat: Seat, b: number, now: number) {
  return whisking(s, b) && !s.whisk[seat][b].down ? hold(s, seat, b, now, 0) : s;
}
/** Letting go before the cream rises (or before the other one holds) just means trying again. */
export function releaseWhisk(s: KitchenState, seat: Seat, b: number, now: number, fill: number) {
  if (!whisking(s, b)) return s;
  const mine = s.whisk[seat][b], start = whiskStart(mine, s.whisk[1 - seat][b]);
  if (!mine.down || mine.up) return s;
  return start === null || now < start + MIN_HOLD ? hold(s, seat, b, 0, 0) : hold(s, seat, b, mine.down, Math.min(now, start + fill * OVER));
}
/** Puts right what a reload, a lost connection or crossed messages left behind: a hold nobody is holding, or an answer to a try that never happened. */
export function tidyWhisk(s: KitchenState, seat: Seat, b: number, holding: boolean, now: number, fill: number) {
  if (!whisking(s, b)) return s;
  const mine = s.whisk[seat][b], start = whiskStart(mine, s.whisk[1 - seat][b]);
  if (mine.up && (start === null || !counts(mine, start))) return hold(s, seat, b, 0, 0);
  return mine.down && !mine.up && !holding ? releaseWhisk(s, seat, b, now, fill) : s;
}

export interface Whisked { gap: number; level: number; height: "low" | "good" | "high" | "over"; together: boolean; good: boolean }
export function whiskedFor(room: string, s: KitchenState, b: number): Whisked {
  const bowl = bowlFor(room, s.game, b), [x, y] = [s.whisk[0][b], s.whisk[1][b]], start = whiskStart(x, y) ?? 0;
  const gap = Math.abs(x.up - y.up), level = (creamLevel(start, bowl.fill, x.up) + creamLevel(start, bowl.fill, y.up)) / 2;
  const height = level >= OVER - 0.01 ? "over" : level < bowl.level - NEAR ? "low" : level > bowl.level + NEAR ? "high" : "good";
  const together = gap <= TOGETHER;
  return { gap, level, height, together, good: together && height === "good" };
}

/* ------------------------------------------------------------------ stage 3: one half each, then the candles */

/** Both are told the same picture and neither sees what the other makes of it. */
const THEMES = ["หน้ายิ้ม", "หน้าแมว", "หัวใจ", "ผีเสื้อ", "ดอกไม้"] as const;
export const themeFor = (room: string, game: number) => THEMES[Math.floor(rng(`${room}:${game}:theme`)() * THEMES.length)];

const RIM = 0.64, MIDDLE = 0.07;
export const ownHalf = (seat: Seat, u: number) => (seat === 0 ? u < MIDDLE : u > -MIDDLE);
/** Keeps a piece on its own half (seat 0 left, seat 1 right) and clear of the cream around the edge. */
export function onHalf(seat: Seat, u: number, v: number): Spot {
  const k = Math.min(1, RIM / Math.max(1e-6, Math.hypot(u, v)));
  const round = (n: number) => Math.round(n * 1000) / 1000;
  return [round(seat === 0 ? Math.min(u * k, -MIDDLE) : Math.max(u * k, MIDDLE)), round(v * k)];
}
/** A tidy place for a piece, for anyone who cannot or does not want to aim. */
export const easySpot = (seat: Seat, k: number): Spot => onHalf(seat, (seat === 0 ? -1 : 1) * (0.22 + 0.3 * (k % 2)), -0.42 + 0.42 * Math.floor(k / 2));

function decorate(s: KitchenState, seat: Seat, change: (d: Deco) => Partial<Deco>): KitchenState {
  if (roundOf(s) !== 5 || s.deco[seat].done) return s;
  const deco: [Deco, Deco] = [s.deco[0], s.deco[1]];
  deco[seat] = { ...deco[seat], ...change(deco[seat]), v: deco[seat].v + 1 };
  return { ...s, deco };
}
export function placePiece(s: KitchenState, seat: Seat, k: number, u: number, v: number): KitchenState {
  const to = onHalf(seat, u, v), at = s.deco[seat].spots[k];
  if (at && at[0] === to[0] && at[1] === to[1]) return s;
  return decorate(s, seat, (d) => ({ spots: d.spots.map((spot, i) => (i === k ? to : spot)) }));
}
export const finishHalf = (s: KitchenState, seat: Seat) =>
  s.deco[seat].spots.some(Boolean) ? decorate(s, seat, () => ({ done: true })) : s;

/** how long both have to blow together */
export const BREATH = 1800;
function breathe(s: KitchenState, seat: Seat, down: number): KitchenState {
  const blow: [Hold, Hold] = [s.blow[0], s.blow[1]];
  blow[seat] = { v: blow[seat].v + 1, down, up: 0 };
  return { ...s, blow };
}
export const startBlow = (s: KitchenState, seat: Seat, now: number) => (roundOf(s) === 6 && !s.blow[seat].down ? breathe(s, seat, now) : s);
export const stopBlow = (s: KitchenState, seat: Seat) => (roundOf(s) === 6 && s.blow[seat].down ? breathe(s, seat, 0) : s);
/** Called all the time while blowing: the candles go out once both have held long enough. */
export function tendBlow(s: KitchenState, seat: Seat, holding: boolean, now: number): KitchenState {
  if (roundOf(s) !== 6) return s;
  if (!holding) return stopBlow(s, seat);
  const start = whiskStart(s.blow[0], s.blow[1]);
  if (start === null || now < start + BREATH) return s;
  const out: [boolean, boolean] = [s.out[0], s.out[1]];
  out[seat] = true;
  return { ...s, out };
}

/** Easy to read aloud: no 0/o, 1/l/i. */
const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";
export const ROOM_PATTERN = /^[a-hjkmnp-z2-9]{10}$/;
export function newRoom() {
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => LETTERS[n % LETTERS.length]).join("");
}
