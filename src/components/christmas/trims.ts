// Garlands, hanging balls and pots for the big tree. Units match the 360 × 410 picture, centred on the tree.
import * as THREE from "three";
import { Clay, GLOSS, LIT, MATTE, METAL, ball, block, cushion, geometry, hoop, once, spin, tube } from "../three/clay";
import { heartPoints, seeded, starPoints } from "../three/shapes";
import { friend } from "./friends";
import { cane, lamp, present, train } from "./props";

type P = [number, number, number];
const TAU = Math.PI * 2, GOLD = "#ffcc69", FLAT: P = [Math.PI / 2, 0, 0];

/** Where garland `row` hangs at angle `a`. Older gifts were laid out around these three loops. */
export function hang(row: number, a: number): P {
  const drop = Math.cos(a * 4 + row * 0.6), r = 51 + row * 31 + drop * 7;
  return [Math.sin(a) * r, 73 - row * 76 - drop * 10, Math.cos(a) * r];
}
/** Points of light along the garlands. */
export const lamps = [0, 1, 2].flatMap((row) => Array.from({ length: 24 + row * 12 }, (_, i) => hang(row, (i * TAU) / (24 + row * 12))));

const loop = (row: number, n = 96) => Array.from({ length: n }, (_, i) => new THREE.Vector3(...hang(row, (i / n) * TAU)));
const rope = (row: number, r: number) => once(`rope${row}/${r}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop(row, 48), true), 132, r, 7, true));
/** A flat band following the garland, `drop` units deep. */
const band = (row: number, drop: number, out: number) => once(`band${row}/${drop}/${out}`, () => {
  const n = 132, pos = new Float32Array((n + 1) * 5 * 3), nor = new Float32Array(pos.length), col = new Float32Array(pos.length).fill(1), idx = new Uint16Array(n * 4 * 6);
  for (let i = 0, k = 0; i <= n; i++) for (let j = 0; j < 5; j++, k++) {
    const a = (i / n) * TAU, [x, y, z] = hang(row, a), t = j / 4, puff = Math.sin(t * Math.PI) * 1.6, r = Math.hypot(x, z) + out + puff + t * drop * 0.34;
    pos.set([Math.sin(a) * r, y + drop / 2 - t * drop, Math.cos(a) * r], k * 3);
    col.fill(0.82 + 0.2 * Math.sin(t * Math.PI) + 0.06 * Math.sin(i * 1.3), k * 3, k * 3 + 3);
    if (i < n && j < 4) idx.set([k, k + 1, k + 5, k + 5, k + 1, k + 6], (i * 4 + j) * 6);
  }
  const g = geometry(pos, nor, col, new Float32Array((n + 1) * 10), idx);
  g.computeVertexNormals();
  return g;
});

export function garland(kind: number, lit: boolean, hues: string[]): THREE.BufferGeometry | null {
  const c = new Clay(), rnd = seeded(23);
  if (kind === 6) return null;
  for (let row = 0; row < 3; row++) {
    const at = (n: number, draw: (p: P, a: number, i: number) => void) => { for (let i = 0; i < n; i++) draw(hang(row, (i / n) * TAU), (i / n) * TAU, i); };
    if (kind === 0) c.add(rope(row, 1.12), lit ? "#ffce75" : "#ac8953", [0, 0, 0], { finish: METAL });
    if (kind === 1) at(62 + row * 34, (p, _, i) => c.add(ball(12), i % 6 ? "#fff4ec" : GOLD, p, { scale: i % 6 ? 2.5 : 3.3, finish: i % 6 ? GLOSS : METAL }));
    if (kind === 2) c.add(band(row, 12, 1), hues[0], [0, 0, 0], { finish: GLOSS }).add(band(row, 1.6, 2.2), GOLD, [0, 6, 0], { finish: METAL }).add(band(row, 1.6, 6), GOLD, [0, -6, 0], { finish: METAL });
    if (kind === 3) {
      c.add(rope(row, 0.5), "#fff4d8");
      at(40 + row * 22, (p, a, i) => {
        if (i % 4 === 3) return c.add(ball(12), "#d92f45", p, { scale: 3.4, finish: GLOSS });
        for (let k = 0; k < 3; k++) c.add(ball(8), k ? "#fffaf0" : "#ffe9b4", [p[0] + (rnd() - 0.5) * 4.4, p[1] + (rnd() - 0.5) * 4.4, p[2] + (rnd() - 0.2) * 3], { scale: 2.1 + rnd() * 0.9 });
        return a;
      });
    }
    if (kind === 4) {
      c.add(rope(row, 0.7), "#fff4d8");
      const flag = once("flag", () => {
        const s = new THREE.Shape().moveTo(-5, 0).lineTo(5, 0).lineTo(0, -13).closePath();
        return new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 1 });
      });
      at(20 + row * 12, (p, a, i) => c.add(flag, [hues[i % hues.length], "#fff4e4", "#e94c59", "#62c8a0"][i % 4], [p[0] * 1.03, p[1], p[2] * 1.03], { turn: [-0.12, a, 0], finish: MATTE }));
    }
    if (kind === 5) {
      c.add(rope(row, 0.9), "#2d5d4e");
      const bulb = spin("bulb", [[0, -1], [0.34, -0.8], [0.55, -0.45], [0.5, -0.1], [0.28, 0.14], [0, 0.16]], 12);
      at(15 + row * 9, (p, _, i) => c.add(tube(1, 1, 10), "#2d5d4e", [p[0], p[1] - 1.4, p[2]], { scale: [2.1, 3.4, 2.1] }).add(bulb, lit ? hues[i % hues.length] : "#8d93a8", [p[0], p[1] - 3.6, p[2]], { scale: 9, finish: lit ? LIT : GLOSS }));
    }
  }
  return c.build();
}

/** Balls along the sides and back of the tree. The front belongs to the wishes. */
export function hangings(kind: number, hues: string[]): THREE.BufferGeometry | null {
  if (kind === 6) return null;
  const c = new Clay(), heart = cushion("heart", heartPoints(1), 0.45), star = cushion("star", starPoints(1, 5, 0.47), 0.3);
  const pine = once("pineCone", () => {
    const b = new Clay();
    for (let i = 0; i < 34; i++) {
      const h = i / 33, a = i * 2.4, r = Math.sin((0.12 + h * 0.86) * Math.PI) * 0.62;
      b.add(ball(8), i % 2 ? "#a8683f" : "#8d5334", [Math.sin(a) * r, 0.95 - h * 1.95, Math.cos(a) * r], { scale: [0.27, 0.13, 0.27], turn: [0.35 * Math.cos(a), 0, -0.35 * Math.sin(a)] });
    }
    return b.build();
  });
  for (let i = 0; i < 24; i++) {
    const row = Math.floor(i / 8), a = 1.18 + (i % 8) * 0.56 + row * 0.09, r = 60 + row * 32, size = 8 + row;
    const at: P = [r * Math.sin(a), 60 - row * 76 - 10 * Math.cos(a * 4 + row * 0.6), r * Math.cos(a)], hue = i % 3 ? hues[i % hues.length] : "#e02b54", face: P = [0, a > Math.PI ? a - TAU + 0.5 : a - 0.5, 0];
    c.add(tube(0.8, 1, 12), GOLD, [at[0], at[1] + size * 0.98, at[2]], { scale: [size * 0.36, size * 0.42, size * 0.36], finish: METAL });
    if (kind === 0) c.add(ball(24), hue, at, { scale: size, finish: GLOSS });
    if (kind === 1) {
      c.add(ball(24), hue, at, { scale: size, finish: GLOSS }).add(hoop(0.12, 28), "#fff6e2", at, { turn: FLAT, scale: size * 0.965, finish: GLOSS });
      for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const b = (k / 7) * TAU + s; c.add(ball(8), GOLD, [at[0] + Math.sin(b) * size * 0.86, at[1] + s * size * 0.5, at[2] + Math.cos(b) * size * 0.86], { scale: size * 0.13, finish: METAL }); }
    }
    if (kind === 2) c.add(heart, hue, at, { scale: size * 1.2, turn: face, finish: GLOSS });
    if (kind === 3) c.add(star, i % 3 ? "#ffd267" : hue, at, { scale: size * 1.35, turn: face, finish: METAL });
    if (kind === 4) c.add(pine, "#ffffff", at, { scale: size * 1.15 }).add(ball(12), "#f4faff", [at[0], at[1] + size * 0.92, at[2]], { scale: [size * 0.5, size * 0.24, size * 0.5] });
    if (kind === 5) c.add(spin("bell", [[0, 1], [0.34, 0.94], [0.52, 0.6], [0.62, 0], [0.86, -0.5], [1.04, -0.68], [0.96, -0.74], [0, -0.5]], 24), i % 3 ? "#ffd267" : hue, at, { scale: size * 1.02, finish: METAL }).add(ball(12), "#b9822f", [at[0], at[1] - size * 0.72, at[2]], { scale: size * 0.26, finish: METAL });
  }
  return c.build();
}

const potShape = spin("pot", [[0, -177], [29, -177], [30.5, -175], [38, -133], [36, -128], [0, -128]], 48);
export function pot(kind: number, hues: string[], alone = true): THREE.BufferGeometry {
  const c = new Clay();
  if (kind === 0) c.add(potShape, "#b8443a", [0, 0, 0], { finish: GLOSS }).add(tube(39, 38.6, 48), "#ffcc69", [0, -139, 0], { scale: [1, 5.4, 1], finish: METAL }).add(tube(35.2, 34.6, 48), "#ffcc69", [0, -165, 0], { scale: [1, 4.4, 1], finish: METAL });
  if (kind === 1) {
    c.add(potShape, "#a8713f");
    for (let row = 0; row < 7; row++) for (let i = 0; i < 26; i++) {
      const a = ((i + (row % 2) / 2) / 26) * TAU, r = 32 + row * 1.25;
      c.add(ball(8), i % 2 ? "#dba566" : "#c98f51", [Math.sin(a) * r, -173 + row * 6, Math.cos(a) * r], { scale: [5, 3.5, 2.6], turn: [0, a, 0] });
    }
    c.add(hoop(0.09, 48), "#dba566", [0, -132, 0], { turn: FLAT, scale: 38 }).add(cushion("heart", heartPoints(1), 0.45), "#fff4e4", [0, -152, 38], { scale: 8 });
  }
  if (kind === 2) {
    c.add(tube(13, 15, 24), "#7a4b35", [0, -146, 0], { scale: [1, 44, 1] });
    const wide = alone ? 63 : 34, cloth = once(`cloth${wide}`, () => {
      const pts: number[] = [], idx: number[] = [], n = 96;
      for (let j = 0; j <= 8; j++) for (let i = 0; i <= n; i++) {
        const t = j / 8, a = (i / n) * TAU, r = 15 + t * wide, fold = Math.cos(a * 11) * t * 3.4;
        pts.push(Math.sin(a) * (r + fold), -152 - t * 21 - t * t * 3 + fold * 0.5, Math.cos(a) * (r + fold));
        if (j < 8 && i < n) { const k = j * (n + 1) + i; idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    });
    c.add(cloth, "#cf3247");
    for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU, r = 15 + wide + Math.cos(a * 11) * 3.4; c.add(ball(12), "#fff8ef", [Math.sin(a) * r, -175.5 + Math.cos(a * 11) * 1.7, Math.cos(a) * r], { scale: [6.6, 5, 6.6] }); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; c.add(cushion("star", starPoints(1, 5, 0.47), 0.3), GOLD, [Math.sin(a) * (15 + wide * 0.68), -164.5, Math.cos(a) * (15 + wide * 0.68)], { scale: 6, turn: [-0.75, a, 0], finish: METAL }); }
  }
  if (kind === 3) {
    c.add(tube(36, 33, 40), "#8a5a3a", [0, -153, 0], { scale: [1, 46, 1] });
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; c.add(block(1, 1, 1, 0.2), i % 2 ? "#b57f50" : "#a87246", [Math.sin(a) * 35.4, -152.5, Math.cos(a) * 35.4], { scale: [11.4, 48, 3.4], turn: [0, a, 0] }); }
    for (const y of [-138, -168]) c.add(tube(38, 38, 48), "#5a6379", [0, y, 0], { scale: [1, 4.6, 1], finish: METAL });
  }
  if (kind === 4) c.take(present(hues[0], "#fff3cf", 76, 46), [0, -177, 0], 1, [0, 0.36, 0]);
  if (kind === 5) {
    c.add(spin("mug", [[0, -177], [30, -177], [36, -171], [38, -160], [38, -130], [35.5, -127.5], [33, -130], [0, -131]], 48), "#e8505f", [0, 0, 0], { finish: GLOSS }).add(hoop(0.2, 28), "#e8505f", [42, -152, 0], { scale: [15, 16, 17], finish: GLOSS });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; c.add(cushion("snowDot", starPoints(1, 6, 0.42), 0.3), "#fff6ec", [Math.sin(a) * 37.6, -153 + (i % 2) * 8, Math.cos(a) * 37.6], { scale: 5.4, turn: [0, a, 0] }); }
    for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 9 + i * 1.6; c.add(block(1, 1, 1, 0.3), "#fffaf2", [Math.sin(a) * r, -128.5, Math.cos(a) * r], { scale: 9.5, turn: [i, i * 2, 0] }); }
  }
  return c.build();
}

/** Things on the snow around the pot. Kept within 80 units so they clear the logo in the corner at every angle. */
export function floor(kind: number, hues: string[]): THREE.BufferGeometry | null {
  const c = new Clay(), S = 100, put = (what: Clay, x: number, z: number, scale = S, turn = 0) => c.take(what, [x, 0, z], scale, [0, turn, 0]);
  if (kind === 1) { put(present("#e94c59", "#fff0ba", 0.36, 0.26), -58, 26, S, 0.3); put(present("#5f9fe0", "#ffffff", 0.27, 0.2), -30, 56, S, -0.2); put(present("#ffbf47", "#e94c59", 0.3, 0.3), 58, 20, S, -0.3); put(present("#62c8a0", "#fff0ba", 0.24, 0.17), 32, 54, S, 0.25); put(present("#f698c8", "#ffffff", 0.19, 0.13), 60, 48, S, 0.1); put(present("#ae96ee", "#fff0ba", 0.4, 0.24), 6, -62, S, 0.1); }
  if (kind === 2) {
    c.add(hoop(0.018, 72), "#9c7350", [0, 1.4, 0], { turn: FLAT, scale: 68 }).add(hoop(0.018, 72), "#9c7350", [0, 1.4, 0], { turn: FLAT, scale: 56 });
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; c.add(block(1, 1, 1), "#8a5a3c", [Math.sin(a) * 62, 0.9, Math.cos(a) * 62], { scale: [3, 1.8, 19], turn: [0, a, 0] }); }
    put(train("#e94c59"), 6, 62, 118, 0.03); put(present("#ffbf47", "#e94c59", 0.2, 0.17), -62, 30, S, 0.4);
  }
  if (kind === 3) { put(friend(1, hues[0]), -56, 26, 62, 0.35); put(friend(2, "#f698c8"), 54, 28, 58, -0.35); put(present("#e94c59", "#fff0ba", 0.24, 0.18), -18, 58, S, 0.2); }
  if (kind === 4) { put(friend(10, "#e94c59"), -50, 34, 66, 0.2); put(lamp(), 60, 14, 66); }
  if (kind === 5) { put(friend(3, "#e94c59"), -54, 28, 60, 0.35); put(friend(7, "#4f8edc"), 54, 28, 60, -0.35); put(present("#62c8a0", "#fff0ba", 0.22, 0.17), 16, 60, S, -0.2); }
  if (kind === 6) {
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3; put(cane(i % 2 ? "#39a878" : "#ef4056", 0.36), Math.sin(a) * 62, Math.cos(a) * 58, 104, a - 0.4); }
    ["#ff8fb3", "#8fd4ff", "#ffd35e", "#8ee0a8"].forEach((hue, i) => c.add(ball(20), hue, [-34 + i * 21, 6, 62 - (i % 2) * 7], { scale: 6.5, finish: GLOSS }));
  }
  if (kind === 7) for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.35, h = 15 + (i % 3) * 7, x = Math.sin(a) * 62, z = Math.cos(a) * 58;
    c.add(tube(1, 1, 20), "#fff6e6", [x, h / 2, z], { scale: [6.4, h, 6.4] }).add(tube(1, 1.1, 24), GOLD, [x, 1, z], { scale: [9.5, 2, 9.5], finish: METAL }).add(spin("flame", [[0, 0], [0.5, 0.12], [0.62, 0.32], [0.42, 0.62], [0.14, 0.86], [0, 1]], 18), "#ffc84a", [x, h, z], { scale: [4, 11, 4], finish: LIT });
  }
  return kind ? c.build() : null;
}
