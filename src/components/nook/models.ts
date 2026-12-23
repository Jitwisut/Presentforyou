// Friends, small things and grounds for the jar and the plant pot. Everything stands on y = 0 and faces +Z; about half a unit tall.
import * as T from "three";
import { Clay, CORK, GLOSS, LIT, METAL, SATIN, WOOD, block, cushion, hoop, once, spin, tube, wire } from "../three/clay";
import { heartPoints, seeded, starPoints } from "../three/shapes";
import { friend } from "../christmas/friends";
import { present, train } from "../christmas/props";

type P = [number, number, number];
const TAU = Math.PI * 2, FLAT: P = [Math.PI / 2, 0, 0], GOLD = "#f0c04f";
export const cone = (n = 24) => once(`cone${n}`, () => new T.ConeGeometry(1, 1, n));
export const heart = (thick = 0.42) => cushion("heart", heartPoints(1), thick);
export const star = (thick = 0.34) => cushion("starSoft", starPoints(1, 5, 0.52), thick);

/** A daisy looking along +Z, `r` across its petals. */
export function daisy(r: number, petal = "#ffffff", middle = "#ffc94a", n = 9): Clay {
  const c = new Clay();
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; c.puff(petal, [Math.sin(a) * r * 0.6, Math.cos(a) * r * 0.6, 0], [r * 0.2, r * 0.42, r * 0.09], SATIN, [0, 0, -a]); }
  return c.puff(middle, [0, 0, r * 0.06], [r * 0.29, r * 0.29, r * 0.16]);
}
export function mushroom(cap = "#ee5a5a", h = 0.3): Clay {
  const c = new Clay();
  c.add(spin("shroom", [[0, 0], [0.34, 0.02], [0.27, 0.4], [0.23, 0.75], [0, 0.78]], 20), "#fff2e0", [0, 0, 0], { scale: [h * 0.66, h * 0.72, h * 0.66] });
  c.add(spin("shroomCap", [[0, -0.05], [0.82, -0.06], [0.99, 0.02], [0.93, 0.28], [0.7, 0.52], [0.38, 0.68], [0, 0.73]], 32), cap, [0, h * 0.52, 0], { scale: h * 0.62, finish: GLOSS });
  for (const [a, up, r] of [[0.2, 0.33, 0.1], [1.3, 0.42, 0.07], [-0.9, 0.44, 0.085], [2.7, 0.35, 0.1], [4.1, 0.38, 0.08], [0.5, 0.62, 0.06]] as P[]) {
    const out = Math.sqrt(Math.max(0, 1 - (up / 0.75) ** 2)) * 0.95;
    c.puff("#fff8f0", [Math.sin(a) * out * h * 0.62, h * (0.52 + up * 0.62), Math.cos(a) * out * h * 0.62], [r * h * 0.62, r * h * 0.62, r * h * 0.62], SATIN);
  }
  return c;
}
export function bird(coat = "#7fc4f2", wing = "#5aa6d8"): Clay {
  const c = new Clay();
  c.puff(coat, [0, 0.13, 0], [0.13, 0.12, 0.155]).puff("#eaf6ff", [0, 0.115, 0.055], [0.095, 0.09, 0.11]).puff(coat, [0, 0.262, 0.07], [0.098, 0.094, 0.095]);
  c.add(cone(12), "#ffa43c", [0, 0.253, 0.183], { turn: [Math.PI / 2, 0, 0], scale: [0.026, 0.062, 0.022], finish: SATIN }).puff(wing, [0, 0.125, -0.17], [0.05, 0.02, 0.1], 0, [0.35, 0, 0]);
  for (const s of [-1, 1]) c.puff(wing, [s * 0.122, 0.145, -0.01], [0.026, 0.07, 0.1], SATIN, [0.25, 0, 0]).puff("#2b2140", [s * 0.047, 0.28, 0.146], 0.0155, GLOSS).puff("#ffffff", [s * 0.047 + 0.005, 0.286, 0.16], 0.005, LIT).puff("#ff9fb0", [s * 0.068, 0.246, 0.132], [0.018, 0.011, 0.01]).add(tube(1, 1, 8), "#ffa43c", [s * 0.04, 0.012, 0.03], { scale: [0.009, 0.03, 0.009] });
  return c;
}
function candle(accent: string): Clay {
  const c = new Clay();
  c.add(spin("cup", [[0, 0], [0.92, 0], [1, 0.08], [1, 1], [0.93, 1.02], [0.9, 0.95], [0.9, 0.8], [0, 0.8]], 40), accent, [0, 0, 0], { scale: [0.145, 0.24, 0.145], finish: GLOSS });
  c.add(tube(1, 1, 36), "#fff6e2", [0, 0.2, 0], { scale: [0.132, 0.02, 0.132] }).add(tube(1, 1, 8), "#5a4038", [0, 0.235, 0], { scale: [0.006, 0.06, 0.006] });
  const flame = spin("flame", [[0, 0], [0.5, 0.12], [0.62, 0.32], [0.42, 0.62], [0.14, 0.86], [0, 1]], 18);
  c.add(flame, "#ffab3d", [0, 0.245, 0], { scale: [0.055, 0.13, 0.055], finish: LIT }).add(flame, "#fff3b8", [0, 0.25, 0.022], { scale: [0.03, 0.08, 0.03], finish: LIT });
  return c.add(block(1, 1, 1, 0.1), "#fff8ec", [0, 0.11, 0.139], { scale: [0.13, 0.09, 0.02] }).add(heart(), "#ef6d8b", [0, 0.11, 0.151], { scale: 0.028, finish: GLOSS });
}
export function tulip(c: Clay, hue: string, at: P, h: number, lean: number, size = 1) {
  const top: P = [at[0] + Math.sin(lean) * h, at[1] + Math.cos(lean) * h, at[2]];
  c.add(wire(`stem${h}/${lean}`, [[0, 0, 0], [Math.sin(lean) * h * 0.35, h * 0.5, 0], [Math.sin(lean) * h, Math.cos(lean) * h, 0]], 0.009, 14), "#5fae62", at);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.puff(hue, [top[0] + Math.sin(a) * 0.024 * size, top[1] + 0.03 * size, top[2] + Math.cos(a) * 0.024 * size], [0.029 * size, 0.056 * size, 0.029 * size], SATIN, [Math.cos(a) * 0.16, 0, -Math.sin(a) * 0.16]); }
  return c;
}
function vase(accent: string): Clay {
  const c = new Clay();
  c.add(spin("vase", [[0, 0], [0.6, 0], [0.98, 0.3], [0.94, 0.58], [0.5, 0.86], [0.56, 1], [0.46, 1], [0.4, 0.88], [0, 0.86]], 36), "#fdf3e6", [0, 0, 0], { scale: [0.125, 0.23, 0.125], finish: GLOSS }).add(hoop(0.07, 36), accent, [0, 0.092, 0], { turn: FLAT, scale: 0.12, finish: GLOSS });
  ([["#ff7f9f", 0, 0.24, 0], ["#ffd257", 0.05, 0.2, 0.42], ["#c49bf2", -0.05, 0.21, -0.42], ["#ff9f6b", 0.01, 0.17, 0.12]] as [string, number, number, number][]).forEach(([hue, x, h, lean], i) => tulip(c, hue, [x * 0.5, 0.2, i === 3 ? 0.055 : -i * 0.012], h, lean, 1.12));
  for (const s of [-1, 1]) c.puff("#6fbd6b", [s * 0.09, 0.285, 0.03], [0.022, 0.09, 0.009], SATIN, [0.1, 0, -s * 0.75]);
  return c;
}
function books(accent: string): Clay {
  const c = new Clay(), piles: [string, number, number, number, number][] = [["#6f8fd8", 0, 0.42, 0.075, 0.1], [accent, 0.075, 0.38, 0.065, -0.16], ["#f6c65b", 0.14, 0.34, 0.06, 0.12]];
  for (const [hue, y, w, h, turn] of piles) {
    const one = new Clay(), d = w * 0.72;
    for (const s of [0, 1]) one.add(block(1, 1, 1, 0.12), hue, [0, s ? h - 0.007 : 0.007, 0], { scale: [w, 0.014, d], finish: SATIN });
    one.add(block(1, 1, 1, 0.06), "#fff8e8", [0.008, h / 2, 0], { scale: [w * 0.95, h - 0.02, d * 0.93] }).add(tube(1, 1, 16), hue, [-w / 2 + 0.006, h / 2, 0], { turn: FLAT, scale: [h * 0.26, d, h / 2], finish: SATIN });
    for (let i = 1; i < 4; i++) one.add(block(1, 1, 1), "#e9dcc3", [0.01, (h * i) / 4, d * 0.468], { scale: [w * 0.9, 0.003, 0.002] });
    c.take(one, [0, y, 0], 1, [0, turn, 0]);
  }
  return c.add(heart(), "#ff7f9f", [0.02, 0.255, 0.02], { scale: 0.058, finish: GLOSS });
}
function mug(accent: string): Clay {
  const c = new Clay();
  c.add(spin("mug", [[0, 0], [0.86, 0], [0.98, 0.07], [1, 0.95], [0.95, 1], [0.88, 0.95], [0.88, 0.8], [0, 0.8]], 40), accent, [0, 0, 0], { scale: [0.145, 0.235, 0.145], finish: GLOSS });
  c.add(hoop(0.24, 26), accent, [0.16, 0.12, 0], { scale: [0.062, 0.07, 0.07], finish: GLOSS }).add(tube(1, 1, 36), "#8a5638", [0, 0.2, 0], { scale: [0.129, 0.012, 0.129], finish: GLOSS });
  for (const [x, z, t] of [[-0.045, 0.02, 0.3], [0.04, 0.05, 0.9], [0.02, -0.05, 0]] as P[]) c.add(block(1, 1, 1, 0.28), "#fffaf2", [x, 0.222, z], { scale: 0.062, turn: [0.1, t, 0.12] });
  for (const s of [-1, 1]) c.puff("#3f2d3b", [s * 0.045, 0.125, 0.139], [0.012, 0.016, 0.009], GLOSS).puff("#ff9fb0", [s * 0.078, 0.1, 0.123], [0.017, 0.01, 0.01]);
  return c.add(hoop(0.14, 16, Math.PI), "#3f2d3b", [0, 0.107, 0.144], { scale: [0.018, 0.016, 0.02], turn: [0, 0, Math.PI] });
}
function cactus(accent: string): Clay {
  const c = new Clay(), ribbed = once("cactus", () => {
    const g = new T.SphereGeometry(1, 60, 24), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 - 0.1 * Math.abs(Math.sin(Math.atan2(x, z) * 5)); p.setXYZ(i, x * k, p.getY(i), z * k); }
    g.computeVertexNormals();
    return g;
  });
  c.add(spin("cactusPot", [[0, 0], [0.74, 0], [0.9, 0.72], [1, 0.72], [1, 1], [0.88, 1], [0.86, 0.9], [0, 0.9]], 36), accent, [0, 0, 0], { scale: [0.135, 0.15, 0.135], finish: SATIN }).puff("#8a624a", [0, 0.135, 0], [0.115, 0.014, 0.115], CORK);
  c.add(ribbed, "#6cbf7d", [0, 0.27, 0], { scale: [0.118, 0.15, 0.118], finish: SATIN }).add(ribbed, "#7bcb8a", [0.13, 0.29, 0], { scale: [0.05, 0.072, 0.05], finish: SATIN, turn: [0, 0, -0.5] });
  const rnd = seeded(5);
  for (let i = 0; i < 34; i++) { const a = rnd() * TAU, u = rnd() * 1.5 - 0.6, r = Math.sqrt(1 - u * u); c.puff("#fff9dc", [Math.sin(a) * r * 0.113, 0.27 + u * 0.148, Math.cos(a) * r * 0.113], 0.006); }
  for (const s of [-1, 1]) c.puff("#33432f", [s * 0.038, 0.285, 0.116], [0.01, 0.014, 0.008], GLOSS).puff("#ff9fb0", [s * 0.062, 0.264, 0.106], [0.014, 0.008, 0.008]);
  return c.take(daisy(0.062, "#ff8fb4", "#ffd257", 7), [0, 0.42, 0.02], 1, [-0.75, 0, 0]);
}
function lantern(accent: string): Clay {
  const c = new Clay();
  c.add(tube(1, 1, 6), accent, [0, 0.022, 0], { scale: [0.135, 0.044, 0.135], finish: SATIN }).add(tube(0.86, 1, 6), "#ffdf8f", [0, 0.175, 0], { scale: [0.1, 0.26, 0.1], finish: LIT }).add(cone(6), accent, [0, 0.36, 0], { scale: [0.155, 0.13, 0.155], finish: SATIN }).add(tube(1, 1, 6), accent, [0, 0.305, 0], { scale: [0.14, 0.03, 0.14], finish: SATIN });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.add(tube(1, 1, 8), accent, [Math.sin(a) * 0.105, 0.17, Math.cos(a) * 0.105], { scale: [0.011, 0.27, 0.011], finish: SATIN }); }
  return c.add(hoop(0.14, 24), GOLD, [0, 0.455, 0], { scale: 0.042, finish: METAL }).add(heart(), "#ff8aa0", [0, 0.17, 0.1], { scale: 0.045, finish: LIT });
}
function shells(): Clay {
  const c = new Clay(), fan = once("scallop", () => {
    const g = new T.SphereGeometry(1, 72, 18, 0, TAU, 0, Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), k = (0.72 + 0.28 * Math.cos(a)) * (1 + 0.045 * Math.cos(a * 16)); p.setXYZ(i, x * k, p.getY(i) * (0.4 + 0.03 * Math.cos(a * 16)), z * k); }
    g.computeVertexNormals();
    return g;
  });
  c.add(fan, "#ffb7a6", [-0.1, 0.09, 0], { scale: 0.17, turn: [1.0, 0.2, 0], finish: SATIN }).add(fan, "#ffe6d3", [0.13, 0.05, 0.09], { scale: 0.115, turn: [0.7, -0.5, 0], finish: SATIN });
  c.add(star(0.26), "#ff9b6b", [0.14, 0.13, -0.07], { scale: 0.135, turn: [-0.3, 0, 0.2] });
  for (const [x, y, z] of [[0, 0.028, 0.15], [-0.05, 0.02, 0.17], [0.04, 0.018, 0.19]] as P[]) c.puff("#fffaf4", [x, y, z], y, GLOSS);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.2; for (const k of [0.3, 0.6]) c.puff("#ffd0b4", [0.14 - Math.sin(a) * 0.135 * k, 0.13 + Math.cos(a) * 0.135 * k * 0.96, -0.07 + 0.036 - k * 0.018 - Math.cos(a) * 0.135 * k * 0.3], 0.0085); }
  return c;
}
function hearts(accent: string): Clay {
  return new Clay().add(tube(0.92, 1, 36), "#fff4e8", [0, 0.025, 0], { scale: [0.19, 0.05, 0.13], finish: SATIN }).add(heart(), accent, [-0.05, 0.2, 0], { scale: 0.155, finish: GLOSS, turn: [0, 0.15, 0.12] }).add(heart(), "#ffc1d2", [0.115, 0.15, 0.06], { scale: 0.1, finish: GLOSS, turn: [0, -0.2, -0.2] });
}
function donuts(accent: string): Clay {
  const c = new Clay(), sweets = ["#ffffff", "#ffd257", "#8fd4ff", "#a6e3b4"], dough = hoop(0.46, 40);
  ([[0, 0.055, 0.02, 0, accent], [0.02, 0.145, 0, 0.4, "#8a5638"], [-0.01, 0.235, 0.01, 1, "#ffe08f"]] as [number, number, number, number, string][]).forEach(([x, y, z, turn, icing], k) => {
    const one = new Clay().add(dough, "#e0a566", [0, 0, 0], { turn: FLAT, scale: 0.115 }).add(dough, icing, [0, 0.013, 0], { turn: FLAT, scale: [0.114, 0.114, 0.1], finish: GLOSS });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, r = 0.115 + (i % 3 - 1) * 0.022; one.puff(sweets[(i + k) % 4], [Math.sin(a) * r, 0.056 - Math.abs(i % 3 - 1) * 0.006, Math.cos(a) * r], [0.013, 0.005, 0.005], GLOSS, [0, i * 2.1, 0]); }
    c.take(one, [x, y, z], 1, [0, turn, 0]);
  });
  return c.add(tube(1, 1.1, 36), "#fffaf4", [0, 0.006, 0.01], { scale: [0.2, 0.012, 0.2], finish: GLOSS });
}

const BEASTS = [0, 1, 2, 3, 4, 6, 7];
/** One thing from `pals`; `accent` is the colour of scarves, cups and pots. */
export function pal(kind: number, accent: string): Clay | null {
  if (kind < 1) return null;
  if (kind <= 6) return new Clay().take(friend(BEASTS[kind], accent), [0, 0, 0], 0.78);
  switch (kind) {
    case 7: return new Clay().take(bird(), [0, 0, 0], 1.1);
    case 8: return candle(accent);
    case 9: return vase(accent);
    case 10: return books(accent);
    case 11: return mug(accent);
    case 12: return new Clay().take(present(accent, "#fff0ba", 0.32, 0.25));
    case 13: { // the balloons of the winter toys, tied to a pebble
      const c = new Clay(), hues = [accent, "#ffd35e", "#8fd4ff", "#ffa9c6"];
      ([[-0.09, 0.56, 0], [0.1, 0.6, -0.03], [0, 0.72, 0.02], [0.03, 0.47, 0.07]] as P[]).forEach((at, i) => c.puff(hues[i], at, [0.092, 0.108, 0.092], GLOSS).add(cone(10), hues[i], [at[0], at[1] - 0.115, at[2]], { scale: [0.018, 0.024, 0.018] }).add(wire(`tether${i}`, [[at[0], at[1] - 0.11, at[2]], [at[0] * 0.5, 0.25, at[2] * 0.5], [0, 0.06, 0]], 0.0035, 10), "#fff4d8"));
      return c.add(heart(), "#fff1f4", [0, 0.05, 0], { scale: 0.06, finish: GLOSS });
    }
    case 14: return cactus(accent);
    case 15: return lantern(accent);
    case 16: return new Clay().take(train(accent), [0, 0, 0], 0.92, [0, -0.35, 0]);
    case 17: return new Clay().take(mushroom("#ee5a5a", 0.36), [-0.03, 0, 0]).take(mushroom("#ee5a5a", 0.24), [0.15, 0, 0.06], 1, [0, 1, -0.12]).take(mushroom("#ff8f7a", 0.18), [-0.17, 0, 0.09], 1, [0, 2, 0.12]).puff("#8fcf7c", [0, 0, 0.03], [0.2, 0.03, 0.12]);
    case 18: {
      const c = new Clay().puff("#8fcf7c", [0, 0, 0], [0.17, 0.05, 0.12]);
      ([[0, 0.34, 0.1, 0], [-0.11, 0.24, 0.085, 0.3], [0.12, 0.21, 0.08, -0.3]] as [number, number, number, number][]).forEach(([x, h, r, lean], i) => { c.add(wire(`daisy${i}`, [[0, 0, 0], [x * 0.3, h * 0.5, 0], [x, h, 0]], 0.009, 12), "#5fae62", [0, 0, i * 0.02]).take(daisy(r), [x, h, 0.015 + i * 0.02], 1, [-0.2, 0, lean]).puff("#6fbd6b", [x * 0.5 + 0.03, h * 0.4, 0.02], [0.05, 0.014, 0.024], SATIN, [0, 0, 0.6]); });
      return c;
    }
    case 19: return shells();
    case 20: return hearts(accent);
    case 21: return donuts(accent);
  }
  return null;
}

/* ------------------------------------------------------------------ grounds: the top of each is y = 0, about one unit in radius */

/** A flat cloth of coloured squares with a gentle ripple towards its border. */
function cloth(a: string, b: string): T.BufferGeometry {
  return once(`cloth${a}${b}`, () => {
    const n = 10, sub = 3, S = n * sub, pos: number[] = [], col: number[] = [], idx: number[] = [], one = new T.Color(a), two = new T.Color(b), mid = one.clone().lerp(two, 0.5);
    const at = (i: number, j: number): P => { const x = (i / S) * 2 - 1, z = (j / S) * 2 - 1, rim = Math.max(Math.abs(x), Math.abs(z)); return [x * 0.86, Math.max(0, rim - 0.72) * 0.16 * (Math.sin(x * 9 + z * 5) + 0.7) - Math.max(0, rim - 0.9) * 0.25, z * 0.86]; };
    for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) {
      const k = pos.length / 3, ci = Math.floor(i / sub) % 2, cj = Math.floor(j / sub) % 2, hue = ci && cj ? one : ci || cj ? mid : two;
      for (const [u, v] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { pos.push(...at(i + u, j + v)); col.push(hue.r, hue.g, hue.b); }
      idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
}

const mound = () => spin("mound", [[0, -0.14], [1, -0.14], [1.03, -0.1], [0.93, -0.035], [0.7, -0.005], [0, 0]], 60);
export function ground(kind: number): Clay | null {
  const c = new Clay(), rnd = seeded(kind * 97 + 3), round = (r: number) => { const a = rnd() * TAU; return [Math.sin(a) * r, Math.cos(a) * r * 0.86] as const; };
  if (kind === 1) {
    c.add(spin("board", [[0, -0.11], [0.95, -0.11], [1, -0.07], [1, -0.025], [0.97, 0], [0, 0]], 72), "#d9a56f", [0, 0, 0], { scale: [1.04, 1, 0.94], finish: WOOD });
    return c.add(spin("boardRim", [[0.965, 0.0005], [0.985, -0.006], [1.002, -0.028]], 72), "#edc795", [0, 0.001, 0], { scale: [1.04, 1, 0.94] });
  }
  if (kind === 2) return c.add(cloth("#f0607f", "#fff8f2"), "#ffffff", [0, -0.012, 0], { turn: [0, 0.62, 0], scale: [0.98, 1, 0.98] });
  if (kind === 3) {
    ["#ffd9e4", "#fff6ee", "#f7a9c0", "#fff6ee", "#ffd9e4"].forEach((hue, i) => c.add(hoop(0.12, 72), hue, [0, -0.05, 0], { turn: FLAT, scale: [1 - i * 0.18, (1 - i * 0.18) * 0.9, 0.42] }));
    c.add(tube(1, 1, 60), "#fff1ea", [0, -0.04, 0], { scale: [0.98, 0.06, 0.88] });
    for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU; c.puff("#fffaf4", [Math.sin(a) * 1.11, -0.055, Math.cos(a) * 1.0], [0.03, 0.02, 0.045], 0, [0, a, 0]); }
    return c;
  }
  if (kind === 4) {
    c.puff("#fbfdff", [0, -0.16, 0], [0.98, 0.17, 0.78]);
    for (let i = 0; i < 17; i++) { const a = (i / 17) * TAU, r = 0.15 + rnd() * 0.09; c.puff(i % 3 ? "#ffffff" : "#eef4ff", [Math.sin(a) * 0.9, -0.17 + rnd() * 0.05, Math.cos(a) * 0.74], [r * 1.2, r, r]); }
    return c;
  }
  if (kind === 5 || kind === 7) {
    c.add(mound(), "#9ad47f", [0, 0, 0], { scale: [1.04, 1, 0.94] });
    for (let i = 0; i < 110; i++) { const r = 0.62 + rnd() * 0.42, [x, z] = round(r); c.add(cone(5), ["#7fc268", "#8fd077", "#a9de8d"][i % 3], [x * 1.02, 0.02 - Math.max(0, r - 0.84) * 0.42, z * 1.04], { scale: [0.014, 0.07 + rnd() * 0.05, 0.014], turn: [rnd() * 0.5 - 0.25, 0, rnd() * 0.6 - 0.3] }); }
    const n = kind === 7 ? 26 : 9, hues = kind === 7 ? ["#ff8fb0", "#ffd257", "#ffffff", "#c49bf2", "#ff9f6b", "#8fc8ff"] : ["#ffffff"];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd() * 0.2, r = 0.78 + rnd() * 0.2, h = 0.05 + rnd() * 0.05; c.take(daisy(kind === 7 ? 0.065 + rnd() * 0.02 : 0.05, hues[i % hues.length], i % 6 === 1 ? "#fff6dc" : "#ffc94a", 7), [Math.sin(a) * r, h - Math.max(0, r - 0.84) * 0.4, Math.cos(a) * r * 0.9], 1, [-0.75 - rnd() * 0.3, rnd() - 0.5, 0]); }
    return c;
  }
  if (kind === 6) {
    c.add(mound(), "#f5d9a6", [0, 0, 0], { scale: [1.04, 1, 0.94], finish: CORK });
    c.take(shells(), [-0.77, -0.03, 0.36], 0.72, [0, 0.4, 0]).add(star(0.26), "#ff8f6b", [0.78, 0.0, 0.34], { scale: 0.1, turn: [-1.35, 0, 0.4] });
    for (let i = 0; i < 16; i++) { const [x, z] = round(0.7 + rnd() * 0.24); c.puff(["#fffaf0", "#e8c9a0", "#ffcdbd"][i % 3], [x, 0, z], [0.018 + rnd() * 0.014, 0.012, 0.018], GLOSS); }
    return c;
  }
  if (kind === 8) {
    c.add(spin("plinth", [[0, -0.14], [0.9, -0.14], [0.96, -0.11], [0.96, -0.09], [1, -0.07], [1, -0.02], [0.98, 0], [0, 0]], 72), "#f7f3f1", [0, 0, 0], { scale: [1.0, 1, 0.92], finish: GLOSS });
    return c.add(hoop(0.014, 72), GOLD, [0, -0.045, 0], { turn: FLAT, scale: [1.006, 0.925, 1], finish: METAL });
  }
  if (kind === 9) {
    const s = new T.Shape(heartPoints(1.12, 64).map(([x, y]) => new T.Vector2(x, y)));
    c.add(once("heartStage", () => new T.ExtrudeGeometry(s, { depth: 0.09, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4 })), "#ffa9c0", [0, -0.12, -0.1], { turn: [Math.PI / 2, 0, Math.PI], scale: [1, 0.92, 1], finish: SATIN });
    heartPoints(1.13, 38).forEach(([x, y], i) => c.puff(i % 2 ? "#fff6e0" : "#ffe08f", [-x, -0.055, y * 0.92 - 0.1 ], 0.022, LIT));
    return c;
  }
  return null;
}
