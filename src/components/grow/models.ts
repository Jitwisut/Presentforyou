// Pots, soil, and the six things that unlock day by day in each theme. The pot stands on y = -1 and its soil lies at -0.44 in every shape.
import * as T from "three";
import { Clay, CORK, GLOSS, LIT, METAL, SATIN, WOOD, ball, block, hoop, once, spin, tube, wire } from "../three/clay";
import { profile, radiusAt } from "../three/profile";
import { seeded } from "../three/shapes";
import { bird, cone, daisy, heart, mushroom, star } from "../nook/models";
import { friend } from "../christmas/friends";

type P = [number, number, number];
type Line = [number, number, number?][];
const TAU = Math.PI * 2, FLAT: P = [Math.PI / 2, 0, 0], INK = "#3f2d3b";
export const SOIL = -0.44, FLOOR = -1;

/** The first one is the pot everybody already has. */
const RIM: Line = [[0.565, -0.52, 0.025], [0.58, -0.39, 0.035], [0.49, -0.39, 0.025], [0.48, -0.48]];
const LIP: Line = [[0.555, -0.42, 0.02], [0.56, -0.385, 0.018], [0.49, -0.385, 0.02], [0.48, -0.48]];
export const POTS: Line[] = [
  [[0, -1], [0.38, -1, 0.045], [0.51, -0.52, 0.015], ...RIM],
  [[0, -1], [0.34, -1, 0.05], [0.66, -0.84, 0.2], [0.64, -0.5, 0.14], [0.52, -0.42, 0.03], ...LIP],
  [[0, -0.88], [0.32, -0.88, 0.1], [0.58, -0.72, 0.18], ...LIP],
  [[0, -1], [0.24, -1, 0.02], [0.26, -0.95, 0.02], [0.24, -0.92, 0.03], [0.52, -0.78, 0.2], ...LIP],
  [[0, -1], [0.42, -1, 0.04], [0.52, -0.46, 0.04], ...LIP],
  [[0, -1], [0.42, -1, 0.08], [0.56, -0.8, 0.16], ...LIP],
  [[0, -1], [0.42, -1, 0.08], [0.56, -0.8, 0.16], ...LIP],
  [[0, -1], [0.47, -1, 0.05], [0.52, -0.46, 0.05], ...LIP],
  [[0, -1], [0.48, -1, 0.02], [0.54, -0.44, 0.02], [0.545, -0.39, 0.015], [0.49, -0.39, 0.015], [0.48, -0.48]],
  [[0, -1], [0.3, -1, 0.06], [0.5, -0.72, 0.2], [0.6, -0.42, 0.04], [0.585, -0.385, 0.02], [0.49, -0.4, 0.02], [0.48, -0.48]],
];
const lines = POTS.map(profile);
const bend = (shape: number, a: number, y: number) => {
  if (shape === 7) { const corner = Math.pow(Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5, -1 / 5); return 1 + (corner - 1) * 0.86 * (1 - T.MathUtils.smoothstep(y, -0.5, -0.42) * 0.25); }
  if (shape === 9) return 1 + 0.085 * Math.abs(Math.cos(a * 5)) * T.MathUtils.smoothstep(y, -1, -0.5);
  return 1;
};
export const girth = (shape: number, y: number, a = 0) => radiusAt(lines[shape], y, 0.5) * bend(shape, a, y);
const shade = (hex: string, k: number) => { const c = new T.Color(hex); return `#${(k > 0 ? c.lerp(new T.Color("#ffffff"), k) : c.lerp(new T.Color("#4a2745"), -k)).getHexString()}`; };

const shell = (shape: number) => once(`pot${shape}`, () => {
  const line = lines[shape], warped = shape === 7 || shape === 9, g = new T.LatheGeometry(line, warped ? 160 : 96);
  if (!warped) return g;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.hypot(x, z) < 0.485 && y > -0.6 ? 1 : bend(shape, Math.atan2(x, z), y); p.setX(i, x * k); p.setZ(i, z * k); }
  g.computeVertexNormals();
  return g;
});
const smile = (c: Clay, y: number, z: number, wide = 0.12, k = 1) => {
  for (const s of [-1, 1]) c.puff(INK, [s * wide, y, z - 0.012], [0.026 * k, 0.034 * k, 0.018], GLOSS, [0, s * 0.2, 0]).puff("#ffffff", [s * wide - 0.007, y + 0.012, z + 0.006], 0.008 * k, LIT).puff("#ff9aae", [s * wide * 1.7, y - 0.045, z - 0.036], [0.036 * k, 0.02 * k, 0.014], 0, [0, s * 0.4, 0]);
  return c.add(hoop(0.18, 16, Math.PI), INK, [0, y - 0.028, z], { scale: [0.028 * k, 0.024 * k, 0.03], turn: [0, 0, Math.PI] });
};

export function pot(shape: number, color: string, art: number, terracotta: boolean): Clay {
  const c = new Clay(), light = shade(color, 0.62), deep = shade(color, -0.24), ink = new T.Color(color).getHSL({ h: 0, s: 0, l: 0 }).l > 0.86 ? "#ff9db8" : light;
  if (shape === 4) {
    c.add(tube(1, 0.86, 72), deep, [0, -0.72, 0], { scale: [0.485, 0.54, 0.485] });
    for (let row = 0; row < 7; row++) { const y = -0.965 + row * 0.077, r = girth(4, y); for (let i = 0; i < 28; i++) { const a = ((i + (row % 2) / 2) / 28) * TAU; c.add(ball(10), (i + row) % 9 === 0 ? light : shade(color, (i % 3) * 0.08), [Math.sin(a) * r, y, Math.cos(a) * r], { scale: [0.066, 0.044, 0.03], turn: [0.1, a, 0], finish: SATIN }); } }
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; c.puff(i % 2 ? color : shade(color, 0.16), [Math.sin(a) * 0.527, -0.408, Math.cos(a) * 0.527], [0.055, 0.036, 0.036], SATIN, [0, a, 0.5]); }
    for (const s of [-1, 1]) c.add(hoop(0.2, 24, Math.PI), deep, [s * 0.52, -0.42, 0], { scale: [0.12, 0.15, 0.12], turn: [0, Math.PI / 2, 0] });
  } else if (shape === 8) {
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; c.add(block(1, 1, 1, 0.14), shade(color, (i % 3) * 0.09), [Math.sin(a) * 0.485, -0.7, Math.cos(a) * 0.485], { scale: [0.6, 0.172, 0.05], turn: [0, a, Math.PI / 2], finish: WOOD }); }
    for (const y of [-0.55, -0.86]) c.add(tube(1, 0.985, 72), "#b9a58c", [0, y, 0], { scale: [0.527, 0.045, 0.527], finish: METAL });
    c.add(spin("bucketIn", [[0.47, -0.5], [0.47, -0.4], [0.5, -0.392]], 60), deep);
    for (const s of [-1, 1]) c.add(hoop(0.09, 28), "#e2c48f", [s * 0.535, -0.5, 0], { scale: 0.075, turn: [0, Math.PI / 2, 0] });
  } else c.add(shell(shape), color, [0, 0, 0], { finish: terracotta ? 0 : SATIN });

  if (shape === 2) for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + Math.PI / 3; c.add(tube(0.62, 1, 18), "#d9a56f", [Math.sin(a) * 0.36, -0.915, Math.cos(a) * 0.36], { scale: [0.05, 0.19, 0.05], turn: [-Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22] }); }
  if (shape === 3) c.add(hoop(0.2, 30), color, [0.6, -0.62, 0], { scale: [0.14, 0.145, 0.15], finish: SATIN }).add(spin("saucer", [[0, -1], [0.5, -0.998], [0.7, -0.965], [0.71, -0.95], [0.5, -0.975], [0, -0.975]], 64), shade(color, 0.3), [0, 0, 0], { finish: SATIN });
  if (shape === 5) {
    for (const s of [-1, 1]) { c.add(cone(24), color, [s * 0.34, -0.29, 0.4], { scale: [0.15, 0.25, 0.09], turn: [0.05, s * 0.5, -s * 0.2], finish: SATIN }).add(cone(24), "#ffc4cd", [s * 0.35, -0.305, 0.44], { scale: [0.09, 0.165, 0.066], turn: [0.05, s * 0.5, -s * 0.2] }); for (const u of [0, 1]) c.add(wire(`potWhisk${s}${u}`, [[s * 0.25, -0.735 - u * 0.045, 0.505], [s * 0.42, -0.72 - u * 0.075, 0.44]], 0.0055, 6), light); }
    smile(c, -0.69, girth(5, -0.69), 0.13, 1.2).puff("#ff8fa3", [0, -0.7, girth(5, -0.7) + 0.004], [0.02, 0.014, 0.012], GLOSS);
    c.add(wire("potTail", [[0.42, -0.9, -0.3], [0.68, -0.88, -0.24], [0.78, -0.7, -0.16], [0.72, -0.56, -0.12]], 0.045, 22), color, [0, 0, 0], { finish: SATIN }).puff(light, [0.72, -0.555, -0.12], 0.05);
  }
  if (shape === 6) {
    for (const s of [-1, 1]) c.puff(color, [s * 0.4, -0.37, 0.26], [0.135, 0.135, 0.08], SATIN, [0, s * 0.5, 0]).puff("#ffd9c4", [s * 0.418, -0.372, 0.312], [0.08, 0.08, 0.045], 0, [0, s * 0.5, 0]).puff(color, [s * 0.3, -0.945, 0.44], [0.12, 0.075, 0.13], SATIN).puff("#ffd9c4", [s * 0.31, -0.945, 0.557], [0.058, 0.046, 0.02]);
    const z = girth(6, -0.72);
    smile(c, -0.66, girth(6, -0.66), 0.145, 1.2).puff("#ffeada", [0, -0.735, z - 0.012], [0.095, 0.068, 0.045]).puff(INK, [0, -0.705, z + 0.026], [0.03, 0.02, 0.014], GLOSS);
  }

  const dot = (hue: string, scale: P, n = 14) => new Clay().add(ball(n), hue, [0, 0, 0], { scale, finish: SATIN });
  // raised patterns, clear of a face that is already there
  const plain = shape !== 5 && shape !== 6, wall = shape === 0 ? -0.74 : -0.7;
  const put = (one: Clay, a: number, y: number, r: number, tilt = 0) => { const at = girth(shape, y, a) + (shape === 4 ? 0.028 : 0.006), lean = -Math.atan2(girth(shape, y + 0.04, a) - girth(shape, y - 0.04, a), 0.08); c.take(one, [Math.sin(a) * at, y, Math.cos(a) * at], r, [-lean, a, tilt]); };
  const row = (n: number, make: (i: number) => Clay, r: number, y = wall, wave = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (plain || Math.cos(a) < 0.55) put(make(i), a, y + wave * (i % 2 ? 1 : -1), r, i % 2 ? 0.12 : -0.12); } };
  if (art === 1) for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) { const a = ((i + k / 2) / 14) * TAU; if (plain || Math.cos(a) < 0.55) put(dot(ink, [1, 1, 0.42]), a, wall - 0.13 + k * 0.12, 0.028); }
  if (art === 2) for (let k = 0; k < 3; k++) { const y = wall - 0.12 + k * 0.11; for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU; if (plain || Math.cos(a) < 0.5) put(dot(ink, [1.35, 0.8, 0.5], 8), a, y, 0.022); } }
  if (art === 3) row(11, (i) => new Clay().add(heart(0.3), ["#ff6f91", "#ffc1d0", "#ffffff"][i % 3], [0, 0, 0], { finish: GLOSS }), 0.07, wall, 0.035);
  if (art === 4) row(12, (i) => new Clay().add(star(0.3), i % 2 ? "#ffd257" : "#fff3c4", [0, 0, 0], { finish: GLOSS }), 0.072, wall, 0.045);
  if (art === 5) { if (plain) smile(c, wall + 0.01, girth(shape, wall) + (shape === 4 ? 0.03 : 0.004), 0.125, 1.25); }
  if (art === 6) row(10, (i) => daisy(0.088, ["#ffffff", "#ffc1d0", "#ffe08f"][i % 3], i % 3 === 2 ? "#ffffff" : "#ffc94a", 8), 1, wall, 0.045);
  if (art === 7) for (const a of [0, TAU / 3, -TAU / 3]) if (plain || a) { const bow = new Clay(); ["#ff7f8f", "#ffb562", "#ffe16b", "#8fdc9a", "#7fbdf5"].forEach((hue, k) => bow.add(hoop(0.13, 26, Math.PI), hue, [0, 0, 0], { scale: [1 - k * 0.15, 1 - k * 0.15, 0.6], finish: SATIN })); for (const s of [-1, 1]) bow.puff("#ffffff", [s * 0.8, -0.02, 0.14], [0.36, 0.26, 0.2]).puff("#ffffff", [s * 0.52, -0.06, 0.16], [0.24, 0.2, 0.18]); put(bow, a, wall - 0.07, 0.17); }
  if (art === 8) { const y = shape === 0 ? -0.545 : -0.5; for (let i = 0; i < 80; i++) { const a = (i / 80) * TAU; if (plain || Math.cos(a) < 0.75) put(dot("#ff8fb0", [1.2, 1.1, 0.35], 8), a, y, 0.03); } if (plain) { const knot = new Clay(); for (const s of [-1, 1]) knot.puff("#ff7fa3", [s * 0.62, 0.1, 0.1], [0.62, 0.42, 0.24], SATIN, [0, 0, s * 0.35]).puff("#ff7fa3", [s * 0.3, -0.7, 0.05], [0.19, 0.66, 0.1], SATIN, [0, 0, s * 0.32]); put(knot.puff("#f0648c", [0, 0.05, 0.16], [0.24, 0.26, 0.24], SATIN), 0, y, 0.15); } }
  if (art === 9) for (let k = 0; k < 2; k++) for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU; if (plain || Math.cos(a) < 0.55) put(dot(k ? "#ffffff" : ink, [1.25, 1, 0.5], 8), a, wall - 0.05 + k * 0.1 + Math.sin(a * 9) * 0.035, 0.022); }
  return c;
}

/** The soil disc and what is scattered on it. */
export function bed(kind: number): Clay {
  const c = new Clay(), rnd = seeded(kind * 13 + 5), at = (r: number): [number, number] => { const a = rnd() * TAU; return [Math.sin(a) * r, Math.cos(a) * r]; };
  const top = ["#76523d", "#7dbb62", "#cfc6bd", "#f6faff", "#76523d", "#76523d"][kind];
  c.add(spin("soil", [[0.492, -0.02], [0.49, 0], [0.36, 0.014], [0, 0.024]], 60), top, [0, -0.448, 0], { finish: CORK });
  if (kind === 0) for (let i = 0; i < 26; i++) { const [x, z] = at(0.18 + rnd() * 0.27); c.puff(["#be906d", "#886248", "#563727", "#dfbe98"][i % 4], [x, -0.432, z], [0.02 + rnd() * 0.016, 0.014, 0.02], 0, [0, i, 0]); }
  if (kind === 1) for (let i = 0; i < 54; i++) { const [x, z] = at(0.12 + rnd() * 0.33), r = 0.03 + rnd() * 0.035; c.puff(["#8fcf6f", "#79bd5f", "#a6dc84"][i % 3], [x, -0.438, z], [r, r * 0.7, r]); if (i % 9 === 0) c.take(daisy(0.032, "#ffffff", "#ffc94a", 6), [x, -0.4, z], 1, [-1.1, 0, 0]); }
  if (kind === 2) for (let i = 0; i < 90; i++) { const [x, z] = at(Math.sqrt(rnd()) * 0.45); c.puff(["#ffffff", "#ece5df", "#d8cfca", "#f7efe6"][i % 4], [x, -0.426, z], [0.026 + rnd() * 0.02, 0.018, 0.024], SATIN, [0, i, 0]); }
  if (kind === 3) for (let i = 0; i < 22; i++) { const [x, z] = at(0.15 + rnd() * 0.28), r = 0.05 + rnd() * 0.05; c.puff(i % 4 ? "#ffffff" : "#e6f0fb", [x, -0.44, z], [r, r * 0.45, r]); }
  if (kind === 4) for (let i = 0; i < 70; i++) { const [x, z] = at(Math.sqrt(rnd()) * 0.45); c.puff(["#ff9dbb", "#ffc6d6", "#fff3f5", "#ff84a8"][i % 4], [x, -0.424 + rnd() * 0.012, z], [0.042, 0.008, 0.028], SATIN, [rnd() * 0.5 - 0.25, i, rnd() * 0.5 - 0.25]); }
  if (kind === 5) for (let i = 0; i < 74; i++) { const [x, z] = at(Math.sqrt(rnd()) * 0.44); c.puff(["#ff9fbd", "#8fd4ff", "#ffe08f", "#b8e6c0", "#c9b2f5"][i % 5], [x, -0.42, z], 0.026 + rnd() * 0.013, GLOSS); }
  return c;
}

/* ------------------------------------------------------------------ one thing a day, four themes */

/** 1: on the ground beside the pot. */
export function besidePot(set: number): Clay {
  const c = new Clay();
  if (set === 1) {
    for (const [x, h, r, hue] of [[0, 0.3, 0.03, "#ff8f8f"], [-0.07, 0.2, 0.025, "#ffa98f"], [0.08, 0.23, 0.026, "#ff7f9f"], [-0.02, 0.24, 0.024, "#ffa98f"]] as [number, number, number, string][]) c.add(wire(`coral${x}`, [[x * 0.3, 0, 0], [x * 0.8, h * 0.5, 0.02], [x * 1.9, h, 0]], r, 12), hue).puff(hue, [x * 1.9, h, 0], r * 1.25).add(wire(`coralArm${x}`, [[x * 0.9, h * 0.55, 0.01], [x * 0.9 + 0.06, h * 0.75, 0.03]], r * 0.7, 6), hue).puff(hue, [x * 0.9 + 0.06, h * 0.75, 0.03], r * 0.9);
    c.puff("#f5d9a6", [0, 0, 0.03], [0.2, 0.035, 0.14], CORK).puff("#ffe6d3", [0.13, 0.05, 0.11], [0.062, 0.04, 0.05], SATIN).puff("#fffaf4", [-0.1, 0.045, 0.12], 0.027, GLOSS);
    return c.add(star(0.26), "#ffb347", [-0.14, 0.06, 0.05], { scale: 0.07, turn: [-0.9, 0.3, 0.3] });
  }
  if (set === 2) return c.add(tube(0.55, 1, 24), "#8f86c9", [0, 0.03, 0], { scale: [0.085, 0.06, 0.085], finish: METAL }).add(tube(1, 1, 8), "#c9c2f0", [0, 0.09, 0], { scale: [0.014, 0.08, 0.014], finish: METAL }).puff("#ff9f7a", [0, 0.24, 0], 0.13, SATIN).puff("#ffc08f", [0, 0.275, 0.008], [0.122, 0.028, 0.124], SATIN).puff("#f07f6b", [0, 0.2, 0.006], [0.121, 0.02, 0.122], SATIN).add(once("ring", () => new T.TorusGeometry(1, 0.16, 3, 60)), "#ffe3a8", [0, 0.24, 0], { scale: [0.205, 0.205, 0.05], turn: [1.25, 0.3, 0], finish: SATIN }).puff("#d8d4ea", [0.16, 0.04, 0.12], 0.04).puff("#d8d4ea", [-0.15, 0.03, 0.1], 0.028);
  if (set === 3) {
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; c.add(tube(1, 0.8, 8), i % 2 ? "#ff9db8" : "#fff1e4", [Math.sin(a) * 0.105, 0.07, Math.cos(a) * 0.105], { scale: [0.022, 0.14, 0.022] }); }
    c.puff("#fff3f6", [0, 0.15, 0], [0.145, 0.06, 0.145], SATIN).puff("#ffdce7", [0, 0.2, 0], [0.105, 0.052, 0.105], SATIN).puff("#fff3f6", [0, 0.245, 0], [0.064, 0.044, 0.064], SATIN).puff("#ee4059", [0, 0.3, 0], 0.036, GLOSS).add(wire("sweetStalk", [[0, 0.32, 0], [0.01, 0.36, 0], [0.04, 0.38, 0]], 0.005, 8), "#6a9a4d");
    for (let i = 0; i < 16; i++) { const a = i * 2.4, k = i % 2; c.puff(["#ffd257", "#8fd4ff", "#a6e3b4", "#c49bf2"][i % 4], [Math.sin(a) * (k ? 0.092 : 0.13), k ? 0.23 : 0.18, Math.cos(a) * (k ? 0.092 : 0.13)], [0.013, 0.005, 0.005], GLOSS, [0, a * 3, 0.4]); }
    return c;
  }
  return c.take(mushroom("#ee5a5a", 0.25)).take(mushroom("#ee5a5a", 0.17), [0.2, 0, 0.03], 1, [0, 1, 0]).take(mushroom("#ff7d6b", 0.13), [-0.14, 0, -0.1], 1, [0, 2, 0]);
}
/** 2: flies round the plant, nose along +Z. `wing` is the right one and flaps around its own foot. */
export function flyer(set: number): { body: Clay; wing: Clay | null } {
  const c = new Clay();
  if (set === 1) { c.puff("#ff9a5c", [0, 0, 0], [0.045, 0.062, 0.095], SATIN); for (const z of [0.035, -0.03]) c.puff("#fff6ea", [0, 0, z], [0.0465, 0.06, 0.012], SATIN); c.puff("#ff7f4a", [0, 0.07, -0.01], [0.009, 0.026, 0.04]).puff("#ff7f4a", [0, 0.032, -0.115], [0.01, 0.036, 0.024], 0, [0.5, 0, 0]).puff("#ff7f4a", [0, -0.032, -0.115], [0.01, 0.036, 0.024], 0, [-0.5, 0, 0]); for (const s of [-1, 1]) c.puff("#ffffff", [s * 0.034, 0.018, 0.062], 0.015, GLOSS).puff(INK, [s * 0.043, 0.018, 0.068], 0.0085, GLOSS); return { body: c, wing: new Clay().puff("#ff8f52", [0.04, 0, 0], [0.036, 0.008, 0.022], 0, [0, 0.4, 0]) }; }
  if (set === 2) { c.add(spin("rocket", [[0, 0], [0.62, 0], [0.92, 0.22], [1, 0.45], [0.8, 0.75], [0.4, 0.95], [0, 1.02]], 30), "#fdf7ff", [0, 0, -0.1], { scale: [0.05, 0.23, 0.05], turn: FLAT, finish: GLOSS }).add(spin("nose", [[0.8, 0.75], [0.4, 0.95], [0, 1.03]], 30), "#ff7f91", [0, 0, -0.1], { scale: [0.052, 0.232, 0.052], turn: FLAT, finish: GLOSS }).puff("#8fd4ff", [0, 0.047, 0.03], [0.02, 0.012, 0.02], GLOSS); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; c.puff("#ff7f91", [Math.sin(a) * 0.05, Math.cos(a) * 0.05, -0.08], [0.012, 0.036, 0.036], SATIN, [0, 0, -a]); } return { body: c.add(spin("flameSide", [[0, 1], [0.55, 0.7], [0.62, 0.35], [0, 0]].reverse() as [number, number][], 16), "#ffc24d", [0, 0, -0.2], { scale: [0.034, 0.1, 0.034], turn: FLAT, finish: LIT }), wing: null }; }
  if (set === 3) { c.puff("#ff9fc0", [0, 0, 0], [0.058, 0.055, 0.058], GLOSS); for (let i = 0; i < 2; i++) c.add(hoop(0.13, 24), "#fff4f7", [0, 0, 0], { scale: 0.053, turn: [0, i * 1.3, 0.4], finish: GLOSS }); for (const s of [-1, 1]) c.add(cone(12), "#ffd7e4", [0, 0, s * 0.082], { scale: [0.036, 0.05, 0.026], turn: [-s * Math.PI / 2, 0, 0] }); return { body: c, wing: new Clay().puff("#ffffff", [0.085, 0.01, 0.01], [0.062, 0.01, 0.034], SATIN, [0, 0.25, 0.1]).puff("#ffffff", [0.066, 0, -0.03], [0.044, 0.009, 0.026], SATIN, [0, 0.6, 0]) }; }
  c.puff("#5a3b52", [0, 0, 0], [0.013, 0.013, 0.062]).puff("#5a3b52", [0, 0.004, 0.062], 0.017); for (const s of [-1, 1]) c.add(wire(`feel${s}`, [[0, 0.01, 0.07], [s * 0.02, 0.03, 0.1], [s * 0.035, 0.032, 0.115]], 0.003, 6), "#5a3b52");
  return { body: c, wing: new Clay().puff("#ff9fd0", [0.068, 0, 0.026], [0.066, 0.006, 0.046], LIT, [0, 0.45, 0]).puff("#b19cff", [0.05, 0, -0.036], [0.046, 0.006, 0.034], LIT, [0, -0.5, 0]).puff("#fff0f8", [0.085, 0.001, 0.034], [0.026, 0.0065, 0.018], LIT, [0, 0.45, 0]) };
}
/** 3: a ring of small lights around the pot. */
export const LIGHTS = [["#ffd24a", "#ff7fb0", "#6fd0ff", "#9fe070"], ["#ffffff", "#ffd9e8", "#bff0ea", "#fff0cf"], ["#ffe27a", "#c9b2ff", "#8fe0ff", "#ffe27a"], ["#ff8fb0", "#ffd257", "#8fd4ff", "#b6e88a"]];
export function ringLights(set: number): { clay: Clay; glow: { at: P; color: string }[] } {
  const clay = new Clay(), glow: { at: P; color: string }[] = [];
  const on = (a: number): P => [Math.cos(a) * 0.92, -0.93 + Math.sin(a * 3) * 0.02, Math.sin(a) * 0.62];
  if (set === 0) clay.add(wire("ringWire", Array.from({ length: 48 }, (_, i) => { const [x, y, z] = on((i / 48) * TAU); return [x, y - 0.028, z] as P; }), 0.005, 120, true), "#6c8a63");
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU, at = on(a), color = LIGHTS[set][i % 4];
    if (set === 2) clay.add(star(0.34), color, at, { scale: 0.048, turn: [-0.3, -a + Math.PI / 2, i], finish: LIT });
    else if (set === 3) clay.puff(color, at, [0.042, 0.028, 0.028], LIT, [0, i * 1.3, 0.2]);
    else clay.puff(color, at, set ? 0.034 : [0.026, 0.034, 0.026], LIT);
    glow.push({ at, color });
  }
  return { clay, glow };
}
/** 4: somebody on the rim, feet at y = 0. */
export function onRim(set: number): Clay {
  const c = new Clay();
  if (set === 1) { c.puff("#ff7f6b", [0, 0.075, 0], [0.105, 0.066, 0.075], SATIN); for (const s of [-1, 1]) { c.add(tube(1, 1, 8), "#ff7f6b", [s * 0.036, 0.15, 0.03], { scale: [0.008, 0.045, 0.008] }).puff("#ffffff", [s * 0.036, 0.18, 0.03], 0.021, GLOSS).puff(INK, [s * 0.036, 0.182, 0.047], 0.011, GLOSS).puff("#ff9f8a", [s * 0.07, 0.055, 0.055], [0.018, 0.01, 0.01]).add(wire(`claw${s}`, [[s * 0.09, 0.08, 0.02], [s * 0.15, 0.1, 0.05], [s * 0.15, 0.15, 0.06]], 0.013, 8), "#ff7f6b").puff("#ff6a58", [s * 0.158, 0.178, 0.062], [0.026, 0.036, 0.02], SATIN, [0, 0, -s * 0.5]).puff("#ff6a58", [s * 0.128, 0.178, 0.062], [0.014, 0.03, 0.014], SATIN, [0, 0, s * 0.35]); for (let i = 0; i < 3; i++) c.add(wire(`leg${s}${i}`, [[s * 0.08, 0.055, 0.02 - i * 0.03], [s * 0.13, 0.06, 0.03 - i * 0.04], [s * 0.145, 0.005, 0.035 - i * 0.045]], 0.009, 7), "#e8604f"); } return c.add(hoop(0.2, 14, Math.PI), INK, [0, 0.075, 0.073], { scale: 0.017, turn: [0, 0, Math.PI] }); }
  if (set === 2) { c.puff("#9fe3a6", [0, 0.07, 0], [0.066, 0.075, 0.06], SATIN).puff("#9fe3a6", [0, 0.19, 0.005], [0.102, 0.088, 0.088], SATIN); for (const s of [-1, 1]) c.puff("#2f2a4f", [s * 0.044, 0.195, 0.077], [0.024, 0.032, 0.016], GLOSS, [0, s * 0.3, s * 0.3]).puff("#ffffff", [s * 0.044 - 0.007, 0.207, 0.093], 0.007, LIT).add(wire(`ant${s}`, [[s * 0.03, 0.265, 0], [s * 0.045, 0.31, 0], [s * 0.066, 0.335, 0]], 0.006, 8), "#7fcf8a").puff("#ffe27a", [s * 0.068, 0.342, 0], 0.017, LIT).puff("#9fe3a6", [s * 0.07, 0.085, 0.03], [0.02, 0.042, 0.02], SATIN, [0, 0, s * 0.7]).puff("#8fd49a", [s * 0.035, 0.012, 0.03], [0.028, 0.016, 0.036]); return c.add(hoop(0.2, 14, Math.PI), "#2f2a4f", [0, 0.155, 0.083], { scale: 0.015, turn: [0, 0, Math.PI] }); }
  if (set === 3) return c.take(friend(1, "#ff8fb0"), [0, 0, 0], 0.4);
  return c.take(bird(), [0, 0, 0], 0.88);
}
/** 5: a sign stuck in the soil, its foot at y = -0.02. */
export function sign(set: number): Clay {
  const c = new Clay(), post = (h: number, hue = "#b98a5e") => c.add(tube(1, 1, 12), hue, [0, h / 2 - 0.02, 0], { scale: [0.016, h, 0.016] });
  if (set === 2) { post(0.46, "#d9d5ea"); return c.add(once("flag", () => { const g = new T.BoxGeometry(1, 1, 0.05, 14, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin((p.getX(i) + 0.5) * 6) * 0.09); g.computeVertexNormals(); return g; }), "#8f7fe0", [0.135, 0.36, 0], { scale: [0.25, 0.16, 0.25], finish: SATIN }).add(star(0.3), "#ffe27a", [0.13, 0.36, 0.034], { scale: 0.05, finish: GLOSS }).puff("#ffe27a", [0, 0.45, 0], 0.024, METAL); }
  if (set === 3) { post(0.38, "#fffaf2"); return c.puff("#ff8fb0", [0, 0.42, 0], [0.13, 0.13, 0.036], GLOSS).add(once("swirl", () => new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 44 }, (_, i) => { const a = i * 0.36, r = 0.1 + i * 0.019; return new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.3 * Math.sqrt(Math.max(0, 1 - r * r))); })), 110, 0.05, 6)), "#fff4f7", [0, 0.42, 0.002], { scale: [0.126, 0.126, 0.115], finish: GLOSS }).puff("#8fd4ff", [0, 0.275, 0.02], [0.05, 0.02, 0.014], SATIN, [0, 0, 0.35]).puff("#8fd4ff", [0, 0.275, 0.02], [0.05, 0.02, 0.014], SATIN, [0, 0, -0.35]); }
  post(0.3);
  c.add(block(1, 1, 1, 0.14), "#e9c796", [0, 0.34, 0], { scale: [0.27, 0.18, 0.035], finish: WOOD });
  if (set === 1) { c.puff("#6fc4ee", [0, 0.31, 0.02], [0.11, 0.032, 0.012], SATIN); for (const [x, s] of [[-0.07, 1], [0, 1.25], [0.07, 1]]) c.add(hoop(0.26, 18, Math.PI * 1.2), "#ffffff", [x, 0.335, 0.022], { scale: 0.03 * s, turn: [0, 0, -0.3] }); return c; }
  return c.add(heart(), "#e94c6a", [0, 0.342, 0.024], { scale: 0.058, finish: GLOSS });
}
/** 6: what floats around at the end. */
export const MOTES = ["#d4f550", "#8fe0ff", "#d9c6ff", "#ffb3cf"];

/** What drifts down once the plant has bloomed, by species. */
export function falling(kind: number, color: string): T.BufferGeometry {
  return once(`fall${kind}`, () => {
    const c = new Clay();
    if (kind === 13) c.add(heart(0.35), color, [0, 0, 0], { scale: 0.045, finish: GLOSS });
    else if (kind === 7) c.puff("#f0733c", [0, 0, 0], [0.058, 0.007, 0.022], LIT).puff("#f0733c", [0, 0, 0], [0.022, 0.007, 0.056], LIT).puff("#f8a23f", [0, 0, 0], [0.045, 0.006, 0.02], LIT, [0, 0.8, 0]).puff("#f8a23f", [0, 0, 0], [0.045, 0.006, 0.02], LIT, [0, -0.8, 0]);
    else if (kind === 2 || kind === 6) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; c.puff(kind === 2 ? "#fff6e8" : "#ffe3ea", [Math.sin(a) * 0.026, 0, Math.cos(a) * 0.026], [0.022, 0.006, 0.026], SATIN, [0, a, 0]); }
    else if (kind === 9) c.add(star(0.3), "#ffd257", [0, 0, 0], { scale: 0.042, finish: GLOSS });
    else if (kind === 10) c.puff("#ff9fbd", [0, 0, 0], [0.05, 0.007, 0.034], LIT);
    else c.add(ball(14), color, [0, 0, 0], { scale: [0.054, 0.007, 0.036], finish: LIT });
    return c.build();
  });
}
/** The seed's little hill and its first two leaves, both standing on y = 0. */
export const mound = () => new Clay().puff("#8a644a", [0, 0.015, 0], [0.2, 0.085, 0.2], CORK).puff("#a57c5c", [0.1, 0.06, 0.1], [0.025, 0.016, 0.02]).puff("#a57c5c", [-0.09, 0.07, 0.07], [0.02, 0.014, 0.018]);
export function sprout(): Clay {
  const c = new Clay().add(wire("shoot", [[0, 0, 0], [0.012, 0.05, 0], [0, 0.1, 0]], 0.012, 10), "#8bcf7c", [0, 0, 0], { finish: SATIN });
  for (const s of [-1, 1]) c.puff(s > 0 ? "#9bdc88" : "#84cc78", [s * 0.045, 0.122, 0.01], [0.05, 0.011, 0.028], SATIN, [0.25, 0, s * 0.5]);
  return c;
}
/** The watering can, its spout to the left; it hangs around its own middle. */
export function can(): Clay {
  const c = new Clay().add(spin("canBody", [[0, -0.16], [0.17, -0.16], [0.185, -0.145], [0.165, 0.09], [0.15, 0.1], [0.135, 0.085], [0, 0.07]], 40), "#8fd0e8", [0, 0, 0], { finish: SATIN });
  c.add(wire("canSpout", [[-0.14, -0.1, 0], [-0.25, -0.03, 0], [-0.35, 0.09, 0]], 0.026, 16), "#8fd0e8", [0, 0, 0], { finish: SATIN }).add(tube(1, 0.55, 24), "#ffd98a", [-0.368, 0.112, 0], { scale: [0.056, 0.036, 0.056], turn: [0, 0, 0.72], finish: METAL });
  c.add(wire("canGrip", [[0.15, 0.06, 0], [0.27, 0.07, 0], [0.28, -0.05, 0], [0.17, -0.12, 0]], 0.017, 20), "#ffd98a", [0, 0, 0], { finish: METAL }).add(hoop(0.12, 28, Math.PI), "#ffd98a", [0, 0.09, 0], { scale: [0.13, 0.13, 0.13], finish: METAL });
  return c.add(heart(), "#ff8fb0", [0, -0.03, 0.166], { scale: 0.055, finish: GLOSS });
}
