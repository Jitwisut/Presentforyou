// Procedural flower geometry. No model files to download: every flower is built in code from smooth,
// curved petal surfaces (cupped, curled, ruffled) and a few primitives, merged into one or two geometries
// per kind, then cached and shared by every stem of that kind.
//
// Every geometry carries a `color` attribute used as a shading multiplier (darker towards petal bases and
// flower centres) — the material colour is what the user picked; vertex colours only add depth.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { FlowerKind, Stem } from "@/lib/bouquet";
import { LAYOUT } from "./layout";

export type PartRole = "petal" | "center" | "green" | "white" | "dark";
export type PartFinish = "petal" | "leaf" | "matte" | "glaze";
export interface FlowerPart { geo: THREE.BufferGeometry; role: PartRole; color?: string; finish?: PartFinish }

const Y = new THREE.Vector3(0, 1, 0);
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const lerp = THREE.MathUtils.lerp;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ================================================================ helpers */

/** Give a geometry a uniform (or per-vertex computed) shading colour. */
function shade(g: THREE.BufferGeometry, fn: number | ((x: number, y: number, z: number) => number)) {
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const s = typeof fn === "number" ? fn : fn(p.getX(i), p.getY(i), p.getZ(i));
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = s;
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}

/** Merge keeping each part's own (smooth) normals. Attribute sets are normalised first. */
export function merge(list: THREE.BufferGeometry[]) {
  const mixed = list.some((g) => !g.index) && list.some((g) => g.index);
  const prepared = list.map((g0) => {
    let g = g0;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.color) shade(g, 1);
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) g.deleteAttribute(k);
    if (mixed && g.index) g = g.toNonIndexed();
    return g;
  });
  return mergeGeometries(prepared, false)!;
}

function ball(r: number, x = 0, y = 0, z = 0, seg = 12): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(r, seg, Math.max(4, Math.round(seg * 0.7)));
  g.translate(x, y, z);
  return g;
}

/** A smooth tube along points (stalks, twigs, filaments). */
function stalk(pts: THREE.Vector3[], r: number, seg = 16, radial = 6, taper = 0.6) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.TubeGeometry(curve, seg, r, radial, false);
  // taper towards the end
  const p = g.attributes.position;
  const n = radial + 1;
  for (let i = 0; i <= seg; i++) {
    const k = 1 - (i / seg) * (1 - taper);
    const c = curve.getPointAt(i / seg);
    for (let j = 0; j < n; j++) {
      const idx = i * n + j;
      p.setXYZ(idx, c.x + (p.getX(idx) - c.x) * k, c.y + (p.getY(idx) - c.y) * k, c.z + (p.getZ(idx) - c.z) * k);
    }
  }
  g.computeVertexNormals();
  return g;
}

/* ================================================================ the petal */

interface PetalOpts {
  /** half width at the widest point */
  w: number;
  len: number;
  /** across-width curvature: 0 flat, 1 deep U (edges come in towards the flower centre) */
  cup?: number;
  /** lengthwise bend: negative bends the whole petal inwards (closing), positive outwards */
  bend?: number;
  /** how far the tip rolls back outwards */
  curl?: number;
  /** 0..1 along the length where the petal is widest */
  widest?: number;
  /** width at the base as a fraction of w */
  base?: number;
  tip?: "round" | "point" | "notch" | "frill";
  /** edge waviness (fraction of w) */
  ruffle?: number;
  ruffleFreq?: number;
  /** rotation of the cross-section along the length (swirled petals) */
  twist?: number;
  /** the upper side edges roll back outwards (the lip of a rose petal) */
  edgeRoll?: number;
  segU?: number;
  segV?: number;
  /** shading multiplier at the base → tip */
  shadeBase?: number;
  shadeTip?: number;
  seed?: number;
}

/**
 * One petal as a parametric surface: base at the origin, growing along +Y, front facing +Z.
 * u ∈ [-1, 1] across, v ∈ [0, 1] along. Rendered double sided.
 */
function petal(o: PetalOpts): THREE.BufferGeometry {
  const su = o.segU ?? 8, sv = o.segV ?? 10;
  const cup = o.cup ?? 0.4, bend = o.bend ?? 0, curl = o.curl ?? 0, widest = o.widest ?? 0.55, base = o.base ?? 0.2;
  const tip = o.tip ?? "round", ruffle = o.ruffle ?? 0, rf = o.ruffleFreq ?? 4, twist = o.twist ?? 0, roll = o.edgeRoll ?? 0;
  const sb = o.shadeBase ?? 0.72, st = o.shadeTip ?? 1, seed = o.seed ?? 0;

  // centre line in the YZ plane, integrated from the bend angle φ(s)
  const N = 48;
  const phi = (s: number) => bend * s + curl * Math.pow(Math.max(0, (s - 0.35) / 0.65), 2);
  const line: { p: THREE.Vector2; a: number }[] = [{ p: new THREE.Vector2(0, 0), a: phi(0) }];
  for (let i = 1; i <= N; i++) {
    const a = phi((i - 0.5) / N);
    const prev = line[i - 1].p;
    line.push({ p: new THREE.Vector2(prev.x + Math.cos(a) * (o.len / N), prev.y + Math.sin(a) * (o.len / N)), a: phi(i / N) });
  }
  const at = (s: number) => {
    const f = Math.min(N, Math.max(0, s * N));
    const i = Math.min(N - 1, Math.floor(f));
    const t = f - i;
    return { y: lerp(line[i].p.x, line[i + 1].p.x, t), z: lerp(line[i].p.y, line[i + 1].p.y, t), a: lerp(line[i].a, line[i + 1].a, t) };
  };

  const halfWidth = (v: number) => {
    if (v <= widest) return lerp(base, 1, Math.sin((v / widest) * Math.PI * 0.5));
    const t = (v - widest) / (1 - widest);
    switch (tip) {
      case "point": return Math.pow(1 - t, 1.1) * (1 + 0.25 * t);
      case "notch":
      case "frill": return Math.pow(Math.max(0, 1 - Math.pow(t, 3.2)), 0.5);
      default: return Math.sqrt(Math.max(0, 1 - t * t));
    }
  };
  const lenScale = (u: number) => {
    if (tip === "notch") return 1 - 0.09 * Math.pow(0.5 + 0.5 * Math.cos(u * Math.PI * 3), 2) * (1 - Math.abs(u) * 0.4);
    if (tip === "frill") return 1 - 0.1 * (0.5 + 0.5 * Math.sin(u * Math.PI * 4.5 + seed));
    return 1;
  };

  const pos: number[] = [], col: number[] = [], uv: number[] = [];
  for (let j = 0; j <= sv; j++) {
    const v = j / sv;
    for (let i = 0; i <= su; i++) {
      const u = (i / su) * 2 - 1;
      const s = v * lenScale(u);
      const c = at(s);
      const hw = halfWidth(v) * o.w;
      let x = u * hw;
      let z = -cup * hw * u * u + roll * hw * Math.pow(Math.abs(u), 3) * smooth(0.35, 1, v);
      if (ruffle) {
        const edge = Math.max(Math.pow(Math.abs(u), 2), Math.pow(v, 3));
        z += ruffle * o.w * Math.sin(rf * Math.PI * u + v * 6 + seed) * edge;
        if (tip === "frill") z += ruffle * 0.6 * o.w * Math.sin(u * Math.PI * 9 + seed * 2) * Math.pow(v, 4);
      }
      if (twist) {
        const ta = twist * v;
        const x2 = x * Math.cos(ta) - z * Math.sin(ta);
        z = x * Math.sin(ta) + z * Math.cos(ta);
        x = x2;
      }
      // frame: tangent T = (cos a, sin a) in (y, z); normal Nn = (-sin a, cos a)
      const py = c.y - Math.sin(c.a) * z;
      const pz = c.z + Math.cos(c.a) * z;
      pos.push(x, py, pz);
      // Deeper folds receive less light. A thin rim catches more light.
      const rim = smooth(0.83, 1, Math.max(v, Math.abs(u)));
      const sh = lerp(sb * 0.74, st, smooth(0, 0.8, v)) * (1 + 0.07 * rim);
      const vein = 0.025 * Math.cos(10 * u + v * 2 + seed) * (1 - v);
      col.push(sh + vein, sh * (0.92 + 0.08 * v) + vein, sh * (0.96 + 0.04 * v));
      uv.push(i / su, v);
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < sv; j++)
    for (let i = 0; i < su; i++) {
      const a = j * (su + 1) + i, b = a + 1, c = a + su + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Place a petal: spin around its own axis, tilt outward from vertical, push out, then turn around Y. */
function place(g: THREE.BufferGeometry, tilt: number, az: number, offset = 0, y = 0, spin = 0) {
  const m = new THREE.Matrix4()
    .makeRotationY(az)
    .multiply(new THREE.Matrix4().makeTranslation(0, y, offset))
    .multiply(new THREE.Matrix4().makeRotationX(tilt))
    .multiply(new THREE.Matrix4().makeRotationY(spin));
  g.applyMatrix4(m);
  return g;
}

function ring(count: number, make: (i: number) => THREE.BufferGeometry, tilt: number, offset = 0, y = 0, azShift = 0, spin = 0) {
  const out: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const phase = i * GOLDEN + azShift;
    const g = make(i);
    const length = 1 + 0.045 * Math.sin(phase);
    g.scale(1, length, 1);
    out.push(place(g, tilt + 0.055 * Math.cos(phase), (i / count) * Math.PI * 2 + azShift, offset, y, spin + 0.07 * Math.sin(phase)));
  }
  return out;
}

/** A domed flower centre with a fine bumpy surface (florets). */
function disc(r: number, h: number, bump: number, shadeRim = 0.75, freq = 90) {
  const g = new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  g.scale(r, h, r);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = Math.sin(x * freq) * Math.sin(z * freq) * bump * (y / h);
    p.setXYZ(i, x, y + n, z);
  }
  g.computeVertexNormals();
  shade(g, (x, y) => lerp(shadeRim, 1, Math.min(1, y / h)));
  return g;
}

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Fibonacci points on a spherical cap (0 = top only, 1 = full hemisphere). */
function capPoints(n: number, cap: number) {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / Math.max(1, n - 1)) * cap;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = i * GOLDEN;
    out.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  return out;
}

function sepals(count: number, len: number, y = 0) {
  return ring(count, () => petal({ w: len * 0.22, len, cup: 0.35, curl: 0.7, widest: 0.35, base: 0.5, tip: "point", segU: 4, segV: 6, shadeBase: 0.7 }), 1.95, 0.02, y, 0.3);
}

/* ================================================================ the flowers */

function build(kind: FlowerKind): FlowerPart[] {
  const rnd = seeded(kind.length * 977 + kind.charCodeAt(0));
  switch (kind) {
    case "rose": {
      // bud core → inner → middle → outer ring; inner petals wrap tight, outer ones open with rolled lips
      const layers = [
        { n: 3, w: 0.085, len: 0.15, cup: 1.45, bend: -0.55, curl: 0.05, roll: 0, tilt: 0.02, off: 0.004, y: 0.05, sb: 0.5 },
        { n: 5, w: 0.115, len: 0.18, cup: 1.1, bend: -0.32, curl: 0.3, roll: 0.25, tilt: 0.22, off: 0.018, y: 0.035, sb: 0.55 },
        { n: 5, w: 0.145, len: 0.21, cup: 0.82, bend: -0.12, curl: 0.62, roll: 0.45, tilt: 0.58, off: 0.034, y: 0.015, sb: 0.6 },
        { n: 6, w: 0.165, len: 0.23, cup: 0.6, bend: 0.02, curl: 0.95, roll: 0.55, tilt: 1.0, off: 0.048, y: -0.01, sb: 0.66 },
      ];
      const p: THREE.BufferGeometry[] = [];
      layers.forEach((L, li) =>
        p.push(...ring(L.n, (i) => petal({
          w: L.w * (0.94 + rnd() * 0.12), len: L.len * (0.95 + rnd() * 0.1), cup: L.cup, bend: L.bend, curl: L.curl, edgeRoll: L.roll,
          widest: 0.6, base: 0.38, segU: 12, segV: 12, shadeBase: L.sb, shadeTip: li === 0 ? 0.88 : 1, seed: i + li * 7,
        }), L.tilt + (rnd() - 0.5) * 0.08, L.off, L.y, li * 0.9 + rnd() * 0.3)),
      );
      const calyx = merge([...sepals(5, 0.13, 0.0), ball(0.045, 0, -0.005, 0, 12)]);
      return [{ geo: merge(p), role: "petal" }, { geo: calyx, role: "green", color: "#6FA877", finish: "leaf" }];
    }
    case "peony": {
      const p: THREE.BufferGeometry[] = [];
      const N = 32;
      for (let i = 0; i < N; i++) {
        const t = i / (N - 1);
        const g = petal({
          w: lerp(0.09, 0.18, t), len: lerp(0.12, 0.22, t), cup: lerp(1.1, 0.6, t), bend: lerp(-0.35, 0.02, t), curl: lerp(0.05, 0.5, t),
          edgeRoll: lerp(0, 0.3, t), widest: 0.66, base: 0.38, ruffle: lerp(0.12, 0.09, t), ruffleFreq: 3, segU: 10, segV: 9,
          shadeBase: lerp(0.55, 0.7, t), shadeTip: lerp(0.9, 1, t), seed: i * 1.7,
        });
        p.push(place(g, lerp(0.2, 1.42, Math.pow(t, 0.85)), i * GOLDEN, lerp(0.012, 0.07, t), lerp(0.07, -0.02, t), (rnd() - 0.5) * 0.4));
      }
      return [{ geo: merge(p), role: "petal" }, { geo: merge(sepals(5, 0.14, 0.0)), role: "green", color: "#6FA877", finish: "leaf" }];
    }
    case "tulip": {
      const mk = (w: number, len: number) => () => petal({ w, len, cup: 0.85, bend: -0.26, curl: 0.12, widest: 0.64, base: 0.42, segU: 14, segV: 14, shadeBase: 0.66 });
      const p = ring(3, mk(0.17, 0.42), 0.24, 0.042);
      p.push(...ring(3, mk(0.16, 0.39), 0.15, 0.028, 0.005, Math.PI / 3));
      const pistil = merge([stalk([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.12, 0)], 0.014, 4, 8, 0.9), ball(0.022, 0, 0.13, 0, 10)]);
      return [{ geo: merge(p), role: "petal" }, { geo: pistil, role: "center", color: "#E9DC9B", finish: "matte" }];
    }
    case "daisy": {
      const mk = (len: number) => (i: number) => petal({ w: 0.03, len, cup: 0.4, curl: 0.3, widest: 0.62, base: 0.45, segU: 4, segV: 8, shadeBase: 0.72, seed: i });
      const p = ring(22, mk(0.27), 1.36, 0.06, 0.01);
      p.push(...ring(16, mk(0.24), 1.2, 0.052, 0.02, Math.PI / 16));
      return [
        { geo: merge(p), role: "petal" },
        { geo: disc(0.085, 0.05, 0.006), role: "center", color: "#FFC93C", finish: "matte" },
      ];
    }
    case "sunflower": {
      const mk = (len: number) => (i: number) => petal({ w: 0.05, len, cup: 0.5, curl: 0.35, widest: 0.42, base: 0.35, tip: "point", segU: 5, segV: 9, shadeBase: 0.7, seed: i });
      const p = ring(22, mk(0.27), 1.32, 0.15);
      p.push(...ring(22, mk(0.24), 1.12, 0.14, 0.012, Math.PI / 22));
      const seeds: THREE.BufferGeometry[] = [disc(0.17, 0.05, 0.0, 0.6)];
      for (let i = 0; i < 150; i++) {
        const rr = Math.sqrt(i / 150) * 0.16;
        const a = i * GOLDEN;
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        const y = 0.05 * Math.sqrt(Math.max(0, 1 - (rr / 0.17) ** 2));
        seeds.push(shade(ball(0.0085, x, y, z, 6), lerp(0.55, 1.05, rr / 0.16)));
      }
      return [
        { geo: merge(p), role: "petal" },
        { geo: merge(seeds), role: "dark", color: "#6B4423", finish: "matte" },
      ];
    }
    case "carnation": {
      const p: THREE.BufferGeometry[] = [];
      const N = 34;
      for (let i = 0; i < N; i++) {
        const t = i / (N - 1);
        const g = petal({
          w: lerp(0.06, 0.095, t), len: lerp(0.1, 0.16, t), cup: 0.5, bend: lerp(-0.2, 0, t), curl: lerp(0.15, 0.7, t),
          widest: 0.72, base: 0.3, tip: "frill", ruffle: 0.28, ruffleFreq: 7, segU: 14, segV: 7,
          shadeBase: lerp(0.55, 0.7, t), seed: i * 2.3,
        });
        p.push(place(g, lerp(0.3, 1.38, t), i * GOLDEN, lerp(0.012, 0.06, t), lerp(0.07, 0.0, t)));
      }
      return [{ geo: merge(p), role: "petal" }, { geo: merge(sepals(5, 0.12, 0.0)), role: "green", color: "#7DB58A", finish: "leaf" }];
    }
    case "lisianthus": {
      const outer = ring(5, () => petal({ w: 0.14, len: 0.28, cup: 0.7, curl: 0.45, widest: 0.62, base: 0.25, twist: 0.25, segU: 12, segV: 12, shadeBase: 0.66 }), 0.62, 0.03, 0, 0, 0.35);
      const inner = ring(5, () => petal({ w: 0.11, len: 0.2, cup: 0.95, bend: -0.2, curl: 0.15, widest: 0.6, base: 0.3, twist: 0.2, segU: 10, segV: 10, shadeBase: 0.58 }), 0.3, 0.02, 0.01, Math.PI / 5, 0.35);
      const stamens: THREE.BufferGeometry[] = [stalk([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.1, 0)], 0.008, 4, 6, 0.8), ball(0.018, 0, 0.11, 0, 10)];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        stamens.push(ball(0.012, Math.cos(a) * 0.028, 0.085, Math.sin(a) * 0.028, 8));
      }
      return [
        { geo: merge([...outer, ...inner]), role: "petal" },
        { geo: merge(stamens), role: "center", color: "#C7E59A", finish: "matte" },
      ];
    }
    case "cosmos": {
      const p = ring(8, (i) => petal({ w: 0.085, len: 0.27, cup: 0.2, curl: 0.18, widest: 0.74, base: 0.2, tip: "notch", ruffle: 0.06, ruffleFreq: 3, segU: 12, segV: 9, shadeBase: 0.68, seed: i }), 1.42, 0.045, 0.012);
      const center: THREE.BufferGeometry[] = [disc(0.05, 0.035, 0.004, 0.7, 140)];
      for (let i = 0; i < 22; i++) {
        const a = i * GOLDEN, rr = 0.045 + (i % 2) * 0.006;
        center.push(shade(ball(0.006, Math.cos(a) * rr, 0.025, Math.sin(a) * rr, 6), 0.9));
      }
      return [
        { geo: merge(p), role: "petal" },
        { geo: merge(center), role: "center", color: "#FFC93C", finish: "matte" },
      ];
    }
    case "lily": {
      const mk = (w: number) => (i: number) => petal({ w, len: 0.42, cup: 0.42, curl: 1.55, widest: 0.38, base: 0.25, tip: "point", ruffle: 0.07, ruffleFreq: 3, segU: 8, segV: 16, shadeBase: 0.7, seed: i });
      const p = ring(3, mk(0.08), 0.66, 0.02);
      p.push(...ring(3, mk(0.09), 0.58, 0.02, 0.01, Math.PI / 3));
      const filaments: THREE.BufferGeometry[] = [];
      const anthers: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.2;
        const end = new THREE.Vector3(Math.cos(a) * 0.1, 0.27, Math.sin(a) * 0.1);
        filaments.push(stalk([new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(Math.cos(a) * 0.04, 0.16, Math.sin(a) * 0.04), end], 0.0045, 10, 5, 0.8));
        const an = new THREE.CapsuleGeometry(0.009, 0.03, 4, 8);
        an.rotateZ(Math.PI / 2);
        an.rotateY(-a + Math.PI / 2);
        an.translate(end.x, end.y + 0.008, end.z);
        anthers.push(an);
      }
      filaments.push(stalk([new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0.01, 0.18, 0), new THREE.Vector3(0.02, 0.3, 0.01)], 0.006, 10, 6, 0.9), ball(0.014, 0.02, 0.305, 0.01, 10));
      return [
        { geo: merge(p), role: "petal" },
        { geo: merge(anthers), role: "dark", color: "#B5651D", finish: "matte" },
        { geo: merge(filaments), role: "green", color: "#D9E8B5", finish: "leaf" },
      ];
    }
    case "hydrangea": {
      const parts: THREE.BufferGeometry[] = [shade(ball(0.17, 0, 0.08, 0, 20), 0.45)];
      for (const d of capPoints(58, 1.35)) {
        const pos = d.clone().multiplyScalar(0.215);
        const q = new THREE.Quaternion().setFromUnitVectors(Y, d);
        const s = 0.85 + rnd() * 0.15;
        const twist = rnd() * Math.PI;
        const floret = ring(4, () => shade(petal({ w: 0.034, len: 0.07, cup: 0.3, curl: 0.25, widest: 0.6, base: 0.35, segU: 4, segV: 4, shadeBase: 0.78 * s, shadeTip: s }), (x, y) => s * lerp(0.78, 1, Math.min(1, y / 0.03))), 1.25, 0.008, 0, twist);
        floret.push(shade(ball(0.008, 0, 0.012, 0, 6), 0.75));
        floret.forEach((g) => {
          g.applyQuaternion(q);
          g.translate(pos.x, pos.y + 0.08, pos.z);
          parts.push(g);
        });
      }
      return [{ geo: merge(parts), role: "petal" }];
    }
    case "lavender": {
      const buds: THREE.BufferGeometry[] = [];
      const levels = 11;
      for (let l = 0; l < levels; l++) {
        const t = l / (levels - 1);
        const y = 0.06 + Math.pow(t, 0.85) * 0.5;
        const n = l > levels - 3 ? 3 : 5;
        const r = 0.024 * (1 - t * 0.6);
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2 + l * 0.7;
          const s = 0.019 * (1 - t * 0.4) * (0.85 + rnd() * 0.3);
          const b = new THREE.SphereGeometry(1, 10, 8);
          b.scale(s, s * 1.5, s);
          b.rotateZ(-0.55);
          b.rotateY(-a);
          b.translate(Math.cos(a) * r, y + (rnd() - 0.5) * 0.012, Math.sin(a) * r);
          buds.push(shade(b, 0.72 + rnd() * 0.28));
        }
      }
      buds.push(shade(ball(0.012, 0, 0.585, 0, 10), 0.9));
      const stem = stalk([new THREE.Vector3(0, -0.02, 0), new THREE.Vector3(0, 0.5, 0)], 0.007, 8, 6, 0.6);
      return [{ geo: merge(buds), role: "petal" }, { geo: stem, role: "green", color: "#86B88F", finish: "leaf" }];
    }
    case "babysbreath": {
      const dots: THREE.BufferGeometry[] = [];
      const twigs: THREE.BufferGeometry[] = [];
      for (let b = 0; b < 6; b++) {
        const a = (b / 6) * Math.PI * 2 + rnd();
        const tipPt = new THREE.Vector3(Math.cos(a) * (0.12 + rnd() * 0.08), 0.18 + rnd() * 0.12, Math.sin(a) * (0.12 + rnd() * 0.08));
        twigs.push(stalk([new THREE.Vector3(0, 0, 0), tipPt.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.04, 0)), tipPt], 0.004, 8, 5, 0.6));
        for (let k = 0; k < 6; k++) {
          const c = tipPt.clone().add(new THREE.Vector3((rnd() - 0.5) * 0.12, (rnd() - 0.3) * 0.08, (rnd() - 0.5) * 0.12));
          twigs.push(stalk([tipPt, c], 0.0025, 3, 4, 0.7));
          for (let m = 0; m < 4; m++) dots.push(shade(ball(0.011, c.x + (rnd() - 0.5) * 0.018, c.y + (rnd() - 0.5) * 0.014, c.z + (rnd() - 0.5) * 0.018, 5), 0.82 + rnd() * 0.18));
        }
      }
      return [
        { geo: merge(dots), role: "petal" },
        { geo: merge(twigs), role: "green", color: "#8DBF8F", finish: "leaf" },
      ];
    }
    case "eucalyptus": {
      const parts: THREE.BufferGeometry[] = [];
      const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.02, 0.3, 0.01), new THREE.Vector3(-0.01, 0.6, 0.02), new THREE.Vector3(0.03, 0.82, 0)];
      const curve = new THREE.CatmullRomCurve3(pts);
      parts.push(shade(stalk(pts, 0.009, 20, 6, 0.4), 0.6));
      for (let i = 0; i < 14; i++) {
        const t = 0.06 + (i / 14) * 0.9;
        const c = curve.getPointAt(t);
        const s = 0.13 - i * 0.0055;
        const leaf = petal({ w: s * 0.52, len: s, cup: 0.2, curl: 0.2, widest: 0.5, base: 0.1, segU: 10, segV: 9, shadeBase: 0.74 });
        place(leaf, 1.05 + (i % 2) * 0.2, i * 2.4, 0.0, 0, 0);
        leaf.translate(c.x, c.y, c.z);
        parts.push(leaf);
      }
      return [{ geo: merge(parts), role: "petal", finish: "leaf" }];
    }
    case "fern": {
      const parts: THREE.BufferGeometry[] = [];
      const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.35, 0.04), new THREE.Vector3(0, 0.7, 0.16), new THREE.Vector3(0, 0.88, 0.3)];
      const curve = new THREE.CatmullRomCurve3(pts);
      parts.push(shade(stalk(pts, 0.007, 20, 5, 0.3), 0.65));
      for (let i = 0; i < 16; i++) {
        const t = 0.1 + (i / 16) * 0.86;
        const c = curve.getPointAt(t);
        const tan = curve.getTangentAt(t);
        const len = 0.2 * (1 - (i / 18) ** 1.4);
        for (const side of [-1, 1]) {
          const leaf = petal({ w: 0.024, len, cup: 0.35, curl: 0.25, widest: 0.32, base: 0.5, tip: "point", segU: 4, segV: 6, shadeBase: 0.75 });
          leaf.rotateZ(side * 1.1);
          leaf.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, tan));
          leaf.translate(c.x, c.y, c.z);
          parts.push(leaf);
        }
      }
      return [{ geo: merge(parts), role: "petal", finish: "leaf" }];
    }
  }
}

const cache = new Map<FlowerKind, FlowerPart[]>();
export function flowerParts(kind: FlowerKind) {
  let parts = cache.get(kind);
  if (!parts) {
    parts = build(kind);
    cache.set(kind, parts);
  }
  return parts;
}

// A cached spray below each bloom fills gaps without adding pick targets or draw calls.
function leafSpray() {
  const parts = [0, 1, 2, 3].map(i => {
    const leaf = petal({ w: 0.117, len: 0.38 + 0.045 * (i % 2), cup: 0.5, curl: 0.48,
      widest: 0.46, twist: 0.25, tip: "point", segU: 4, segV: 7 });
    const { uv, color, position } = leaf.attributes;
    for (let j = 0; j < uv.count; j++) {
      const v = uv.getY(j), mid = uv.getX(j) === 0.5;
      const light = (0.32 + 0.56 * v + (mid ? 0.12 : 0)) * (1 - 0.06 * i);
      color.setXYZ(j, light * 0.72, light, light * 0.77);
      if (mid) position.setZ(j, position.getZ(j) + 0.018 * Math.sin(Math.PI * v));
    }
    leaf.computeVertexNormals();
    return place(leaf, 0.91 + 0.13 * i, i * 1.61, 0, 0, 0.2);
  });
  return merge(parts);
}
let spray: THREE.BufferGeometry | undefined;

export function wrappedStemGeometry(stem: Stem, head: THREE.Vector3, green: boolean, tieY: number) {
  const tie = new THREE.Vector3(0, tieY, 0);
  const tube = new THREE.TubeGeometry(new THREE.LineCurve3(head, tie), 2, 0.014, 7, false);
  if (green) return shade(tube, 0.76);
  const base = head.clone().lerp(tie, Math.min(0.38, 0.155 / head.distanceTo(tie)));
  const leaves = (spray ??= leafSpray()).clone();
  const scale = Math.min(stem.scale, 1.15);
  leaves.scale(scale, scale, scale).rotateY(stem.theta).translate(base.x, base.y, base.z);
  return merge([shade(tube, 0.68), leaves]);
}

export function exposedStemGeometry(stem: Stem, head: THREE.Vector3, green: boolean, tieY: number, bottomY: number) {
  // Keep each cut end and leaf position stable while the flower is edited or moved.
  let hash = 0;
  for (const char of stem.id) hash = Math.imul(hash, 31) + char.charCodeAt(0);
  const t = (hash >>> 0) / 0x100000000;
  const angle = t * Math.PI * 2;
  const x = Math.cos(angle), z = Math.sin(angle);
  const base = new THREE.Vector3(x * 0.13 - head.x * 0.08, bottomY + t * 0.15, z * 0.12 - head.z * 0.08);
  const tie = new THREE.Vector3(x * 0.055, tieY, z * 0.055);
  const mid = tie.clone().lerp(head, 0.56).add(new THREE.Vector3(x * 0.035, 0, 0.04));
  mid.y = Math.max(mid.y, tieY + 0.22);
  const curve = new THREE.CatmullRomCurve3([base, tie, mid, head]);
  const tube = new THREE.TubeGeometry(curve, 24, green ? 0.012 : 0.017, 8, false);
  if (green) return tube;

  const leaf = petal({ w: 0.052, len: 0.25, cup: 0.28, curl: 0.48, widest: 0.45, tip: "point", segU: 6, segV: 10, shadeBase: 0.65 });
  const leafBase = curve.getPointAt(0.52 + t * 0.19);
  place(leaf, 0.98, (x < 0 ? -1 : 1) * (0.9 + t * 0.48));
  leaf.translate(leafBase.x, leafBase.y, leafBase.z);
  const crown = (spray ??= leafSpray()).clone();
  const basePoint = curve.getPointAt(0.91);
  crown.scale(0.82, 0.82, 0.82).rotateY(angle).translate(basePoint.x, basePoint.y, basePoint.z);
  return merge([tube, leaf, crown]);
}

/* ================================================================ wrapping paper */

/** Lathe with paper pleats that deepen towards the top and a rim that rises at every fold. */
function pleatedLathe(prof: THREE.Vector2[], segs: number, pleats: number, amp: number, rimLift: number, phase: number, rimTilt: number) {
  const g = new THREE.LatheGeometry(prof, segs);
  const p = g.attributes.position;
  const yMin = prof[0].y, yMax = prof[prof.length - 1].y;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-5) continue;
    const a = Math.atan2(x, z);
    // the smoothed profile can overshoot its end points a hair: clamp, or pow() of a negative gives NaN
    const h = Math.min(1, Math.max(0, (y - yMin) / (yMax - yMin)));
    const s = Math.sin(a * pleats + phase + (1 - h) * 2.8);
    const fold = Math.sign(s) * Math.pow(Math.abs(s), 0.55);
    const rr = r + amp * Math.pow(h, 1.2) * fold;
    const corner = 1 - Math.abs(Math.sin(3 * a + phase + 0.42));
    const yy = y + rimLift * h ** 6 * (0.5 + 0.5 * fold + 1.8 * corner) - rimTilt * Math.cos(a) * h ** 4;
    p.setXYZ(i, (x / r) * rr, yy, (z / r) * rr);
  }
  g.computeVertexNormals();
  // the lathe duplicates its seam: average the two columns so no crease line shows
  const n = g.attributes.normal;
  const rows = prof.length;
  for (let j = 0; j < rows; j++) {
    const a = j, b = segs * rows + j;
    const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

export interface WrapGeo {
  outer: THREE.BufferGeometry;
  liner: THREE.BufferGeometry;
  /** crumpled tissue that fills the opening so no bare stems / empty paper shows between the flowers */
  bed: THREE.BufferGeometry;
  foliage: THREE.BufferGeometry;
  bandY: number;
  bandR: (y: number) => number;
}

type ClosedWrap = "cone" | "round";

const wrapCache = new Map<string, WrapGeo>();
export function wrapGeometry(style: ClosedWrap, radius: number): WrapGeo {
  const key = style + radius;
  const hit = wrapCache.get(key);
  if (hit) return hit;
  const round = style === "round";
  const rim = round ? 0.10 : 0.39;
  const prof = round
    ? [[0.10, LAYOUT.round.bottomY], [0.25, -0.83], [radius * 0.89, -0.39], [radius + 0.26, -0.08], [radius + 0.34, rim]]
    : [[0.035, LAYOUT.cone.bottomY], [0.16, -0.98], [radius * 0.74, -0.28], [radius + 0.09, 0.16], [radius + 0.22, rim]];
  const spline = new THREE.SplineCurve(prof.map(([r, y]) => new THREE.Vector2(r, y)));
  const pts = spline.getPoints(30);
  const pleats = round ? 12 : 6;
  const rimTilt = round ? 0.08 : 0.29;
  const pleatDepth = round ? 0.06 : 0.045;
  const shell = pleatedLathe(pts, 96, pleats, pleatDepth, 0.12, 0, rimTilt);
  // Overlapping sheets start at the cinch and flare out into asymmetric corners.
  const sheets: THREE.BufferGeometry[] = [shell];
  const start = pts.findIndex(p => p.y >= LAYOUT[style].tieY + 0.07);
  for (let i = 0; i < 7; i++) {
    const sheet = new THREE.PlaneGeometry(1, 1, 12, pts.length - start - 1);
    const { position, uv } = sheet.attributes;
    const colors = new Float32Array(position.count * 3);
    for (let j = 0; j < position.count; j++) {
      const u = uv.getX(j), v = uv.getY(j);
      const q = pts[start + Math.round(v * (pts.length - 1 - start))];
      const a = (i + 0.15) * Math.PI * 2 / 7 + (u - 0.5) * (0.9 + 0.36 * v) + 0.36 * (1 - v);
      const crease = Math.abs(u - 0.67);
      const r = q.x + 0.014 + v * (0.045 + 0.072 * u + 0.06 * crease + 0.016 * Math.sin(u * 11 + i));
      const y = q.y - rimTilt * Math.cos(a) * v ** 3 + v ** 5 * (0.15 - 0.43 * crease + 0.045 * Math.sin(i * 5));
      position.setXYZ(j, r * Math.sin(a), y, r * Math.cos(a));
      uv.setXY(j, (i + u) / 7, v * 0.75);
      colors.fill(0.68 + 0.32 * u, j * 3, j * 3 + 3);
    }
    sheet.computeVertexNormals();
    sheet.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    sheets.push(sheet);
  }
  const outer = merge(sheets);
  // the liner: a lighter sheet just inside, a little taller so it peeks over the rim between the folds
  const top = pts[pts.length - 1].y, mid = lerp(pts[0].y, top, 0.55);
  const linerPts = pts.map((v) => new THREE.Vector2(v.x * 0.935, v.y + 0.06 * smooth(mid, top, v.y)));
  const liner = pleatedLathe(linerPts, 96, pleats, pleatDepth * 0.85, 0.13, 1.45, rimTilt);
  const bandY = LAYOUT[style].tieY;
  // radius of the (smoothed) profile at height y
  const bandR = (y: number) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (y >= Math.min(a.y, b.y) && y <= Math.max(a.y, b.y)) return a.x + ((y - a.y) / (b.y - a.y || 1)) * (b.x - a.x);
    }
    return pts[0].x;
  };
  // tissue bed: a soft mound from the centre out to just inside the rim, with crumple bumps
  const R = pts[pts.length - 1].x * 0.82;
  const bedProf = [
    new THREE.Vector2(0.001, rim + 0.17),
    new THREE.Vector2(R * 0.35, rim + 0.12),
    new THREE.Vector2(R * 0.7, rim - 0.03),
    new THREE.Vector2(R, rim - 0.06),
  ];
  const bed = new THREE.LatheGeometry(new THREE.SplineCurve(bedProf).getPoints(16), 96);
  const bp = bed.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    const a = Math.atan2(x, z), rr = Math.hypot(x, z);
    const n = Math.sin(a * 7 + rr * 9) * 0.5 + Math.sin(a * 13 - rr * 17) * 0.3 + Math.sin(a * 3 + rr * 23) * 0.2;
    // Gather the tissue around the stems, tapering creases at the centre and rim.
    const t = rr / R;
    const crease = Math.abs(Math.sin(8 * a + 1.4 * n + 2 * t));
    const lift = (0.09 * crease + 0.045 * n) * Math.sin(Math.PI * t);
    bp.setY(i, y - rimTilt * Math.cos(a) * t ** 1.3 + lift);
  }
  bed.computeVertexNormals();
  shade(bed, (x, y, z) => lerp(0.51, 0.94, Math.min(1, Math.hypot(x, z) / R)));
  const foliage = rimLeaves(R, rim, rimTilt);
  const out = { outer, liner, bed, foliage, bandY, bandR };
  wrapCache.set(key, out);
  return out;
}

function rimLeaves(R: number, rim: number, rimTilt: number) {
  // One shared wreath of small, curved leaves conceals the stem ends at the rim.
  return merge(Array.from({ length: 26 }, (_, i) => {
    const a = i * Math.PI * 2 / 26;
    const leaf = petal({ w: 0.12, len: 0.34 + 0.06 * Math.sin(i * 7), cup: 0.48,
      widest: 0.43, tip: "point", twist: 0.45, curl: 0.58, segU: 4, segV: 7 });
    const r = R * (0.55 + 0.07 * Math.sin(i * 5));
    const y = rim + 0.05 - rimTilt * Math.cos(a) * 0.68;
    place(leaf, 0.68 + 0.28 * Math.cos(i * 5), a + 0.48, 0, 0, 0.32);
    leaf.translate(r * Math.sin(a), y, r * Math.cos(a));
    const col = leaf.attributes.color;
    for (let j = 0; j < col.count; j++) {
      const shade = (0.52 + 0.48 * leaf.attributes.uv.getY(j)) * (0.88 + 0.12 * Math.sin(i));
      col.setXYZ(j, shade * (i % 2 ? 0.9 : 0.65), shade, shade * (i % 2 ? 0.72 : 1));
    }
    return leaf;
  }));
}

function buildBasket(radius: number) {
  const opening = radius + 0.34;
  const top = -0.08;
  const profile = [[0, -1.08], [opening * 0.61, -1.08], [opening * 0.77, -1.02], [opening * 0.95, -0.59], [opening, top]];
  // Offset alternating rows so the weave reads on the curved sides as well as the front.
  const woven = new THREE.LatheGeometry(new THREE.SplineCurve(profile.slice(1).map(([r, y]) => new THREE.Vector2(r, y))).getPoints(64), 144);
  shade(woven, (x, y, z) => {
    const row = (y + 1.08) * 24;
    const azimuth = Math.atan2(x, z) * 24;
    return 0.79 + 0.11 * Math.cos(row * Math.PI * 2) + 0.09 * Math.sin(azimuth) * Math.sin(row * Math.PI);
  });
  // Fill the opening with a shallow liner so the stems look planted in the basket.
  const liner = new THREE.CircleGeometry(opening * 0.98, 80).rotateX(-Math.PI / 2).translate(0, top - 0.04, 0);
  const rim = new THREE.TorusGeometry(opening, 0.038, 8, 96).rotateX(Math.PI / 2).translate(0, top, 0);
  const foot = new THREE.CircleGeometry(opening * 0.61, 64).rotateX(Math.PI / 2).translate(0, -1.08, 0);
  for (const mesh of [woven, liner, rim, foot]) mesh.scale(1.13, 1, 0.68);
  const points = Array.from({ length: 33 }, (_, i) => {
    const angle = i / 32 * Math.PI;
    return new THREE.Vector3(opening * 1.06 * Math.cos(angle), top + 1.31 * Math.sin(angle), -0.17 - 0.21 * Math.sin(angle));
  });
  const handle = stalk(points, 0.044, 48, 8, 1);
  shade(handle, (x, y) => 0.85 + 0.15 * Math.sin((x + y) * 102) ** 2);
  const foliage = rimLeaves(opening, top - 0.075, 0).scale(1.13, 1, 0.68);
  return { foliage, body: merge([woven, foot]), liner, rim, handle, bowZ: opening * 0.68 + 0.03, bowY: top - 0.15 };
}

const basketCache = new Map<number, ReturnType<typeof buildBasket>>();
export function basketGeometry(radius: number) {
  let geometry = basketCache.get(radius);
  if (!geometry) {
    geometry = buildBasket(radius);
    basketCache.set(radius, geometry);
  }
  return geometry;
}

type FrontPaper = "open" | "heart" | "crescent" | "cascade";

/** A folded sheet fanning out behind the stems. */
function openPaperSheet(style: FrontPaper, radius: number, liner: boolean) {
  const paper = new THREE.PlaneGeometry(1, 1, 48, 24);
  const positions = paper.attributes.position;
  const uv = paper.attributes.uv;
  const open = style === "open";
  const width = radius * (liner ? 1.54 : 1.86);
  const depth = radius * (liner ? 1.06 : 1.2);
  const phase = liner ? 0.9 : 0;

  for (let i = 0; i < positions.count; i++) {
    const u = uv.getX(i) * 2 - 1, v = uv.getY(i);
    const angle = u * 1.34;
    const spread = v ** 1.12;
    const fold = Math.sin(u * Math.PI * 4 + phase);
    const pleat = fold * 0.052 * v ** 1.55;
    const edge = (liner ? 0.53 : 0.39) + (open ? 0.45 : 0.23) * Math.abs(u) ** 1.4 + 0.12 * u + 0.087 * fold;
    const tieY = LAYOUT[style].tieY;
    positions.setXYZ(
      i,
      Math.sin(angle) * (lerp(0.1, width, spread) + pleat),
      lerp(tieY - 0.045 * (1 - u * u), edge, v),
      -Math.cos(angle) * (lerp(liner ? 0.073 : 0.1, depth, spread) + pleat) - 0.018,
    );
  }
  paper.computeVertexNormals();
  return shade(paper, (_x, y, z) => 0.78 + 0.22 * smooth(LAYOUT[style].tieY, 0.45, y + z * 0.35));
}

function shapedPaper(style: "heart" | "crescent", radius: number, liner: boolean) {
  const shape = new THREE.Shape();
  if (style === "heart") {
    shape.moveTo(0, -0.48);
    shape.bezierCurveTo(-0.21, -0.23, -1.02, 0.31, -1.02, 0.84);
    shape.bezierCurveTo(-1.02, 1.46, -0.31, 1.59, 0, 1.03);
    shape.bezierCurveTo(0.31, 1.59, 1.02, 1.46, 1.02, 0.84);
    shape.bezierCurveTo(1.02, 0.31, 0.21, -0.23, 0, -0.48);
  } else {
    shape.moveTo(-0.69, 1.40);
    shape.bezierCurveTo(-0.72, 0.62, -0.52, 0.20, 0.02, 0.11);
    shape.bezierCurveTo(0.50, 0.01, 0.82, 0.25, 1.15, 0.46);
    shape.bezierCurveTo(0.89, -0.22, 0.24, -0.46, -0.36, -0.27);
    shape.bezierCurveTo(-1.30, 0.01, -1.15, 0.99, -0.69, 1.40);
  }
  const geometry = new THREE.ShapeGeometry(shape, 20);
  const p = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const center = LAYOUT[style].centerY;
  const scale = radius / 0.65 * (liner ? 0.91 : 1);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setXYZ(i, x * scale, center + (y - center) * scale, (liner ? -0.51 : -0.58) + 0.12 * x * x - 0.09 * y);
    uv.setXY(i, (x + 1.2) / 2.4, (y + 0.5) / 2);
  }
  geometry.computeVertexNormals();
  return shade(geometry, (x, y) => 0.78 + 0.22 * smooth(-0.3, 1.3, y - 0.1 * x));
}

/** The two front corners cross below the flowers, gathered under the bow. */
function crossedPaper(radius: number) {
  return merge([-1, 1].map(side => {
    const sheet = new THREE.PlaneGeometry(1, 1, 24, 12);
    const { position, uv } = sheet.attributes;
    for (let j = 0; j < position.count; j++) {
      const u = uv.getX(j), v = uv.getY(j);
      const angle = -0.52 + 2.17 * u;
      const fold = Math.sin(u * 13 + v * 2) * 0.028 * v;
      const width = lerp(0.096, radius * 1.65, v);
      const top = 0.03 + 0.64 * u - 0.2 * Math.abs(u - 0.72);
      position.setXYZ(j, side * Math.sin(angle) * width,
        lerp(LAYOUT.open.tieY, top, v),
        Math.cos(angle) * (lerp(0.1, 0.5 + side * 0.045, v) + fold));
    }
    sheet.computeVertexNormals();
    return shade(sheet, (x, y) => 0.72 + 0.28 * smooth(-0.6, 0.6, y + side * x * 0.4));
  }));
}

const frontWrapCache = new Map<string, { outer: THREE.BufferGeometry; liner: THREE.BufferGeometry; folds?: THREE.BufferGeometry }>();
export function frontWrapGeometry(style: FrontPaper, radius: number) {
  const key = style + radius;
  let geometry = frontWrapCache.get(key);
  if (!geometry) {
    geometry = style === "heart" || style === "crescent"
      ? { outer: shapedPaper(style, radius, false), liner: shapedPaper(style, radius, true), folds: openPaperSheet(style, radius * 0.67, false) }
      : { outer: openPaperSheet(style, radius, false), liner: openPaperSheet(style, radius, true), folds: style === "open" ? crossedPaper(radius) : undefined };
    frontWrapCache.set(key, geometry);
  }
  return geometry;
}

/* ================================================================ ribbon */

/** A flat ribbon strip along a curve. width(t) and the across direction come from `across(t)`. */
function strip(path: (t: number) => THREE.Vector3, across: (t: number) => THREE.Vector3, width: (t: number) => number, seg: number, vNotch = 0) {
  const pos: number[] = [], uv: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const c = path(t), a = across(t).normalize(), w = width(t);
    for (let k = 0; k <= 2; k++) {
      const f = k / 2 - 0.5;
      const p = c.clone().addScaledVector(a, f * w);
      // fishtail cut at the end of a tail
      if (vNotch && i === seg && k === 1) p.add(path(1 - 1 / seg).sub(c).normalize().multiplyScalar(vNotch));
      pos.push(p.x, p.y, p.z);
      uv.push(k / 2, t);
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < seg; i++)
    for (let k = 0; k < 2; k++) {
      const a = i * 3 + k, b = a + 1, c = a + 3, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

let _bow: THREE.BufferGeometry | null = null;
/** Bow with two puffy loops, a knot and two fishtail tails; centred on the knot, facing +Z. */
export function bowGeometry() {
  if (_bow) return _bow;
  const parts: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1]) {
    const L = 0.2, D = 0.05;
    const loop = strip(
      (t) => {
        const a = t * Math.PI * 2;
        return new THREE.Vector3(sx * L * (1 - Math.cos(a)) * 0.5, 0.05 * (1 - Math.cos(a)) * 0.5, D * Math.sin(a));
      },
      () => new THREE.Vector3(0, 1, 0),
      (t) => 0.075 * (0.45 + 0.55 * Math.max(0, Math.sin(t * Math.PI)) ** 0.6),
      40,
    );
    loop.rotateZ(sx * 0.32);
    parts.push(loop);
    const tail = strip(
      (t) => new THREE.Vector3(sx * (0.02 + t * 0.09 + Math.sin(t * Math.PI) * 0.02), -t * 0.3, 0.02 + Math.sin(t * Math.PI * 1.2) * 0.025),
      (t) => new THREE.Vector3(Math.cos(0.4 * t * sx), 0, Math.sin(0.4 * t * sx) * 0.4),
      () => 0.06,
      20,
      0.035,
    );
    parts.push(tail);
  }
  const knot = new THREE.SphereGeometry(1, 20, 14);
  knot.scale(0.045, 0.05, 0.035);
  knot.translate(0, 0.01, 0.01);
  parts.push(knot);
  _bow = merge(parts);
  return _bow;
}

/* ================================================================ textures */

/** Paper texture: plain, dots or stripes, with a faint fibre grain so it reads as paper. */
const paperCache = new Map<string, THREE.CanvasTexture>();
export function paperTexture(color: string, pattern: "plain" | "dots" | "stripes") {
  const key = color + pattern;
  const hit = paperCache.get(key);
  if (hit) return hit;
  const S = 512, k = S / 128;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, S, S);
  // fibres
  const rnd = seeded(91);
  for (let i = 0; i < 900; i++) {
    ctx.strokeStyle = rnd() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(90,70,110,0.035)";
    ctx.lineWidth = 1;
    const x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI, l = 4 + rnd() * 14;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  if (pattern === "dots") {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        ctx.beginPath();
        ctx.arc((x * 32 + (y % 2 ? 24 : 8)) * k, (y * 32 + 16) * k, 4.5 * k, 0, Math.PI * 2);
        ctx.fill();
      }
  } else if (pattern === "stripes") {
    ctx.lineWidth = 9 * k;
    for (let x = -128; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x * k, 0);
      ctx.lineTo((x + 128) * k, S);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  paperCache.set(key, tex);
  return tex;
}
