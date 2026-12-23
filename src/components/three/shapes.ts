// The building blocks every flower is made of: flat petals, wrapped petals, stalks and small shapes.
// Vertex colours are a shading multiplier on top of the colour the sender picked.
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const Y = new THREE.Vector3(0, 1, 0);
export const GOLDEN = Math.PI * (3 - Math.sqrt(5));
export const lerp = THREE.MathUtils.lerp;
export const smooth = THREE.MathUtils.smoothstep;
export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

type RGB = [number, number, number];
export type Paint = (u: number, v: number) => RGB;

// Shadow copies of a flower are built by the same code with fewer segments.
let detail = 1;
export function atDetail<T>(value: number, make: () => T) {
  detail = value;
  try {
    return make();
  } finally {
    detail = 1;
  }
}
const segs = (n: number) => Math.max(2, Math.round(n * detail));

/** Give a geometry a uniform (or per-vertex computed) shading colour. */
export function shade(g: THREE.BufferGeometry, fn: number | RGB | ((x: number, y: number, z: number) => number | RGB)) {
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const s = typeof fn === "function" ? fn(p.getX(i), p.getY(i), p.getZ(i)) : fn;
    if (typeof s === "number") c.fill(s, i * 3, i * 3 + 3);
    else c.set(s, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}

type Floats = Float32Array;
const floats = (g: THREE.BufferGeometry, name: string) => g.attributes[name]?.array as Floats | undefined;

// A full bouquet builds a few thousand small shapes before its first frame, so the steps they all share
// (normals, placing, merging) work on the raw arrays; going through three's attribute accessors took twice as long.

/** Smooth normals of an indexed geometry. */
function smoothNormals(g: THREE.BufferGeometry) {
  const p = floats(g, "position")!, idx = g.index!.array, n = new Float32Array(p.length);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ux = p[c] - p[b], uy = p[c + 1] - p[b + 1], uz = p[c + 2] - p[b + 2];
    const vx = p[a] - p[b], vy = p[a + 1] - p[b + 1], vz = p[a + 2] - p[b + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    n[a] += x; n[a + 1] += y; n[a + 2] += z;
    n[b] += x; n[b + 1] += y; n[b + 2] += z;
    n[c] += x; n[c + 1] += y; n[c + 2] += z;
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1;
    n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
  }
  g.setAttribute("normal", new THREE.BufferAttribute(n, 3));
  return g;
}

/** Rotate and move in place. For matrices without scale, which leave normals at unit length. */
function rigid(g: THREE.BufferGeometry, m: THREE.Matrix4) {
  const e = m.elements;
  for (const [name, w] of [["position", 1], ["normal", 0]] as const) {
    const a = floats(g, name);
    if (a) for (let i = 0; i < a.length; i += 3) {
      const x = a[i], y = a[i + 1], z = a[i + 2];
      a[i] = e[0] * x + e[4] * y + e[8] * z + e[12] * w;
      a[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13] * w;
      a[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14] * w;
    }
  }
  return g;
}

/** One geometry out of many, keeping each part's own (smooth) normals. Parts without colours count as unshaded. */
export function merge(list: THREE.BufferGeometry[]) {
  let verts = 0, corners = 0;
  for (const g of list) {
    if (!g.attributes.normal) g.computeVertexNormals();
    verts += g.attributes.position.count;
    corners += g.index?.count ?? g.attributes.position.count;
  }
  const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), col = new Float32Array(verts * 3).fill(1), uv = new Float32Array(verts * 2);
  const idx = verts > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
  let v = 0, k = 0;
  for (const g of list) {
    const n = g.attributes.position.count, own = g.index?.array, color = floats(g, "color"), map = floats(g, "uv");
    pos.set(floats(g, "position")!, v * 3);
    nor.set(floats(g, "normal")!, v * 3);
    if (color) col.set(color, v * 3);
    if (map) uv.set(map, v * 2);
    if (own) for (let i = 0; i < own.length; i++) idx[k++] = own[i] + v;
    else for (let i = 0; i < n; i++) idx[k++] = i + v;
    v += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

const spheres = new Map<number, THREE.BufferGeometry>();
/** A sphere of a few pixels to a few centimetres. Copies one unit sphere per level of detail. */
function sphere(r: number, x: number, y: number, z: number, around: number, down: number) {
  let unit = spheres.get(around * 100 + down);
  if (!unit) spheres.set(around * 100 + down, (unit = new THREE.SphereGeometry(1, around, down)));
  const from = floats(unit, "position")!, pos = new Float32Array(from.length);
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = from[i] * r + x;
    pos[i + 1] = from[i + 1] * r + y;
    pos[i + 2] = from[i + 2] * r + z;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(floats(unit, "normal")!.slice(), 3));
  g.setAttribute("uv", unit.attributes.uv);
  g.setIndex(unit.index);
  return g;
}

export function ball(r: number, x = 0, y = 0, z = 0, seg = 12): THREE.BufferGeometry {
  return sphere(r, x, y, z, Math.max(5, segs(seg)), Math.max(4, segs(Math.round(seg * 0.7))));
}

/** Eight smooth-shaded faces: enough for a seed or a bead a few pixels wide. */
export function bead(r: number, x = 0, y = 0, z = 0) {
  return sphere(r, x, y, z, 4, 2);
}

const posing = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
/** Turn and move a finished shape. */
export function pose(g: THREE.BufferGeometry, q: THREE.Quaternion, x: number, y: number, z: number) {
  return rigid(g, posing.compose(new THREE.Vector3(x, y, z), q, one));
}

/** The same shape again, for stamping many of them. */
export function copy(g: THREE.BufferGeometry) {
  const out = new THREE.BufferGeometry();
  for (const name of ["position", "normal"]) out.setAttribute(name, new THREE.BufferAttribute(floats(g, name)!.slice(), 3));
  out.setAttribute("uv", g.attributes.uv);
  out.setIndex(g.index);
  return out;
}

/** A smooth tube along points (stalks, twigs, filaments), tapering towards the end. */
export function stalk(pts: THREE.Vector3[], r: number, seg = 16, radial = 6, taper = 0.6) {
  const curve = new THREE.CatmullRomCurve3(pts), along = Array.from({ length: seg + 1 }, (_, i) => curve.getPoint(i / seg));
  const turns = Array.from({ length: radial + 1 }, (_, j) => (j / radial) * Math.PI * 2), sin = turns.map(Math.sin), cos = turns.map(Math.cos);
  const n = radial + 1, pos = new Float32Array((seg + 1) * n * 3), uv = new Float32Array((seg + 1) * n * 2);
  const t = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
  for (let i = 0, k = 0; i <= seg; i++) {
    const c = along[i], w = r * (1 - (i / seg) * (1 - taper));
    t.subVectors(along[Math.min(seg, i + 1)], along[Math.max(0, i - 1)]).normalize();
    // carry the previous direction along, so the tube never twists
    if (!i) side.set(Math.abs(t.x) > 0.9 ? 0 : 1, Math.abs(t.x) > 0.9 ? 1 : 0, 0);
    side.addScaledVector(t, -side.dot(t)).normalize();
    up.crossVectors(t, side);
    for (let j = 0; j < n; j++, k++) {
      const x = cos[j] * w, y = sin[j] * w;
      pos[k * 3] = c.x + side.x * x + up.x * y;
      pos[k * 3 + 1] = c.y + side.y * x + up.y * y;
      pos[k * 3 + 2] = c.z + side.z * x + up.z * y;
      uv[k * 2] = i / seg;
      uv[k * 2 + 1] = j / radial;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(gridIndex(radial, seg));
  return smoothNormals(g);
}

const grids = new Map<number, THREE.BufferAttribute>();
/** Triangles of a su×sv grid of vertices. Shared by every shape of that size. */
function gridIndex(su: number, sv: number) {
  let grid = grids.get(su * 1000 + sv);
  if (!grid) {
    const idx = new Uint16Array(su * sv * 6);
    for (let j = 0, k = 0; j < sv; j++)
      for (let i = 0; i < su; i++, k += 6) {
        const a = j * (su + 1) + i, d = a + su + 1;
        idx.set([a, a + 1, d, a + 1, d + 1, d], k);
      }
    grids.set(su * 1000 + sv, (grid = new THREE.BufferAttribute(idx, 1)));
  }
  return grid;
}

/** A (su+1)×(sv+1) sheet of vertices, `at` filling one vertex at a time. */
function sheet(su: number, sv: number, at: (u: number, v: number, out: number[], color: number[]) => void) {
  const count = (su + 1) * (sv + 1);
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), uv = new Float32Array(count * 2);
  const p = [0, 0, 0], c = [1, 1, 1];
  for (let j = 0, k = 0; j <= sv; j++)
    for (let i = 0; i <= su; i++, k++) {
      at((i / su) * 2 - 1, j / sv, p, c);
      pos[k * 3] = p[0]; pos[k * 3 + 1] = p[1]; pos[k * 3 + 2] = p[2];
      col[k * 3] = c[0]; col[k * 3 + 1] = c[1]; col[k * 3 + 2] = c[2];
      uv[k * 2] = i / su;
      uv[k * 2 + 1] = j / sv;
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(gridIndex(su, sv));
  return smoothNormals(g);
}

export interface PetalOpts {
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
  /** a raised centre rib (fraction of w) */
  rib?: number;
  segU?: number;
  segV?: number;
  /** shading multiplier at the base → tip */
  shadeBase?: number;
  shadeTip?: number;
  seed?: number;
  paint?: Paint;
}

const N = 48;
/**
 * One petal as a parametric surface: base at the origin, growing along +Y, front facing +Z.
 * u ∈ [-1, 1] across, v ∈ [0, 1] along. Rendered double sided.
 */
export function petal(o: PetalOpts): THREE.BufferGeometry {
  const cup = o.cup ?? 0.4, bend = o.bend ?? 0, curl = o.curl ?? 0, widest = o.widest ?? 0.55, base = o.base ?? 0.2;
  const tip = o.tip ?? "round", ruffle = o.ruffle ?? 0, rf = o.ruffleFreq ?? 4, twist = o.twist ?? 0, roll = o.edgeRoll ?? 0;
  const sb = o.shadeBase ?? 0.72, st = o.shadeTip ?? 1, seed = o.seed ?? 0, rib = o.rib ?? 0;

  // centre line in the YZ plane, integrated from the bend angle φ(s)
  const phi = (s: number) => bend * s + curl * Math.pow(Math.max(0, (s - 0.35) / 0.65), 2);
  const ly = new Float32Array(N + 1), lz = new Float32Array(N + 1), step = o.len / N;
  for (let i = 1; i <= N; i++) {
    const a = phi((i - 0.5) / N);
    ly[i] = ly[i - 1] + Math.cos(a) * step;
    lz[i] = lz[i - 1] + Math.sin(a) * step;
  }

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

  return sheet(segs(o.segU ?? 8), segs(o.segV ?? 10), (u, v, out, color) => {
    const s = v * lenScale(u), f = Math.min(N, Math.max(0, s * N)), i = Math.min(N - 1, Math.floor(f)), a = phi(s);
    const cy = lerp(ly[i], ly[i + 1], f - i), cz = lerp(lz[i], lz[i + 1], f - i);
    const hw = halfWidth(v) * o.w, au = Math.abs(u);
    let x = u * hw;
    let z = -cup * hw * u * u + roll * hw * au * au * au * smooth(v, 0.35, 1);
    if (rib) z -= rib * o.w * Math.exp(-u * u * 14) * Math.sin(Math.PI * Math.min(1, v * 1.1));
    if (ruffle) {
      const edge = Math.max(u * u, v * v * v);
      z += ruffle * o.w * Math.sin(rf * Math.PI * u + v * 6 + seed) * edge;
      if (tip === "frill") z += ruffle * 0.6 * o.w * Math.sin(u * Math.PI * 9 + seed * 2) * Math.pow(v, 4);
    }
    if (twist) {
      const c = Math.cos(twist * v), n = Math.sin(twist * v), x2 = x * c - z * n;
      z = x * n + z * c;
      x = x2;
    }
    // frame: tangent T = (cos a, sin a) in (y, z); normal = (-sin a, cos a)
    out[0] = x;
    out[1] = cy - Math.sin(a) * z;
    out[2] = cz + Math.cos(a) * z;
    // Deeper folds receive less light. A thin rim catches more light.
    const sh = lerp(sb * 0.84, st, smooth(v, 0, 0.75)) * (1 + 0.06 * smooth(Math.max(v, au), 0.83, 1));
    const vein = 0.022 * Math.cos(10 * u + v * 2 + seed) * (1 - v);
    tone(color, sh + vein, o.paint?.(u, v));
  });
}

/** Folds go warm and saturated rather than grey. */
function tone(color: number[], s: number, paint?: RGB) {
  const dark = Math.max(0, 1 - s);
  color[0] = (s + dark * 0.1) * (paint?.[0] ?? 1);
  color[1] = (s - dark * 0.05) * (paint?.[1] ?? 1);
  color[2] = s * (paint?.[2] ?? 1);
}

export interface WrapPetalOpts {
  /** [radius, height] from the base of the petal to its lip */
  prof: [number, number][];
  /** half the angle the petal covers around the flower */
  span: number;
  /** one side sits further out, so each petal tucks under its neighbour */
  spiral?: number;
  /** how far the top corners drop: 0 straight, 1 pointed */
  round?: number;
  ruffle?: number;
  ruffleFreq?: number;
  segU?: number;
  segV?: number;
  shadeBase?: number;
  shadeTip?: number;
  seed?: number;
  paint?: Paint;
}

/** A petal wrapped around the flower's axis. Neighbours overlap like roof tiles instead of cutting through each other. */
export function wrapPetal(o: WrapPetalOpts, turn = 0) {
  const spline = new THREE.SplineCurve(o.prof.map(([r, y]) => new THREE.Vector2(r, y)));
  const M = 24, line = spline.getPoints(M);
  const spiral = o.spiral ?? 0.014, round = o.round ?? 0.3, ruffle = o.ruffle ?? 0, freq = o.ruffleFreq ?? 3, seed = o.seed ?? 0;
  const sb = o.shadeBase ?? 0.6, st = o.shadeTip ?? 1;
  return sheet(segs(o.segU ?? 10), segs(o.segV ?? 9), (u, v, out, color) => {
    const au = Math.abs(u);
    const s = v * (1 - round * Math.pow(au, 2.4) * 0.5), f = s * M, i = Math.min(M - 1, Math.floor(f));
    const wave = ruffle ? ruffle * Math.sin(freq * Math.PI * u + seed) * v * v * v : 0;
    const r = lerp(line[i].x, line[i + 1].x, f - i) + spiral * u * smooth(v, 0, 0.3) + wave;
    const a = turn + u * o.span * lerp(0.55, 1, Math.sin(Math.min(1, v / 0.55) * Math.PI * 0.5)) * (1 - 0.12 * smooth(v, 0.8, 1));
    out[0] = Math.sin(a) * r;
    out[1] = lerp(line[i].y, line[i + 1].y, f - i) + wave * 0.7 * Math.cos(seed + u * 2);
    out[2] = Math.cos(a) * r;
    const rim = smooth(v, 0.86, 1) * 0.07;
    // the edge tucked under the next petal sits in its shade
    tone(color, lerp(sb, st, smooth(v, 0.05, 0.8)) * (1 - 0.1 * smooth(-u, 0.55, 1)) + rim, o.paint?.(u, v));
  });
}

/** Place a petal: spin around its own axis, tilt outward from vertical, push out, then turn around Y. */
export function place(g: THREE.BufferGeometry, tilt: number, az: number, offset = 0, y = 0, spin = 0) {
  const ct = Math.cos(tilt), st = Math.sin(tilt), ca = Math.cos(az), sa = Math.sin(az), cs = Math.cos(spin), ss = Math.sin(spin);
  // turnY(az) · move(0, y, offset) · turnX(tilt) · turnY(spin), multiplied out
  return rigid(g, placing.set(
    ca * cs - sa * ct * ss, sa * st, ca * ss + sa * ct * cs, sa * offset,
    st * ss, ct, -st * cs, y,
    -sa * cs - ca * ct * ss, ca * st, -sa * ss + ca * ct * cs, ca * offset,
    0, 0, 0, 1,
  ));
}
const placing = new THREE.Matrix4();

export function ring(count: number, make: (i: number) => THREE.BufferGeometry, tilt: number, offset = 0, y = 0, azShift = 0, spin = 0) {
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
export function disc(r: number, h: number, bump: number, shadeRim = 0.75, freq = 90) {
  const g = new THREE.SphereGeometry(1, segs(28), segs(10), 0, Math.PI * 2, 0, Math.PI / 2);
  g.scale(r, h, r);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    p.setXYZ(i, x, y + Math.sin(x * freq) * Math.sin(z * freq) * bump * (y / h), z);
  }
  g.computeVertexNormals();
  shade(g, (x, y) => lerp(shadeRim, 1, Math.min(1, y / h)));
  return g;
}

export function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Fibonacci points on a spherical cap (0 = top only, 1 = full hemisphere). */
export function capPoints(n: number, cap: number) {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / Math.max(1, n - 1)) * cap;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = i * GOLDEN;
    out.push(v3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  return out;
}

export function sepals(count: number, len: number, y = 0) {
  return ring(count, () => petal({ w: len * 0.22, len, cup: 0.35, curl: 0.7, widest: 0.35, base: 0.5, tip: "point", segU: 4, segV: 6, shadeBase: 0.7 }), 1.95, 0.02, y, 0.3);
}

export function heartPoints(size: number, n = 40): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return [(16 * Math.pow(Math.sin(t), 3) / 17) * size, ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17) * size] as [number, number];
  });
}
export function starPoints(size: number, spikes = 5, inner = 0.48): [number, number][] {
  return Array.from({ length: spikes * 2 }, (_, i) => {
    const a = Math.PI / 2 + (i / (spikes * 2)) * Math.PI * 2, r = i % 2 ? size * inner : size;
    return [Math.cos(a) * r, Math.sin(a) * r] as [number, number];
  });
}

/** A flat outline with soft edges, standing in the XY plane. */
export function plate(points: [number, number][] | THREE.Shape, depth: number, bevel = 0.008, soft = 0.7, segments = 3) {
  const s = Array.isArray(points) ? new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))) : points;
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: segments, curveSegments: 12, steps: 1 });
  return toCreasedNormals(g.translate(0, 0, -depth / 2), soft);
}
