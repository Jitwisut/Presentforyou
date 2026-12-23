// Every plant, made of two joined shapes: the crown (stems, leaves and what hangs in it) and the blooms, whose flowers fold away
// into their buds. Crowns have their foot at y = 0; trees and bushes are carried up by the trunk, tufts and cacti sit in the soil.
import * as T from "three";
import { Clay, GLOSS, LIT, METAL, SATIN, ball, block, cushion, hoop, once, spin, tube, wire } from "../three/clay";
import { heartPoints, seeded } from "../three/shapes";
import { cone, daisy, star } from "../nook/models";
import { species } from "@/lib/grow";

type P = [number, number, number];
const TAU = Math.PI * 2, golden = Math.PI * (3 - Math.sqrt(5)), GOLD = "#f0c04f";
const V = T.Vector3, X = new V(), Y = new V(), Z = new V(), basis = new T.Matrix4(), euler = new T.Euler(), quat = new T.Quaternion(), roll = new T.Quaternion(), FRONT = new V(0, 0, 1);

/** Turn a sheet that grows along +Y and looks along +Z so that it grows along `dir` with its face towards `up`. */
function grow(dir: T.Vector3, up: T.Vector3): P {
  Y.copy(dir).normalize();
  X.crossVectors(Y, up);
  if (X.lengthSq() < 1e-6) X.set(1, 0, 0);
  Z.crossVectors(X.normalize(), Y);
  euler.setFromRotationMatrix(basis.makeBasis(X, Y, Z));
  return [euler.x, euler.y, euler.z];
}
/** Turn something that looks along +Z towards `dir`. */
function face(dir: T.Vector3, turn = 0): P {
  euler.setFromQuaternion(quat.setFromUnitVectors(FRONT, Y.copy(dir).normalize()).multiply(roll.setFromAxisAngle(FRONT, turn)));
  return [euler.x, euler.y, euler.z];
}
const sphere = (i: number, n: number, turn = 0) => new V().setFromSphericalCoords(1, Math.acos(1 - (2 * (i + 0.5)) / n), i * golden + turn);

/** A thin petal or leaf, one unit long: `wide` gives half its width along the way, darker at the foot. */
function sheet(key: string, wide: (t: number) => number, o: { cup?: number; curl?: number; arch?: number; dark?: number; light?: number; long?: number; across?: number } = {}) {
  return once(`leaf${key}`, () => {
    const L = o.long ?? 5, A = o.across ?? 2, pos: number[] = [], col: number[] = [], idx: number[] = [], dark = o.dark ?? 0.7, light = o.light ?? 1.06;
    for (let i = 0; i <= L; i++) for (let j = -A; j <= A; j++) {
      const t = i / L, u = j / A, w = wide(t), s = (dark + (light - dark) * t) * (j ? 1 : 1.05);
      pos.push(u * w, t, (o.cup ?? 0.25) * u * u * w + (o.curl ?? 0) * t * t + (o.arch ?? 0) * Math.sin(Math.PI * t));
      col.push(s, s, s);
      if (i && j > -A) { const k = pos.length / 3 - 1, r = A * 2 + 1; idx.push(k - r - 1, k, k - 1, k - r - 1, k - r, k); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
}
const oval = () => sheet("oval", (t) => 0.3 * Math.sin(Math.PI * Math.min(1, t * 0.97 + 0.03)) ** 0.75, { arch: 0.12, curl: -0.16, cup: 0.3 });
const long = () => sheet("long", (t) => 0.17 * Math.sin(Math.PI * Math.min(1, t * 0.96 + 0.04)) ** 0.6, { arch: 0.1, curl: -0.14 });
const grass = () => sheet("grass", (t) => 0.05 * (1 - t) ** 0.6 + 0.002, { curl: 0.12, across: 1, long: 6 });
const petal = () => sheet("petal", (t) => 0.42 * Math.sin(Math.PI * Math.min(1, t * 0.82 + 0.05)) ** 0.8, { curl: 0.2, cup: 0.3, dark: 0.82, light: 1.08, long: 4, across: 1 });
const broad = () => sheet("broad", (t) => 0.5 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.06)) ** 0.7, { curl: 0.3, cup: 0.5, dark: 0.78, light: 1.1, long: 4, across: 2 });
const ray = () => sheet("ray", (t) => 0.2 * Math.sin(Math.PI * Math.min(1, t * 0.96 + 0.04)) ** 0.9 * (1.15 - 0.3 * t), { curl: 0.12, arch: -0.05, dark: 0.74, light: 1.12, across: 2, long: 9, cup: 0.5 });
const maple = () => once("mapleLeaf", () => {
  const half: [number, number][] = [[0, 1], [0.13, 0.72], [0.28, 0.76], [0.24, 0.52], [0.6, 0.62], [0.5, 0.44], [0.68, 0.34], [0.36, 0.14], [0.44, -0.02], [0.08, 0.02]];
  const shape = new T.Shape([...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y] as [number, number])].map(([x, y]) => new T.Vector2(x, y))), g = new T.ShapeGeometry(shape), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.16 * Math.abs(p.getX(i)) - 0.14 * p.getY(i) ** 2);
  g.computeVertexNormals();
  return g;
});
export const smallHeart = () => cushion("heartSmall", heartPoints(1, 18), 0.4);

/** Let a clump of leaves catch the light like one soft ball instead of a hundred knives. */
function soften(c: Clay, at: P, k = 0.72, flat = 1): T.BufferGeometry {
  const g = c.build(), p = g.attributes.position, n = g.attributes.normal, d = new V(), m = new V();
  for (let i = 0; i < p.count; i++) {
    d.set(p.getX(i) - at[0], (p.getY(i) - at[1]) / flat + 0.05, p.getZ(i) - at[2]).normalize();
    m.fromBufferAttribute(n, i);
    if (m.dot(d) < 0) m.negate();
    m.lerp(d, k).normalize();
    n.setXYZ(i, m.x, m.y, m.z);
  }
  return g;
}
const tones = (hex: string, i: number, spread = 0.16) => { const c = new T.Color(hex), k = 1 + spread * Math.sin(i * 2.7) ; return `#${c.multiplyScalar(k).getHexString()}`; };

/* ------------------------------------------------------------------ flower heads: they look along +Z, about one unit in radius */

function blossom(hue: string, middle: string, n = 5, sheetOf = petal, center = 0.16): Clay {
  const c = new Clay();
  for (let i = 0; i < n; i++) c.add(sheetOf(), hue, [0, 0, 0], { turn: [0.16, 0, (i / n) * TAU] });
  return c.add(ball(6), middle, [0, 0, 0.1], { scale: [center, center, center * 0.7] });
}
function roseHead(hue: string): Clay {
  const c = new Clay();
  for (const [n, size, lean, turn] of [[6, 1, 0.38, 0], [5, 0.84, 0.75, 0.5], [4, 0.66, 1.08, 0.2], [3, 0.5, 1.3, 0.9]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + turn, one = new Clay().add(broad(), tones(hue, i + n, 0.07), [0, 0.02, 0], { scale: [size * 1.05, size, size], turn: [lean, 0, 0] });
    c.take(one, [0, 0, 0.02 * n], 1, [0, 0, a]);
  }
  return c.puff(tones(hue, 5, 0.1), [0, 0, 0.36], [0.17, 0.17, 0.2]);
}
function tulipCup(hue: string): Clay {
  const c = new Clay();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, r = i % 2 ? 0.3 : 0.36; c.add(ball(16), tones(hue, i, 0.09), [Math.sin(a) * r, 0.62, Math.cos(a) * r], { scale: [0.38, 0.72, 0.26], finish: SATIN, turn: [Math.cos(a) * 0.1, a, -Math.sin(a) * 0.1] }); }
  return c;
}

/* ------------------------------------------------------------------ the plants */

export interface Growth { crown: Clay; blooms: Clay; /** where the trunk forks to */ clusters: P[]; /** where things can hang */ hooks: P[] }

function sunflower(leaf: string, bloom: string): Growth {
  const crown = new Clay(), blooms = new Clay(), head = new Clay(), rays = new Clay();
  for (let i = 0; i < 7; i++) { const dir = new V().setFromCylindricalCoords(1, 1.4 + i * golden, 0.22); crown.add(oval(), tones(leaf, i), [0, -0.72 + i * 0.098, 0], { scale: 0.4 - i * 0.022, turn: grow(dir, new V(0, 1, 0.85)) }); }
  crown.puff(leaf, [0, 0, 0], 0.095);
  for (let i = 0; i < 36; i++) rays.take(new Clay().add(ray(), i % 2 ? bloom : "#ffab1c", [0, 0.1, 0], { scale: [0.42, i % 2 ? 0.27 : 0.33, 0.4], turn: [i % 2 ? 0.24 : 0.04, 0, 0] }), [0, 0, i % 2 ? 0.02 : -0.012], 1, [0, 0, (i / 36) * TAU]);
  // petals near the top lean towards the ground; let them all look at the sun anyway
  const sun = rays.build(), n = sun.attributes.normal;
  for (let i = 0; i < n.count; i++) { X.fromBufferAttribute(n, i).lerp(Y.set(0, 0.6, 0.8), 0.72).normalize(); n.setXYZ(i, X.x, X.y, X.z); }
  head.add(sun, "#ffffff");
  head.puff("#67341c", [0, 0, 0.005], [0.19, 0.19, 0.075]);
  for (let i = 0; i < 170; i++) { const r = Math.sqrt(i / 170) * 0.178, a = i * golden; head.add(ball(6), i > 118 ? "#e39133" : i % 3 ? "#8f4b22" : "#b8702c", [Math.cos(a) * r, Math.sin(a) * r, 0.005 + 0.075 * Math.sqrt(Math.max(0, 1 - (r / 0.19) ** 2))], { scale: 0.0125 }); }
  return { crown, blooms: blooms.bloom(head, [0, 0.03, 0.065]), clusters: [], hooks: [[-0.24, -0.33, 0.16], [0.25, -0.24, 0.12], [-0.16, -0.12, 0.17], [0.17, -0.5, 0.2], [0.02, -0.36, -0.22]] };
}

const ROUND: P[] = [[-0.34, 0.02, 0.04], [0.32, 0.06, 0.05], [0, 0.15, -0.25], [0, 0.09, 0.22], [-0.1, 0.31, 0.01]], FLAT: P[] = [[-0.37, -0.07, 0], [0.31, 0.04, 0.03], [0.01, 0.21, -0.04]];
const HOOKS: P[] = [[-0.5, -0.19, 0.18], [0.5, -0.13, 0.2], [-0.2, -0.2, 0.42], [0.22, -0.16, 0.45], [0.02, -0.02, 0.53], [-0.42, 0.06, 0.33], [0.4, 0.12, 0.34], [-0.24, 0.3, 0.29], [0.13, 0.33, 0.28], [-0.36, -0.18, -0.26], [0.34, -0.14, -0.32], [0, -0.1, -0.52]];

function tree(kind: number, leaf: string, bloom: string, trunk: string, flat: boolean): Growth {
  const crown = new Clay(), blooms = new Clay(), clusters = flat ? FLAT : ROUND, wispy = kind === 12;
  clusters.forEach((at, index) => {
    const [x, y, z] = at, clump = new Clay(), n = flat ? 96 : wispy ? 46 : 128, squash = flat ? 0.52 : 0.94;
    crown.add(wire(`branch${flat}/${index}`, [[flat ? -0.045 : 0, flat ? -0.22 : -0.43, 0], [x * 0.62, y - 0.22, z * 0.4], [x, y, z]], flat ? 0.033 : 0.026, 14), trunk);
    clump.puff(tones(leaf, 1.75, 0.3), at, flat ? [0.2, 0.1, 0.19] : [0.2, 0.19, 0.2]);
    for (let i = 0; i < n; i++) {
      const dir = sphere(i, n, index), size = (flat ? 0.18 : wispy ? 0.33 : 0.2) * (0.86 + 0.34 * Math.sin(i * 23.1) ** 2);
      const lie = dir.clone().add(new V(0, flat ? 0.1 : -0.28, 0)), from = flat || wispy ? 0.12 : 0.15, foot: P = [x + dir.x * from, y + dir.y * from * squash, z + dir.z * from];
      lie.y *= squash;
      clump.add(wispy ? long() : kind === 7 ? maple() : oval(), tones(leaf, i + index * 3, 0.13), foot, { scale: kind === 7 ? size * 0.72 : [size, size, size], turn: grow(lie, dir.clone().add(new V(0, 0.7, 0))) });
    }
    crown.add(soften(clump, at, 0.74, squash), "#ffffff", [0, 0, 0], { finish: 0.3 });

    const out = (i: number, of: number, far: number): [P, T.Vector3] => { const dir = sphere(i, of, index * 1.3 + 0.4), p: P = [x + dir.x * far, y + dir.y * far * squash, z + dir.z * far]; return [p, dir]; };
    if (kind === 2 || kind === 6) {
      for (const i of [5, 8, 11]) { // hanging low and wide, where they can be seen
        const [p, dir] = out(i, 14, 0.27);
        if (index === 2 && dir.z < 0) continue;
        const fruit = new Clay().puff(tones(bloom, i, 0.06), [0, -0.02, 0], kind === 2 ? [0.105, 0.1, 0.105] : [0.098, 0.093, 0.098], GLOSS).add(tube(1, 1, 6), "#6b4a34", [0, 0.09, 0], { scale: [0.008, 0.05, 0.008] }).add(oval(), "#5fae55", [0, 0.085, 0], { scale: 0.11, turn: [0.9, 0.6 + i, 0] });
        if (kind === 6) fruit.puff("#ffd98a", [0.045, 0.035, 0.07], [0.024, 0.032, 0.012]);
        blooms.bloom(fruit, p);
      }
      if (kind === 6) for (let i = 0; i < 6; i++) { const [p, dir] = out(i, 7, 0.3); blooms.bloom(blossom("#fff3f5", "#ffc94a"), p, 0.062, face(dir, i)); }
    } else if (kind === 7) {
      for (let i = 0; i < 74; i++) { const [p, dir] = out(i, 74, 0.225 + 0.075 * Math.sin(i * 9.1) ** 2), one = new Clay().add(maple(), ["#f0733c", "#e8503a", "#f8a23f", "#ffc64d", "#d9433f"][(i + index) % 5], [0, -0.4, 0]); blooms.bloom(one, p, 0.165, face(dir.clone().add(new V(0, 0.1, 0.12)), Math.sin(i * 3) * 0.9)); }
    } else if (kind === 12) {
      for (let i = 0; i < 11; i++) { const [p, dir] = out(i, 13, 0.29); if (dir.y > -0.55) blooms.bloom(blossom(i % 4 === 1 ? "#ffd9e2" : bloom, "#ffc53d", 5, broad, 0.34), p, 0.108, face(dir, i)); }
    } else if (kind === 13) {
      for (let i = 0; i < 19; i++) { const [p, dir] = out(i, 19, 0.3); const one = new Clay().add(smallHeart(), [bloom, "#ff9db8", "#f04c74", "#ffc3d3"][(i + index) % 4], [0, 0, 0], { finish: GLOSS }); blooms.bloom(one, p, 0.066 + 0.014 * Math.sin(i * 5), face(dir.clone().add(new V(0, 0, 0.3)), Math.sin(i * 7) * 0.4)); }
    } else if (kind === 14 || kind === 15) {
      const rnd = seeded(index * 7 + kind);
      for (let i = 0; i < 11; i++) { // long clusters hanging from the lower half
        const a = (i / 11) * TAU + index, r = 0.2 + rnd() * 0.12, long = 0.34 + rnd() * 0.2, top: P = [x + Math.sin(a) * r, y - 0.05 + rnd() * 0.17, z + Math.cos(a) * r], rope = new Clay();
        for (let k = 0; k < 17; k++) { const t = k / 16, b = k * 2.4, w = 0.052 * (1 - t) ** 0.8 + 0.007; rope.add(ball(6), t > 0.72 ? tones(bloom, 1, 0.14) : k % 3 ? bloom : kind === 14 ? "#ffe47a" : "#e2d0ff", [Math.sin(b) * w, -t * long, Math.cos(b) * w], { scale: [0.031 * (1.15 - t * 0.6), 0.024, 0.031 * (1.15 - t * 0.6)] }); }
        blooms.bloom(rope, top);
      }
    } else {
      const every = flat ? 11 : 38;
      for (let i = 0; i < every; i++) { const [p, dir] = out(i, every, flat ? 0.235 : 0.285); if (!flat || dir.y > -0.3) blooms.bloom(blossom(tones(bloom, i * 1.7, flat ? 0.03 : 0.09), "#ffc052"), p, flat ? 0.066 : 0.094, face(dir, i)); }
      if (!flat) for (let i = 0; i < 9; i++) { const [p, dir] = out(i, 9, 0.25); blooms.bloom(new Clay().add(ball(8), "#ff8fb2", [0, 0, 0], { scale: [0.5, 0.5, 0.7] }), p, 0.04, face(dir)); }
    }
  });
  return { crown, blooms, clusters, hooks: flat ? [[-0.5, -0.13, 0.16], [-0.28, -0.14, 0.2], [0.42, -0.03, 0.2], [0.2, -0.04, 0.22], [0.08, 0.13, 0.22], [-0.12, 0.13, 0.19]] : HOOKS };
}

function bush(kind: number, leaf: string, bloom: string, trunk: string): Growth {
  const crown = new Clay(), blooms = new Clay(), clump = new Clay(), mid: P = [0, 0.06, 0];
  for (let i = 0; i < 7; i++) { const a = i * golden; crown.add(wire(`cane${i}`, [[0, -0.34, 0], [Math.sin(a) * 0.12, -0.12, Math.cos(a) * 0.12], [Math.sin(a) * 0.3, 0.1, Math.cos(a) * 0.3]], 0.017, 10), trunk); }
  clump.puff(tones(leaf, 1.75, 0.3), mid, [0.34, 0.26, 0.33]);
  for (let i = 0; i < 190; i++) { const dir = sphere(i, 190), size = 0.19 * (0.85 + 0.4 * Math.sin(i * 17.3) ** 2); if (dir.y > -0.72) clump.add(oval(), tones(leaf, i, 0.15), [dir.x * 0.29, 0.06 + dir.y * 0.23, dir.z * 0.29], { scale: [size * 1.15, size, size], turn: grow(dir.clone().add(new V(0, -0.2, 0)), dir.clone().add(new V(0, 0.8, 0))) }); }
  crown.add(soften(clump, mid, 0.7, 0.8), "#ffffff", [0, 0, 0], { finish: 0.3 });
  const n = kind === 4 ? 34 : 14;
  for (let i = 0; i < n; i++) {
    const dir = sphere(i, n, 0.9);
    if (dir.y < -0.5) continue;
    if (kind === 4) blooms.bloom(roseHead(i % 6 === 2 ? "#ff8fa6" : i % 6 === 5 ? "#d9304f" : bloom), [dir.x * 0.45, 0.07 + dir.y * 0.38, dir.z * 0.45], 0.118 + 0.02 * Math.sin(i * 3), face(dir, i));
    else {
      const ballOf = new Clay(), hue = ["#8fa8f5", "#b49af0", "#8cc4f7", "#f0a6cf", "#a7b8fa"][i % 5];
      ballOf.puff(tones(hue, 1.75, 0.2), [0, 0, 0], [0.86, 0.86, 0.74]);
      for (let k = 0; k < 34; k++) { const d = sphere(k, 40, i); d.applyAxisAngle(new V(1, 0, 0), Math.PI / 2); if (d.z > -0.55) ballOf.take(blossom(tones(hue, k * 1.3 + i, 0.13), "#fff3c9", 4, petal, 0.12), [d.x * 0.88, d.y * 0.88, d.z * 0.76], 0.34, face(d, k)); }
      blooms.bloom(ballOf, [dir.x * 0.4, 0.08 + dir.y * 0.34, dir.z * 0.4], 0.17, face(dir));
    }
  }
  return { crown, blooms, clusters: [], hooks: [[-0.4, -0.02, 0.28], [0.4, 0.0, 0.28], [-0.14, 0.02, 0.48], [0.16, -0.06, 0.48], [0.02, 0.24, 0.42], [-0.32, 0.26, 0.26], [0.32, 0.26, 0.26], [0, -0.02, -0.48], [-0.42, 0, -0.18], [0.42, 0, -0.2]] };
}

function lavender(leaf: string, bloom: string): Growth {
  const crown = new Clay(), blooms = new Clay(), rnd = seeded(21), hooks: P[] = [];
  for (let i = 0; i < 46; i++) { const a = i * golden, dir = new V(Math.sin(a) * (0.35 + rnd() * 0.4), 1, Math.cos(a) * (0.35 + rnd() * 0.4)); crown.add(grass(), tones(leaf, i), [Math.sin(a) * 0.07, 0, Math.cos(a) * 0.07], { scale: [0.62, 0.34 + rnd() * 0.24, 0.5], turn: grow(dir, new V(Math.sin(a), 0.2, Math.cos(a)).negate()) }); }
  for (let i = 0; i < 27; i++) {
    const a = i * golden, r = Math.sqrt((i + 0.6) / 27), h = 0.92 - r * 0.24 + rnd() * 0.12, tip: P = [Math.sin(a) * r * 0.44, h, Math.cos(a) * r * 0.44], foot: P = [Math.sin(a) * r * 0.1, 0, Math.cos(a) * r * 0.1];
    crown.add(wire(`lav${i}`, [foot, [tip[0] * 0.55, h * 0.55, tip[2] * 0.55], tip], 0.0075, 8), leaf);
    const spike = new Clay();
    for (let k = 0; k < 7; k++) { const t = k / 6, w = 0.034 * Math.sin(Math.PI * (0.22 + t * 0.7)); for (let j = 0; j < 4; j++) { const b = j * TAU / 4 + k * 0.8; spike.add(ball(6), tones(bloom, k + j + i, 0.17), [Math.sin(b) * w, t * 0.25, Math.cos(b) * w], { scale: [0.023, 0.027, 0.023] }); } }
    const lean = Math.atan2(tip[0] - foot[0], h) * 1.2, tilt = -Math.atan2(tip[2] - foot[2], h) * 1.2;
    crown.puff("#a9b98f", tip, [0.017, 0.05, 0.017]);
    blooms.bloom(spike, tip, 1, [-tilt, 0, -lean]);
    if (r > 0.5 && i % 2) hooks.push([tip[0] * 0.92, h * 0.86, tip[2] * 0.92]);
  }
  return { crown, blooms, clusters: [], hooks: hooks.slice(0, 7) };
}
function tulips(leaf: string): Growth {
  const crown = new Clay(), blooms = new Clay(), hues = ["#ff7f9f", "#ffd257", "#c49bf2", "#ff6f6f", "#ffffff", "#ffb07a", "#ff9fc4", "#f7eac0", "#e2475a"], hooks: P[] = [];
  hues.forEach((hue, i) => {
    const a = i * golden + 0.5, r = i ? 0.17 + Math.sqrt(i / 9) * 0.24 : 0, h = 0.86 - r * 0.62 + (i % 3) * 0.045, tip: P = [Math.sin(a) * r, h, Math.cos(a) * r], foot: P = [Math.sin(a) * r * 0.45, 0, Math.cos(a) * r * 0.45];
    crown.add(wire(`tulip${i}`, [foot, [foot[0] * 1.1, h * 0.55, foot[2] * 1.1], tip], 0.016, 12), leaf).puff("#a9d08a", [tip[0], h + 0.03, tip[2]], [0.03, 0.056, 0.03]);
    for (const s of [0, 1.9]) crown.add(long(), tones(leaf, i + s), foot, { scale: [0.62, 0.46 + (i % 3) * 0.06, 0.6], turn: grow(new V(Math.sin(a + s) * 0.42, 1, Math.cos(a + s) * 0.42), new V(-Math.sin(a + s), 0.4, -Math.cos(a + s))), finish: SATIN });
    blooms.bloom(tulipCup(hue), [tip[0], h - 0.02, tip[2]], 0.122, [Math.cos(a) * r * 0.5, 0, -Math.sin(a) * r * 0.5]);
    if (i > 2) hooks.push([tip[0] * 1.02, h * 0.82, tip[2] * 1.02]);
  });
  return { crown, blooms, clusters: [], hooks };
}
function cactus(leaf: string, bloom: string): Growth {
  const crown = new Clay(), blooms = new Clay(), ribbed = (n: number) => once(`cactus${n}`, () => {
    const g = new T.SphereGeometry(1, n, n / 3), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 - 0.09 * Math.abs(Math.sin(Math.atan2(x, z) * 6)) ** 0.8; p.setXYZ(i, x * k, p.getY(i), z * k); }
    g.computeVertexNormals();
    return g;
  });
  const parts: [P, P, P][] = [[[0, 0.42, 0], [0.31, 0.45, 0.3], [0, 0, 0]], [[-0.38, 0.5, 0.02], [0.115, 0.2, 0.115], [0, 0, 0.3]], [[0.37, 0.38, 0.03], [0.11, 0.17, 0.11], [0, 0, -0.35]]];
  for (const [at, scale, turn] of parts) crown.add(ribbed(at[0] ? 48 : 96), leaf, at, { scale, turn, finish: SATIN });
  for (const s of [-1, 1]) crown.add(wire(`elbow${s}`, [[s * 0.24, 0.3 - (s > 0 ? 0.08 : 0), 0.02], [s * 0.34, 0.28 - (s > 0 ? 0.06 : 0), 0.02], [s * 0.38, 0.42 - (s > 0 ? 0.1 : 0), 0.02]], 0.062, 12), leaf, [0, 0, 0], { finish: SATIN });
  for (let i = 0; i < 12; i++) for (let k = 0; k < 9; k++) {
    const a = (i / 12) * TAU, y = -0.62 + k * 0.17, r = Math.sqrt(Math.max(0, 1 - y * y));
    if (Math.abs(a > Math.PI ? a - TAU : a) < 0.7 && y > -0.35 && y < 0.42) continue; // the face
    crown.add(ball(6), "#fff9dc", [Math.sin(a) * r * 0.312, 0.42 + y * 0.45, Math.cos(a) * r * 0.302], { scale: [0.011, 0.015, 0.011] });
  }
  for (const s of [-1, 1]) crown.puff("#2f4632", [s * 0.098, 0.45, 0.283], [0.026, 0.034, 0.016], GLOSS).puff("#ffffff", [s * 0.098 - 0.007, 0.462, 0.299], 0.008, LIT).puff("#ff9fb4", [s * 0.165, 0.395, 0.252], [0.036, 0.02, 0.014], 0, [0, s * 0.5, 0]);
  crown.add(hoop(0.17, 16, Math.PI), "#2f4632", [0, 0.408, 0.3], { scale: [0.03, 0.026, 0.03], turn: [0, 0, Math.PI] });
  const crownOf: [number, number, number, number][] = [[0, 0.88, 0.05, 0.13], [-0.13, 0.83, 0.09, 0.095], [0.14, 0.83, 0.08, 0.1], [0.03, 0.84, -0.14, 0.1], [-0.44, 0.7, 0.03, 0.085], [0.43, 0.55, 0.04, 0.085]];
  crownOf.forEach(([x, y, z, r], i) => { blooms.bloom(new Clay().take(daisy(r, ["#ff8fb4", "#ffb7cf", "#ffd257", bloom][i % 4], i % 4 === 2 ? "#ff9f4a" : "#ffe07a", 10)).take(daisy(r * 0.66, "#fff0f5", "#ffd257", 8), [0, 0, r * 0.12]), [x, y, z], 1, face(new V(x * 1.4, 1, z * 2 + 0.55))); });
  return { crown, blooms, clusters: [], hooks: [[-0.42, 0.3, 0.12], [0.42, 0.24, 0.13], [-0.22, 0.2, 0.27], [0.22, 0.2, 0.27], [0, 0.13, 0.31]] };
}
function palm(leaf: string, bloom: string): Growth {
  const crown = new Clay(), blooms = new Clay();
  const frond = once("frond", () => {
    // a spine that arches over with a comb of leaflets down both sides
    const c = new Clay(), spine = new T.CatmullRomCurve3([[0, 0, 0], [0.18, 0.11, 0], [0.4, 0.08, 0], [0.6, -0.09, 0], [0.7, -0.27, 0]].map((p) => new V(...(p as P)))), at = new V(), along = new V();
    c.add(new T.TubeGeometry(spine, 14, 0.01, 5), "#c9dba0");
    for (let i = 0; i < 21; i++) { const t = 0.12 + (i / 20) * 0.88; spine.getPoint(t, at); spine.getTangent(t, along); for (const s of [-1, 1]) c.add(grass(), "#ffffff", [at.x, at.y, at.z], { scale: [0.62, 0.23 * Math.sin(Math.PI * (0.2 + t * 0.72)) + 0.03, 0.5], turn: grow(along.clone().multiplyScalar(0.75).add(new V(0, -0.3, s)), new V(0, 1, 0)) }); }
    return c.build();
  });
  for (let i = 0; i < 13; i++) crown.add(frond, tones(leaf, i, 0.11), [0, 0.01, 0], { turn: [0, i * golden, [0.75, 0.05, 0.42, -0.24][i % 4]], scale: 0.8 + (i % 3) * 0.06 });
  crown.puff("#b6936a", [0, -0.01, 0], [0.066, 0.075, 0.066]);
  [[0.09, -0.09, 0.09], [-0.1, -0.1, 0.07], [0.0, -0.13, 0.12], [0.03, -0.09, -0.1]].forEach((at, i) => blooms.bloom(new Clay().puff(i === 2 ? "#a9d46a" : bloom, [0, 0, 0], [0.084, 0.092, 0.084], SATIN), at as P));
  for (let i = 0; i < 6; i++) { const a = i * golden + 0.4; blooms.bloom(blossom(i % 2 ? "#ff8fb0" : "#ffd257", "#fff3c9"), [Math.sin(a) * 0.12, 0.07, Math.cos(a) * 0.12], 0.085, face(new V(Math.sin(a), 0.9, Math.cos(a) + 0.2), i)); }
  return { crown, blooms, clusters: [], hooks: [[-0.46, -0.05, 0.22], [0.46, -0.02, 0.2], [0.13, -0.05, 0.48], [-0.2, -0.02, 0.42], [0.3, 0, -0.38], [-0.34, 0, -0.34]] };
}

/* ------------------------------------------------------------------ things that hang */

function hanging(kind: number, i: number): Clay {
  const c = new Clay(), hue = ["#ff8fb0", "#ffd257", "#8fd4ff", "#a6e3b4", "#c49bf2"][i % 5], drop = 0.1 + (i % 3) * 0.035;
  if (kind !== 1) c.add(tube(1, 1, 5), "#fff4d8", [0, drop / 2, 0], { scale: [0.0035, drop, 0.0035] });
  if (kind === 1) return c.puff(hue, [0, 0, 0], [0.034, 0.044, 0.034], LIT).add(tube(1, 1, 8), "#5c7a5a", [0, 0.05, 0], { scale: [0.014, 0.022, 0.014] });
  if (kind === 2) return c.add(smallHeart(), ["#ff6f91", "#ffa9c0", "#ee4059"][i % 3], [0, -0.05, 0], { scale: 0.06, finish: GLOSS });
  if (kind === 3) return c.add(star(0.32), "#ffcf4d", [0, -0.05, 0], { scale: 0.068, finish: GLOSS });
  if (kind === 4) { c.puff(["#ff8a7a", "#ffc65c", "#ff9fc0"][i % 3], [0, -0.06, 0], [0.066, 0.058, 0.066], LIT); for (const y of [-0.003, -0.117]) c.add(tube(1, 1, 16), "#a5554a", [0, y, 0], { scale: [0.03, 0.012, 0.03] }); for (const y of [-0.04, -0.08]) c.add(hoop(0.05, 24), "#fff1cf", [0, y, 0], { scale: 0.064, turn: [Math.PI / 2, 0, 0] }); return c.add(tube(1, 1, 6), "#e8a93d", [0, -0.147, 0], { scale: [0.008, 0.05, 0.008] }); }
  if (kind === 5) { for (const s of [-1, 1]) c.puff(hue, [s * 0.036, -0.012, 0], [0.038, 0.025, 0.016], SATIN, [0, 0, s * 0.35]).puff(hue, [s * 0.02, -0.06, 0], [0.011, 0.045, 0.008], SATIN, [0, 0, s * 0.3]); return c.puff(hue, [0, -0.014, 0.006], 0.016, SATIN); }
  if (kind === 6) return c.puff(hue, [0, -0.052, 0], 0.055, GLOSS).add(tube(1, 1, 10), GOLD, [0, 0.004, 0], { scale: [0.016, 0.018, 0.016], finish: METAL });
  if (kind === 7) return c.add(spin("treeBell", [[1, 0], [0.72, 0.14], [0.55, 0.5], [0.36, 0.86], [0, 1]], 24), GOLD, [0, -0.095, 0], { scale: [0.052, 0.095, 0.052], finish: METAL }).puff("#c9923a", [0, -0.098, 0], 0.016, METAL);
  if (kind === 8) { // a folded crane seen from the side
    for (const s of [-1, 1]) c.add(cone(4), s < 0 ? hue : tones(hue, 1.75, 0.12), [s * 0.012, -0.035, s * 0.03], { scale: [0.04, 0.13, 0.008], turn: [s * 0.75, 0, 0] });
    return c.add(cone(4), hue, [0, -0.1, 0], { scale: [0.055, 0.075, 0.03], turn: [Math.PI, 0, 0] }).add(cone(4), "#fffaf2", [0.07, -0.05, 0], { scale: [0.013, 0.12, 0.013], turn: [0, 0, -0.75] }).add(cone(4), "#fffaf2", [-0.068, -0.055, 0], { scale: [0.013, 0.11, 0.013], turn: [0, 0, 0.85] }).add(cone(4), hue, [0.12, -0.02, 0], { scale: [0.012, 0.04, 0.012], turn: [0, 0, -2.2] });
  }
  if (kind === 9) return c.add(block(1, 1, 1, 0.2), ["#fff3dc", "#ffe1e8", "#e3f0ff"][i % 3], [0, -0.075, 0], { scale: [0.075, 0.15, 0.01] }).add(tube(1, 1, 8), "#e2475a", [0, -0.008, 0.004], { scale: [0.01, 0.014, 0.01], turn: [Math.PI / 2, 0, 0] }).add(smallHeart(), "#ee6d86", [0, -0.055, 0.008], { scale: 0.018 }).add(block(1, 1, 1), "#c9b8a4", [0, -0.095, 0.006], { scale: [0.045, 0.005, 0.002] }).add(block(1, 1, 1), "#c9b8a4", [0, -0.115, 0.006], { scale: [0.035, 0.005, 0.002] });
  return c.add(spin("drop", [[0, 0], [0.62, 0.1], [0.86, 0.34], [0.62, 0.66], [0, 1.25]], 6), ["#bfe9ff", "#e6d5ff", "#ffd7e6"][i % 3], [0, -0.14, 0], { scale: [0.042, 0.11, 0.042], finish: GLOSS });
}
/** Where each small lamp glows, when the hanging things are lamps. */
export const lampAt = (hooks: P[], kind: number) => (kind === 1 || kind === 4 ? hooks.map((at, i) => ({ at: [at[0], at[1] - (kind === 4 ? 0.06 : 0), at[2]] as P, color: kind === 4 ? "#ffb46b" : ["#ff8fb0", "#ffd257", "#8fd4ff", "#a6e3b4", "#c49bf2"][i % 5] })) : null);

export function plant(kind: number): Growth {
  const { mode, leaf, bloom, trunk } = species[kind];
  if (mode === "flower") return sunflower(leaf, bloom);
  if (mode === "bush") return bush(kind, leaf, bloom, trunk);
  if (mode === "palm") return palm(leaf, bloom);
  if (mode === "tuft") return kind === 5 ? lavender(leaf, bloom) : kind === 8 ? tulips(leaf) : cactus(leaf, bloom);
  return tree(kind, leaf, bloom, trunk, mode === "flat");
}
export function canopy(kind: number, hang: number) {
  const { crown, blooms, hooks } = plant(kind);
  if (hang) hooks.forEach((at, i) => crown.take(hanging(hang, i), at, 1, [0, Math.atan2(at[0], at[2]) * 0.7, 0]));
  return { crown: crown.build(), blooms: blooms.build(), lamps: lampAt(hooks, hang) };
}

/** The trunk, two units tall and one in radius, gently bent; `null` for what grows straight out of the soil. */
export function trunk(kind: number): T.BufferGeometry | null {
  const { mode } = species[kind];
  if (mode === "tuft") return null;
  return once(`trunk${mode}`, () => {
    const flat = mode === "flat", palmy = mode === "palm", smooth = mode === "flower";
    const g = new T.CylinderGeometry(flat ? 0.52 : palmy ? 0.72 : 1, palmy ? 1.3 : 1.55, 2, 36, palmy ? 60 : 30), p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), t = (y + 1) / 2, a = Math.atan2(p.getX(i), p.getZ(i)), ring = palmy ? Math.abs((t * 9) % 1 - 0.5) : 0;
      const bend = flat ? 1.24 * Math.sin(TAU * t) : palmy ? 1.5 * Math.sin(Math.PI * t) : 0.26 * Math.sin(Math.PI * t), k = smooth ? 1 : palmy ? 0.92 + ring * 0.26 : 1 + 0.07 * Math.sin(a * 6 + y * 3) + (t < 0.12 ? (0.12 - t) * 3 * (0.6 + 0.4 * Math.sin(a * 5)) : 0);
      p.setX(i, p.getX(i) * k + bend);
      p.setZ(i, p.getZ(i) * k);
      const shade = smooth ? 0.92 + t * 0.1 : palmy ? 0.78 + ring * 0.5 : 0.9 + 0.12 * Math.sin(a * 6 + y * 3) + 0.06 * Math.sin(a * 17 + y * 9);
      col.fill(shade, i * 3, i * 3 + 3);
    }
    g.setAttribute("color", new T.BufferAttribute(col, 3));
    g.setAttribute("finish", new T.BufferAttribute(new Float32Array(p.count).fill(smooth ? SATIN : 0), 1));
    g.computeVertexNormals();
    return g;
  });
}
