// The sixteen booths, built from soft clay. A whole booth is one mesh: everything that never moves is joined together.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { BoothDef } from "@/lib/strip";
import { heartPoints, starPoints } from "../three/shapes";
import { Clay, GLOSS, LIT, METAL, SATIN, cushion, hoop, once, spin, tube, wire } from "../three/clay";

type V3 = [number, number, number];
export const BW = 1.7, BH = 2.5, BD = 1.2;
/** Where the strip comes out. */
export const SLOT: V3 = [0.52, -0.2, BD / 2 + 0.02];
const FLOOR = -BH / 2 - 0.12, FRONT = BD / 2;
const INK = "#403354", CREAM = "#FFF6DE", GOLD = "#FFC94D", GREEN = "#7DBE86";
const mix = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const dark = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
const sides = [-1, 1] as const;

/* ------------------------------------------------------------------ shapes */
const slab = (w: number, h: number, d: number, r: number, soft = 3) => once(`slab${w}/${h}/${d}/${r}`, () => new RoundedBoxGeometry(w, h, d, soft, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
const heart = (r: number, thick = 0.3) => cushion(`heart${r}`, heartPoints(r, 32), r * thick);
const star = (r: number, thick = 0.26) => cushion(`star${r}`, starPoints(r, 5, 0.52), r * thick);
const blossom = (r: number) => cushion(`blossom${r}`, Array.from({ length: 50 }, (_, i) => { const a = (i / 50) * Math.PI * 2, k = r * (0.6 + 0.4 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.7)); return [Math.sin(a) * k, Math.cos(a) * k] as [number, number]; }), r * 0.26);
const leaf = (r: number) => cushion(`leaf${r}`, Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [Math.sin(a) * r * 0.42 * (1 - 0.25 * Math.cos(a)), Math.cos(a) * r] as [number, number]; }), r * 0.14);
/** Turned on a lathe through a soft curve. */
const round = (key: string, points: [number, number][], around = 44) => once(`round${key}`, () => new THREE.LatheGeometry(new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(points.length * 5).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)), around));
const lie: V3 = [Math.PI / 2, 0, 0];
const disc = (c: Clay, at: V3, r: number, deep: number, color: string, finish = GLOSS) => c.add(tube(1, 1, 44), color, at, { turn: lie, scale: [r, deep, r], finish });
/** A coil of wire in one plane, for sweets and record grooves. */
const swirl = (r: number, turns = 2.6) => wire(`swirl${r}`, Array.from({ length: 44 }, (_, i) => { const t = i / 43, a = t * turns * Math.PI * 2; return [Math.cos(a) * r * (0.08 + 0.92 * t), Math.sin(a) * r * (0.08 + 0.92 * t), 0] as V3; }), r * 0.095, 120);

const flower = (c: Clay, at: V3, r: number, color: string, turn: V3 = [0, 0, 0], middle = GOLD) => {
  const f = new Clay().add(blossom(1), color).puff(middle, [0, 0, 0.24], [0.26, 0.26, 0.16], SATIN);
  c.take(f, at, r, turn);
};
const lens = (c: Clay, x: number, y: number, z: number, s = 1, glass = "#84DFD6", turn: V3 = [0, 0, 0]) => {
  const l = new Clay();
  disc(l, [0, 0, 0], 0.57, 0.14, CREAM); disc(l, [0, 0, 0.09], 0.5, 0.15, INK); l.add(hoop(0.08, 40), "#D9DDE8", [0, 0, 0.17], { scale: 0.44, finish: METAL });
  disc(l, [0, 0, 0.165], 0.395, 0.035, glass);
  l.puff("#303560", [0, 0, 0.18], [0.34, 0.34, 0.1], GLOSS).puff("#FAFFFF", [-0.12, 0.13, 0.27], [0.065, 0.065, 0.02], LIT).puff("#FAFFFF", [0.1, -0.12, 0.27], [0.03, 0.03, 0.012], LIT);
  c.take(l, [x, y, z], s, turn);
};
const cloud = (c: Clay, x: number, y: number, z: number, s: number, color = "#FFFFFF") => ([[-0.5, 0, 0.42], [0, 0.16, 0.56], [0.5, 0.02, 0.4], [0.2, -0.1, 0.4], [-0.2, -0.1, 0.4]] as const).forEach(([a, b, r]) => c.puff(color, [x + a * s, y + b * s, z], [r * s, r * s * 0.86, r * s * 0.72]));
const pot = (c: Clay, x: number, z: number, color: string, blooms: string[], s = 1) => {
  c.add(tube(0.15, 0.11), color, [x, FLOOR + 0.12 * s, z], { scale: [s, 0.24 * s, s], finish: GLOSS }).add(hoop(0.14, 24), color, [x, FLOOR + 0.24 * s, z], { turn: lie, scale: 0.15 * s, finish: GLOSS }).puff("#7A5442", [x, FLOOR + 0.23 * s, z], [0.13 * s, 0.03, 0.13 * s]);
  blooms.forEach((b, i) => {
    const a = (i / blooms.length) * Math.PI * 2 + 0.5, far = blooms.length > 1 ? 0.12 * s : 0, high = (0.44 + (i % 2) * 0.12) * s;
    c.add(tube(0.012, 0.014, 6), GREEN, [x + Math.cos(a) * far * 0.6, FLOOR + (0.2 * s + high) / 2, z + Math.sin(a) * far * 0.6], { scale: [1, high, 1] });
    c.add(leaf(0.1), GREEN, [x + Math.cos(a) * far * 1.3, FLOOR + 0.34 * s, z + Math.sin(a) * far * 1.3], { turn: [0.4, a, -0.7], scale: s });
    flower(c, [x + Math.cos(a) * far, FLOOR + high + 0.05 * s, z + Math.sin(a) * far + 0.02], 0.1 * s, b, [-0.25, 0, a]);
  });
};
const flag = (c: Clay, x: number, y: number, z: number, color: string, s = 1) => {
  c.add(tube(0.014, 0.014, 8), CREAM, [x, y + 0.16 * s, z], { scale: [1, 0.32 * s, 1], finish: SATIN });
  c.add(cushion("flag", [[0, 0.09], [0.26, 0.02], [0, -0.07]], 0.012), color, [x + 0.01, y + 0.24 * s, z], { scale: s, finish: SATIN });
  c.puff(GOLD, [x, y + 0.33 * s, z], 0.026 * s, METAL);
};
/** Little pennants on a sagging string along the front. */
const bunting = (c: Clay, y: number, z: number, wide: number, colors: string[], n = 9) => {
  const at = (t: number): V3 => [(t - 0.5) * wide, y - 0.13 * (1 - (2 * t - 1) ** 2), z];
  c.add(wire(`string${y}/${wide}`, Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.009, 24), CREAM);
  for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); c.add(cushion("pennant", [[-0.075, 0], [0.075, 0], [0, -0.16]], 0.012), colors[i % colors.length], p, { finish: SATIN }); }
};

/* ------------------------------------------------------------------ the parts every booth has */

function cabinet(c: Clay, b: BoothDef) {
  c.add(slab(BW, BH, BD, 0.14, 5), b.body, [0, 0, 0], { finish: GLOSS });
  c.add(slab(BW + 0.08, 0.16, BD + 0.08, 0.05), b.trim, [0, -BH / 2 + 0.09, 0], { finish: SATIN });
  for (const x of sides) for (const z of sides) c.add(tube(0.07, 0.09), dark(b.trim, 0.75), [x * (BW / 2 - 0.15), -BH / 2 - 0.06, z * (BD / 2 - 0.15)], { scale: [1, 0.12, 1], finish: GLOSS });
  // the doorway: a dim inside, a rounded frame, a step to stand on
  c.add(slab(1.04, 1.87, 0.03, 0.012, 1), dark(b.curtain, 0.3), [-0.3, 0.1, FRONT + 0.006]);
  for (const x of [-0.84, 0.23]) c.add(slab(0.06, 1.92, 0.07, 0.028), b.trim, [x, 0.08, FRONT + 0.02], { finish: SATIN });
  c.add(slab(1.13, 0.07, 0.09, 0.03), b.trim, [-0.305, -0.86, FRONT + 0.03], { finish: SATIN });
  c.add(tube(0.025, 0.025, 14), b.trim, [-0.3, 1.02, FRONT + 0.1], { turn: [0, 0, Math.PI / 2], scale: [1, 1.12, 1], finish: METAL });
  for (const x of [-0.87, 0.27]) c.puff(b.trim, [x, 1.02, FRONT + 0.1], 0.045, METAL);
  for (let i = 0; i < 7; i++) c.add(hoop(0.2, 14), b.trim, [-0.74 + i * 0.147, 1.015, FRONT + 0.1], { turn: [0, Math.PI / 2, 0], scale: 0.036, finish: METAL });
}
/** Screen, lens, buttons and the slot. The camera booth wears it too. */
function panel(c: Clay, b: BoothDef) {
  const z = FRONT, x = SLOT[0];
  c.add(slab(0.5, 1.66, 0.06, 0.028), b.trim, [x, 0.08, z + 0.03], { finish: GLOSS });
  c.add(slab(0.38, 0.32, 0.03, 0.014), dark(b.trim, 0.85), [x, 0.55, z + 0.065], { finish: GLOSS });
  c.add(slab(0.33, 0.27, 0.03, 0.014), mix(b.accent, "#FFFFFF", 0.08), [x, 0.55, z + 0.072], { finish: LIT });
  // the screen is smiling, the lens is watching
  for (const k of sides) c.puff("#FFFFFF", [x + k * 0.06, 0.58, z + 0.088], [0.017, 0.024, 0.006], LIT);
  c.add(hoop(0.14, 14, Math.PI), "#FFFFFF", [x, 0.535, z + 0.088], { turn: [0, 0, Math.PI], scale: [0.045, 0.036, 0.045], finish: LIT });
  lens(c, x, 0.8, z + 0.065, 0.105);
  for (const k of sides) c.puff("#FFF2C4", [x + k * 0.15, 0.8, z + 0.06], [0.028, 0.028, 0.016], LIT);
  [0.42, 0.52, 0.62].forEach((at, i) => {
    disc(c, [at, 0.2, z + 0.06], 0.05, 0.02, dark(b.trim, 0.85));
    c.puff(["#F48FB1", "#FFC93C", "#7FC8A9"][i], [at, 0.2, z + 0.072], [0.038, 0.038, 0.024], GLOSS);
  });
  for (let i = 0; i < 3; i++) c.add(slab(0.2, 0.012, 0.012, 0.005, 1), dark(b.trim, 0.7), [x, 0.04 - i * 0.032, z + 0.06]);
  c.add(slab(0.5, 0.08, 0.05, 0.02), dark(b.trim, 0.8), [x, SLOT[1], z + 0.05], { finish: GLOSS });
  c.add(slab(0.44, 0.022, 0.006, 0.002, 1), "#2A2032", [x, SLOT[1], z + 0.074]);
}

/** One shape repeated over both side walls. */
const walls = (c: Clay, rows: number, cols: number, each: (k: Clay, i: number) => void) => {
  for (const s of sides) for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const k = new Clay(), i = r * cols + q;
    each(k, i);
    c.take(k, [s * (BW / 2 + 0.002), -0.92 + ((r + 0.5) / rows) * 2, (((q + 0.5) / cols) - 0.5) * 0.96 + (r % 2 ? 0.08 : -0.08)], 1, [0, (s * Math.PI) / 2, 0]);
  }
};
const face = (c: Clay, y: number, z: number, gap: number, s = 1, cheeks = "#FF8FAD") => sides.forEach((k) => {
  c.puff(INK, [k * gap, y, z], [0.05 * s, 0.068 * s, 0.03], GLOSS).puff("#FFFFFF", [k * gap - 0.014, y + 0.026 * s, z + 0.027], [0.015 * s, 0.018 * s, 0.008], LIT);
  c.puff(cheeks, [k * (gap + 0.14 * s), y - 0.1 * s, z - 0.01], [0.085 * s, 0.05 * s, 0.02]);
});

/* ------------------------------------------------------------------ sixteen roofs */

export interface BoothShape { body: THREE.BufferGeometry; bulbs?: [THREE.BufferGeometry, THREE.BufferGeometry]; sign?: { y: number; z: number; w: number }; wheel?: THREE.BufferGeometry }
/** The highest point, for the camera. */
export const TOP: Record<BoothDef["id"], number> = {
  candy: 2.12, retro: 2.2, garden: 2.1, cloud: 2.14, arcade: 2.24, instant: 1.14, cafe: 2.28, cat: 2, rocket: 2.12, castle: 2.24,
  berry: 2.16, frog: 1.98, circus: 2.42, aqua: 2.4, fair: 2.62, snow: 2.24,
};

type Roof = (c: Clay, b: BoothDef) => { sign?: BoothShape["sign"]; wheel?: Clay; bulbs?: V3[] } | void;
const plainSign = { y: 1.51, z: 0.4, w: 1.57 };
const ledge = (c: Clay, b: BoothDef): V3[] => {
  c.add(slab(1.72, 0.13, 0.58, 0.05), b.trim, [0, 1.27, 0.33], { finish: GLOSS });
  return Array.from({ length: 9 }, (_, i): V3 => [(i - 4) * 0.185, 1.275, 0.63]);
};
const lolly = (c: Clay, x: number, y: number, z: number, r: number, color: string, stick = 0.5) => {
  c.add(tube(0.028, 0.028, 10), "#FFFFFF", [x, y - stick / 2, z], { scale: [1, stick, 1], finish: SATIN });
  disc(c, [x, y, z], r, r * 0.36, color);
  for (const k of sides) c.add(swirl(r * 0.86), "#FFFFFF", [x, y, z + k * r * 0.18], { finish: GLOSS });
};

const roofs: Record<BoothDef["id"], Roof> = {
  candy(c, b) {
    const bulbs = ledge(c, b);
    lolly(c, -0.62, 1.86, 0.05, 0.25, "#F0567A"); lolly(c, 0.62, 1.8, 0.05, 0.22, "#9F86E8"); lolly(c, 0.1, 1.93, -0.05, 0.19, "#6FC9A6", 0.4);
    walls(c, 5, 2, (k, i) => { k.puff("#FFFFFF", [0, 0, 0], [0.1, 0.1, 0.03], GLOSS); k.add(star(0.05), ["#FF8FAB", "#7FC8A9", "#FFC93C"][i % 3], [0, 0, 0.03], { finish: GLOSS }); });
    // sugar canes and gumdrops around the feet
    for (const s of sides) {
      c.add(wire("cane", [[0, 0, 0], [0, 0.55, 0], [0.03, 0.68, 0], [0.13, 0.73, 0], [0.22, 0.66, 0], [0.23, 0.56, 0]], 0.045, 26), "#FFFFFF", [s * 1.08, FLOOR, 0.3], { scale: [-s, 1, 1], finish: GLOSS });
      for (let i = 0; i < 5; i++) c.add(hoop(0.3, 18), "#F0567A", [s * 1.08, FLOOR + 0.08 + i * 0.12, 0.3], { turn: [Math.PI / 2, 0.5, 0], scale: 0.046, finish: GLOSS });
      ["#FFD257", "#8CC4FF", "#8AD6A8"].forEach((g, i) => c.puff(g, [s * (0.95 + i * 0.13), FLOOR + 0.06, 0.62 - i * 0.12], [0.075, 0.085, 0.075], GLOSS));
    }
    return { sign: plainSign, bulbs };
  },
  retro(c, b) {
    const bulbs = ledge(c, b);
    // a seventies sun behind the name
    ["#7A3B26", "#D8562F", "#F58B3C", "#FFC24A", "#FFE9C2"].forEach((color, i) => c.add(hoop(0.075 / (0.86 - i * 0.12), 40, Math.PI), color, [0, 1.3, 0.02 + i * 0.012], { scale: 0.86 - i * 0.12, finish: SATIN }));
    for (const s of sides) {
      [0.7, 0.42, 0.14].forEach((y, i) => c.add(slab(BW + 0.02, 0.13, 0.9, 0.02), ["#7A3B26", "#FFC24A", "#FFE9C2"][i], [0, y - 1.1, -0.1], { finish: SATIN }));
      flower(c, [s * 0.7, 1.62, 0.32], 0.17, s > 0 ? "#FFC24A" : "#FFF3DB", [0, 0, 0.3], "#7A3B26");
    }
    // a record player's worth of records
    c.take(new Clay().add(tube(1, 1, 44), "#3A2A2E", [0, 0, 0], { turn: lie, scale: [0.27, 0.03, 0.27], finish: GLOSS }).add(tube(1, 1, 30), "#F58B3C", [0, 0, 0.012], { turn: lie, scale: [0.1, 0.03, 0.1] }).add(hoop(0.012, 40), "#6B5560", [0, 0, 0.018], { scale: 0.2 }).add(hoop(0.014, 40), "#6B5560", [0, 0, 0.018], { scale: 0.155 }), [-1.1, FLOOR + 0.27, 0.42], 1, [-0.2, 0.25, 0]);
    pot(c, 1.12, 0.36, "#D8562F", ["#FFC24A", "#FFF3DB", "#F58B3C"]);
    return { sign: plainSign, bulbs };
  },
  garden(c, b) {
    disc(c, [0, 1.1, -0.01], 0.85, 1.1, b.body); disc(c, [0, 1.1, 0.54], 0.76, 0.1, b.trim);
    for (let i = 0; i < 11; i++) {
      const a = ((i + 0.5) * Math.PI) / 11, x = 0.8 * Math.cos(a), y = 1.1 + 0.8 * Math.sin(a);
      c.add(leaf(0.17), i % 2 ? GREEN : "#A5D5A2", [x * 1.07, y + 0.05, 0.56], { turn: [0, 0, a - Math.PI / 2 + (i % 2 ? 0.7 : -0.7)] });
      flower(c, [x, y, 0.62], i % 2 ? 0.13 : 0.18, [b.curtain, "#FFF8EC", "#FFC2A0", "#CDB7F5"][i % 4], [0, 0, a]);
    }
    lens(c, 0, 1.45, 0.62, 0.34);
    // vines climb both walls
    for (const s of sides) for (let v = 0; v < 2; v++) {
      const at = (t: number): V3 => [s * (BW / 2 + 0.01), -1.1 + t * 2.1, (v - 0.5) * 0.6 + Math.sin(t * 7 + v) * 0.1];
      c.add(wire(`vine${s}${v}`, Array.from({ length: 14 }, (_, i) => at(i / 13)), 0.018, 40), "#6FA57C");
      for (let i = 1; i < 9; i++) { const p = at(i / 9); c.add(leaf(0.1), i % 2 ? GREEN : "#A5D5A2", [p[0] + s * 0.02, p[1], p[2] + (i % 2 ? 0.07 : -0.07)], { turn: [0, (s * Math.PI) / 2, i % 2 ? -1.1 : 1.1] }); if (i % 3 === 1) flower(c, [p[0] + s * 0.03, p[1], p[2]], 0.075, v ? b.curtain : "#FFF8EC", [0, (s * Math.PI) / 2, 0]); }
    }
    pot(c, -1.12, 0.4, "#E79A78", ["#FF9DB5", "#FFF8EC", "#CDB7F5", "#FFC2A0"]); pot(c, 1.12, 0.4, "#E79A78", ["#FFD257", "#FF9DB5", "#FFF8EC"]);
  },
  cloud(c, b) {
    // a rainbow comes out of the clouds
    ["#FF9DB5", "#FFC98A", "#FFE99A", "#A6E0C6", "#A9C5FF"].forEach((color, i) => c.add(hoop(0.052 / (0.9 - i * 0.09), 40, Math.PI), color, [0, 1.22, -0.12], { scale: 0.9 - i * 0.09, finish: SATIN }));
    for (const [x, y, s] of [[-0.68, 1.42, 0.62], [0.68, 1.42, 0.62], [-0.3, 1.78, 0.36], [0.34, 1.76, 0.34]] as const) cloud(c, x, y, 0.08, s, y > 1.6 ? "#F1F6FF" : b.trim);
    for (let i = 0; i < 7; i++) c.puff(b.trim, [(i - 3) * 0.27, 1.26, 0.42], [0.2, 0.13 + (i % 2) * 0.03, 0.2]);
    walls(c, 4, 1, (k, i) => cloud(k, i % 2 ? 0.18 : -0.18, 0, 0.0, 0.34));
    for (const s of sides) { cloud(c, s * 1.08, FLOOR + 0.12, 0.35, 0.36); c.add(star(0.12), GOLD, [s * 1.06, FLOOR + 0.42, 0.36], { turn: [0, 0, s * 0.3], finish: GLOSS }); }
    return { sign: plainSign };
  },
  arcade(c, b) {
    const bulbs = ledge(c, b);
    for (const s of sides) c.take(new Clay().add(slab(0.31, 0.88, 0.24, 0.12), b.curtain, [0, 0, 0], { finish: GLOSS }).add(slab(0.16, 0.62, 0.06, 0.03), b.trim, [0, 0.02, 0.11], { finish: SATIN }), [s * 0.39, 1.8, 0.01], 1, [0, 0, -s * 0.32]);
    // strips of neon on the walls
    for (const s of sides) { [0.95, 0.2, -0.55].forEach((y, i) => c.add(slab(0.03, 0.05, 1, 0.014), [b.trim, b.accent, "#FFD257"][i], [s * (BW / 2 + 0.008), y, 0], { finish: LIT })); }
    walls(c, 3, 2, (k, i) => { const p = i % 2 ? b.accent : b.trim; for (const [x, y] of [[-1, 1], [1, 1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, -1], [0, -1], [1, -1], [0, -2]]) k.add(slab(0.036, 0.036, 0.03, 0.006, 1), p, [x * 0.038, y * 0.038, 0], { finish: LIT }); });
    c.add(slab(0.49, 0.075, 0.24, 0.03), b.body, [0.52, 0.11, 0.73], { finish: GLOSS }).add(tube(0.02, 0.025, 12), INK, [0.35, 0.21, 0.8], { scale: [1, 0.13, 1], finish: METAL }).puff(b.accent, [0.35, 0.3, 0.8], 0.061, GLOSS);
    [0.5, 0.6, 0.69].forEach((x, i) => c.puff(["#FFD257", "#FF6FB5", "#7FC8A9"][i], [x, 0.16, 0.8], [0.034, 0.02, 0.034], GLOSS));
    // a claw-machine bunny and a pile of tokens
    c.puff("#FFFFFF", [-1.08, FLOOR + 0.16, 0.4], [0.16, 0.17, 0.14]).puff("#FFFFFF", [-1.08, FLOOR + 0.39, 0.42], [0.14, 0.125, 0.12]);
    for (const s of sides) c.puff("#FFFFFF", [-1.08 + s * 0.06, FLOOR + 0.57, 0.4], [0.034, 0.11, 0.03]).puff(INK, [-1.08 + s * 0.05, FLOOR + 0.4, 0.535], [0.016, 0.02, 0.01], GLOSS).puff("#FFB3C4", [-1.08 + s * 0.09, FLOOR + 0.36, 0.515], [0.024, 0.015, 0.01]);
    for (let i = 0; i < 6; i++) c.add(tube(1, 1, 22), GOLD, [1.05 + (i % 3) * 0.09, FLOOR + 0.02 + Math.floor(i / 3) * 0.035, 0.42 + (i % 2) * 0.1], { scale: [0.08, 0.03, 0.08], finish: METAL });
    return { sign: plainSign, bulbs };
  },
  instant(c, b) {
    c.add(slab(2.18, 2.2, 1.2, 0.2, 5), b.body, [-0.12, -0.15, 0], { finish: GLOSS }).add(slab(2.2, 0.76, 1.22, 0.12), b.trim, [-0.12, -0.04, 0], { finish: SATIN });
    lens(c, -0.44, -0.04, 0.65, 1.12);
    c.add(tube(0.19, 0.21, 32), b.sign, [-0.74, 0.99, 0.04], { scale: [1, 0.13, 1], finish: GLOSS });
    c.add(slab(0.46, 0.2, 0.08, 0.035), CREAM, [-0.86, 0.7, 0.6], { finish: GLOSS }).add(slab(0.38, 0.13, 0.04, 0.014), "#FFF8D8", [-0.86, 0.7, 0.63], { finish: LIT });
    c.add(slab(0.32, 0.22, 0.08, 0.05), INK, [-0.22, 0.72, 0.59], { finish: GLOSS }).puff("#84DFD6", [-0.22, 0.72, 0.625], [0.1, 0.06, 0.02], GLOSS);
    for (const x of [-0.86, -0.76, -0.66]) c.add(slab(0.04, 0.17, 0.04, 0.015), b.accent, [x, -0.91, 0.6]);
    ["#FF686C", "#FFCD65", "#7FD6C2", "#7DB0F0"].forEach((color, i) => c.add(slab(0.09, 0.47, 0.035, 0.012), color, [-0.18 + i * 0.09, -1, 0.59], { finish: GLOSS }));
    for (const s of sides) c.add(hoop(0.2, 20), "#D9DDE8", [-0.12 + s * 1.12, 0.62, 0.1], { turn: [0, Math.PI / 2, 0], scale: 0.09, finish: METAL });
    c.add(wire("strap", [[-1.24, 0.6, 0.1], [-1.42, 0.2, 0.16], [-1.4, -0.5, 0.2], [-1.32, -1.0, 0.26], [-1.36, -1.3, 0.34]], 0.035, 30), b.accent, [0, 0, 0], { finish: SATIN });
    c.add(heart(0.1), "#F0567A", [0.4, 0.9, 0.5], { turn: [0, 0, 0.2], finish: GLOSS });
  },
  cafe(c, b) {
    for (let i = 0; i < 9; i++) {
      const color = i % 2 ? b.trim : b.accent, x = (i - 4) * 0.208;
      c.add(slab(0.21, 0.07, 0.87, 0.012, 1), color, [x, 1.29, 0.48], { turn: [0.38, 0, 0], finish: SATIN });
      disc(c, [x, 1.13, 0.88], 0.105, 0.07, color, SATIN);
    }
    // a big cup of coffee on the roof
    c.add(spin("cup", [[0, 0], [0.17, 0], [0.2, 0.03], [0.27, 0.2], [0.29, 0.36], [0.27, 0.36], [0.24, 0.2], [0, 0.18]]), "#FFFFFF", [-0.52, 1.84, 0.1], { finish: GLOSS });
    c.add(hoop(0.24, 24), "#FFFFFF", [-0.22, 2.03, 0.1], { scale: [0.11, 0.13, 0.11], finish: GLOSS }).puff("#8B5A3C", [-0.52, 2.15, 0.1], [0.265, 0.02, 0.265], GLOSS).add(tube(1, 1, 36), "#FFFFFF", [-0.52, 1.84, 0.1], { scale: [0.36, 0.035, 0.36], finish: GLOSS });
    c.add(heart(0.09, 0.2), "#FFF3E0", [-0.52, 2.175, 0.12], { turn: [-Math.PI / 2, 0, 0] });
    walls(c, 2, 1, (k) => { k.add(slab(0.62, 0.7, 0.03, 0.02), b.trim, [0, 0, 0]).add(slab(0.54, 0.62, 0.03, 0.02), "#8FC7D8", [0, 0, 0.008], { finish: GLOSS }).add(slab(0.03, 0.62, 0.04, 0.01, 1), b.trim, [0, 0, 0.01]).add(slab(0.54, 0.03, 0.04, 0.01, 1), b.trim, [0, 0, 0.01]).add(slab(0.68, 0.07, 0.1, 0.02), b.accent, [0, -0.38, 0.03]); });
    // the menu board
    c.take(new Clay().add(slab(0.4, 0.56, 0.05, 0.03), "#C68B59", [0, 0, 0], { finish: SATIN }).add(slab(0.32, 0.45, 0.05, 0.015), "#4B5B57", [0, 0.01, 0.01]).add(heart(0.055, 0.2), "#FFC7D5", [0, 0.12, 0.04]).add(slab(0.2, 0.018, 0.01, 0.004, 1), "#FFF6EC", [0, 0, 0.037]).add(slab(0.16, 0.018, 0.01, 0.004, 1), "#FFF6EC", [0, -0.06, 0.037]).add(slab(0.2, 0.018, 0.01, 0.004, 1), "#FFF6EC", [0, -0.12, 0.037]), [-1.12, FLOOR + 0.28, 0.45], 1, [-0.16, 0.25, 0]);
    pot(c, 1.12, 0.36, "#FFFFFF", ["#F0567A", "#FFC98A", "#FFF3E0"]);
    return { sign: { y: 1.61, z: 0.13, w: 1.57 } };
  },
  cat(c, b) {
    c.add(slab(1.76, 0.66, 1.22, 0.27, 5), b.body, [0, 1.33, 0], { finish: SATIN });
    for (const s of sides) {
      c.take(new Clay().add(cushion("ear", [[-0.3, -0.26], [0.3, -0.26], [0.22, -0.02], [0.05, 0.3], [-0.05, 0.3], [-0.22, -0.02]], 0.16), b.body, [0, 0, 0], { finish: SATIN }).add(cushion("inear", [[-0.15, -0.16], [0.15, -0.16], [0.02, 0.17], [-0.02, 0.17]], 0.05), b.curtain, [0, -0.02, 0.13]), [s * 0.55, 1.72, 0.12], 1, [0, 0, -s * 0.2]);
      c.puff(b.trim, [s * 0.08, 1.24, 0.6], [0.115, 0.085, 0.06]);
      for (let i = 0; i < 2; i++) c.add(tube(0.006, 0.01, 6), b.accent, [s * 0.36, 1.25 - i * 0.07, 0.63], { turn: [0, 0, s * (Math.PI / 2 - 0.12 + i * 0.24)], scale: [1, 0.26, 1] });
      // paws in front
      c.puff(b.trim, [s * 0.51, -1.22, 0.56], [0.245, 0.15, 0.2]);
      for (let i = -1; i < 2; i++) c.puff(b.curtain, [s * 0.51 + i * 0.1, -1.17, 0.735], [0.036, 0.03, 0.02]);
    }
    face(c, 1.37, 0.612, 0.29); c.puff(b.accent, [0, 1.29, 0.66], [0.054, 0.034, 0.03], GLOSS);
    walls(c, 3, 1, (k, i) => { const x = i % 2 ? 0.16 : -0.16; k.puff(b.trim, [x, -0.04, 0], [0.12, 0.1, 0.03]); for (const [a, e] of [[-0.12, 0.07], [-0.045, 0.13], [0.045, 0.13], [0.12, 0.07]]) k.puff(b.trim, [x + a, e, 0], [0.036, 0.046, 0.025]); });
    c.add(wire("tail", [[0.8, -0.9, -0.3], [1.08, -0.95, -0.25], [1.2, -0.55, -0.2], [1.1, -0.2, -0.16], [1.2, 0.08, -0.14]], 0.085, 34), b.body, [0, 0, 0], { finish: SATIN }).puff(b.trim, [1.2, 0.1, -0.14], [0.1, 0.12, 0.1]);
    c.puff("#FF9DB5", [-1.12, FLOOR + 0.16, 0.45], 0.16, SATIN); for (let i = 0; i < 4; i++) c.add(hoop(0.05, 26), "#F0708F", [-1.12, FLOOR + 0.16, 0.45], { turn: [i * 0.8, i * 0.6, 0], scale: 0.158 });
  },
  rocket(c, b) {
    c.add(round("nose", [[0.91, 0], [0.86, 0.16], [0.7, 0.42], [0.42, 0.66], [0.13, 0.8], [0, 0.82]], 40), b.accent, [0, 1.2, 0], { scale: [1, 1, 0.76], finish: GLOSS });
    c.add(slab(1.78, 0.15, 1.4, 0.069), b.trim, [0, 1.2, 0], { finish: GLOSS }).puff("#FFD557", [0, 2.04, 0], 0.09, GLOSS);
    lens(c, 0, 1.54, 0.555, 0.37, "#9FE3FF", [-0.5, 0, 0]);
    for (const s of sides) {
      c.take(new Clay().add(slab(0.34, 1.06, 0.58, 0.16), b.accent, [0, 0, 0], { finish: GLOSS }).add(tube(0.14, 0.2), "#D9DDE8", [0, -0.53, 0], { scale: [1, 0.16, 1], finish: METAL }).add(spin("flame", [[0, -0.34], [0.06, -0.24], [0.13, -0.08], [0.1, 0]], 18), "#FFB347", [0, -0.6, 0], { finish: LIT }).add(spin("flame2", [[0, -0.2], [0.04, -0.14], [0.07, -0.04], [0.05, 0]], 14), "#FFF2C4", [0, -0.6, 0.06], { finish: LIT }), [s * 0.95, -0.62, 0], 1, [0, 0, s * 0.3]);
      c.take(new Clay().puff("#D6DBEE", [0, 0, 0], [0.2, 0.13, 0.18]).puff("#B9C0DA", [0.05, 0.08, 0.1], [0.05, 0.03, 0.04]).puff("#B9C0DA", [-0.09, 0.05, 0.12], [0.035, 0.025, 0.03]), [s * 1.12, FLOOR + 0.08, 0.5]);
    }
    walls(c, 4, 2, (k, i) => { if (i % 3 === 0) k.puff("#FFDE89", [0, 0, 0], [0.12, 0.12, 0.04], GLOSS).add(hoop(0.12, 30), "#FF9E76", [0, 0, 0.02], { turn: [1.2, 0.3, 0], scale: 0.19 }); else k.add(star(i % 2 ? 0.1 : 0.07), i % 2 ? "#FFF2C4" : "#FFFFFF", [0, 0, 0], { finish: LIT }); });
  },
  castle(c, b) {
    const bulbs = ledge(c, b);
    for (const s of sides) {
      const t = new Clay().add(tube(0.23, 0.23, 28), b.trim, [0, -1, 0], { scale: [1, 2.85, 1], finish: SATIN }).add(tube(0.24, 0.28, 28), b.curtain, [0, -2.42, 0], { scale: [1, 0.15, 1], finish: GLOSS }).add(hoop(0.2, 30), b.body, [0, 0.3, 0], { turn: lie, scale: 0.24, finish: GLOSS });
      t.add(spin("spire", [[0.33, 0], [0.24, 0.16], [0.12, 0.42], [0.03, 0.62], [0, 0.64]], 28), b.curtain, [0, 0.32, 0], { finish: GLOSS });
      t.add(slab(0.12, 0.22, 0.04, 0.02), INK, [0, -0.2, 0.22]).add(tube(0.06, 0.06, 16), INK, [0, -0.09, 0.22], { turn: lie, scale: [1, 0.04, 1] }).add(heart(0.06), "#FF9DB5", [0, 0.1, 0.235], { finish: GLOSS });
      c.take(t, [s * 0.78, 1.25, -0.05]);
      flag(c, s * 0.78, 2.18, -0.05, s > 0 ? "#FF8FAB" : "#FFD257", 0.9);
      for (let i = 0; i < 3; i++) flower(c, [s * (1.02 + (i % 2) * 0.12), FLOOR + 0.12 + i * 0.13, 0.34 + (i % 2) * 0.1], 0.1, ["#F0567A", "#FFC7D5", "#FF9DB5"][i], [0, 0, i]);
      c.puff(GREEN, [s * 1.06, FLOOR + 0.18, 0.28], [0.18, 0.22, 0.16]);
    }
    for (let i = -2; i < 3; i++) c.add(slab(0.17, 0.17, 0.4, 0.03), b.trim, [i * 0.25, 1.4, -0.25], { finish: SATIN });
    return { sign: { ...plainSign, w: 1.23 }, bulbs };
  },
  berry(c, b) {
    // half a strawberry for a roof
    c.add(round("berry", [[0.97, 0], [1, 0.12], [0.91, 0.34], [0.7, 0.53], [0.38, 0.64], [0, 0.67]], 52), "#EE4B68", [0, 1.2, 0], { scale: [1, 1, 0.76], finish: GLOSS });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r * 2; i++) { const n = 9 - r * 2, a = ((i + 0.5) / n - 0.5) * 2.5, rad = [0.985, 0.86, 0.6][r], y = 1.31 + r * 0.17; c.puff("#FFE9A8", [Math.sin(a) * rad, y, Math.cos(a) * rad * 0.76 + 0.004], [0.022, 0.036, 0.016], GLOSS); }
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; c.add(leaf(0.3), i % 2 ? "#7CC47F" : "#5FAF6E", [Math.sin(a) * 0.26, 1.83, Math.cos(a) * 0.22], { turn: [Math.PI / 2 - 0.4, 0, -a], scale: [1.1, 1, 1] }); }
    c.add(wire("stem", [[0, 0, 0], [0.01, 0.12, 0], [0.06, 0.22, 0], [0.16, 0.27, 0]], 0.04, 14), "#5FAF6E", [0, 1.84, 0]);
    for (let i = 0; i < 9; i++) c.puff(b.trim, [(i - 4) * 0.21, 1.2, 0.62], [0.115, 0.09, 0.09], SATIN);
    walls(c, 4, 2, (k, i) => { if (i % 2) flower(k, [0, 0, 0], 0.11, "#FFFFFF"); else k.add(heart(0.1), "#FFC0CB", [0, 0, 0], { finish: GLOSS }); });
    const fruit = (x: number, z: number, s: number, lean: number) => { const f = new Clay().add(round("fruit", [[0, -0.2], [0.07, -0.16], [0.15, -0.02], [0.16, 0.08], [0.1, 0.15], [0, 0.16]], 20), "#EE4B68", [0, 0, 0], { finish: GLOSS }); for (let i = 0; i < 10; i++) { const a = i * 2.4, y = -0.1 + (i % 4) * 0.055; f.puff("#FFE9A8", [Math.sin(a) * (0.115 + y * 0.35), y, Math.cos(a) * (0.115 + y * 0.35)], [0.009, 0.014, 0.009]); } for (let i = 0; i < 5; i++) f.add(leaf(0.08), "#5FAF6E", [Math.sin(i * 1.26) * 0.06, 0.16, Math.cos(i * 1.26) * 0.06], { turn: [Math.PI / 2 - 0.3, 0, -i * 1.26] }); c.take(f, [x, FLOOR + 0.17 * s, z], s, [0, 0, lean]); };
    fruit(-1.12, 0.36, 1.15, 0.25); fruit(-0.98, 0.62, 0.75, -0.7); fruit(1.14, 0.4, 0.95, -0.3);
    pot(c, 1.08, 0.02, "#FFFFFF", ["#FFFFFF", "#FFC7D5"], 0.9);
    return { sign: { y: 1.42, z: 0.72, w: 1.18 } };
  },
  frog(c) {
    c.add(slab(1.86, 0.62, 1.3, 0.28, 5), "#7CC878", [0, 1.34, 0.02], { finish: SATIN });
    for (const s of sides) {
      c.puff("#7CC878", [s * 0.5, 1.7, 0.16], [0.27, 0.27, 0.25], SATIN).puff("#FFFFFF", [s * 0.5, 1.72, 0.3], [0.19, 0.19, 0.13], GLOSS).puff(INK, [s * 0.49, 1.71, 0.4], [0.1, 0.12, 0.045], GLOSS).puff("#FFFFFF", [s * 0.49 - 0.03, 1.76, 0.44], [0.032, 0.036, 0.012], LIT);
      c.puff("#FF9DB5", [s * 0.62, 1.32, 0.65], [0.12, 0.07, 0.03]).puff(INK, [s * 0.06, 1.45, 0.675], [0.014, 0.014, 0.01]);
      // webbed feet
      for (let i = -1; i < 2; i++) c.puff("#6AB868", [s * 0.52 + i * 0.12, -1.27, 0.72 - Math.abs(i) * 0.03], [0.08, 0.055, 0.14], SATIN);
    }
    c.add(wire("smile", [[-0.4, 1.4, 0.66], [-0.22, 1.29, 0.68], [0, 1.25, 0.685], [0.22, 1.29, 0.68], [0.4, 1.4, 0.66]], 0.02, 30), "#3F7A4C");
    c.add(blossom(0.17), "#FFC2D6", [-0.12, 1.72, 0.2], { turn: [-0.5, 0, 0] }).puff(GOLD, [-0.12, 1.74, 0.25], [0.05, 0.05, 0.04]);
    walls(c, 4, 2, (k, i) => { if (i % 3 === 1) k.add(blossom(0.09), "#FFC2D6", [0, 0, 0]); else k.puff("#A9DE9F", [0, 0, 0], [0.09 + (i % 2) * 0.04, 0.09 + (i % 2) * 0.04, 0.02]); });
    for (const [x, z, r] of [[-1.12, 0.4, 0.27], [1.13, 0.34, 0.24], [1.0, 0.72, 0.15], [-0.96, 0.78, 0.13]] as const) c.add(once("pad", () => new THREE.CylinderGeometry(1, 1, 1, 34, 1, false, 0.5, 5.7)), "#6DBE76", [x, FLOOR + 0.02, z], { scale: [r, 0.03, r], finish: SATIN });
    for (const [x, z, s] of [[-1.12, 0.4, 1], [1.13, 0.34, 0.8]] as const) for (let k = 0; k < 2; k++) for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + k * 0.45; c.add(leaf(0.12), k ? "#FFDCE7" : "#FF9DBB", [x + Math.sin(a) * 0.075 * s * (1 - k * 0.45), FLOOR + (0.09 + k * 0.04) * s, z + Math.cos(a) * 0.075 * s * (1 - k * 0.45)], { turn: [0.75 - k * 0.45, a, 0], scale: s }); }
  },
  circus(c, b) {
    const bulbs: V3[] = [];
    for (let i = 0; i < 16; i++) {
      const color = i % 2 ? CREAM : "#E0525A", a = (i / 16) * Math.PI * 2;
      c.add(once(`gore${i}`, () => new THREE.LatheGeometry([[1.12, 0], [0.8, 0.17], [0.6, 0.29], [0.46, 0.4], [0.32, 0.53], [0.2, 0.68], [0.11, 0.82], [0.05, 0.94]].map(([x, y]) => new THREE.Vector2(x, y)), 3, a, Math.PI / 8)), color, [0, 1.3, 0], { scale: [1, 1, 0.78], finish: SATIN });
      const m = a + Math.PI / 16, x = Math.sin(m) * 1.12, z = Math.cos(m) * 0.874;
      c.add(cushion("flap", [[-0.2, 0.06], [0.2, 0.06], [0.2, -0.05], [0.13, -0.15], [0, -0.19], [-0.13, -0.15], [-0.2, -0.05]], 0.022), i % 2 ? CREAM : "#E0525A", [x, 1.27, z], { turn: [0, Math.atan2(Math.sin(m) / 1.12, Math.cos(m) / 0.874), 0], finish: SATIN });
      if (z > -0.2) bulbs.push([x * 1.02, 1.36, z * 1.02]);
    }
    c.puff(GOLD, [0, 2.24, 0], 0.07, METAL); flag(c, 0, 2.2, 0, b.accent, 0.62);
    for (const s of sides) for (let i = 0; i < 5; i++) c.add(slab(0.02, 2.1, 0.13, 0.008, 1), i % 2 ? CREAM : "#E8736E", [s * (BW / 2 + 0.004), -0.05, (i - 2) * 0.2], { finish: SATIN });
    // a striped ball on a drum, a bucket of popcorn
    c.add(tube(0.2, 0.2, 30), "#3E6FB5", [-1.14, FLOOR + 0.1, 0.38], { scale: [1, 0.2, 1], finish: SATIN }); for (const y of [0.02, 0.19]) c.add(hoop(0.1, 30), GOLD, [-1.14, FLOOR + y, 0.38], { turn: lie, scale: 0.2, finish: METAL });
    for (let i = 0; i < 8; i++) c.add(once(`ball8/${i}`, () => new THREE.SphereGeometry(1, 5, 16, (i / 8) * Math.PI * 2, Math.PI / 4)), ["#E0525A", CREAM, "#FFC94D", CREAM][i % 4], [-1.14, FLOOR + 0.36, 0.38], { scale: 0.16, turn: [0.4, 0, 0.3], finish: GLOSS });
    for (let i = 0; i < 12; i++) c.add(once(`tub${i}`, () => new THREE.CylinderGeometry(0.17, 0.12, 0.32, 2, 1, true, (i / 12) * Math.PI * 2, Math.PI / 6)), i % 2 ? CREAM : "#E0525A", [1.13, FLOOR + 0.16, 0.4], { finish: SATIN });
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.035 * Math.sqrt(i); c.puff(i % 4 ? "#FFF6DC" : "#FFE39B", [1.13 + Math.cos(a) * r, FLOOR + 0.36 + (i < 6 ? 0.07 : 0), 0.4 + Math.sin(a) * r], [0.05, 0.045, 0.05]); }
    return { sign: { y: 1.62, z: 0.66, w: 1.2 }, bulbs };
  },
  aqua(c) {
    // a whale swims over the roof
    c.puff("#4C9CCB", [-0.08, 1.66, -0.02], [0.8, 0.44, 0.52], SATIN).puff("#F2FAFF", [-0.18, 1.53, 0.06], [0.68, 0.32, 0.485], SATIN);
    c.add(wire("whaletail", [[0.5, 1.7, 0], [0.8, 1.74, 0], [0.98, 1.92, 0]], 0.13, 18), "#4C9CCB", [0, 0, 0], { finish: SATIN });
    for (const s of sides) c.add(leaf(0.3), "#4C9CCB", [1.0 + s * 0.13, 2.02, 0], { turn: [0, 0.3 * s, -s * 1.05], scale: [1.4, 1, 2], finish: SATIN });
    c.puff(INK, [-0.5, 1.66, 0.42], [0.042, 0.056, 0.03], GLOSS).puff("#FFFFFF", [-0.51, 1.68, 0.445], [0.015, 0.018, 0.01], LIT).puff("#FF9DB5", [-0.38, 1.57, 0.47], [0.06, 0.036, 0.02]);
    c.add(leaf(0.24), "#3D8AB8", [0.06, 1.46, 0.5], { turn: [0.3, 0, 2.2], scale: [1.3, 1, 1.6], finish: SATIN });
    for (const s of sides) c.add(wire("spout", [[0, 0, 0], [0.01, 0.16, 0], [0.09, 0.25, 0], [0.19, 0.2, 0]], 0.03, 18), "#BDEBFA", [-0.12, 2.07, 0], { scale: [s, 1, 1], finish: GLOSS });
    for (const [x, y] of [[-0.36, 2.2], [0.12, 2.2], [-0.12, 2.36]]) c.puff("#BDEBFA", [x, y, 0], 0.035, GLOSS);
    for (let i = 0; i < 9; i++) c.puff(i % 2 ? "#BDEBFA" : "#8FD3EA", [(i - 4) * 0.205, 1.22, 0.56], [0.125, 0.1, 0.12], GLOSS);
    walls(c, 4, 1, (k, i) => { const x = i % 2 ? 0.14 : -0.14, color = ["#FF8E76", "#FFD257", "#F7A8C4", "#8AD6C0"][i]; k.puff(color, [x, 0, 0], [0.15, 0.1, 0.045], GLOSS).add(cushion("fin", [[0, 0], [0.12, 0.09], [0.12, -0.09]], 0.02), color, [x + 0.12, 0, 0], { finish: GLOSS }).puff(INK, [x - 0.07, 0.02, 0.036], [0.014, 0.018, 0.01], GLOSS); for (let q = 0; q < 3; q++) k.add(hoop(0.12, 18), "#E8FAFF", [x - 0.22 - q * 0.03, 0.05 + q * 0.09, 0.01], { scale: 0.025 + q * 0.008, finish: GLOSS }); });
    const coral = (x: number, z: number, color: string, s: number) => [[-0.5, 0.3], [0, 0.42], [0.5, 0.28]].forEach(([a, h]) => { c.take(new Clay().add(tube(0.028, 0.045, 10), color, [0, h / 2, 0], { scale: [1, h, 1], finish: SATIN }).puff(color, [0, h, 0], 0.036, SATIN).add(tube(0.02, 0.026, 8), color, [0.06, h * 0.62, 0], { turn: [0, 0, -0.8], scale: [1, 0.14, 1], finish: SATIN }).puff(color, [0.11, h * 0.62 + 0.05, 0], 0.026, SATIN), [x, FLOOR, z], s, [0, 0, -a]); });
    coral(-1.12, 0.3, "#FF8E76", 1.15); coral(1.14, 0.3, "#F7A8C4", 1);
    c.add(star(0.14), "#FFC27A", [-0.98, FLOOR + 0.06, 0.66], { turn: [-1.1, 0, 0.4] }).puff("#FFF6EA", [1.0, FLOOR + 0.07, 0.66], [0.1, 0.07, 0.09], GLOSS);
    for (let i = -2; i < 3; i++) c.add(tube(0.007, 0.007, 6), "#F0CFC0", [1.0 + i * 0.03, FLOOR + 0.1, 0.72], { turn: [0.9, 0, -i * 0.3], scale: [1, 0.12, 1] });
    return { sign: { y: 1.3, z: 0.76, w: 1.2 } };
  },
  fair(c, b) {
    const bulbs = ledge(c, b), wheel = new Clay();
    for (const z of sides) {
      wheel.add(hoop(0.032, 48), "#FFE9B8", [0, 0, z * 0.09], { scale: 0.52, finish: GLOSS });
      for (let i = 0; i < 4; i++) wheel.add(tube(0.011, 0.011, 6), "#FFE9B8", [0, 0, z * 0.09], { turn: [0, 0, (i * Math.PI) / 4], scale: [1, 1.04, 1] });
      for (let i = 0; i < 16; i++) wheel.puff(["#FFD257", "#FF8FAB", "#8AD6C0"][i % 3], [Math.sin((i / 16) * Math.PI * 2) * 0.52, Math.cos((i / 16) * Math.PI * 2) * 0.52, z * 0.115], 0.02, LIT);
    }
    for (const s of sides) c.add(tube(0.028, 0.04, 10), b.accent, [s * 0.2, 1.6, -0.12], { turn: [0, 0, s * 0.42], scale: [1, 0.86, 1], finish: GLOSS });
    wheel.puff("#F0567A", [0, 0, 0], [0.08, 0.08, 0.14], GLOSS);
    for (const s of sides) {
      // a paper lantern on each side, sweets on the ground
      c.add(wire("arm", [[0, 0, 0], [0.12, 0.05, 0], [0.2, 0, 0]], 0.016, 10), GOLD, [s * 0.86, 0.95, 0.4], { scale: [s, 1, 1], finish: METAL });
      c.puff(s > 0 ? "#FF7F8F" : "#FFB347", [s * 1.06, 0.78, 0.4], [0.13, 0.15, 0.13], LIT).add(tube(0.05, 0.05, 14), GOLD, [s * 1.06, 0.92, 0.4], { scale: [1, 0.04, 1], finish: METAL }).add(tube(0.05, 0.05, 14), GOLD, [s * 1.06, 0.64, 0.4], { scale: [1, 0.04, 1], finish: METAL }).add(tube(0.014, 0.02, 8), "#F0567A", [s * 1.06, 0.55, 0.4], { scale: [1, 0.16, 1] });
    }
    bunting(c, 1.2, 0.68, 1.74, ["#FF8FAB", "#FFD257", "#8AD6C0", "#8CC4FF"], 11);
    walls(c, 5, 2, (k, i) => k.add(star(0.09), ["#FFD257", "#FF8FAB", "#8AD6C0"][i % 3], [0, 0, 0], { finish: GLOSS }));
    ([["#FFB9D2", -1.14, 0.38], ["#B9DBFF", 1.14, 0.38]] as const).forEach(([color, x, z]) => { c.add(tube(0.07, 0.012, 14), "#FFF3E0", [x, FLOOR + 0.17, z], { scale: [1, 0.34, 1] }); for (let i = 0; i < 9; i++) { const a = i * 2.4; c.puff(color, [x + Math.cos(a) * 0.075, FLOOR + 0.38 + (i % 3) * 0.075, z + Math.sin(a) * 0.075], [0.12, 0.1, 0.12]); } });
    return { sign: { y: 1.44, z: 0.6, w: 1.4 }, bulbs, wheel };
  },
  snow(c, b) {
    for (const s of sides) {
      c.take(new Clay().add(slab(1.24, 0.12, 1.44, 0.04), "#A86A42", [0, 0, 0], { finish: SATIN }).add(slab(1.28, 0.13, 1.5, 0.06), "#FFFFFF", [0, 0.08, 0]), [s * 0.5, 1.6, 0], 1, [0, 0, -s * 0.66]);
      // icing along the gable, icicles below it
      for (let i = 0; i < 8; i++) { const t = (i + 0.4) / 8, x = s * t * 1.02, y = 2.0 - t * 0.8; c.puff("#FFFFFF", [x, y - 0.02, 0.74], [0.085, 0.075, 0.05]); if (i % 2) c.add(spin("icicle", [[0, -0.16], [0.012, -0.1], [0.026, 0]], 8), "#EAF6FF", [x, y - 0.06, 0.74], { finish: GLOSS }); }
      c.add(tube(0.075, 0.075, 18), "#FFFFFF", [s * 0.93, -0.14, 0.62], { scale: [1, 2.3, 1], finish: GLOSS });
      for (let i = 0; i < 9; i++) c.add(hoop(0.34, 18), "#E0525A", [s * 0.93, -1.16 + i * 0.255, 0.62], { turn: [Math.PI / 2, 0.45, 0], scale: 0.077, finish: GLOSS });
      c.puff("#FFFFFF", [s * 0.93, 1.05, 0.62], [0.11, 0.08, 0.11]).puff("#FFFFFF", [s * 1.1, FLOOR + 0.03, 0.3], [0.4, 0.12, 0.4]);
    }
    c.add(cushion("gable", [[-0.86, 0], [0.86, 0], [0, 0.68]], 0.08), b.body, [0, 1.24, 0.56], { finish: SATIN });
    c.add(slab(0.24, 0.46, 0.24, 0.04), "#C94456", [0.52, 1.86, -0.3], { finish: SATIN }).puff("#FFFFFF", [0.52, 2.1, -0.3], [0.17, 0.07, 0.17]);
    walls(c, 4, 2, (k, i) => { k.puff(["#E0525A", "#7CC47F", "#FFD257"][i % 3], [0, 0, 0], [0.07, 0.07, 0.04], GLOSS).add(hoop(0.18, 24), "#FFFFFF", [0, 0, 0], { scale: 0.115 }); });
    // a snowman says hello
    c.puff("#FFFFFF", [-1.12, FLOOR + 0.18, 0.5], [0.2, 0.19, 0.19]).puff("#FFFFFF", [-1.12, FLOOR + 0.44, 0.5], [0.145, 0.14, 0.14]).add(hoop(0.26, 20), "#E0525A", [-1.12, FLOOR + 0.33, 0.5], { turn: lie, scale: 0.13 }).add(tube(0.004, 0.024, 8), "#F58B3C", [-1.12, FLOOR + 0.44, 0.67], { turn: lie, scale: [1, 0.1, 1] });
    for (const s of sides) c.puff(INK, [-1.12 + s * 0.05, FLOOR + 0.48, 0.628], 0.014, GLOSS);
    c.add(tube(0.1, 0.11, 18), INK, [-1.12, FLOOR + 0.62, 0.5], { scale: [1, 0.14, 1], finish: SATIN }).add(tube(0.17, 0.17, 22), INK, [-1.12, FLOOR + 0.555, 0.5], { scale: [1, 0.02, 1], finish: SATIN });
    for (let i = 0; i < 3; i++) c.add(spin("fir", [[0.2, 0], [0.14, 0.05], [0.02, 0.24], [0, 0.25]], 16), ["#5F9E78", "#6FB087", "#84C49A"][i], [1.14, FLOOR + 0.08 + i * 0.16, 0.42], { scale: 1.1 - i * 0.24 });
    c.add(star(0.055), GOLD, [1.14, FLOOR + 0.62, 0.42], { finish: GLOSS });
    return { sign: { y: 1.42, z: 0.75, w: 0.98 } };
  },
};

const shapes = new Map<string, BoothShape>();
/** Built the first time a booth is shown, then kept: there are only sixteen. */
export function boothShape(b: BoothDef): BoothShape {
  const hit = shapes.get(b.id);
  if (hit) return hit;
  const c = new Clay();
  if (b.id !== "instant") cabinet(c, b);
  panel(c, b);
  const { sign, bulbs, wheel } = roofs[b.id](c, b) ?? {};
  if (sign) {
    c.add(slab(sign.w + 0.06, 0.48, 0.16, 0.07), mix(b.sign, b.accent, 0.35), [0, sign.y, sign.z - 0.03], { finish: GLOSS });
    c.add(slab(sign.w, 0.42, 0.2, 0.06), b.sign, [0, sign.y, sign.z], { finish: GLOSS });
  }
  const lamps = (half: number) => { const k = new Clay(); bulbs!.forEach((at, i) => i % 2 === half && k.puff("#FFE9A8", at, 0.042, LIT)); return k.build(); };
  bulbs?.forEach(([x, y, z]) => c.add(tube(0.036, 0.036, 12), dark(b.trim, 0.8), [x, y, z - 0.03], { turn: lie, scale: [1, 0.03, 1], finish: METAL }));
  const shape: BoothShape = { body: c.build(), sign, bulbs: bulbs && [lamps(0), lamps(1)], wheel: wheel?.build() };
  shapes.set(b.id, shape);
  return shape;
}
/** The wheel on the fairground booth turns around this point. */
export const HUB: V3 = [0, 1.93, -0.12];
