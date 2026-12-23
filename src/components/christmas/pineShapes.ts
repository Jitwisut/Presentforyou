// The Christmas tree, in several makes. Every make fills the same cone, because wishes and decorations saved in older
// gifts are placed on that outline (see orbit.ts). Heights run from 0 to about 0.94 and the widest branch is 0.33.
import * as THREE from "three";
import { Clay, GLOSS, LIT, MATTE, METAL, NEEDLES, SATIN, ball, cushion, geometry, once } from "../three/clay";
import { seeded, starPoints } from "../three/shapes";

const TIERS = [0, 1, 2, 3], TAU = Math.PI * 2;
const tierR = (i: number) => 0.305 - i * 0.049, tierY = (i: number) => 0.035 + i * 0.178, H = 0.36;
/** Height of a tier's surface at a fraction of its radius. */
const slope = (r: number) => 1 - 1.6 * r + 0.64 * r * r;

/** A closed-form sheet: `at` returns position and brightness for u, v from 0 to 1. */
function sheet(su: number, sv: number, at: (u: number, v: number) => [number, number, number, number]) {
  const n = (su + 1) * (sv + 1), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = new Uint16Array(su * sv * 6);
  for (let j = 0, k = 0; j <= sv; j++) for (let i = 0; i <= su; i++, k++) {
    const [x, y, z, s] = at(i / su, j / sv);
    pos.set([x, y, z], k * 3);
    col.fill(s, k * 3, k * 3 + 3);
    uv.set([i / su, j / sv], k * 2);
  }
  for (let j = 0, k = 0; j < sv; j++) for (let i = 0; i < su; i++, k += 6) {
    const a = j * (su + 1) + i, d = a + su + 1;
    idx.set([a, d, a + 1, a + 1, d, d + 1], k);
  }
  const g = geometry(pos, new Float32Array(n * 3), col, uv, idx);
  g.computeVertexNormals();
  return g;
}
/** Sheets that close on themselves need one normal along the seam. */
function weld(g: THREE.BufferGeometry, su: number, sv: number) {
  const n = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let j = 0; j <= sv; j++) {
    const k = j * (su + 1), l = k + su;
    a.fromBufferAttribute(n, k).add(b.fromBufferAttribute(n, l)).normalize();
    n.setXYZ(k, a.x, a.y, a.z);
    n.setXYZ(l, a.x, a.y, a.z);
  }
  return g;
}

/** One padded branch lying on a tier, from r0 to r1. */
function frond(tier: number, az: number, r0: number, r1: number, width: number, lift: number, light: number) {
  const R = tierR(tier), sin = Math.sin(az), cos = Math.cos(az);
  return sheet(6, 7, (u, v) => {
    const s = u * 2 - 1, r = r0 + (r1 - r0) * v, tip = v > 0.4 ? Math.sqrt(Math.max(0, 1 - ((v - 0.4) / 0.6) ** 2.2)) : 1;
    const side = s * width * (0.62 + 0.38 * Math.min(1, v * 2)) * tip, puff = (1 - s * s) * 0.034 * (0.55 + 0.45 * tip);
    const y = (slope(r) - 0.05 * v * v * v) * H + lift + puff - Math.abs(s) ** 3 * 0.016, out = r * R + puff * 0.55;
    const shade = light * (0.46 + 0.58 * v ** 0.8) * (1 - 0.34 * s ** 4) * (0.9 + 0.1 * tip);
    return [sin * out + cos * side, tierY(tier) + y, cos * out - sin * side, shade];
  });
}
function core(tier: number, dark = 0.4) {
  const R = tierR(tier), g = sheet(40, 5, (u, v) => {
    const a = u * TAU, r = 0.02 + v * 0.93;
    return [Math.sin(a) * r * R * 0.97, tierY(tier) + slope(r) * H - 0.012, Math.cos(a) * r * R * 0.97, dark + 0.12 * v];
  });
  return weld(g, 40, 5);
}
function fir() {
  const c = new Clay(), rnd = seeded(41);
  for (const t of TIERS) {
    c.add(core(t), "#ffffff");
    const rows: [number, number, number, number][] = [[14, 0.5, 1.09, 0], [11, 0.26, 0.8, 0.01]];
    if (t === 3) rows.push([8, 0.02, 0.5, 0.014]);
    rows.forEach(([count, r0, r1, lift], row) => {
      for (let i = 0; i < count - (t > 1 ? 2 : 0); i++) {
        const all = count - (t > 1 ? 2 : 0), az = ((i + (row % 2) * 0.5) / all) * TAU + t * 0.4 + (rnd() - 0.5) * 0.08, long = r1 * (0.9 + rnd() * 0.11);
        c.add(frond(t, az, r0, long, (tierR(t) * r1 * Math.PI * 0.76) / all * 1.2, lift, 0.88 + rnd() * 0.22), "#ffffff", [0, 0, 0], { finish: NEEDLES });
      }
    });
  }
  return c.build();
}

/** A blanket of snow over one tier, with a rounded dripping edge. */
function blanket(tier: number, reach: number, wave: number, thick: number) {
  const R = tierR(tier), turn = tier * 1.7, g = sheet(96, 8, (u, v) => {
    const a = u * TAU, w = 1 - (1 - v) ** 2;
    // rounded drips of different lengths
    const drip = Math.cos(7 * a + turn), edge = reach + wave * (0.8 * drip * Math.abs(drip) ** 0.3 + 0.35 * Math.cos(4 * a - turn * 2));
    const r = edge * w, t = thick * Math.sqrt(Math.max(0, 1 - w ** 5));
    // the slope is steep near the tip, so push out there and up further down
    const out = r * R + t * 0.72 * Math.min(1, r * 7), y = tierY(tier) + slope(r) * H + 0.037 + t * 0.62 - (v === 1 ? 0.02 : 0);
    return [Math.sin(a) * out, y, Math.cos(a) * out, 0.86 + 0.14 * (1 - w ** 8)];
  });
  return weld(g, 96, 8);
}

/** Star biscuits, largest at the bottom. */
function biscuits(c: Clay, snow: Clay, frost: number) {
  for (let i = 0; i < 10; i++) {
    const y = 0.05 + i * 0.088, r = 0.35 * (1 - i / 10.7), turn = i * 0.63, points = starPoints(1, 6, 0.74);
    const outline = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, z, 0)), true, "catmullrom", 0.4).getPoints(54).slice(0, 54).map((p) => [p.x, p.y] as [number, number]);
    c.add(cushion("biscuit", outline, 0.5), "#ffffff", [0, y, 0], { turn: [-Math.PI / 2, 0, turn], scale: [r, r, 0.118], finish: MATTE });
    if (frost !== 2) snow.add(cushion("biscuit", outline, 0.5), "#f3f9ff", [0, y + 0.026, 0], { turn: [-Math.PI / 2, 0, turn], scale: [r * (frost === 1 ? 0.97 : 0.88), r * (frost === 1 ? 0.97 : 0.88), 0.092], finish: SATIN });
  }
}
/** Woolly balls wound up a cone. */
function pompoms(c: Clay, snow: Clay, frost: number) {
  const rnd = seeded(7), wool = once("wool", () => {
    const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new THREE.Vector3(), col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = Math.sin(v.x * 17) * Math.sin(v.y * 15 + 1) * Math.sin(v.z * 16);
      col.fill(0.9 + 0.22 * k, i * 3, i * 3 + 3);
      v.multiplyScalar(1 + 0.075 * k);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    // the normals of a plain ball keep the wool soft
    return g;
  });
  c.add(core(0, 0.35), "#ffffff");
  for (let row = 0; row < 9; row++) {
    const h = row / 9, y = 0.075 + h * 0.8, R = 0.272 * (1 - h) + 0.012, r = 0.062 - h * 0.022, count = Math.max(3, Math.round((TAU * R) / (r * 1.62)));
    for (let i = 0; i < count; i++) {
      const a = ((i + (row % 2) / 2) / count) * TAU, s = 0.82 + rnd() * 0.26, at: [number, number, number] = [Math.sin(a) * R, y + (rnd() - 0.5) * 0.012, Math.cos(a) * R];
      c.add(wool, new THREE.Color(s, s, s).getStyle(), at, { scale: r * (0.94 + rnd() * 0.14), turn: [rnd() * 6, rnd() * 6, 0] });
      if (frost === 1 || (frost !== 2 && (i + row) % 3 === 0)) snow.add(ball(12), "#f3f9ff", [at[0] * 1.03, at[1] + r * 0.42, at[2] * 1.03], { scale: [r * 0.82, r * 0.72, r * 0.82] });
    }
  }
  c.add(wool, "#ffffff", [0, 0.885, 0], { scale: 0.04 });
}
/** One wide satin ribbon wound from the pot to the top. */
function ribbon(c: Clay, snow: Clay, frost: number) {
  const turns = 5.6, seg = 260;
  const band = (from: number, to: number, out: number, bright: number) => sheet(6, seg, (u, v) => {
    const a = Math.PI - v * turns * TAU, h = Math.max(0, v - 0.09) * 0.945, R = (0.325 * (1 - v) + 0.012) * (1 + 0.05 * Math.cos(a * 4)), w = 0.158 * (1 - v * 0.42), k = from + (to - from) * u;
    const r = R + Math.sin(k * Math.PI) * 0.016 - k * w * 0.3 + out, y = 0.03 + h + k * w;
    return [Math.sin(a) * r, y, Math.cos(a) * r, bright * (0.68 + 0.36 * Math.sin((0.12 + k * 0.7) * Math.PI))];
  });
  c.add(core(0, 0.32), "#ffffff").add(core(2, 0.32), "#ffffff");
  c.add(band(1, 0, 0, 1), "#ffffff", [0, 0, 0], { finish: SATIN });
  snow.add(band(0.1, 0, 0.004, 1), "#ffd27a", [0, 0, 0], { finish: METAL }).add(band(1, 0.9, 0.004, 1), "#ffd27a", [0, 0, 0], { finish: METAL });
  if (frost !== 2) snow.add(band(frost === 1 ? 0.86 : 0.86, frost === 1 ? 0.45 : 0.68, 0.006, 1.05), "#f3f9ff");
}
/** Four fans of pleated paper. */
function paper(c: Clay, snow: Clay, frost: number) {
  const pleat = (tier: number, from: number, to: number, out: number) => {
    const R = tierR(tier), folds = 26 - tier * 3, su = folds * 2;
    const flat = sheet(su, 1, (u, v) => {
      const i = Math.round(u * su), a = u * TAU, r = from + (to - from) * v, d = i % 2 ? 1 : 0.86;
      return [Math.sin(a) * (r * R * 1.08 * d + out), tierY(tier) + (1 - r * 0.96) * H + out * 0.5, Math.cos(a) * (r * R * 1.08 * d + out), (i % 2 ? 1.04 : 0.72) * (0.76 + 0.24 * v)];
    }).toNonIndexed();
    flat.computeVertexNormals(); // crisp folds
    return flat;
  };
  for (const t of TIERS) {
    c.add(pleat(t, 0.02, 1.02, 0), "#ffffff");
    if (frost !== 2) snow.add(pleat(t, frost === 1 ? 0.66 : 0.86, 1.03, 0.003), "#f3f9ff");
  }
}

export interface PineShape { body: THREE.BufferGeometry; trim: THREE.BufferGeometry }
/** `body` takes the theme's colour, `trim` (snow, icing, gold edges) keeps its own. Both are kept, so never dispose them. */
export function pineShape(style: number, frost: number, star: boolean): PineShape {
  const key = `${style}/${frost}/${star}`;
  const body = once(`pine${style === 0 ? 0 : key}`, () => {
    if (!style) return fir();
    return bodies(style, frost).c.build();
  });
  const trim = once(`trim${key}`, () => {
    const c = style ? bodies(style, frost).snow : new Clay();
    if (!style && frost !== 2) {
      const heavy = frost === 1 || frost === 4, icing = frost === 3 ? "#ffb9d2" : "#f2f9ff";
      for (const t of TIERS) c.add(blanket(t, heavy ? 0.9 : 0.64, heavy ? 0.07 : 0.085, 0.032), icing, [0, 0, 0], { finish: frost === 3 ? GLOSS : MATTE });
    }
    if (frost === 3 || frost === 4) sprinkle(c, frost);
    // an empty trim would have no position attribute to draw
    if (star || (frost === 2 && style !== 3)) c.add(cushion("star", starPoints(1, 5, 0.47), 0.3), "#ffc13d", [0, star ? 0.955 : 0.5, 0], { scale: star ? 0.09 : 0.001, turn: [0, -0.16, 0], finish: star ? LIT : MATTE });
    return c.build();
  });
  return { body, trim };
}
function bodies(style: number, frost: number) {
  const c = new Clay(), snow = new Clay();
  [biscuits, pompoms, ribbon, paper][style - 1](c, snow, frost);
  return { c, snow };
}
/** Sugar strands (3) or gold dust (4) scattered over the icing. */
function sprinkle(c: Clay, frost: number) {
  const rnd = seeded(97), hues = frost === 3 ? ["#ff5d7e", "#ffd35e", "#7fd8ff", "#8ee0a8", "#ffffff"] : ["#ffcf57", "#ffe9a8"];
  for (let i = 0; i < 150; i++) {
    const t = Math.floor(rnd() * 4), a = rnd() * TAU, r = 0.3 + rnd() * (frost === 3 ? 0.28 : 0.52), out = r * tierR(t) + 0.03, y = tierY(t) + slope(r) * H + 0.045;
    const at: [number, number, number] = [Math.sin(a) * out, y, Math.cos(a) * out];
    if (frost === 3) c.add(ball(8), hues[i % hues.length], at, { scale: [0.0045, 0.013, 0.0045], turn: [rnd() * 3, rnd() * 3, rnd() * 3] });
    else c.add(ball(8), hues[i % 2], at, { scale: 0.0036 + rnd() * 0.003, finish: METAL });
  }
}
/** Light bulbs over one small tree. */
export function bulbs() {
  const out: [number, number, number][] = [];
  for (let row = 0; row < 4; row++) {
    const n = 18 - row * 3;
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n + row * 0.43, h = 0.15 + 0.12 * Math.cos(3 * a + row), r = tierR(row) * (1.1 - h * 0.95);
      out.push([r * Math.sin(a), tierY(row) + h * H + 0.01, r * Math.cos(a)]);
    }
  }
  return out;
}
