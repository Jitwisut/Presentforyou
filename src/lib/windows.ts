// "ห้องสองฝั่ง": a game for two phones that are far apart; each sees only half of what is needed, so they have to talk.
// Stage 1, หน้าต่างสองเมือง: one sees the stars, the other hangs them up from what they hear.
// Stage 2, ตู้จดหมาย: one holds a letter with missing words, the other the photo that knows them.
// Stage 3, สะพาน: they build a bridge by pressing together, warn each other of waves on the way, and meet. Pure rules only: no React, no network (tested by scripts/windows-rules-test.mjs).

/** seat 0 opened the room, seat 1 joined by link */
export type Seat = 0 | 1;
/** the stage a game starts with */
export type Stage = 1 | 2 | 3;
/** stage 1 plays rounds 1 to 3, stage 2 rounds 4 to 6, stage 3 rounds 7 (planks), 8 (the walk) and 9 (the hug) */
export type SkyRound = 1 | 2 | 3;
export type PostRound = 4 | 5 | 6;
export type BridgeRound = 7 | 8 | 9;
export type AnyRound = SkyRound | PostRound | BridgeRound;
/** what roundOf says once the game has ended */
export const OVER = 10;
/** A place in the square sky: [0, 0] is the top left corner and [1, 1] the bottom right one, on every screen. */
export type Spot = [number, number];
/** `kind` is an index into KINDS. No figure uses a kind twice. */
export interface Star { kind: number; at: Spot }

/** Told apart by shape, never by colour alone. Only ever append. */
export const KINDS = ["ดาวห้าแฉก", "ดาวหัวใจ", "ดาวสี่แฉก", "ดาวกลม", "ดาวดอกไม้", "ดาวหาง", "ดาวมีวงแหวน", "ดาวเสี้ยว"] as const;
/** stars in rounds 1 and 2, and what each player hangs up in round 3 */
export const SOLO = 5;
export const DUO = 4;
export const ROUNDS = 3;
/** stars keep this far from the edge */
export const EDGE = 0.07;
/** close enough: about a fingertip on a phone */
export const NEAR = 0.13;
export const CITY_MAX = 20;

/* ------------------------------------------------------------------ the skies */

interface Figure { name: string; points: Spot[]; lines: [number, number][] }
const loop = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => [i, (i + 1) % n]);
/** what the stars turn out to be once the lines are drawn; nobody is told before that */
const SMALL: Figure[] = [
  { name: "บ้าน", points: [[0.14, 1], [0.14, 0.45], [0.5, 0], [0.86, 0.45], [0.86, 1]], lines: [...loop(5), [1, 3]] },
  { name: "ว่าว", points: [[0.45, 0], [0.85, 0.32], [0.45, 0.68], [0.05, 0.32], [0.72, 1]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [2, 4]] },
  { name: "จดหมาย", points: [[0, 0.15], [1, 0.15], [1, 0.85], [0, 0.85], [0.5, 0.52]], lines: [...loop(4), [0, 4], [4, 1]] },
  { name: "เพชร", points: [[0.25, 0.05], [0.75, 0.05], [1, 0.4], [0.5, 1], [0, 0.4]], lines: [...loop(5), [4, 2]] },
  { name: "ปลา", points: [[0, 0.5], [0.42, 0.12], [0.42, 0.88], [1, 0.18], [1, 0.82]], lines: [[0, 1], [1, 4], [0, 2], [2, 3], [3, 4]] },
];
const LARGE: Figure[] = [
  { name: "หัวใจ", points: [[0.5, 0.27], [0.76, 0.03], [1, 0.3], [0.82, 0.66], [0.5, 1], [0.18, 0.66], [0, 0.3], [0.24, 0.03]], lines: loop(8) },
  { name: "แมว", points: [[0.06, 0], [0.34, 0.24], [0.66, 0.24], [0.94, 0], [1, 0.56], [0.7, 0.96], [0.3, 0.96], [0, 0.56]], lines: loop(8) },
  { name: "ผีเสื้อ", points: [[0.5, 0.34], [0.5, 0.68], [0.08, 0.02], [0, 0.48], [0.16, 0.96], [0.92, 0.02], [1, 0.48], [0.84, 0.96]], lines: [[0, 1], [0, 2], [2, 3], [3, 1], [1, 4], [4, 3], [0, 5], [5, 6], [6, 1], [1, 7], [7, 6]] },
  { name: "กล่องของขวัญ", points: [[0.06, 0.42], [0.5, 0.42], [0.94, 0.42], [0.94, 1], [0.5, 1], [0.06, 1], [0.24, 0.04], [0.76, 0.04]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 4], [1, 6], [6, 0], [1, 7], [7, 2]] },
];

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
const round3 = (n: number) => Math.round(n * 1000) / 1000;
export const distance = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export interface Puzzle {
  name: string;
  /** in the order of the figure's points, which `lines` refers to */
  stars: Star[];
  lines: [number, number][];
  /** the seat that hangs up each star, same order as `stars` */
  by: Seat[];
  /** the same on both phones, so these are safe to describe by (the cities below are not) */
  moon: Spot;
  clouds: [Spot, Spot];
}

/** The sky of one round, the same on both phones because it only depends on the room, the game number and the round. */
export function puzzleFor(room: string, game: number, round: SkyRound): Puzzle {
  const set = round === 3 ? LARGE : SMALL;
  // playing again always brings figures that were not in the last game
  const first = Math.floor(rng(`${room}:${round === 3 ? "large" : "small"}`)() * set.length);
  const figure = set[(first + (round === 3 ? game : game * 2 + round)) % set.length];
  const rnd = rng(`${room}:${game}:${round}`);
  const flip = rnd() < 0.5, size = 0.74, dx = 0.1 + rnd() * 0.06, dy = 0.1 + rnd() * 0.06;
  const wobble = () => (rnd() - 0.5) * 0.04;
  const kinds = shuffle(KINDS.map((_, i) => i), rnd);
  const stars = figure.points.map(([x, y], i): Star => ({ kind: kinds[i], at: [round3(dx + (flip ? 1 - x : x) * size + wobble()), round3(dy + y * size + wobble())] }));
  const turn = shuffle(stars.map((_, i) => i), rnd);
  const by = stars.map((_, i): Seat => (round === 1 ? 1 : round === 2 ? 0 : turn.indexOf(i) < DUO ? 0 : 1));
  // the emptiest of many random places; the moon needs room for its glow
  const free = (taken: Spot[], margin = 0.1) => {
    let best: Spot = [0.5, 0.5], room = -1;
    for (let i = 0; i < 80; i++) {
      const at: Spot = [round3(margin + rnd() * (1 - 2 * margin)), round3(margin + rnd() * (1 - 2 * margin))], gap = Math.min(...taken.map((t) => distance(at, t)));
      if (gap > room) [best, room] = [at, gap];
    }
    return best;
  };
  const taken = stars.map((s) => s.at), moon = free(taken, 0.14), one = free([...taken, moon]);
  return { name: figure.name, stars, lines: figure.lines, by, moon, clouds: [one, free([...taken, moon, one])] };
}

/* ------------------------------------------------------------------ shared state */

/** What one seat hung up in one round: a place for each kind, null = still in the box. Only its own seat writes it, and every write raises `v`. */
export interface Sky { v: number; spots: (Spot | null)[]; done: boolean }
/**
 * Both phones hold all of it and send it whole. Each seat only ever writes its own entries, so two copies
 * always merge to the same result, whatever was lost, repeated or arrived late.
 */
export interface WindowsState {
  game: number;
  /** the stage this game started with: whoever knows the first ones may skip them */
  from: Stage;
  ready: [boolean, boolean];
  /** where each player says they are, written once, together with `ready` */
  cities: [string, string];
  /** per seat: [the round it hangs alone, round 3] */
  skies: [[Sky, Sky], [Sky, Sky]];
  /** per seat: [the letter it fills alone, round 6] */
  letters: [[Letter, Letter], [Letter, Letter]];
  bridge: [Bridge, Bridge];
}
/** What one seat did in stage 3. Every time is on the server's clock; 0 = not (or no longer). Same rules as Sky. */
export interface Bridge {
  v: number;
  /** when this seat's screen of round 7 and of round 8 first opened: nothing starts before both are there */
  on: [number, number];
  /** the face pressed for each pair of planks, and when */
  picks: ({ face: number; at: number } | null)[];
  /** how far across this seat stands (0 = home, 1 = the middle), and since when it has been walking on from there */
  at: number;
  since: number;
  hits: number;
  /** the last wave that hit; it never hits twice */
  wave: number;
  home: boolean;
  /** since when the hug button is held, and when it was last known to be */
  hold: number;
  beat: number;
  hugged: boolean;
}
/** pairs of planks */
export const PLANKS = 6;
/** The words one seat chose, an index into the fact's `words` per blank. Same rules as Sky. */
export interface Letter { v: number; words: (number | null)[]; done: boolean }
/** blanks in the letters of rounds 4 and 5, and of round 6 */
export const LONG = 5;
export const SHORT = 4;

const noSky = (): Sky => ({ v: 0, spots: KINDS.map(() => null), done: false });
const noLetters = (): [Letter, Letter] => [LONG, SHORT].map((n) => ({ v: 0, words: Array.from({ length: n }, () => null), done: false })) as [Letter, Letter];
const noBridge = (): Bridge => ({ v: 0, on: [0, 0], picks: Array.from({ length: PLANKS }, () => null), at: 0, since: 0, hits: 0, wave: -1, home: false, hold: 0, beat: 0, hugged: false });
export const newWindows = (game = 1, from: Stage = 1): WindowsState => ({
  game, from, ready: [false, false], cities: ["", ""], skies: [[noSky(), noSky()], [noSky(), noSky()]], letters: [noLetters(), noLetters()], bridge: [noBridge(), noBridge()],
});

/** Cleaning twice changes nothing, so both phones keep the same text; whole characters only, never half an emoji. */
export const cleanCity = (text: string) => [...text.replace(/\s+/g, " ").trim()].slice(0, CITY_MAX).join("").trim();

/** Anything can arrive from the network or old storage: keep only what the rules allow. */
export function normalizeWindows(value: unknown): WindowsState | null {
  if (!value || typeof value !== "object") return null;
  const v = value as { game?: unknown; from?: unknown; letters?: unknown; bridge?: unknown; ready?: unknown; cities?: unknown; skies?: unknown };
  if (!Number.isInteger(v.game) || (v.game as number) < 1 || (v.game as number) > 9999) return null;
  if (!Array.isArray(v.ready) || !Array.isArray(v.cities) || !Array.isArray(v.skies)) return null;
  const near = (n: unknown): n is number => typeof n === "number" && n >= 0 && n <= 1;
  const sky = (x: Partial<Sky> | null | undefined): Sky | null => {
    if (!x || !Number.isInteger(x.v) || x.v! < 0 || x.v! > 1e6 || !Array.isArray(x.spots) || x.spots.length !== KINDS.length) return null;
    if (!x.spots.every((s) => s === null || (Array.isArray(s) && s.length === 2 && s.every(near)))) return null;
    return { v: x.v!, spots: x.spots.map((s) => s && [s[0], s[1]]), done: x.done === true };
  };
  const a = sky(v.skies[0]?.[0]), b = sky(v.skies[0]?.[1]), c = sky(v.skies[1]?.[0]), d = sky(v.skies[1]?.[1]);
  if (!a || !b || !c || !d) return null;
  const letter = (x: Partial<Letter> | null | undefined, n: number): Letter | null => {
    if (!x || !Number.isInteger(x.v) || x.v! < 0 || x.v! > 1e6 || !Array.isArray(x.words) || x.words.length !== n) return null;
    if (!x.words.every((w) => w === null || (Number.isInteger(w) && w >= 0 && w < CHOICES))) return null;
    return { v: x.v!, words: [...x.words], done: x.done === true };
  };
  // a room saved before stage 2 existed has none: it starts that stage from the beginning
  const post = v.letters === undefined ? [noLetters(), noLetters()] : v.letters;
  if (!Array.isArray(post)) return null;
  const e = letter(post[0]?.[0], LONG), f = letter(post[0]?.[1], SHORT), g = letter(post[1]?.[0], LONG), h = letter(post[1]?.[1], SHORT);
  if (!e || !f || !g || !h) return null;
  const time = (n: unknown): n is number => typeof n === "number" && n >= 0 && n < 1e14, whole = (n: unknown, from: number, to: number): n is number => Number.isInteger(n) && (n as number) >= from && (n as number) <= to;
  const span = (x: Partial<Bridge> | null | undefined): Bridge | null => {
    if (!x || !whole(x.v, 0, 1e6) || !Array.isArray(x.on) || x.on.length !== 2 || !x.on.every(time) || !Array.isArray(x.picks) || x.picks.length !== PLANKS) return null;
    if (!x.picks.every((k) => k === null || (k && whole(k.face, 0, FACES.length - 1) && time(k.at) && k.at > 0))) return null;
    if (!near(x.at) || !time(x.since) || !whole(x.hits, 0, 9999) || !whole(x.wave, -1, 1e9) || !time(x.hold) || !time(x.beat)) return null;
    return { v: x.v, on: [x.on[0], x.on[1]], picks: x.picks.map((k) => k && { face: k.face, at: k.at }), at: x.at, since: x.since, hits: x.hits, wave: x.wave, home: x.home === true, hold: x.hold, beat: x.beat, hugged: x.hugged === true };
  };
  // the same for a room saved before stage 3
  const both = v.bridge === undefined ? [noBridge(), noBridge()] : v.bridge;
  if (!Array.isArray(both)) return null;
  const i = span(both[0]), j = span(both[1]);
  if (!i || !j) return null;
  const city = (x: unknown) => (typeof x === "string" ? cleanCity(x) : "");
  return {
    game: v.game as number, from: v.from === 2 || v.from === 3 ? v.from : 1, ready: [v.ready[0] === true, v.ready[1] === true],
    cities: [city(v.cities[0]), city(v.cities[1])], skies: [[a, b], [c, d]], letters: [[e, f], [g, h]], bridge: [i, j],
  };
}

const later = <T extends { v: number }>(a: T, b: T) => (a.v !== b.v ? (a.v > b.v ? a : b) : JSON.stringify(a) >= JSON.stringify(b) ? a : b);

/** Returns `mine` itself when `theirs` adds nothing, so React (and the network) can stay quiet. */
export function mergeWindows(mine: WindowsState, theirs: WindowsState): WindowsState {
  if (theirs.game !== mine.game) return theirs.game > mine.game ? theirs : mine;
  let same = true;
  const seats = <T>(a: [T, T], b: [T, T], one: (x: T, y: T) => T): [T, T] => {
    const next: [T, T] = [one(a[0], b[0]), one(a[1], b[1])];
    if (next[0] === a[0] && next[1] === a[1]) return a;
    same = false;
    return next;
  };
  const pairs = <T extends { v: number }>(a: [T, T], b: [T, T]): [T, T] => {
    const pair: [T, T] = [later(a[0], b[0]), later(a[1], b[1])];
    return pair[0] === a[0] && pair[1] === a[1] ? a : pair;
  };
  // the opener chose where to start; the guest's phone hears of it with the first message
  const from = theirs.from > mine.from ? theirs.from : mine.from;
  if (from !== mine.from) same = false;
  const next: WindowsState = {
    game: mine.game, from,
    ready: seats(mine.ready, theirs.ready, (a, b) => a || b),
    cities: seats(mine.cities, theirs.cities, (a, b) => (a >= b ? a : b)),
    skies: seats(mine.skies, theirs.skies, pairs),
    letters: seats(mine.letters, theirs.letters, pairs),
    bridge: seats(mine.bridge, theirs.bridge, later),
  };
  return same ? mine : next;
}

/** 0 = waiting for both; stage 1: 1 = the guest hangs the stars, 2 = the opener does, 3 = both at once; stage 2: 4 = the opener fills a letter, 5 = the guest does, 6 = both at once; stage 3: 7 = the planks, 8 = the walk, 9 = the hug; 10 = OVER */
export type Round = 0 | AnyRound | typeof OVER;
export function roundOf(s: WindowsState): Round {
  if (!s.ready[0] || !s.ready[1]) return 0;
  if (s.from === 1) {
    if (!s.skies[1][0].done) return 1;
    if (!s.skies[0][0].done) return 2;
    if (!s.skies[0][1].done || !s.skies[1][1].done) return 3;
  }
  if (s.from <= 2) {
    if (!s.letters[0][0].done) return 4;
    if (!s.letters[1][0].done) return 5;
    if (!s.letters[0][1].done || !s.letters[1][1].done) return 6;
  }
  const [a, b] = s.bridge;
  if (!a.picks.every((k, i) => k && b.picks[i])) return 7;
  if (!a.home || !b.home) return 8;
  // one phone that saw the hug is enough: the other may have let go a moment later
  return a.hugged || b.hugged ? OVER : 9;
}

export function setReady(s: WindowsState, seat: Seat, city: string): WindowsState {
  if (s.ready[seat]) return s;
  const ready: [boolean, boolean] = [s.ready[0], s.ready[1]], cities: [string, string] = [s.cities[0], s.cities[1]];
  ready[seat] = true;
  cities[seat] = cleanCity(city);
  return { ...s, ready, cities };
}

/* ------------------------------------------------------------------ hanging the stars */

const slot = (round: SkyRound) => (round === 3 ? 1 : 0);
export interface View {
  /** the stars this phone shows, for its player to describe. Empty for whoever only listens. */
  tell: Star[];
  /** the kinds in this player's box; empty when they only describe */
  box: number[];
  /** how many of them have to hang before the player may finish */
  need: number;
  /** what this player has hung up so far, by kind */
  spots: (Spot | null)[];
  hung: number;
  done: boolean;
  /** how the other one is getting on: a number, never where */
  other: { need: number; hung: number; done: boolean };
}
/** All that one phone may show during a round. The screen of a round must use this and never `puzzleFor(...).stars`: see `tell`. */
export function viewFor(room: string, s: WindowsState, seat: Seat, round: SkyRound): View {
  const { stars, by } = puzzleFor(room, s.game, round), other = (1 - seat) as Seat;
  const need = (who: Seat) => by.filter((b) => b === who).length;
  const hung = (who: Seat) => s.skies[who][slot(round)].spots.filter(Boolean).length;
  const mine = s.skies[seat][slot(round)], active = need(seat) > 0;
  // alone, the box holds every kind, so three of them are wrong; together it holds just your own
  const box = !active ? [] : round === 3 ? stars.filter((_, i) => by[i] === seat).map((x) => x.kind).sort((a, b) => a - b) : KINDS.map((_, i) => i);
  return {
    tell: stars.filter((_, i) => by[i] !== seat), box, need: need(seat),
    spots: active ? mine.spots : KINDS.map(() => null), hung: active ? hung(seat) : 0, done: active && mine.done,
    other: { need: need(other), hung: need(other) ? hung(other) : 0, done: need(other) > 0 && s.skies[other][slot(round)].done },
  };
}

function write(room: string, s: WindowsState, seat: Seat, round: SkyRound, change: (sky: Sky, view: View) => Partial<Sky> | null): WindowsState {
  if (roundOf(s) !== round) return s;
  const view = viewFor(room, s, seat, round);
  if (!view.box.length || view.done) return s;
  const sky = s.skies[seat][slot(round)], next = change(sky, view);
  if (!next) return s;
  const pair: [Sky, Sky] = [s.skies[seat][0], s.skies[seat][1]];
  pair[slot(round)] = { ...sky, ...next, v: sky.v + 1 };
  const skies: WindowsState["skies"] = [s.skies[0], s.skies[1]];
  skies[seat] = pair;
  return { ...s, skies };
}
const inside = (n: number) => round3(Math.min(1 - EDGE, Math.max(EDGE, n)));
/** Hangs a star or moves one that hangs already. Does nothing when enough stars are up: one has to come down first. */
export function hangStar(room: string, s: WindowsState, seat: Seat, round: SkyRound, kind: number, at: Spot): WindowsState {
  if (!at.every(Number.isFinite)) return s;
  return write(room, s, seat, round, (sky, view) => {
    const old = sky.spots[kind], to: Spot = [inside(at[0]), inside(at[1])];
    if (!view.box.includes(kind) || (!old && view.hung >= view.need) || (old && old[0] === to[0] && old[1] === to[1])) return null;
    return { spots: sky.spots.map((x, i) => (i === kind ? to : x)) };
  });
}
export const takeStar = (room: string, s: WindowsState, seat: Seat, round: SkyRound, kind: number) =>
  write(room, s, seat, round, (sky) => (sky.spots[kind] ? { spots: sky.spots.map((x, i) => (i === kind ? null : x)) } : null));
export const finishSky = (room: string, s: WindowsState, seat: Seat, round: SkyRound) =>
  write(room, s, seat, round, (_, view) => (view.hung === view.need ? { done: true } : null));

/* ------------------------------------------------------------------ what came of it */

export interface Result {
  puzzle: Puzzle;
  /** same order as puzzle.stars; null = that star never left the box */
  put: (Spot | null)[];
  right: boolean[];
  /** hung up although nobody asked for them */
  strays: Star[];
  score: number;
}
/** Only for a round that is over. */
export function resultFor(room: string, s: WindowsState, round: SkyRound): Result {
  const puzzle = puzzleFor(room, s.game, round), n = slot(round);
  const put = puzzle.stars.map((star, i) => s.skies[puzzle.by[i]][n].spots[star.kind]);
  const right = put.map((at, i) => at !== null && distance(at, puzzle.stars[i].at) <= NEAR);
  const strays = round === 3 ? [] : s.skies[puzzle.by[0]][n].spots.flatMap((at, kind) => (at && !puzzle.stars.some((x) => x.kind === kind) ? [{ kind, at }] : []));
  return { puzzle, put, right, strays, score: right.filter(Boolean).length };
}

/* ------------------------------------------------------------------ stage 2: the letter and the photo */

export const CHOICES = 4;
interface Fact { key: string; /** what the photo can show, and what may stand in the blank */ words: readonly [string, string, string, string]; /** two ways to ask, ___ is the blank */ lines: readonly [string, string] }
/** One photo shows all of these at once. The order is the order of the story in a letter. */
export const FACTS = [
  { key: "weather", words: ["แดดจ้า", "ฝนตก", "หิมะตก", "ลมแรง"], lines: ["จำวันที่___ได้ไหม", "วันนั้น___ แต่เราก็ยังออกไปเจอกัน"] },
  { key: "place", words: ["ริมทะเล", "หน้าสถานีรถไฟ", "ในสวน", "บนดาดฟ้า"], lines: ["เรานัดเจอกัน___", "ยังคิดถึงม้านั่งตัวเดิม___อยู่เลย"] },
  { key: "clock", words: ["เที่ยงตรง", "บ่ายสาม", "สี่โมงเย็น", "ห้าโมงครึ่ง"], lines: ["นาฬิกาบอกเวลา___พอดี", "กว่าจะได้ถ่ายรูปก็___แล้ว"] },
  { key: "scarf", words: ["จุด", "ทาง", "ตาราง", "หัวใจ"], lines: ["หมีขาวพันผ้าพันคอลาย___", "ผ้าพันคอลาย___ของหมีขาวน่ารักมาก"] },
  { key: "snack", words: ["ไอศกรีม", "ราเมง", "แตงโม", "ลูกชิ้นปิ้ง"], lines: ["เราแบ่ง___กันกินคนละครึ่ง", "___วันนั้นอร่อยที่สุดในโลก"] },
  { key: "birds", words: ["สามตัว", "สี่ตัว", "ห้าตัว", "หกตัว"], lines: ["มีนกเกาะสายไฟแอบดูเรา___", "นก___บนสายไฟเป็นพยานได้"] },
  { key: "thief", words: ["แมว", "หมา", "เป็ด", "กระรอก"], lines: ["แล้ว___ก็คาบรองเท้าเราวิ่งหนีไป", "รองเท้าข้างนั้น ป่านนี้คงอยู่กับ___"] },
  { key: "left", words: ["ร่ม", "หมวก", "กล้อง", "หนังสือ"], lines: ["สุดท้ายเราลืม___ไว้บนม้านั่ง", "ถ้าได้กลับไป จะไปตามหา___ที่ลืมไว้บนม้านั่ง"] },
  { key: "ride", words: ["จักรยาน", "สกู๊ตเตอร์", "เรือพาย", "บอลลูน"], lines: ["แล้วก็นั่ง___กลับบ้านด้วยกัน", "จอด___ไว้ข้าง ๆ รอพาเรากลับบ้าน"] },
] as const satisfies readonly Fact[];
export type FactKey = (typeof FACTS)[number]["key"];
const BYES = ["ไว้เจอกันครั้งหน้า เอาให้นานกว่านี้นะ", "คิดถึงนะ ตอบจดหมายด้วยล่ะ", "เก็บที่ข้าง ๆ ไว้ให้เราด้วยนะ", "อีกไม่นานเดี๋ยวก็ได้เจอกัน"];

/** An index into `words` for every fact, plus three things that are only there to mislead: each differs from the fact it imitates. */
export interface Photo extends Record<FactKey, number> {
  /** another animal, asleep: it did not take the shoe */
  sleeper: number;
  /** the brown bear's scarf */
  brownScarf: number;
  /** what the brown bear holds, so it was not left behind */
  held: number;
}
export interface Blank { fact: number; before: string; after: string; /** the words on offer, shuffled, as indexes into the fact's `words` */ options: number[] }
export interface Post { photo: Photo; blanks: Blank[]; bye: string }

const writes = (seat: Seat, round: PostRound) => round === 6 || seat === round - 4;
const page = (round: PostRound) => (round === 6 ? 1 : 0);

/** The letter `seat` has to fill in, and the photo of that day, which only the other one gets to see. */
export function postFor(room: string, game: number, round: PostRound, seat: Seat): Post {
  // all four letters of a game are dealt together: every fact is asked twice, never twice in one letter and never in the same words
  const deal = rng(`${room}:${game}:post`), all = FACTS.map((_, i) => i);
  const flip = all.map(() => (deal() < 0.5 ? 0 : 1)), first = shuffle([...all], deal);
  let second = shuffle([...all], deal);
  while (first.slice(LONG).includes(second[0])) second = shuffle(second, deal);
  const deck = [...first, ...second], n = round === 6 ? 2 + seat : round - 4;
  const start = [0, LONG, LONG * 2, LONG * 2 + SHORT][n], length = n < 2 ? LONG : SHORT;
  const mine = deck.slice(start, start + length).map((fact, i) => ({ fact, line: (flip[fact] + (start + i < all.length ? 0 : 1)) % 2 })).sort((a, b) => a.fact - b.fact);

  const rnd = rng(`${room}:${game}:post:${n}`), any = () => Math.floor(rnd() * CHOICES), but = (x: number) => (x + 1 + Math.floor(rnd() * (CHOICES - 1))) % CHOICES;
  const facts = Object.fromEntries(FACTS.map((f) => [f.key, any()])) as Record<FactKey, number>;
  return {
    photo: { ...facts, sleeper: but(facts.thief), brownScarf: but(facts.scarf), held: but(facts.left) },
    blanks: mine.map(({ fact, line }) => {
      const [before, after] = FACTS[fact].lines[line].split("___");
      return { fact, before, after, options: shuffle(Array.from({ length: CHOICES }, (_, i) => i), rnd) };
    }),
    bye: BYES[(Math.floor(rng(`${room}:bye`)() * BYES.length) + game + n) % BYES.length],
  };
}
export const wordOf = (fact: number, word: number): string => FACTS[fact].words[word];
/** Who a letter goes to. An empty city is fine. */
export const helloTo = (city: string) => (city ? `ถึงคนที่อยู่ ${city}` : "ถึงคนที่อยู่อีกเมือง");

export interface PostView {
  /** the photo to describe; null for whoever only writes */
  photo: Photo | null;
  /** the letter to fill in; null for whoever only has the photo. It never says which word is right. */
  letter: { hello: string; blanks: Blank[]; bye: string } | null;
  words: (number | null)[];
  filled: number;
  need: number;
  done: boolean;
  /** how the other one is getting on: a number, never which words */
  other: { need: number; filled: number; done: boolean };
}
/** All that one phone may show during a round of stage 2. The screen of a round must use this and never `postFor`. */
export function postView(room: string, s: WindowsState, seat: Seat, round: PostRound): PostView {
  const other = (1 - seat) as Seat, need = (who: Seat) => (writes(who, round) ? (round === 6 ? SHORT : LONG) : 0);
  const filled = (who: Seat) => (writes(who, round) ? s.letters[who][page(round)].words.filter((w) => w !== null).length : 0);
  const done = (who: Seat) => writes(who, round) && s.letters[who][page(round)].done;
  const mine = writes(seat, round) ? postFor(room, s.game, round, seat) : null;
  return {
    photo: writes(other, round) ? postFor(room, s.game, round, other).photo : null,
    letter: mine && { hello: helloTo(s.cities[other]), blanks: mine.blanks, bye: mine.bye },
    words: mine ? s.letters[seat][page(round)].words : [], filled: filled(seat), need: need(seat), done: done(seat),
    other: { need: need(other), filled: filled(other), done: done(other) },
  };
}

function rewrite(s: WindowsState, seat: Seat, round: PostRound, change: (letter: Letter) => Partial<Letter> | null): WindowsState {
  const letter = s.letters[seat][page(round)];
  if (roundOf(s) !== round || !writes(seat, round) || letter.done) return s;
  const next = change(letter);
  if (!next) return s;
  const pair: [Letter, Letter] = [s.letters[seat][0], s.letters[seat][1]];
  pair[page(round)] = { ...letter, ...next, v: letter.v + 1 };
  const letters: WindowsState["letters"] = [s.letters[0], s.letters[1]];
  letters[seat] = pair;
  return { ...s, letters };
}
/** Any word can be changed until the letter is sent. */
export const fillWord = (s: WindowsState, seat: Seat, round: PostRound, blank: number, word: number) =>
  rewrite(s, seat, round, (l) => (!(blank in l.words) || !Number.isInteger(word) || word < 0 || word >= CHOICES || l.words[blank] === word ? null : { words: l.words.map((w, i) => (i === blank ? word : w)) }));
export const sendLetter = (s: WindowsState, seat: Seat, round: PostRound) =>
  rewrite(s, seat, round, (l) => (l.words.every((w) => w !== null) ? { done: true } : null));

export interface PostResult {
  /** the seat that filled the letter in */
  by: Seat;
  hello: string;
  bye: string;
  /** what really happened, and the same day as the letter tells it */
  photo: Photo;
  told: Photo;
  lines: { before: string; after: string; got: string; asked: string; right: boolean }[];
  score: number;
}
/** Only for a round that is over: one letter in rounds 4 and 5, both seats' letters in round 6. */
export function postResults(room: string, s: WindowsState, round: PostRound): PostResult[] {
  return ([0, 1] as const).filter((seat) => writes(seat, round)).map((by) => {
    const { photo, blanks, bye } = postFor(room, s.game, round, by), told = { ...photo };
    const lines = blanks.map(({ fact, before, after }, i) => {
      const { key } = FACTS[fact], got = s.letters[by][page(round)].words[i] ?? photo[key];
      told[key] = got;
      return { before, after, got: wordOf(fact, got), asked: wordOf(fact, photo[key]), right: got === photo[key] };
    });
    // the misleading things step aside when the letter turned one of them into the truth
    const apart = (n: number, from: number) => (n === from ? (n + 1) % CHOICES : n);
    told.sleeper = apart(photo.sleeper, told.thief);
    told.brownScarf = apart(photo.brownScarf, told.scarf);
    told.held = apart(photo.held, told.left);
    return { by, hello: helloTo(s.cities[1 - by]), bye, photo, told, lines, score: lines.filter((l) => l.right).length };
  });
}

/* ------------------------------------------------------------------ stage 3: the bridge */

/** The bears' faces. They are shown without their names: acting one out is half the fun. */
export const FACES = ["ยิ้มกว้าง", "แลบลิ้น", "ขยิบตา", "จุ๊บ", "แก้มป่อง", "ตกใจ"] as const;
/** two presses this far apart still count as together: a call is late by up to half of it */
export const SYNC = 800;
/** after a pair of planks: time to see what came of it, and a double tap does no harm */
export const PAUSE = 1200;
/** how long the other one's press stays hidden, so nobody can just react to it */
const HUSH = 2500;
const bothOn = (s: WindowsState, n: 0 | 1) => (s.bridge[0].on[n] && s.bridge[1].on[n] ? Math.max(s.bridge[0].on[n], s.bridge[1].on[n]) : 0);

function build(s: WindowsState, seat: Seat, change: Partial<Bridge> | null): WindowsState {
  if (!change) return s;
  const bridge: WindowsState["bridge"] = [s.bridge[0], s.bridge[1]];
  bridge[seat] = { ...bridge[seat], ...change, v: bridge[seat].v + 1 };
  return { ...s, bridge };
}
/** The screens of rounds 7 and 8 call this once the clock is known. Only the first time counts, so a reload changes nothing. */
export function arrive(s: WindowsState, seat: Seat, round: 7 | 8, now: number): WindowsState {
  const { on } = s.bridge[seat], n = round - 7;
  return roundOf(s) !== round || on[n] ? s : build(s, seat, { on: n ? [on[0], now] : [now, on[1]] });
}

/** The face each seat has to press, per pair. Never the same one for both: copying what you see is always wrong. */
function facesFor(room: string, game: number): [number, number][] {
  const rnd = rng(`${room}:${game}:faces`), n = FACES.length;
  let last: [number, number] = [-1, -1];
  return Array.from({ length: PLANKS }, () => {
    const other = (not: number[]) => { const left = FACES.map((_, i) => i).filter((i) => !not.includes(i)); return left[Math.floor(rnd() * left.length) % n]; };
    const a = other([last[0]]);
    return (last = [a, other([last[1], a])]);
  });
}
export interface Plank { asked: [number, number]; got: [number, number]; right: [boolean, boolean]; /** ms between the two presses */ gap: number; straight: boolean }
/** The pairs both have pressed, in order. */
export function planksOf(room: string, s: WindowsState): Plank[] {
  return facesFor(room, s.game).flatMap((asked, i): Plank[] => {
    const a = s.bridge[0].picks[i], b = s.bridge[1].picks[i];
    if (!a || !b) return [];
    const right: [boolean, boolean] = [a.face === asked[0], b.face === asked[1]], gap = Math.abs(a.at - b.at);
    return [{ asked, got: [a.face, b.face], right, gap, straight: right[0] && right[1] && gap <= SYNC }];
  });
}
const pairOf = (s: WindowsState) => { const i = s.bridge[0].picks.findIndex((k, n) => !k || !s.bridge[1].picks[n]); return i < 0 ? PLANKS : i; };
const pairEnd = (s: WindowsState, i: number) => (i > 0 ? Math.max(s.bridge[0].picks[i - 1]!.at, s.bridge[1].picks[i - 1]!.at) : 0);

export interface PlanksView {
  /** waiting = the other one has not opened this screen yet; rest = look at the last pair; press = your move; pressed = you did, the other has not */
  now: "waiting" | "rest" | "press" | "pressed";
  /** the pair being laid, from 0 */
  pair: number;
  /** the face the OTHER one has to press; null while waiting or resting. Nothing here ever says what your own is. */
  tell: number | null;
  /** all faces, in this player's own order: "top left" means something else on the other phone */
  buttons: number[];
  /** what this player pressed for this pair */
  mine: number | null;
  /** the other one pressed a while ago */
  late: boolean;
  /** the pairs that lie */
  laid: Plank[];
}
/** All that one phone may show during round 7. */
export function planksView(room: string, s: WindowsState, seat: Seat, now: number): PlanksView {
  const pair = pairOf(s), mine = s.bridge[seat].picks[pair] ?? null, theirs = s.bridge[1 - seat].picks[pair] ?? null;
  const at = !bothOn(s, 0) ? "waiting" : mine ? "pressed" : now < pairEnd(s, pair) + PAUSE ? "rest" : "press";
  return {
    now: at, pair, tell: pair < PLANKS && (at === "press" || at === "pressed") ? facesFor(room, s.game)[pair][1 - seat] : null,
    buttons: shuffle(FACES.map((_, i) => i), rng(`${room}:${s.game}:buttons:${seat}`)), mine: mine && mine.face,
    late: !mine && !!theirs && now > theirs.at + HUSH, laid: planksOf(room, s),
  };
}
/** A press stands: there is no taking it back. */
export function pressFace(s: WindowsState, seat: Seat, face: number, now: number): WindowsState {
  const pair = pairOf(s), { picks } = s.bridge[seat];
  if (roundOf(s) !== 7 || !bothOn(s, 0) || picks[pair] || now < pairEnd(s, pair) + PAUSE || !(face in FACES)) return s;
  return build(s, seat, { picks: picks.map((k, i) => (i === pair ? { face, at: now } : k)) });
}

/** ms of walking from home to the middle */
export const CROSS = 16000;
/** from the moment both are there to the first step */
export const LEAD = 3000;
/** how long before it hits a wave can be seen, by the other one only, and how long it washes over */
export const WARN = 3000;
export const WASH = 900;
/** The clocks of two phones differ a little, so only the middle of a wave counts: stopping or starting exactly when the other one's screen says so is always safe. */
const HEAD = 150, TAIL = 300;
/** how far a wave throws back */
export const KNOCK = 0.15;
/** when wave `k` reaches this seat, in ms after the start. The two seats take turns, roughly; nobody can learn the rhythm. */
const waveAt = (room: string, game: number, seat: Seat, k: number) => Math.round(4200 + k * 5200 + seat * 2600 + (rng(`${room}:${game}:wave:${seat}:${k}`)() - 0.5) * 1800);
/** the first wave that is not surely over at `t` ms after the start */
const waveFrom = (t: number) => Math.max(0, Math.floor((t - 4200 - 2600 - 900 - WASH) / 5200));
/** when the walk starts; null while somebody is not there yet */
export const walkStart = (s: WindowsState) => (bothOn(s, 1) ? bothOn(s, 1) + LEAD : null);

/** What became of a walker up to `now`: hit by a wave or home, whichever came first. Null when neither. */
function fate(room: string, s: WindowsState, seat: Seat, now: number): Partial<Bridge> | null {
  const b = s.bridge[seat], start = walkStart(s);
  if (!b.since || b.home || start === null) return null;
  const home = b.since + (1 - b.at) * CROSS, end = Math.min(now, home);
  for (let k = Math.max(b.wave + 1, waveFrom(b.since - start)); ; k++) {
    const wave = start + waveAt(room, s.game, seat, k), from = wave + HEAD;
    if (from > end) break;
    if (wave + WASH - TAIL <= b.since) continue;
    const when = Math.max(from, b.since);
    return { at: round3(Math.max(0, b.at + (when - b.since) / CROSS - KNOCK)), since: 0, hits: b.hits + 1, wave: k };
  }
  return now >= home ? { at: 1, since: 0, home: true } : null;
}
export const stepOn = (s: WindowsState, seat: Seat, now: number): WindowsState => {
  const start = walkStart(s), b = s.bridge[seat];
  return roundOf(s) !== 8 || start === null || now < start || b.since || b.home ? s : build(s, seat, { since: now });
};
/**
 * Call it on every frame and when the button is let go: `holding` is whether the finger is really down.
 * It judges all the time since the last step, so a slow phone or a quick release cannot slip past a wave. Returns `s` itself when nothing happened.
 */
export function tendWalk(room: string, s: WindowsState, seat: Seat, holding: boolean, now: number): WindowsState {
  if (roundOf(s) !== 8 || !s.bridge[seat].since) return s;
  const b = s.bridge[seat];
  return build(s, seat, fate(room, s, seat, now) ?? (holding ? null : { at: Math.min(0.999, round3(b.at + Math.max(0, now - b.since) / CROSS)), since: 0 }));
}

/** Once, when the screen of round 8 or 9 opens: a page that was closed mid-step never said it let go. The time it was gone neither counts as walking nor meets a wave. */
export const letGo = (s: WindowsState, seat: Seat): WindowsState => (s.bridge[seat].since || s.bridge[seat].hold ? build(s, seat, { since: 0, hold: 0 }) : s);

export interface Walker { at: number; walking: boolean; hits: number; home: boolean }
export interface WalkView {
  /** ms until the first step, 0 once it has begun, null while the other one is not there yet */
  wait: number | null;
  me: Walker;
  /** guessed from their last message: only their own phone knows whether a wave got them */
  other: Walker;
  /** the waves coming for the OTHER one: `id` stays the same, `left` = ms until it hits, below 0 while it washes over. Never your own. */
  waves: { id: number; left: number }[];
}
/** All that one phone may show during round 8. */
export function walkView(room: string, s: WindowsState, seat: Seat, now: number): WalkView {
  const start = walkStart(s), other = (1 - seat) as Seat;
  const walker = (who: Seat): Walker => {
    const { at, since, hits, home } = s.bridge[who];
    return { at: since ? Math.min(1, at + Math.max(0, now - since) / CROSS) : at, walking: since > 0, hits, home };
  };
  const waves: WalkView["waves"] = [];
  if (start !== null && !s.bridge[other].home) {
    for (let k = waveFrom(now - start); ; k++) {
      const left = start + waveAt(room, s.game, other, k) - now;
      if (left > WARN) break;
      if (left > -WASH) waves.push({ id: k, left });
    }
  }
  return { wait: start === null ? null : Math.max(0, start - now), me: walker(seat), other: walker(other), waves };
}

/** how long both have to hold on */
export const HUG = 2500;
export const startHug = (s: WindowsState, seat: Seat, now: number) => (roundOf(s) === 9 && !s.bridge[seat].hold ? build(s, seat, { hold: now, beat: now }) : s);
/** A phone that dropped out cannot say it let go: its hold counts only while it keeps being renewed. */
const BEAT = 1000, STALE = 4000;
/** how much of the glass is gone, 0 to 1 */
export function hugLevel(s: WindowsState, now: number) {
  if (roundOf(s) === OVER) return 1;
  const [a, b] = s.bridge.map((x) => (now - x.beat < STALE ? x.hold : 0));
  return a && b ? Math.min(1, Math.max(0, (now - Math.max(a, b)) / HUG)) : 0;
}
/** Like tendWalk: on every frame and on release. */
export function tendHug(s: WindowsState, seat: Seat, holding: boolean, now: number): WindowsState {
  if (roundOf(s) !== 9 || !s.bridge[seat].hold) return s;
  if (!holding) return build(s, seat, { hold: 0 });
  if (hugLevel(s, now) >= 1) return build(s, seat, { hugged: true });
  return now - s.bridge[seat].beat >= BEAT ? build(s, seat, { beat: now }) : s;
}

/** The numbers for the end of the game. A stage that was skipped is null. */
export function totals(room: string, s: WindowsState) {
  const sum = (list: { score: number; of: number }[]) => list.reduce((a, b) => ({ score: a.score + b.score, of: a.of + b.of }));
  const laid = planksOf(room, s);
  return {
    stars: s.from > 1 ? null : sum(([1, 2, 3] as const).map((n) => resultFor(room, s, n)).map((x) => ({ score: x.score, of: x.right.length }))),
    words: s.from > 2 ? null : sum(([4, 5, 6] as const).flatMap((n) => postResults(room, s, n)).map((x) => ({ score: x.score, of: x.lines.length }))),
    planks: { score: laid.filter((x) => x.straight).length, of: PLANKS },
    hits: s.bridge[0].hits + s.bridge[1].hits,
  };
}

/* ------------------------------------------------------------------ the way through the screens */

export type Screen =
  | { at: "lobby" }
  | { at: "briefing" | "play" | "reveal"; round: AnyRound }
  /** the shared sky that ends stage 1, the photos that end stage 2, and the end of the game */
  | { at: "sky" | "album" | "ending" };
/** Every screen a player taps away, in order. The walk leads straight to the hug, so nothing stands between them. */
const STEPS: Screen[] = [
  ...([1, 2, 3] as const).flatMap((round): Screen[] => [{ at: "briefing", round }, { at: "reveal", round }]), { at: "sky" },
  ...([4, 5, 6] as const).flatMap((round): Screen[] => [{ at: "briefing", round }, { at: "reveal", round }]), { at: "album" },
  { at: "briefing", round: 7 }, { at: "reveal", round: 7 }, { at: "briefing", round: 8 },
];
export const LAST_STEP = STEPS.length;
/** counted from 1; 0 when there is no such screen */
const stepOf = (at: "briefing" | "reveal", round: number) => STEPS.findIndex((x) => x.at === at && "round" in x && x.round === round) + 1;
/**
 * Each player taps through these on their own. `passed` counts the ones tapped away in this game
 * (1 = briefing 1, 2 = reveal 1 ... 7 = the shared sky ... 14 = the album, 15 = briefing 7 ... 17 = briefing 8). Tapping the button of such a screen stores `step`.
 */
export function screenFor(round: Round, passed: number, from: Stage = 1): { screen: Screen; step: number } {
  if (round === 0) return { screen: { at: "lobby" }, step: 0 };
  if (round === OVER) return { screen: { at: "ending" }, step: LAST_STEP };
  // the last screen to tap away before this round is played
  const to = stepOf("briefing", round) || LAST_STEP;
  // whoever was still reading when a round ended goes on from its result; there is none before the first round, or after the walk
  const back = round === from * 3 - 2 ? to : stepOf("reveal", round - 1) || to + 1;
  const step = Math.max(passed + 1, back);
  return step > to ? { screen: { at: "play", round }, step: to } : { screen: STEPS[step - 1], step };
}

/** Everything the browser test looks for. The screens must use these words as they are, so both stay in step. */
export const TEXT = {
  name: "ห้องสองฝั่ง",
  stage1: "หน้าต่างสองเมือง",
  stage2: "ตู้จดหมาย",
  stage3: "สะพาน",
  open: "เปิดห้อง",
  /** starts with stage 2 */
  skip: "เริ่มที่ด่าน 2 ตู้จดหมาย",
  /** starts with stage 3 */
  skip3: "เริ่มที่ด่าน 3 สะพาน",
  invite: "ชวนอีกคนเข้าห้อง",
  full: "ห้องนี้มีคนครบแล้ว",
  city: "ตอนนี้คุณอยู่เมืองไหน",
  ready: "พร้อมแล้ว",
  otherReady: "อีกคนพร้อมแล้ว รอคุณอยู่",
  offline: "เน็ตหลุด กำลังต่อให้ใหม่…",
  gone: "อีกคนออกไปแป๊บหนึ่ง รอสักครู่นะ",
  youTell: "คุณเป็นคนบอก",
  youHang: "คุณเป็นคนแขวนดาว",
  together: "แขวนพร้อมกัน",
  start: "เริ่มรอบนี้",
  /** aria-labels: the sky (role group), and the box of stars (role group) */
  sky: "ท้องฟ้าของคุณ",
  box: "กล่องดาว",
  takeDown: "เก็บดาวนี้ลง",
  finish: "แขวนครบแล้ว",
  waiting: "รออีกคนแขวนให้ครบ",
  told: "ที่บอก",
  hung: "ที่แขวน",
  next: "ไปต่อ",
  ending: "เห็นฟ้าเดียวกันแล้ว",
  /** on the shared sky and under the photos: another stage follows */
  onward: "ไปด่านต่อไป",
  again: "เล่นอีกครั้ง",

  youWrite: "คุณถือจดหมาย",
  youLook: "คุณถือรูปวันนั้น",
  swap: "ถือคนละอย่าง",
  /** aria-labels: the photo starts with the first; the letter and the words on offer are role group */
  photo: "รูปวันนั้น",
  letter: "จดหมายของคุณ",
  words: "คำที่เลือกได้",
  send: "ส่งจดหมาย",
  waitingLetter: "รออีกคนเติมจดหมายให้ครบ",
  really: "วันนั้นจริง ๆ",
  told2: "ตามจดหมาย",
  postEnding: "จดหมายถึงกันแล้ว",

  /** the titles of rounds 7, 8 and 9 */
  planks: "ต่อสะพานพร้อมกัน",
  walk: "เดินมาหากัน",
  hug: "กอดกัน",
  /** aria-labels: the face the other one must press (role img, "หน้าของอีกคน: ยิ้มกว้าง"), and the six buttons (role group, each named by its face) */
  tellFace: "หน้าของอีกคน",
  faces: "หน้าที่คุณกดได้",
  waitingOther: "รออีกคนเปิดหน้านี้",
  pressed: "กดแล้ว รออีกคน",
  late: "อีกคนกดแล้ว รอคุณอยู่",
  straight: "แผ่นนี้ตรงเป๊ะ",
  crooked: "แผ่นนี้เบี้ยว",
  laid: "สะพานถึงกันแล้ว",
  /** the hold button of the walk: before, and while it is held */
  hold: "กดค้างเพื่อเดิน",
  walking: "กำลังเดิน…",
  /** a wave is coming for the other one; one has just hit you; you are in the middle and the other is not */
  shout: "บอกให้หยุด!",
  splash: "โดนคลื่นซัด!",
  middle: "ถึงกลางสะพานแล้ว รออีกคน",
  /** the hold button of the hug */
  hugHold: "กดค้างพร้อมกันเพื่อกอด",
  hugging: "กอดไว้ อย่าเพิ่งปล่อย…",
  met: "เจอกันแล้ว",
  save: "เก็บรูปนี้ไว้",
} as const;

/* ------------------------------------------------------------------ props of the stage (src/components/windows) */

export interface PlayProps { room: string; state: WindowsState; seat: Seat; round: SkyRound; update: (change: (s: WindowsState) => WindowsState) => void }
export interface RevealProps { room: string; state: WindowsState; seat: Seat; round: SkyRound; onNext: () => void }
/** the shared sky after stage 1; its button (TEXT.onward) calls onNext */
export interface EndingProps { room: string; state: WindowsState; seat: Seat; onNext: () => void }
export interface PostPlayProps { room: string; state: WindowsState; seat: Seat; round: PostRound; update: (change: (s: WindowsState) => WindowsState) => void }
export interface PostRevealProps { room: string; state: WindowsState; seat: Seat; round: PostRound; onNext: () => void }
/** the photos after stage 2; its button (TEXT.onward) calls onNext */
export interface PostEndingProps { room: string; state: WindowsState; seat: Seat; onNext: () => void }
/** `now` is the server's clock. `open` = the clock is known, this phone is online and the other one is here; while it is false nothing counts as held. */
export interface BridgePlayProps { room: string; state: WindowsState; seat: Seat; now: () => number; open: boolean; update: (change: (s: WindowsState) => WindowsState) => void }
export interface BridgeRevealProps { room: string; state: WindowsState; seat: Seat; onNext: () => void }
/** The hug and the end of the game are one component that stays mounted, so the glass is seen to go. `done` = roundOf is OVER; the button TEXT.again only when onAgain is given. */
export interface MeetProps extends BridgePlayProps { done: boolean; onAgain?: () => void }
