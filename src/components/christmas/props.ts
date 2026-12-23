// Presents, vehicles, houses and other things to stand in the snow. Units: the globe's radius is 1. Everything stands on y = 0.
import { ConeGeometry, Shape, ExtrudeGeometry } from "three";
import { Clay, GLOSS, LIT, METAL, block, cushion, hoop, once, spin, tube, wire } from "../three/clay";
import { heartPoints, starPoints } from "../three/shapes";

type P = [number, number, number];
const TAU = Math.PI * 2, SNOW = "#f6fbff", GOLD = "#ffcc63", GLOWING = "#ffd884";
const cone = (n = 24) => once(`cone${n}`, () => new ConeGeometry(1, 1, n));
const FLAT: P = [Math.PI / 2, 0, 0];

export function present(color: string, ribbon = "#fff0ba", w = 0.26, h = 0.2): Clay {
  const c = new Clay(), d = w * 0.85;
  c.add(block(1, 1, 1, 0.07), color, [0, h / 2, 0], { scale: [w, h, d] }).add(block(1, 1, 1, 0.07), color, [0, h * 0.88, 0], { scale: [w * 1.09, h * 0.3, d * 1.09], finish: GLOSS });
  c.add(block(1, 1, 1, 0.07), ribbon, [0, h * 0.52, 0], { scale: [w * 0.17, h * 1.05, d * 1.12], finish: GLOSS }).add(block(1, 1, 1, 0.07), ribbon, [0, h * 0.52, 0], { scale: [w * 1.115, h * 1.05, w * 0.17], finish: GLOSS });
  for (const s of [-1, 1]) c.puff(ribbon, [s * w * 0.17, h * 1.16, 0], [w * 0.19, w * 0.11, w * 0.1], GLOSS, [0, 0, s * 0.45]);
  return c.puff(ribbon, [0, h * 1.1, 0], w * 0.08, GLOSS);
}
export function cane(red = "#ef4056", h = 0.34): Clay {
  const c = new Clay(), r = h * 0.17, path: P[] = [[0, 0, 0], [0, h * 0.4, 0], [0, h * 0.75, 0]];
  for (let i = 1; i <= 6; i++) path.push([r - Math.cos((i / 6) * Math.PI) * r, h * 0.8 + Math.sin((i / 6) * Math.PI) * r, 0]);
  const g = once(`cane${h}`, () => {
    const t = wire(`caneTube${h}`, path, h * 0.062, 44).clone(), uv = t.attributes.uv, col = new Float32Array(uv.count * 3);
    for (let i = 0; i < uv.count; i++) col.fill(1, i * 3, i * 3 + 3);
    t.setAttribute("color", t.attributes.position.clone());
    (t.attributes.color.array as Float32Array).set(col);
    return t;
  });
  c.add(g, "#fffaf4", [0, 0, 0], { finish: GLOSS });
  for (let i = 0; i < 6; i++) c.add(hoop(0.34, 14), red, [0, h * (0.08 + i * 0.125), 0], { turn: [Math.PI / 2, 0.42, 0], scale: h * 0.052, finish: GLOSS });
  for (const a of [0.7, 1.57, 2.45]) c.add(hoop(0.34, 14), red, [r - Math.cos(a) * r, h * 0.8 + Math.sin(a) * r, 0], { turn: [Math.PI / 2, a - Math.PI / 2 + 1.2, 0], scale: h * 0.052, finish: GLOSS });
  return c;
}
/** Two wheels' worth of axle on both sides. */
const wheels = (c: Clay, xs: number[], r: number, z: number, color = "#ffcc63") => xs.forEach((x) => [-1, 1].forEach((s) => c.add(tube(1, 1, 20), color, [x, r, s * z], { turn: FLAT, scale: [r, 0.03, r], finish: GLOSS }).puff("#fff5dc", [x, r, s * (z + 0.017)], r * 0.36)));
export function train(accent: string): Clay {
  const c = new Clay();
  c.add(tube(1, 1, 24), accent, [-0.12, 0.14, 0], { turn: [0, 0, Math.PI / 2], scale: [0.075, 0.2, 0.075], finish: GLOSS }).add(block(1, 1, 1), "#36719e", [0.03, 0.17, 0], { scale: [0.13, 0.2, 0.17], finish: GLOSS }).add(block(1, 1, 1), accent, [0.03, 0.285, 0], { scale: [0.17, 0.035, 0.2], finish: GLOSS });
  c.puff(GOLD, [-0.225, 0.14, 0], [0.02, 0.076, 0.076], METAL).add(tube(0.6, 1, 16), "#4a3340", [-0.16, 0.235, 0], { scale: [0.036, 0.075, 0.036] }).puff(GOLD, [-0.08, 0.215, 0], 0.028, METAL).add(block(1, 1, 1), GLOWING, [0.03, 0.2, 0], { scale: [0.08, 0.075, 0.175], finish: LIT });
  wheels(c, [-0.18, -0.09, 0.03], 0.043, 0.085);
  c.add(block(1, 1, 1), "#ffb84f", [0.24, 0.12, 0], { scale: [0.19, 0.11, 0.17], finish: GLOSS });
  wheels(c, [0.18, 0.3], 0.043, 0.085, "#ef6478");
  c.take(present("#6fcfa8", "#fff0ba", 0.09, 0.08), [0.2, 0.16, 0.02]).take(present("#f58fb0", "#ffffff", 0.08, 0.1), [0.285, 0.16, -0.02]);
  for (const [i, x] of [-0.15, -0.115, -0.05].entries()) c.puff("#ffffff", [x, 0.32 + i * 0.065, 0], 0.03 + i * 0.011);
  return c;
}
export function sled(accent: string): Clay {
  const c = new Clay();
  for (const s of [-1, 1]) c.add(wire("runner", [[-0.24, 0.13, 0], [-0.25, 0.05, 0], [-0.17, 0.014, 0], [0.05, 0.012, 0], [0.24, 0.012, 0]], 0.012), GOLD, [0, 0, s * 0.09], { finish: METAL }).add(tube(1, 1, 8), GOLD, [-0.08, 0.05, s * 0.09], { scale: [0.009, 0.08, 0.009], finish: METAL }).add(tube(1, 1, 8), GOLD, [0.12, 0.05, s * 0.09], { scale: [0.009, 0.08, 0.009], finish: METAL });
  c.add(block(1, 1, 1), accent, [0.02, 0.11, 0], { scale: [0.38, 0.045, 0.24], finish: GLOSS }).puff(accent, [0.19, 0.19, 0], [0.04, 0.11, 0.12], GLOSS).puff("#b98255", [0.06, 0.2, 0], [0.115, 0.11, 0.1]).puff("#b98255", [0.06, 0.31, 0], [0.05, 0.03, 0.045]).add(hoop(0.3, 16), "#ef4056", [0.06, 0.288, 0], { turn: FLAT, scale: 0.042 });
  return c.take(present("#6fa7e8", "#ffffff", 0.12, 0.11), [-0.1, 0.13, 0.01]);
}
export function campfire(): Clay {
  const c = new Clay();
  for (let i = 0; i < 9; i++) c.puff(i % 2 ? "#a9b1c8" : "#8f98b3", [Math.sin((i / 9) * TAU) * 0.135, 0.025, Math.cos((i / 9) * TAU) * 0.135], [0.044, 0.036, 0.04]);
  for (let i = 0; i < 3; i++) c.add(tube(1, 1, 10), "#8a5a3c", [0, 0.055, 0], { turn: [Math.PI / 2 - 0.25, 0, i * 1.05 + 0.4], scale: [0.026, 0.22, 0.026] });
  const flame = spin("flame", [[0, 0], [0.5, 0.12], [0.62, 0.32], [0.42, 0.62], [0.14, 0.86], [0, 1]], 18);
  c.add(flame, "#ff7a2e", [0, 0.05, 0], { scale: [0.13, 0.25, 0.13], finish: LIT }).add(flame, "#ffc53d", [0.012, 0.05, 0.04], { scale: [0.088, 0.17, 0.088], finish: LIT }).add(flame, "#fff3b8", [0, 0.05, 0.075], { scale: [0.045, 0.095, 0.045], finish: LIT });
  c.add(tube(1, 1, 8), "#a9764c", [0.2, 0.13, 0.03], { turn: [0, 0, 0.95], scale: [0.008, 0.26, 0.008] });
  return c.add(block(1, 1, 1, 0.3), "#fffaf2", [0.105, 0.2, 0.03], { scale: 0.058, turn: [0, 0, 0.95] });
}
export function lamp(): Clay {
  const c = new Clay(), iron = "#39455f";
  c.add(tube(0.7, 1, 16), iron, [0, 0.03, 0], { scale: [0.052, 0.06, 0.052], finish: GLOSS }).add(tube(1, 1, 10), iron, [0, 0.27, 0], { scale: [0.014, 0.46, 0.014], finish: GLOSS }).add(tube(1, 0.6, 4), GLOWING, [0, 0.56, 0], { scale: [0.062, 0.11, 0.062], turn: [0, Math.PI / 4, 0], finish: LIT }).add(cone(4), iron, [0, 0.65, 0], { scale: [0.085, 0.07, 0.085], turn: [0, Math.PI / 4, 0], finish: GLOSS });
  c.puff(SNOW, [0, 0.675, 0], [0.05, 0.026, 0.05]).puff(iron, [0, 0.5, 0], [0.036, 0.016, 0.036]);
  for (const s of [-1, 1]) c.puff("#ef4056", [s * 0.034, 0.42, 0.018], [0.036, 0.022, 0.016], GLOSS, [0, 0, s * 0.35]);
  return c.puff("#ef4056", [0, 0.42, 0.022], 0.014, GLOSS);
}
export function balloons(accent: string): Clay {
  const c = new Clay(), hues = [accent, "#ffd35e", "#8fd4ff", "#ffa9c6"];
  ([[-0.1, 0.5, 0], [0.1, 0.54, -0.03], [0, 0.63, 0.03], [0.02, 0.44, 0.07]] as P[]).forEach((at, i) => {
    c.puff(hues[i], at, [0.092, 0.108, 0.092], GLOSS).add(wire(`string${i}`, [[at[0], at[1] - 0.1, at[2]], [at[0] * 0.5, 0.25, at[2] * 0.5], [0, 0.12, 0]], 0.0035, 10), "#fff4d8");
  });
  return c.take(present("#fff4e2", accent, 0.15, 0.13));
}

/* ------------------------------------------------------------------ houses and centrepieces */

const gable = (key: string, w: number, h: number, d: number) => once(`gable${key}`, () => {
  const s = new Shape().moveTo(-w, 0).lineTo(0, h).lineTo(w, 0).closePath();
  return new ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
});
function house(wall: string, roof: string, icing = false): Clay {
  const c = new Clay(), w = 0.21, h = 0.27, d = 0.36, a = Math.atan2(0.22, 0.25);
  c.add(block(1, 1, 1, 0.03), wall, [0, h / 2, 0], { scale: [w * 2, h, d] }).add(gable("house", w, 0.2, d * 0.985), wall, [0, h - 0.005, 0]);
  for (const s of [-1, 1]) {
    c.add(block(1, 1, 1, 0.1), roof, [s * 0.128, h + 0.107, 0], { scale: [0.35, 0.03, d + 0.07], turn: [0, 0, -s * a] });
    c.add(block(1, 1, 1, 0.3), SNOW, [s * 0.122, h + 0.133, 0], { scale: [0.325, 0.042, d + 0.085], turn: [0, 0, -s * a] });
    for (let i = 0; i < 4; i++) c.puff(SNOW, [s * 0.253, h + 0.012, -0.15 + i * 0.105], [0.028, 0.03 + (i % 2) * 0.014, 0.034]);
    const x = s * 0.12;
    c.add(block(1, 1, 1, 0.1), GLOWING, [x, 0.165, d / 2], { scale: [0.085, 0.09, 0.02], finish: LIT }).add(block(1, 1, 1), "#fffaf0", [x, 0.165, d / 2 + 0.008], { scale: [0.01, 0.1, 0.012] }).add(block(1, 1, 1), "#fffaf0", [x, 0.165, d / 2 + 0.008], { scale: [0.095, 0.01, 0.012] });
    c.puff(SNOW, [x, 0.115, d / 2 + 0.014], [0.055, 0.016, 0.018]);
  }
  c.add(block(1, 1, 1, 0.1), icing ? "#fff6ea" : "#c0454c", [0, 0.085, d / 2], { scale: [0.095, 0.17, 0.022], finish: GLOSS }).puff(GOLD, [0.028, 0.085, d / 2 + 0.014], 0.009, METAL);
  c.add(hoop(0.3, 20), "#2f8a62", [0, 0.34, d / 2 + 0.012], { scale: 0.034 }).puff("#ef4056", [0, 0.306, d / 2 + 0.024], 0.014, GLOSS);
  c.add(block(1, 1, 1), icing ? "#fff6ea" : "#a85a48", [0.115, h + 0.19, -0.06], { scale: [0.07, 0.16, 0.08] }).puff(SNOW, [0.115, h + 0.275, -0.06], [0.048, 0.022, 0.052]);
  [0, 1, 2].forEach((i) => c.puff("#ffffff", [0.13 + i * 0.025, h + 0.33 + i * 0.062, -0.06], 0.025 + i * 0.01));
  if (icing) for (let i = 0; i < 7; i++) for (const s of [-1, 1]) c.puff(["#ff6b7e", "#ffd35e", "#6fd3a0", "#8fd4ff"][i % 4], [s * i * 0.036, h + 0.215 - i * 0.031, d / 2 + 0.036], 0.017, GLOSS);
  return c;
}
function tower(c: Clay, x: number, z: number, h: number, r: number, wall: string, roof: string, flag: string) {
  c.add(tube(1, 1.06, 24), wall, [x, h / 2, z], { scale: [r, h, r] }).add(tube(1, 1, 24), wall, [x, h, z], { scale: [r * 1.18, 0.035, r * 1.18] }).add(cone(), roof, [x, h + r * 1.25, z], { scale: [r * 1.32, r * 2.5, r * 1.32], finish: GLOSS });
  c.puff(SNOW, [x, h + r * 0.24, z], [r * 1.36, 0.024, r * 1.36]).add(cone(), SNOW, [x, h + r * 2.12, z], { scale: [r * 0.5, r * 0.9, r * 0.5] }).puff(GOLD, [x, h + r * 2.62, z], 0.015, METAL);
  c.puff(GLOWING, [x, h * 0.72, z + r], [0.02, 0.034, 0.008], LIT).add(block(1, 1, 1), flag, [x + 0.034, h + r * 2.78, z], { scale: [0.062, 0.034, 0.006] });
}
function castle(accent: string): Clay {
  const c = new Clay(), wall = "#fbeef6";
  c.add(block(1, 1, 1, 0.04), wall, [0, 0.13, 0], { scale: [0.5, 0.26, 0.24] });
  for (let i = 0; i < 6; i++) c.add(block(1, 1, 1), SNOW, [-0.19 + i * 0.076, 0.28, 0.105], { scale: [0.042, 0.05, 0.03] });
  tower(c, -0.27, 0.05, 0.36, 0.085, wall, "#8f9fe6", accent);
  tower(c, 0.27, 0.05, 0.36, 0.085, wall, "#8f9fe6", accent);
  tower(c, 0, -0.03, 0.58, 0.115, wall, "#f290b4", accent);
  c.puff("#a86a4f", [0, 0.07, 0.122], [0.062, 0.1, 0.012]).add(hoop(0.12, 20, Math.PI), GOLD, [0, 0.07, 0.126], { scale: [0.066, 0.104, 0.07], finish: METAL });
  return c;
}
function carousel(accent: string): Clay {
  const c = new Clay();
  c.add(tube(1, 1.05, 40), "#fff1e2", [0, 0.03, 0], { scale: [0.33, 0.06, 0.33] }).add(hoop(0.035, 48), GOLD, [0, 0.058, 0], { turn: FLAT, scale: 0.33, finish: METAL }).add(tube(1, 1, 24), "#ffe2ea", [0, 0.27, 0], { scale: [0.06, 0.44, 0.06] });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.26, x = Math.sin(a) * 0.23, z = Math.cos(a) * 0.23, y = 0.17 + (i % 2) * 0.045, horse = new Clay(), hue = ["#ffffff", "#ffd1de", "#cfe6ff"][i % 3];
    horse.puff(hue, [0, 0, 0], [0.065, 0.038, 0.032]).puff(hue, [0.055, 0.045, 0], [0.024, 0.045, 0.02], 0, [0, 0, -0.5]).puff(hue, [0.083, 0.075, 0], [0.034, 0.02, 0.018], 0, [0, 0, -0.35]).puff(accent, [0, 0.034, 0], [0.032, 0.014, 0.034], GLOSS).puff(GOLD, [0.04, 0.07, 0], [0.013, 0.036, 0.009], 0, [0, 0, -0.5]).puff(GOLD, [-0.075, 0.005, 0], [0.015, 0.036, 0.012], 0, [0, 0, -0.4]);
    for (const [lx, lz] of [[-0.04, 0.016], [0.04, -0.016], [-0.032, -0.016], [0.047, 0.016]]) horse.puff(hue, [lx, -0.052, lz], [0.01, 0.036, 0.01]);
    c.add(tube(1, 1, 8), GOLD, [x, 0.27, z], { scale: [0.008, 0.42, 0.008], finish: METAL }).take(horse, [x, y, z], 1, [0, a, 0]);
  }
  for (let i = 0; i < 12; i++) {
    const wedge = once("wedge", () => new ConeGeometry(1, 1, 5, 1, true, 0, TAU / 12));
    c.add(wedge, i % 2 ? "#fff8ee" : accent, [0, 0.585, 0], { turn: [0, (i / 12) * TAU, 0], scale: [0.37, 0.21, 0.37], finish: GLOSS });
    c.puff(i % 2 ? accent : "#fff8ee", [Math.sin(((i + 0.5) / 12) * TAU) * 0.352, 0.472, Math.cos(((i + 0.5) / 12) * TAU) * 0.352], [0.05, 0.04, 0.05], GLOSS).puff(GLOWING, [Math.sin((i / 12) * TAU) * 0.362, 0.487, Math.cos((i / 12) * TAU) * 0.362], 0.013, LIT);
  }
  return c.puff(SNOW, [0, 0.665, 0], [0.1, 0.05, 0.1]).puff(GOLD, [0, 0.72, 0], 0.034, METAL);
}
function igloo(): Clay {
  const c = new Clay(), dome = once("igloo", () => {
    const g = spin("iglooDome", Array.from({ length: 15 }, (_, i) => [Math.cos((i / 14) * Math.PI / 2), Math.sin((i / 14) * Math.PI / 2)] as [number, number]), 48).clone(), p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) col.set([1, 1, 1], i * 3);
    g.setAttribute("color", p.clone());
    (g.attributes.color.array as Float32Array).set(col);
    return g;
  });
  c.add(dome, "#e2f1ff", [0, 0, 0], { scale: [0.33, 0.35, 0.33], finish: GLOSS });
  // mortar lines between the ice bricks
  for (let i = 1; i < 5; i++) c.add(hoop(0.02, 40), "#a9cdea", [0, 0.35 * Math.sin(i * 0.31), 0], { turn: FLAT, scale: 0.331 * Math.cos(i * 0.31) });
  for (let row = 0; row < 4; row++) for (let i = 0; i < 12 - row * 2; i++) {
    const a = ((i + (row % 2) / 2) / (12 - row * 2)) * TAU, up = (row + 0.5) * 0.31;
    c.add(block(1, 1, 1), "#a9cdea", [Math.sin(a) * Math.cos(up) * 0.33, Math.sin(up) * 0.35, Math.cos(a) * Math.cos(up) * 0.33], { turn: [-up, a, 0], scale: [0.008, 0.1, 0.012] });
  }
  c.add(tube(1, 1, 28), "#eef8ff", [0, 0.06, 0.31], { turn: FLAT, scale: [0.145, 0.16, 0.145] }).puff(GLOWING, [0, 0.065, 0.39], [0.105, 0.1, 0.01], LIT).add(hoop(0.2, 28), "#cfe6fb", [0, 0.06, 0.39], { scale: 0.13, finish: GLOSS });
  return c.puff(SNOW, [0, 0.35, 0], [0.16, 0.035, 0.16]);
}
function tuktuk(accent: string): Clay {
  const c = new Clay(), blue = "#3f7fd0";
  c.add(block(1, 1, 1, 0.16), accent, [0.05, 0.15, 0], { scale: [0.44, 0.13, 0.3], finish: GLOSS }).add(block(1, 1, 1, 0.25), accent, [-0.23, 0.18, 0], { scale: [0.14, 0.2, 0.2], finish: GLOSS }).add(block(1, 1, 1, 0.1), GOLD, [0.05, 0.215, 0], { scale: [0.46, 0.022, 0.315], finish: METAL });
  c.add(block(1, 1, 1, 0.2), "#fff3dc", [0.12, 0.25, 0], { scale: [0.12, 0.07, 0.25] }).add(block(1, 1, 1, 0.2), "#fff3dc", [0.2, 0.32, 0], { scale: [0.045, 0.16, 0.25] });
  c.add(block(1, 1, 1, 0.3), blue, [0.03, 0.48, 0], { scale: [0.54, 0.055, 0.34], finish: GLOSS }).puff(SNOW, [0.03, 0.512, 0], [0.25, 0.036, 0.155]);
  for (const s of [-1, 1]) {
    for (const x of [-0.19, 0.27]) c.add(tube(1, 1, 8), GOLD, [x, 0.34, s * 0.14], { scale: [0.011, 0.26, 0.011], finish: METAL });
    c.puff(GLOWING, [-0.296, 0.2, s * 0.055], 0.028, LIT);
    for (let i = 0; i < 6; i++) c.puff(["#ff6b7e", "#ffd35e", "#6fd3a0"][i % 3], [-0.2 + i * 0.09, 0.448, s * 0.168], 0.017, GLOSS);
    c.add(tube(1, 1, 24), "#3a3246", [0.17, 0.075, s * 0.145], { turn: FLAT, scale: [0.075, 0.045, 0.075] }).puff("#fff5dc", [0.17, 0.075, s * 0.17], [0.032, 0.032, 0.01], GLOSS);
  }
  c.add(tube(1, 1, 24), "#3a3246", [-0.24, 0.075, 0], { turn: FLAT, scale: [0.075, 0.05, 0.075] }).puff("#fff5dc", [-0.24, 0.075, 0.028], [0.032, 0.032, 0.01]);
  return c.add(hoop(0.3, 24), "#2f8a62", [-0.305, 0.27, 0], { turn: [0, Math.PI / 2, 0], scale: 0.034 }).take(present("#6fcfa8", "#fff0ba", 0.13, 0.12), [0.12, 0.525, 0.02]);
}
/** The thing in the middle of the globe. Null stands for the big pine. */
export function centrepiece(kind: number, accent: string): Clay | null {
  if (kind === 1) return new Clay().take(house("#b0714a", "#7d4837"), [0, 0, 0], 1.12);
  if (kind === 2) return new Clay().take(house("#c98a54", "#a86a3c", true), [0, 0, 0], 1.12);
  if (kind === 3) return new Clay().take(house("#f7d9b2", "#c0564f"), [-0.17, 0.01, 0.03], 0.62, [0, 0.35, 0]).take(house("#cfe0f3", "#5877a8"), [0.17, 0, 0.05], 0.58, [0, -0.35, 0]).take(house("#f6c4cc", "#8a5d8e"), [0, 0.09, -0.2], 0.72);
  if (kind === 4) return castle(accent);
  if (kind === 5) return carousel(accent);
  if (kind === 6) return igloo();
  if (kind === 7) return new Clay().take(tuktuk(accent), [0, 0, 0], 1.08, [0, 0.5, 0]);
  if (kind === 8) {
    const c = new Clay(), heart = cushion("heart", heartPoints(1), 0.42);
    c.add(tube(0.9, 1, 32), "#fff3ea", [0, 0.045, 0], { scale: [0.2, 0.09, 0.2], finish: GLOSS }).add(hoop(0.05, 32), GOLD, [0, 0.09, 0], { turn: FLAT, scale: 0.185, finish: METAL });
    return c.add(heart, accent, [0, 0.4, 0], { scale: 0.27, finish: GLOSS }).add(heart, "#ffd1dc", [-0.25, 0.63, 0.02], { scale: 0.062, finish: GLOSS, turn: [0, 0, 0.3] }).add(heart, "#ffd1dc", [0.26, 0.55, 0.04], { scale: 0.05, finish: GLOSS, turn: [0, 0, -0.3] });
  }
  return null;
}
/** What stands beside the friend. Placed around x = 0; null leaves the snow empty. */
export function toy(kind: number, accent: string): Clay | null {
  if (kind === 1) return new Clay().take(train(accent), [0, 0, 0], 1.05, [0, -0.25, 0]);
  if (kind === 2) return new Clay().take(sled(accent), [0, 0, 0], 1.1, [0, -0.3, 0]);
  if (kind === 3) return new Clay().take(campfire(), [0, 0, 0], 1.05);
  if (kind === 4) return balloons(accent);
  if (kind === 5) return new Clay().take(lamp(), [0.05, 0, -0.05]).take(present(accent, "#fff0ba", 0.17, 0.14), [-0.12, 0, 0.05], 1, [0, 0.3, 0]);
  if (kind === 6) return new Clay().take(cane("#ef4056", 0.4), [-0.1, 0, 0], 1, [0, 0, 0.12]).take(cane("#39a878", 0.32), [0.1, 0, 0.03], 1, [0, 0, -0.1]).puff("#ff8fb3", [0, 0.045, 0.1], 0.045, GLOSS).puff("#8fd4ff", [0.09, 0.035, 0.14], 0.036, GLOSS);
  return null;
}
export const star = (color: string, r: number, at: P) => new Clay().add(cushion("star", starPoints(1, 5, 0.47), 0.3), color, at, { scale: r, finish: METAL });
