// The jar's glass, lids, neckwear, letters and fillings. The jar stands from y = -0.84 to 0.86; every shape shares one neck, so all lids fit all jars.
import * as T from "three";
import { Clay, CORK, GLOSS, LIT, METAL, SATIN, block, cushion, hoop, once, spin, tube, wire } from "../three/clay";
import { profile } from "../three/profile";
import { seeded } from "../three/shapes";
import { cone, daisy, heart, star } from "../nook/models";
import { foldAt } from "@/lib/jar";

type P = [number, number, number];
const TAU = Math.PI * 2, FLAT: P = [Math.PI / 2, 0, 0], GOLD = "#f0c25a";

/* ------------------------------------------------------------------ glass */

interface Shape { body: [number, number, number?][]; warp?: (a: number, y: number) => number; /** how far from the middle letters rest */ spread: number }
export const SHAPES: Shape[] = [
  { body: [[0, -0.84], [0.57, -0.84, 0.09], [0.67, -0.76, 0.09], [0.68, 0.46, 0.16]], spread: 1 },
  { body: [[0, -0.84], [0.4, -0.84, 0.08], [0.83, -0.5, 0.34], [0.86, 0.12, 0.34], [0.52, 0.52, 0.14]], spread: 1.12 },
  { body: [[0, -0.84], [0.5, -0.84, 0.06], [0.56, -0.78, 0.05], [0.56, 0.54, 0.09]], spread: 0.78 },
  { body: [[0, -0.84], [0.66, -0.84, 0.14], [0.86, -0.62, 0.22], [0.66, 0.0, 0.4], [0.5, 0.5, 0.1]], spread: 1 },
  { body: [[0, -0.8], [0.3, -0.84, 0.1], [0.84, -0.66, 0.3], [0.88, 0.2, 0.36], [0.5, 0.52, 0.12]], warp: (a) => 0.9 + 0.1 * Math.abs(Math.sin(a * 4)) ** 0.7, spread: 1 },
  { body: [[0, -0.84], [0.64, -0.84, 0.07], [0.74, -0.76, 0.08], [0.74, 0.44, 0.14]], warp: (a) => Math.cos(Math.PI / 6) / Math.cos((((a + Math.PI / 6) % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6), spread: 0.94 },
  { body: [[0, -0.84], [0.57, -0.84, 0.09], [0.69, -0.76, 0.09], [0.69, 0.46, 0.16]], warp: (a, y) => 1 + 0.022 * Math.cos(a * 14 + y * 4.4), spread: 1 },
  { body: [[0, -0.84], [0.62, -0.84, 0.1], [0.76, -0.62, 0.2], [0.55, -0.12, 0.42], [0.72, 0.36, 0.26], [0.5, 0.56, 0.08]], spread: 0.86 },
];
const NECK: [number, number, number?][] = [[0.48, 0.64, 0.09], [0.48, 0.77, 0.02], [0.515, 0.78, 0.025], [0.515, 0.86, 0.035], [0.405, 0.86, 0.03], [0.405, 0.78]];
const lines = SHAPES.map(({ body }) => profile([...body, ...NECK]));

/** Warps fade away before the neck, which stays round for the lid. */
const bend = (shape: number, a: number, y: number) => { const w = SHAPES[shape].warp; return w ? 1 + (w(a, y) - 1) * (1 - T.MathUtils.smoothstep(y, 0.34, 0.6)) : 1; };
export function glassShape(shape: number) {
  return once(`glass${shape}`, () => {
    const line = lines[shape], around = SHAPES[shape].warp ? 168 : 112, g = new T.LatheGeometry(line, around);
    if (!SHAPES[shape].warp) return g;
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = bend(shape, Math.atan2(x, z), y); p.setX(i, x * k); p.setZ(i, z * k); }
    g.computeVertexNormals();
    const n = g.attributes.normal, last = around * line.length, v = new T.Vector3(), w = new T.Vector3();
    for (let j = 0; j < line.length; j++) { v.fromBufferAttribute(n, j).add(w.fromBufferAttribute(n, last + j)).normalize(); n.setXYZ(j, v.x, v.y, v.z); n.setXYZ(last + j, v.x, v.y, v.z); }
    return g;
  });
}
/** Radius of the glass at a height and angle, below the neck. */
export function girth(shape: number, y: number, a = 0) {
  const line = lines[shape];
  for (let i = 1; i < line.length; i++) if (line[i].y >= y && line[i].x > 0.2 && line[i].y > line[i - 1].y) return T.MathUtils.mapLinear(y, line[i - 1].y, line[i].y, line[i - 1].x, line[i].x) * bend(shape, a, y);
  return 0.5;
}
export const widest = (shape: number) => Math.max(...lines[shape].map((p) => p.x));

/** Where the n-th letter rests: a loose heap, the same for the sender and the recipient. A filling lifts them a little. */
export function rest(i: number, shape = 0, filled = false, upright = false): { pos: P; rot: P } {
  const layer = Math.floor(i / 4), a = (i % 4) * Math.PI / 2 + 0.78 + layer * 0.65, r = (0.36 + ((i * 7) % 5) * 0.014) * SHAPES[shape].spread;
  return {
    pos: [Math.cos(a) * r, -0.5 + layer * 0.32 + ((i * 3) % 4) * 0.02 + (filled ? 0.13 - layer * 0.05 : 0), Math.sin(a) * r * 0.9],
    // anything with a top and a bottom only leans a little; stars tumble as they always have
    rot: upright ? [Math.sin(i * 1.7) * 0.3 + 0.08, Math.cos(i * 2.3) * 0.45, Math.sin(i * 1.9) * 0.55] : [Math.sin(i * 1.7) * 0.52 + 0.12, Math.cos(i * 2.3) * 0.56, i * 1.9],
  };
}

/* ------------------------------------------------------------------ letters */

const shade = (hex: string, k: number) => { const c = new T.Color(hex); return `#${(k > 0 ? c.lerp(new T.Color("#ffffff"), k) : c.lerp(new T.Color("#4a2745"), -k)).getHexString()}`; };

/** A lucky star: five plump points with a fold running down each. */
const lucky = () => once("lucky", () => {
  const N = 90, rings = 7, pos: number[] = [], idx: number[] = [];
  for (const side of [1, -1]) {
    const from = pos.length / 3;
    for (let j = 0; j <= rings; j++) for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, t = Math.abs(((i / N) * 5) % 1 - 0.5) * 2, k = Math.sin((j / rings) * Math.PI / 2), r = 0.235 * (0.62 + 0.38 * t ** 1.25 - 0.05 * t ** 9) * k;
      pos.push(Math.sin(a) * r, Math.cos(a) * r, side * 0.098 * Math.sqrt(1 - k * k) * (0.96 + k * (0.3 * t - 0.2)));
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < N; i++) { const a = from + j * N + i, b = from + j * N + ((i + 1) % N); if (side > 0) idx.push(a, a + N, b, b, a + N, b + N); else idx.push(a, b, a + N, b, b + N, a + N); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // facing out whichever way the rows were wound
  if (g.attributes.normal.getZ(3) < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
  return g;
});
/** Flat paper triangles, seen from both sides. */
const sheets = (key: string, tris: P[][]) => once(`sheets${key}`, () => {
  const pos = tris.flatMap(([a, b, c]) => [...a, ...b, ...c, ...a, ...c, ...b]), g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // paper lets light through: the underside is only a little darker than the top
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setY(i, n.getY(i) * -0.25);
  return g;
});

export function letter(fold: number, index: number, color: string) {
  const kind = foldAt(fold, index);
  return once(`letter${kind}${color}`, () => {
    const c = new Clay(), light = shade(color, 0.45), deep = shade(color, -0.22);
    if (kind === 1) c.add(heart(0.36), color, [0, 0, 0], { scale: 0.225, finish: SATIN });
    else if (kind === 2) {
      // a folded crane: broad lifted wings, a plump diamond body, a slim neck with its beak and a pointed tail
      const wing = (s: number): P[][] => [[[0, 0, 0.085], [s * 0.2, 0.135, 0.045], [0, 0, -0.085]], [[s * 0.2, 0.135, 0.045], [s * 0.245, 0.165, -0.06], [0, 0, -0.085]]];
      c.add(sheets("wings", [...wing(1), ...wing(-1)]), shade(color, 0.28), [0, 0.01, 0]);
      const F: P = [0, -0.035, 0.13], B: P = [0, -0.035, -0.13], U: P = [0, 0.035, 0], D: P = [0, -0.1, 0], L: P = [-0.06, -0.035, 0], R: P = [0.06, -0.035, 0];
      c.add(sheets("body", [[F, R, U], [F, U, L], [B, U, R], [B, L, U], [F, D, R], [F, L, D], [B, R, D], [B, D, L]]), color, [0, 0, 0]);
      c.add(tube(0.35, 1, 4), color, [0, 0.055, 0.155], { scale: [0.024, 0.2, 0.024], turn: [0.42, 0, 0] }).add(cone(4), deep, [0, 0.13, 0.235], { scale: [0.018, 0.085, 0.018], turn: [2.1, 0, 0] });
      c.add(cone(4), color, [0, 0.055, -0.165], { scale: [0.026, 0.23, 0.026], turn: [-0.5, 0, 0] });
    } else if (kind === 3) {
      c.add(tube(1, 1, 26), "#fffaf0", [0, 0, 0], { scale: [0.076, 0.36, 0.076], turn: [0, 0, 1.15] });
      for (const s of [-1, 1]) for (const r of [0.055, 0.032]) c.add(hoop(0.12, 22), "#d9c6a4", [-Math.sin(1.15) * 0.18 * s, Math.cos(1.15) * 0.18 * s, 0], { scale: r, turn: [0, Math.PI / 2, 0] });
      c.add(tube(1, 1, 26), color, [0, 0, 0], { scale: [0.083, 0.075, 0.083], turn: [0, 0, 1.15], finish: SATIN });
      for (const s of [-1, 1]) c.puff(color, [s * 0.05, 0.022 + s * 0.012, 0.098], [0.052, 0.034, 0.024], SATIN, [0, 0, s * 0.4]).puff(deep, [s * 0.035, -0.06, 0.088], [0.017, 0.055, 0.01], SATIN, [0, 0, s * 0.4]);
      c.puff(deep, [0, 0.01, 0.106], 0.022, SATIN);
    } else if (kind === 4) {
      c.add(block(1, 1, 1, 0.1), color, [0, 0, 0], { scale: [0.37, 0.25, 0.05] });
      for (const z of [1, -1]) c.add(wire("flap", [[-0.18, 0.118, 0], [-0.09, 0.05, 0.004], [0, -0.015, 0.006], [0.09, 0.05, 0.004], [0.18, 0.118, 0]], 0.0055, 30), deep, [0, 0, z * 0.026]).add(heart(), light === color ? deep : light, [0, -0.012, z * 0.03], { scale: 0.045, finish: GLOSS });
      for (const s of [-1, 1]) c.add(wire(`fold${s}`, [[s * 0.18, -0.115, 0], [s * 0.05, -0.0, 0.002]], 0.004, 8), deep, [0, 0, 0.026]);
    } else if (kind === 5) {
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; c.puff(color, [Math.sin(a) * 0.125, Math.cos(a) * 0.125, 0], [0.085, 0.108, 0.036], SATIN, [0, 0, -a]).puff(light, [Math.sin(a) * 0.1, Math.cos(a) * 0.1, 0.022], [0.026, 0.06, 0.018], 0, [0, 0, -a]); }
      c.puff("#ffc94a", [0, 0, 0.022], [0.056, 0.056, 0.036]).puff("#ffc94a", [0, 0, -0.022], [0.056, 0.056, 0.03]);
    } else if (kind === 6) {
      for (const s of [-1, 1]) c.puff(color, [s * 0.115, 0.07, 0], [0.125, 0.098, 0.022], SATIN, [0, -s * 0.25, s * 0.5]).puff(color, [s * 0.085, -0.075, 0.004], [0.088, 0.076, 0.022], SATIN, [0, -s * 0.25, -s * 0.5]).puff(light, [s * 0.135, 0.085, s * 0 + 0.024], [0.05, 0.04, 0.012], SATIN, [0, -s * 0.25, s * 0.5]).puff(light, [s * 0.09, -0.08, 0.025], [0.034, 0.03, 0.01], SATIN).add(wire(`feeler${s}`, [[0, 0.1, 0.01], [s * 0.025, 0.16, 0.02], [s * 0.06, 0.19, 0.02]], 0.0045, 10), "#5a3b52").puff("#5a3b52", [s * 0.06, 0.19, 0.02], 0.01);
      c.puff("#5a3b52", [0, 0, 0.012], [0.02, 0.115, 0.022]);
    } else if (kind === 7) {
      c.puff(color, [0, 0, 0], [0.125, 0.115, 0.1], GLOSS);
      for (let i = 0; i < 3; i++) c.add(hoop(0.12, 30), light, [0, 0, 0], { scale: [0.112, 0.112, 0.1], turn: [0, 0.5 + i * 1.05, 0.5], finish: GLOSS });
      for (const s of [-1, 1]) { c.add(cone(14), light, [s * 0.17, 0, 0], { scale: [0.075, 0.1, 0.05], turn: [0, 0, s * Math.PI / 2], finish: SATIN }).add(hoop(0.35, 14), deep, [s * 0.122, 0, 0], { scale: 0.024, turn: [0, Math.PI / 2, 0] }); }
    } else {
      c.add(lucky(), color, [0, 0, 0], { finish: SATIN });
    }
    return c.build();
  });
}

/* ------------------------------------------------------------------ bows, lids and necks */

/** A strip folded back on itself, gathered at the knot and wider at the bend; both sides are real. */
const strip = (tail: boolean, long = 1) => once(`strip${tail}${long}`, () => {
  const path = new T.CatmullRomCurve3((tail ? [[0, 0, 0], [0.065, -0.09, 0.035], [0.1, -0.19, 0.13], [0.17, -0.29, 0.19]] : [[0, 0, 0], [0.14, 0.05, 0.07], [0.25, 0.08, 0.02], [0.23, 0.075, -0.06], [0.11, 0.03, -0.07], [0, 0, 0]]).map(([x, y, z]) => new T.Vector3(x, y * (tail ? long : 1), z)));
  const one = new T.PlaneGeometry(1, 1, 36, 8), p = one.attributes.position, at = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const t = (i % 37) / 36, v = Math.floor(i / 37) / 4 - 1, w = v * (tail ? 0.048 : 0.03 + 0.068 * Math.sin(Math.PI * t)), fold = 0.016 * Math.cos(v * Math.PI) * Math.cos(t * Math.PI);
    path.getPoint(t, at);
    if (tail) p.setXYZ(i, at.x + w, at.y + 0.028 * (1 - Math.abs(v)) * t ** 8, at.z + fold);
    else p.setXYZ(i, at.x - w * 0.28, at.y + w, at.z + fold);
  }
  one.computeVertexNormals();
  const n = p.count, src = one.index!.array, pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), idx: number[] = [];
  for (let i = 0; i < n * 3; i++) { const q = p.array[i], m = one.attributes.normal.array[i]; pos[i] = q + m * 0.0015; pos[n * 3 + i] = q - m * 0.0015; nor[i] = m; nor[n * 3 + i] = -m; }
  for (let i = 0; i < src.length; i += 3) idx.push(src[i], src[i + 1], src[i + 2], src[i] + n, src[i + 2] + n, src[i + 1] + n);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.BufferAttribute(nor, 3));
  g.setIndex(idx);
  one.dispose();
  return g;
});
/** The mirrored half needs its own faces: a negative scale would turn them inside out. */
const mirrored = (g: T.BufferGeometry, key: string) => once(`mirror${key}`, () => {
  const m = g.clone(), idx = Array.from(m.index!.array);
  for (const name of ["position", "normal"]) { const a = m.attributes[name]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); }
  for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  m.setIndex(idx);
  return m;
});
export function bow(color: string, lid = false): Clay {
  const c = new Clay();
  for (const tail of [false, true]) { const g = strip(tail), z = lid && tail ? 1.65 : 1; c.add(g, color, [0, 0, 0], { scale: [1, 1, z], finish: SATIN }).add(mirrored(g, `${tail}`), color, [0, 0, 0], { scale: [1, 1, z], finish: SATIN }); }
  return c.puff(color, [0, 0, 0.024], [0.063, 0.068, 0.057], SATIN);
}
const brass = () => { const line = profile([[0, 0], [0.54, 0, 0.025], [0.53, 0.18, 0.04], [0, 0.18]]); return spin("brass", line.map((p) => [p.x, p.y]), 96); };
const plug = () => { const line = profile([[0, -0.1], [0.38, -0.1, 0.02], [0.43, 0.24, 0.035], [0, 0.24]]); return spin("plug", line.map((p) => [p.x, p.y]), 96); };
/** Straight points, then a smooth curve through the rest. */
const round = (flat: [number, number][], curve: [number, number][]): [number, number][] => [...flat, ...new T.SplineCurve(curve.map(([x, y]) => new T.Vector2(x, y))).getPoints(26).map((p) => [Math.max(0, p.x), p.y] as [number, number])];
/** A half dome that sits over the rim like a cap. */
const cap = () => spin("cap", round([[0, -0.02], [0.54, -0.02]], [[0.54, -0.02], [0.568, 0.02], [0.553, 0.1], [0.5, 0.2], [0.385, 0.295], [0.2, 0.35], [0, 0.365]]), 72);
const face = (c: Clay, y: number, z: number, wide: number, dark = "#3f2d3b", k = 1) => {
  for (const s of [-1, 1]) c.puff(dark, [s * wide, y, z], [0.024 * k, 0.031 * k, 0.016], GLOSS, [-0.35, s * 0.2, 0]).puff("#ffffff", [s * wide - 0.007 * k, y + 0.011 * k, z + 0.014], 0.0075 * k, LIT).puff("#ff9aae", [s * wide * 1.62, y - 0.045 * k, z - 0.03], [0.036 * k, 0.02 * k, 0.012], 0, [-0.35, s * 0.35, 0]);
  return c;
};

/** A round red cap with white dots, flat underneath. */
function toadstool(): Clay {
  const c = new Clay(), line = profile([[0, 0], [0.62, 0, 0.06], [0.66, 0.12, 0.14], [0.42, 0.36, 0.2], [0, 0.44]]);
  c.add(spin("toadstool", line.map((p) => [p.x, p.y]), 72), "#ee5a5a", [0, 0, 0], { finish: GLOSS });
  for (const [a, up, r] of [[0.35, 0.16, 0.085], [-0.5, 0.24, 0.07], [1.35, 0.2, 0.075], [-1.4, 0.15, 0.085], [2.4, 0.2, 0.08], [3.4, 0.16, 0.085], [4.0, 0.27, 0.06], [0.1, 0.34, 0.06], [2.0, 0.36, 0.06]] as P[]) {
    const i = line.findIndex((p, k) => k > 0 && p.y >= up && p.x > 0.1 && line[k - 1].y < up), out = i > 0 ? line[i].x : 0.4;
    c.puff("#fff8f0", [Math.sin(a) * out, up, Math.cos(a) * out], [r, r, 0.03], SATIN, [-0.35 - up * 2.2, a, 0]);
  }
  return c;
}
/** Stands on the rim at y = 0. `color` is the ribbon's, or empty. */
export function lid(kind: number, color: string): Clay {
  const c = new Clay(), hue = color || "#f698c8";
  switch (kind) {
    case 1: return c.add(brass(), "#efc562", [0, -0.06, 0], { finish: METAL }).puff("#ffdc8a", [0, 0.16, 0], 0.07, METAL);
    case 2: return c.add(plug(), "#f6eedd").take(new Clay().add(hoop(0.083, 80), "#f698c8", [0, 0, 0], { turn: FLAT, scale: 0.421, finish: SATIN }).take(bow("#f698c8", true), [0, 0, 0.49], 0.8), [0, 0.07, 0], 1, [0, color ? -0.94 : 0, 0]);
    case 3: return c.add(plug(), "#dfae75", [0, -0.02, 0], { scale: [1, 0.55, 1], finish: CORK }).puff("#e6b67c", [0, 0.33, 0], [0.29, 0.27, 0.29], SATIN).puff("#f3d3a4", [-0.1, 0.44, 0.17], [0.07, 0.045, 0.03], GLOSS, [-0.6, -0.3, 0.5]);
    case 4: {
      const draped = once("drape", () => {
        const pts = profile([[0, 0.17], [0.4, 0.165, 0.05], [0.545, 0.08, 0.06], [0.555, -0.12, 0.02], [0.68, -0.27]]).flatMap((p, i, all) => { if (!i) return [p]; const q = all[i - 1], n = Math.ceil(p.distanceTo(q) / 0.014); return Array.from({ length: n }, (_, k) => q.clone().lerp(p, (k + 1) / n)); }).reverse(), n = 192, g = new T.LatheGeometry(pts, n), p = g.attributes.position, col = new Float32Array(p.count * 3), a1 = new T.Color("#ffffff"), a2 = new T.Color("#f7b3c2"), a3 = new T.Color("#ee6f8c");
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), low = Math.max(0, -0.1 - y) / 0.17, k = 1 + 0.075 * low * Math.sin(a * 18), r = Math.hypot(x, z) + Math.max(0, 0.16 - y) * 0.7;
          p.setXYZ(i, x * k, y + 0.012 * low * Math.cos(a * 18), z * k);
          const u = Math.floor(Math.sin(a) * r * 9 + 50) % 2, v = Math.floor(Math.cos(a) * r * 9 + 50) % 2, hueAt = u && v ? a3 : u || v ? a2 : a1;
          col.set([hueAt.r, hueAt.g, hueAt.b], i * 3);
        }
        g.computeVertexNormals();
        g.setAttribute("color", new T.BufferAttribute(col, 3));
        return g;
      });
      return c.add(draped, "#ffffff").add(hoop(0.045, 72), "#c79a63", [0, -0.115, 0], { turn: FLAT, scale: 0.565 }).take(new Clay().take(bow("#c79a63"), [0, 0, 0], 0.5), [0, -0.11, 0.59]);
    }
    case 5: return c.add(plug(), "#fff3e2", [0, -0.02, 0], { scale: [1, 0.6, 1] }).take(new Clay().take(toadstool()), [0, 0.07, 0]);
    case 6: {
      c.add(cap(), "#f0a868", [0, 0, 0], { finish: SATIN });
      for (const s of [-1, 1]) { c.add(cone(24), "#f0a868", [s * 0.29, 0.36, 0], { scale: [0.135, 0.24, 0.085], turn: [0, 0, -s * 0.3], finish: SATIN }).add(cone(24), "#ffd0c4", [s * 0.286, 0.345, 0.036], { scale: [0.08, 0.16, 0.06], turn: [0, 0, -s * 0.3] }); for (const u of [0, 1]) c.add(wire(`whisk${s}${u}`, [[s * 0.26, 0.13 - u * 0.03, 0.488], [s * 0.41, 0.14 - u * 0.055, 0.41]], 0.005, 6), "#fff6ec"); }
      for (const x of [-0.09, 0, 0.09]) c.puff("#d98642", [x, 0.325 - Math.abs(x) * 0.12, 0.2], [0.02, 0.018, 0.09], 0, [0.5, 0, 0]);
      face(c, 0.185, 0.496, 0.135, "#3f2d3b", 1.35);
      return c.puff("#ff8fa3", [0, 0.15, 0.535], [0.022, 0.016, 0.014], GLOSS).puff("#fff6ec", [0, 0.115, 0.51], [0.064, 0.042, 0.03]);
    }
    case 7: return c.add(brass(), "#ffe3b0", [0, -0.06, 0], { scale: [1, 0.72, 1], finish: METAL }).add(heart(0.5), hue, [0, 0.33, 0], { scale: 0.235, finish: GLOSS }).puff("#ffffff", [-0.1, 0.43, 0.095], [0.035, 0.02, 0.012], LIT, [0, 0, 0.7]);
    case 8: {
      const berry = spin("berry", round([[0, -0.05], [0.5, -0.05]], [[0.5, -0.05], [0.552, -0.01], [0.525, 0.1], [0.405, 0.265], [0.2, 0.375], [0, 0.4]]), 56);
      c.add(berry, "#f0485f", [0, 0, 0], { finish: GLOSS });
      for (let i = 0; i < 34; i++) { const t = (i + 0.5) / 34, y = 0.02 + t * 0.28, r = T.MathUtils.lerp(0.545, 0.33, ((y - 0.02) / 0.28) ** 1.5), a = i * 2.4; c.puff("#ffe08a", [Math.sin(a) * r, y, Math.cos(a) * r], [0.012, 0.02, 0.012]); }
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; c.puff("#6cbf62", [Math.sin(a) * 0.13, 0.4, Math.cos(a) * 0.13], [0.052, 0.018, 0.13], SATIN, [0.28, a, 0]); }
      return c.add(wire("berryStalk", [[0, 0.4, 0], [0.01, 0.47, 0], [0.05, 0.52, 0]], 0.022, 10), "#4f9e4b");
    }
    case 9: {
      c.add(tube(1, 1, 60), "#c94a62", [0, 0.06, 0], { scale: [0.42, 0.16, 0.42], finish: SATIN }).add(spin("crownBand", [[0.44, -0.06], [0.53, -0.05], [0.53, 0.09], [0.44, 0.1]], 72), GOLD, [0, 0, 0], { finish: METAL });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = Math.sin(a), z = Math.cos(a), tall = i % 2 ? 0.17 : 0.24; c.add(cone(4), GOLD, [x * 0.49, 0.08 + tall / 2, z * 0.49], { scale: [0.135, tall, 0.035], turn: [0, a, 0], finish: METAL }).puff(i % 2 ? "#ff7f9f" : "#8fd4ff", [x * 0.49, 0.1 + tall, z * 0.49], 0.034, GLOSS).puff(i % 2 ? "#8fd4ff" : "#ff7f9f", [x * 0.535, 0.02, z * 0.535], [0.032, 0.032, 0.016], GLOSS, [0, a, 0]); }
      return c.puff("#e2627b", [0, 0.16, 0], [0.4, 0.16, 0.4]);
    }
    case 10: {
      for (const [x, y, z, r] of [[0, 0.2, 0, 0.29], [-0.3, 0.11, 0.03, 0.23], [0.31, 0.12, 0, 0.24], [-0.13, 0.29, -0.05, 0.2], [0.16, 0.29, -0.02, 0.21], [0, 0.07, 0.22, 0.25], [-0.2, 0.05, -0.2, 0.25], [0.2, 0.05, -0.2, 0.25], [-0.22, 0.05, 0.2, 0.2], [0.23, 0.05, 0.19, 0.2]] as [number, number, number, number][]) c.puff("#fdfeff", [x, y, z], [r, r * 0.88, r]);
      face(c, 0.13, 0.455, 0.09);
      return c.add(hoop(0.2, 16, Math.PI), "#3f2d3b", [0, 0.09, 0.472], { scale: [0.022, 0.018, 0.02], turn: [0, 0, Math.PI] });
    }
    case 11: {
      c.add(cap(), "#c58a5a", [0, 0, 0], { finish: SATIN });
      for (const s of [-1, 1]) c.puff("#c58a5a", [s * 0.33, 0.3, 0], [0.125, 0.125, 0.075], SATIN).puff("#f3c9a0", [s * 0.33, 0.295, 0.045], [0.076, 0.076, 0.045]);
      face(c, 0.21, 0.482, 0.145, "#3f2d3b", 1.35);
      return c.puff("#f7dcbd", [0, 0.125, 0.485], [0.092, 0.066, 0.055]).puff("#4a2f35", [0, 0.155, 0.537], [0.03, 0.021, 0.016], GLOSS);
    }
    case 12: {
      for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; c.add(tube(0.86, 1, 10), i % 2 ? hue : "#fff6ec", [Math.sin(a) * 0.475, 0.0, Math.cos(a) * 0.475], { scale: [0.055, 0.14, 0.055] }); }
      c.add(hoop(0.3, 48), "#fff1f5", [0, 0.1, 0], { turn: FLAT, scale: [0.36, 0.36, 0.42], finish: SATIN }).add(hoop(0.34, 48), "#ffe3ec", [0, 0.21, 0], { turn: FLAT, scale: [0.24, 0.24, 0.32], finish: SATIN }).add(hoop(0.42, 40), "#fff1f5", [0, 0.305, 0], { turn: FLAT, scale: [0.125, 0.125, 0.2], finish: SATIN }).puff("#fff1f5", [0, 0.14, 0], [0.32, 0.17, 0.32]);
      c.puff("#ee4059", [0, 0.43, 0], 0.076, GLOSS).puff("#ffffff", [-0.024, 0.458, 0.056], [0.016, 0.011, 0.008], LIT).add(wire("cherryStalk", [[0, 0.48, 0], [0.02, 0.55, 0], [0.07, 0.6, 0]], 0.0085, 10), "#6a9a4d");
      const hues = ["#ff8fb0", "#ffd257", "#8fd4ff", "#a6e3b4", "#c49bf2"];
      for (let i = 0; i < 30; i++) { const a = i * 2.4, k = i % 2; c.puff(hues[i % 5], [Math.sin(a) * (k ? 0.3 : 0.42), k ? 0.265 : 0.165, Math.cos(a) * (k ? 0.3 : 0.42)], [0.026, 0.009, 0.009], GLOSS, [0, a * 3, 0.4]); }
      return c;
    }
    case 13: return c.add(brass(), "#efc562", [0, -0.06, 0], { scale: [1, 0.7, 1], finish: METAL }).add(star(0.36), "#ffcf4d", [0, 0.33, 0], { scale: 0.27, finish: METAL }).add(tube(1, 1, 20), "#efc562", [0, 0.09, 0], { scale: [0.06, 0.08, 0.06], finish: METAL });
    case 14: {
      c.add(tube(1, 1, 60), "#fff4e4", [0, 0.04, 0], { scale: [0.47, 0.14, 0.47] });
      for (let row = 0; row < 5; row++) { const n = 26 - row * 4, r = 0.6 - row * 0.115; for (let i = 0; i < n; i++) { const a = ((i + (row % 2) / 2) / n) * TAU; c.puff(["#e8705c", "#f08a70", "#dd6152"][(i + row) % 3], [Math.sin(a) * r, 0.09 + row * 0.088, Math.cos(a) * r], [0.078, 0.022, 0.098], SATIN, [0.66, a, 0]); } }
      c.add(cone(40), "#d9604f", [0, 0.3, 0], { scale: [0.58, 0.46, 0.58] }).add(block(1, 1, 1, 0.08), "#c98d6d", [0.27, 0.39, 0.02], { scale: [0.12, 0.24, 0.12] }).add(block(1, 1, 1, 0.1), "#fff4e4", [0.27, 0.51, 0.02], { scale: [0.15, 0.04, 0.15] }).puff("#fffaf4", [0.28, 0.6, 0.02], 0.045).puff("#fffaf4", [0.325, 0.67, 0.02], 0.058);
      return c.puff("#ffcf4d", [0, 0.54, 0], 0.036, METAL);
    }
    case 15: return c.add(plug(), "#8fcf7c", [0, -0.02, 0], { scale: [1.05, 0.55, 1.05], finish: SATIN }).take(new Clay().take(daisy(0.5, "#ffffff", "#ffc94a", 12)), [0, 0.22, 0.02], 1, [-0.95, 0, 0]).puff("#3f2d3b", [-0.05, 0.29, 0.03], 0.0);
  }
  return c.add(plug(), "#e0a970", [0, 0, 0], { finish: CORK });
}

/** What is tied around the neck, centred on y = 0 there. */
export function neckwear(kind: number, color: string): Clay | null {
  const c = new Clay();
  if (kind === 0) return color ? c.add(spin("band", [[0.485, -0.047], [0.505, -0.046], [0.497, 0.046], [0.48, 0.047]], 96), color, [0, 0, 0], { finish: SATIN }).take(bow(color), [0, 0, 0.54]) : null;
  if (kind === 1) {
    const jute = color || "#c79a63";
    for (const y of [-0.034, 0, 0.034]) c.add(hoop(0.038, 80), jute, [0, y, 0], { turn: [Math.PI / 2 + y * 0.5, 0, 0], scale: 0.494, finish: CORK });
    for (const s of [-1, 1]) c.add(wire(`jute${s}`, [[0, 0, 0], [s * 0.09, 0.07, 0.03], [s * 0.18, 0.03, 0.03], [s * 0.1, -0.035, 0.02], [0, 0, 0]], 0.013, 32), jute, [0, 0, 0.51], { finish: CORK }).add(wire(`juteEnd${s}`, [[0, 0, 0], [s * 0.05, -0.1, 0.05], [s * 0.1, -0.2, 0.09]], 0.012, 16), jute, [0, 0, 0.51], { finish: CORK }).puff(jute, [s * 0.1, -0.215, 0.6], [0.02, 0.032, 0.02], CORK);
    return c.puff(jute, [0, 0, 0.525], 0.03, CORK);
  }
  if (kind === 2) {
    const lace = color || "#fffaf4";
    c.add(spin("laceBand", [[0.485, -0.03], [0.51, -0.03], [0.505, 0.05], [0.48, 0.05]], 96), lace, [0, 0, 0], { finish: SATIN });
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, x = Math.sin(a), z = Math.cos(a); c.add(hoop(0.26, 18), lace, [x * 0.527, -0.06, z * 0.527], { scale: [0.054, 0.056, 0.05], turn: [-0.45, a, 0], finish: SATIN }).puff(lace, [x * 0.522, -0.052, z * 0.522], [0.017, 0.017, 0.01], 0, [-0.45, a, 0]).puff(shade(lace, -0.16), [x * 0.509, 0.012, z * 0.509], [0.013, 0.013, 0.006], 0, [0, a, 0]); }
    return c;
  }
  if (kind === 3) {
    for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU; c.puff("#fffaf2", [Math.sin(a) * 0.512, -0.02 - 0.045 * Math.max(0, Math.cos(a)) ** 3, Math.cos(a) * 0.512], 0.035, GLOSS); }
    return c.add(heart(), color || GOLD, [0, -0.15, 0.57], { scale: 0.09, turn: [-0.18, 0, 0], finish: color ? GLOSS : METAL }).add(hoop(0.2, 16), GOLD, [0, -0.085, 0.555], { scale: 0.018, finish: METAL });
  }
  if (kind === 4) {
    const hues = color ? [color, "#fffaf4", shade(color, 0.45)] : ["#ff8fb0", "#ffd257", "#8fd4ff", "#a6e3b4", "#c49bf2"], rnd = seeded(8);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, at: P = [Math.sin(a) * 0.545, -0.01, Math.cos(a) * 0.545], hue = hues[i % hues.length]; c.puff(hue, at, 0.066); for (let k = 0; k < 9; k++) { const u = rnd() * 2 - 1, b = rnd() * TAU, r = Math.sqrt(1 - u * u) * 0.05; c.puff(hue, [at[0] + Math.cos(b) * r, at[1] + u * 0.05, at[2] + Math.sin(b) * r], 0.026); } }
    return c.add(hoop(0.02, 60), "#fffaf4", [0, 0.02, 0], { turn: FLAT, scale: 0.5 });
  }
  if (kind === 5) {
    const hues = color ? [color, "#ffffff", shade(color, 0.5)] : ["#ff8fb0", "#ffffff", "#ffd257", "#c49bf2"];
    c.add(hoop(0.05, 72), "#6fb866", [0, -0.01, 0], { turn: FLAT, scale: 0.505 });
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; c.take(daisy(0.082 - (i % 3) * 0.008, hues[i % hues.length], hues[i % hues.length] === "#ffd257" ? "#fff3cf" : "#ffc94a", 7), [Math.sin(a) * 0.545, (i % 2) * 0.034 - 0.02, Math.cos(a) * 0.545], 1, [-0.15, a, 0]).puff("#7cc673", [Math.sin(a + 0.17) * 0.53, 0.03 - (i % 2) * 0.08, Math.cos(a + 0.17) * 0.53], [0.05, 0.024, 0.012], SATIN, [0, a, i]); }
    return c;
  }
  if (kind === 6) {
    const hues = color ? [color, "#fffaf4"] : ["#ff8fb0", "#ffd257", "#8fd4ff", "#a6e3b4", "#c49bf2"];
    c.add(hoop(0.022, 80), "#fffaf4", [0, 0.02, 0], { turn: FLAT, scale: 0.507 });
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; c.add(cone(3), hues[i % hues.length], [Math.sin(a) * 0.53, -0.055, Math.cos(a) * 0.53], { scale: [0.082, 0.145, 0.014], turn: [Math.PI - 0.12, a, 0], finish: SATIN }); }
    return c;
  }
  if (kind === 7) {
    const band = color || "#e2475a", bell = spin("jingle", [[0, 1], [0.2, 0.98], [0.42, 0.8], [0.55, 0.4], [0.72, 0.12], [1, 0], [0.9, -0.03], [0, 0.02]].reverse() as [number, number][], 36);
    c.add(spin("bellBand", [[0.485, -0.035], [0.51, -0.034], [0.503, 0.034], [0.48, 0.035]], 96), band, [0, 0, 0], { finish: SATIN }).take(new Clay().take(bow(band), [0, 0, 0], 0.72), [0, 0.02, 0.53]);
    return c.add(bell, GOLD, [0, -0.2, 0.6], { scale: [0.095, 0.15, 0.095], finish: METAL }).puff("#c9923a", [0, -0.21, 0.605], 0.03, METAL);
  }
  const wool = color || "#ee6f7f", pale = shade(wool, 0.6);
  c.add(hoop(0.15, 80), wool, [0, -0.03, 0], { turn: FLAT, scale: [0.52, 0.52, 0.72] });
  for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; c.puff(i % 5 < 2 ? pale : wool, [Math.sin(a) * 0.6, -0.03, Math.cos(a) * 0.6], [0.03, 0.082, 0.03], 0, [0, a, 0.35]); }
  for (const [x, h, t] of [[0.19, 0.3, 0.1], [0.3, 0.22, 0.24]] as P[]) { c.add(block(1, 1, 1, 0.3), wool, [x + Math.sin(t) * h * 0.4, -0.06 - h / 2, 0.61], { scale: [0.13, h, 0.045], turn: [-0.08, 0.3, t] }); for (const u of [0.62, 0.8]) c.add(block(1, 1, 1, 0.3), pale, [x + Math.sin(t) * h * 0.4 + Math.sin(t) * h * (u - 0.5), -0.06 - h * u, 0.613 + u * 0.01], { scale: [0.134, 0.028, 0.05], turn: [-0.08, 0.3, t] }); }
  return c.puff(wool, [0.21, -0.03, 0.59], [0.1, 0.085, 0.06]);
}

/* ------------------------------------------------------------------ inside and on the glass */

/** Loose things covering the floor of the jar; the top of the layer is around y = -0.6. */
export function filling(kind: number, shape: number): Clay | null {
  if (!kind) return null;
  const c = new Clay(), rnd = seeded(kind * 31 + shape), sweets = ["#ff8fb0", "#ffd257", "#8fd4ff", "#a6e3b4", "#c49bf2", "#ff9f6b"];
  const spot = (y: number, tight = 0.06): P => { const a = rnd() * TAU, r = Math.sqrt(rnd()) * (girth(shape, y, a) - tight); return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  const heap = (n: number, low: number, high: number, tight: number, put: (at: P, i: number) => void) => { for (let i = 0; i < n; i++) put(spot(low + rnd() * (high - low), tight), i); };
  if (kind === 1) heap(420, -0.77, -0.66, 0.06, (at, i) => c.puff(sweets[i % 6], at, [0.036, 0.0145, 0.0145], GLOSS, [0, rnd() * 6, rnd() - 0.5]));
  if (kind === 2) {
    const hues = ["#f9a9c4", "#ffdc9c", "#a9dcc4", "#a9cdf5"];
    hues.forEach((hue, i) => {
      const y0 = -0.79 + i * 0.05, r0 = girth(shape, Math.max(-0.76, y0)) * 0.955, r1 = girth(shape, y0 + 0.05) * 0.955;
      c.add(once(`sand${shape}${i}`, () => { const g = new T.CylinderGeometry(r1, i ? r0 : r0 * 0.93, 0.055, 72, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), a = Math.atan2(x, z), w = bend(shape, a, y0), m = Math.hypot(x, z) > 0.01 ? w : 1; p.setXYZ(k, x * m, p.getY(k) + 0.012 * Math.sin(a * 3 + i * 1.7), z * m); } g.computeVertexNormals(); return g; }), hue, [0, y0 + 0.027, 0], { finish: CORK });
    });
  }
  if (kind === 3) heap(150, -0.76, -0.62, 0.09, (at, i) => c.puff(["#ff9fbd", "#ffffff", "#ffd0dc", "#c9b2f5", "#fff0c4"][i % 5], at, 0.036 + rnd() * 0.022, GLOSS));
  if (kind === 4) heap(210, -0.78, -0.64, 0.09, (at, i) => c.puff(["#ff9dbb", "#ffc6d6", "#fff3f5", "#ffd9a8", "#d7b9f2"][i % 5], at, [0.062, 0.012, 0.043], SATIN, [rnd() * 1.2 - 0.6, rnd() * 6, rnd() * 1.2 - 0.6]));
  if (kind === 5) {
    c.add(tube(1, 0.94, 72), "#f7dfb2", [0, -0.755, 0], { scale: [girth(shape, -0.72) * 0.93, 0.09, girth(shape, -0.72) * 0.93], finish: CORK });
    heap(26, -0.71, -0.69, 0.13, (at, i) => i % 3 === 0 ? c.add(star(0.26), ["#ff9b6b", "#ffb7a6"][i % 2], at, { scale: 0.075, turn: [-1.2, 0, rnd() * 6] }) : i % 3 === 1 ? c.add(cone(16), ["#ffd9c2", "#fff3e4"][i % 2], at, { scale: [0.034, 0.09, 0.034], turn: [1.3, rnd() * 6, 0], finish: SATIN }) : c.puff("#fffaf4", at, 0.026, GLOSS));
  }
  if (kind === 6) heap(46, -0.74, -0.66, 0.14, (at, i) => c.puff(i % 4 ? "#ffffff" : "#eaf1ff", at, [0.13, 0.085, 0.12]));
  if (kind === 7) heap(130, -0.78, -0.65, 0.1, (at, i) => c.add(cushion("leafy", [[0, 1], [0.34, 0.5], [0.46, 0], [0.3, -0.5], [0, -0.8], [-0.3, -0.5], [-0.46, 0], [-0.34, 0.5]], 0.09), ["#e8743b", "#f0a63c", "#c9533a", "#b98a3c", "#8fae5a"][i % 5], at, { scale: 0.085, turn: [-1.4 + rnd() * 0.7, rnd() * 0.8 - 0.4, rnd() * 6], finish: SATIN }));
  if (kind === 8) heap(330, -0.79, -0.66, 0.06, (at, i) => i % 7 === 0 ? c.add(star(0.2), "#ffcf4d", at, { scale: 0.034, turn: [-1 + rnd(), 0, rnd() * 6], finish: METAL }) : c.add(block(1, 1, 1, 0.1), sweets[i % 6], at, { scale: [0.042, 0.005, 0.026], turn: [rnd() - 0.5, rnd() * 6, rnd() - 0.5], finish: SATIN }));
  return c;
}

/** A string of small lamps winding up inside the glass: the wire and bulbs, and where each one glows. */
export function lampString(kind: number, shape: number): { clay: Clay; glow: { at: P; color: string }[] } | null {
  if (!kind) return null;
  const clay = new Clay(), glow: { at: P; color: string }[] = [];
  if (kind === 3) return { clay, glow: Array.from({ length: 14 }, (_, i) => { const a = i * 2.4, y = -0.5 + ((i * 5) % 14) * 0.075; return { at: [Math.sin(a) * girth(shape, y) * (0.35 + (i % 3) * 0.17), y, Math.cos(a) * girth(shape, y) * (0.35 + (i % 3) * 0.17)] as P, color: i % 3 ? "#e6f56a" : "#fff0a0" }; }) };
  const turns = 3.2, n = 26, on = (t: number): P => { const a = t * turns * TAU + 0.5, y = -0.62 + t * 1.12, r = girth(shape, y, a) - 0.055; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  clay.add(wire(`lampWire${shape}`, Array.from({ length: 64 }, (_, i) => on(i / 63)), 0.0048, 220), kind === 2 ? "#4f7a5c" : "#b98a4f", [0, 0, 0], { finish: METAL });
  const hues = kind === 2 ? ["#ff6f91", "#ffd257", "#6fc8ff", "#8fe08a", "#c49bf2"] : kind === 5 ? ["#ff6f91", "#ff9db8"] : ["#ffd97a"];
  for (let i = 0; i < n; i++) {
    const at = on((i + 0.3) / n), color = hues[i % hues.length], a = Math.atan2(at[0], at[2]);
    if (kind === 4) clay.add(star(0.34), "#ffdf8a", at, { scale: 0.048, turn: [0, a, i], finish: LIT });
    else if (kind === 5) clay.add(heart(), color, at, { scale: 0.036, turn: [0, a, 0], finish: LIT });
    else clay.puff(kind === 2 ? color : "#fff0bd", at, [0.02, 0.028, 0.02], LIT);
    glow.push({ at, color });
  }
  return { clay, glow };
}

function sticker(kind: number, i: number): Clay {
  const c = new Clay(), pick = <V,>(list: V[]) => list[i % list.length], back = "#fffdf8";
  if (kind === 1) return c.add(heart(0.2), back, [0, 0, 0], { scale: 1.16 }).add(heart(0.3), pick(["#ff6f91", "#ffa1bb", "#ff8f7a"]), [0, 0, 0.08], { scale: 0.96, finish: GLOSS });
  if (kind === 2) return c.add(star(0.2), back, [0, 0, 0], { scale: 1.2 }).add(star(0.3), pick(["#ffcf4d", "#ffe08f", "#8fd4ff"]), [0, 0, 0.08], { finish: GLOSS });
  if (kind === 3) return c.take(daisy(1, pick(["#ffffff", "#ffc6d8", "#d9c6fa"]), "#ffc94a", 9));
  if (kind === 4) { c.puff("#ffffff", [0, -0.05, -0.02], [0.98, 0.98, 0.1]).puff("#ff9ab2", [0, -0.28, 0.08], [0.46, 0.38, 0.14], GLOSS); for (const [x, y] of [[-0.56, 0.12], [-0.21, 0.46], [0.21, 0.46], [0.56, 0.12]]) c.puff("#ff9ab2", [x, y, 0.08], [0.17, 0.21, 0.12], GLOSS); return c; }
  if (kind === 5) { ["#ff7f8f", "#ffb562", "#ffe16b", "#8fdc9a", "#7fbdf5"].forEach((hue, k) => c.add(hoop(0.13, 26, Math.PI), hue, [0, -0.35, 0], { scale: [1 - k * 0.14, 1 - k * 0.14, 0.8], finish: SATIN })); for (const s of [-1, 1]) for (const [x, r] of [[0.72, 0.26], [0.95, 0.2], [0.5, 0.18]]) c.puff("#ffffff", [s * x, -0.38, 0.08], [r, r * 0.86, 0.16]); return c; }
  if (kind === 6) return c.take(bow(pick(["#ff7f9f", "#a98be8", "#6fb6f0"])), [0, 0.1, 0], 3.1);
  if (kind === 7) {
    if (i % 3 === 0) return c.puff("#ee4059", [-0.36, -0.36, 0], [0.42, 0.42, 0.24], GLOSS).puff("#ee4059", [0.42, -0.28, 0.03], [0.42, 0.42, 0.24], GLOSS).add(wire("twin", [[-0.36, -0.05, 0.04], [-0.1, 0.45, 0.05], [0.16, 0.8, 0.05], [0.28, 0.42, 0.05], [0.42, 0.05, 0.05]], 0.05, 24), "#6a9a4d").puff("#7cc673", [0.42, 0.74, 0.05], [0.32, 0.15, 0.07], SATIN, [0, 0, -0.35]);
    if (i % 3 === 1) { c.add(cushion("lemon", Array.from({ length: 40 }, (_, k) => { const a = (k / 40) * TAU, r = 0.72 + 0.2 * Math.abs(Math.cos(a)) ** 7; return [Math.cos(a) * r, Math.sin(a) * r * 0.86] as [number, number]; }), 0.2), "#ffd93d", [0, 0, 0], { turn: [0, 0, 0.5], finish: GLOSS }); return c.puff("#7cc673", [0.55, 0.62, 0.05], [0.3, 0.13, 0.07], SATIN, [0, 0, 0.5]); }
    c.puff("#ff8b52", [0, -0.05, 0], [0.76, 0.72, 0.24], GLOSS).puff("#7cc673", [0.2, 0.72, 0.05], [0.32, 0.14, 0.07], SATIN, [0, 0, 0.35]);
    return c;
  }
  const hue = pick(["#b18cf0", "#ff9dbb", "#7fc4f2"]);
  for (const s of [-1, 1]) c.puff(hue, [s * 0.5, 0.3, 0], [0.54, 0.42, 0.1], SATIN, [0, 0, s * 0.5]).puff(shade(hue, 0.4), [s * 0.36, -0.32, 0.02], [0.38, 0.33, 0.1], SATIN, [0, 0, -s * 0.5]).puff("#fffdf8", [s * 0.6, 0.38, 0.09], [0.17, 0.13, 0.05]);
  return c.puff("#5a3b52", [0, 0, 0.08], [0.08, 0.5, 0.1]);
}
/** Small puffy stickers on the shoulder and near the foot, clear of the letters, on both sides of the jar. */
export function stickered(kind: number, shape: number): Clay | null {
  if (!kind) return null;
  const c = new Clay(), spots: [number, number, number, number][] = [[-0.62, 0.3, 0.082, 0.2], [0.68, 0.24, 0.074, -0.15], [0.42, 0.4, 0.05, 0.3], [-0.95, -0.6, 0.07, -0.2], [0.92, -0.58, 0.08, 0.25], [2.5, 0.3, 0.082, 0.1], [-2.6, 0.22, 0.07, -0.2], [3.0, -0.56, 0.075, 0.2], [1.75, 0.1, 0.07, 0], [-1.8, 0, 0.075, 0.15]];
  spots.forEach(([a, y, r, tilt], i) => {
    const at = girth(shape, y, a), lean = Math.atan2(girth(shape, y + 0.03, a) - girth(shape, y - 0.03, a), 0.06);
    c.take(sticker(kind, i), [Math.sin(a) * (at + 0.012), y, Math.cos(a) * (at + 0.012)], r, [lean, a, tilt]);
  });
  return c;
}
