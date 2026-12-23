// The tools every crocheted part is made with: stitch-sized UVs, round parts, tubes, felt shapes, and the doll's frame.
import * as THREE from "three";
import { plate } from "../three/shapes";
import type { AnimalId, DollDoc } from "@/lib/doll";

/** What a part is made of: roughness, metalness, varnish, and 255 for stitched yarn. One shader reads these per vertex, so a doll is one draw per moving piece. */
const FINISH = {
  yarn: [235, 0, 0, 255],
  felt: [240, 0, 0, 0],
  satin: [97, 0, 0, 0],
  plastic: [76, 0, 128, 0],
  gloss: [46, 0, 235, 0],
  metal: [84, 96, 160, 0],
  /** lit from inside */
  glow: [240, 0, 0, 128],
} as const;
export type MatKind = keyof typeof FINISH | "clear";
export type Geos = { solid?: THREE.BufferGeometry; clear?: THREE.BufferGeometry };

/** One stitch, in world units. */
export const SW = 0.066, SH = 0.058;

export type V3 = THREE.Vector3;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const UP = V(0, 1, 0);
export const FWD = V(0, 0, 1);
export const ZERO = V();

/* ================================================================ buckets */

interface Piece { kind: MatKind; g: THREE.BufferGeometry; color: string; m?: THREE.Matrix4 }

/** Collects the pieces of something, then paints and joins them. Geometries are only read, so shared ones can be added as they are. */
export class Bucket {
  private pieces: Piece[] = [];
  add(kind: MatKind, g: THREE.BufferGeometry, color: string, m?: THREE.Matrix4) {
    this.pieces.push({ kind, g, color, m });
    return this;
  }
  /** Take over everything from another bucket. */
  take(other: Bucket) {
    this.pieces.push(...other.pieces);
    return this;
  }
  build(): Geos {
    const solid = this.pieces.filter((p) => p.kind !== "clear"), clear = this.pieces.filter((p) => p.kind === "clear");
    return { ...(solid.length ? { solid: join(solid) } : {}), ...(clear.length ? { clear: join(clear) } : {}) };
  }
}

const tint = new THREE.Color(), normalM = new THREE.Matrix3(), IDENTITY = new THREE.Matrix4();
function join(pieces: Piece[]) {
  let verts = 0, corners = 0;
  for (const { g } of pieces) {
    if (!g.attributes.normal) g.computeVertexNormals();
    verts += g.attributes.position.count;
    corners += g.index?.count ?? g.attributes.position.count;
  }
  const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), col = new Float32Array(verts * 3), uv = new Float32Array(verts * 2), fin = new Uint8Array(verts * 4);
  const idx = verts > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
  let v = 0, c = 0;
  for (const { kind, g, color, m = IDENTITY } of pieces) {
    const n = g.attributes.position.count, own = g.index?.array, e = m.elements, k = normalM.getNormalMatrix(m).elements;
    const p = g.attributes.position.array, q = g.attributes.normal.array, shading = g.attributes.color?.array, map = g.attributes.uv?.array, f = kind === "clear" ? FINISH.gloss : FINISH[kind];
    tint.set(color);
    for (let i = 0; i < n; i++) {
      const a = i * 3, o = (v + i) * 3, x = p[a], y = p[a + 1], z = p[a + 2], s = q[a], t = q[a + 1], u = q[a + 2];
      pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
      pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const nx = k[0] * s + k[3] * t + k[6] * u, ny = k[1] * s + k[4] * t + k[7] * u, nz = k[2] * s + k[5] * t + k[8] * u, l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      nor[o] = nx * l; nor[o + 1] = ny * l; nor[o + 2] = nz * l;
      col[o] = tint.r * (shading ? shading[a] : 1);
      col[o + 1] = tint.g * (shading ? shading[a + 1] : 1);
      col[o + 2] = tint.b * (shading ? shading[a + 2] : 1);
      fin.set(f, (v + i) * 4);
    }
    if (map) uv.set(map, v * 2);
    if (own) for (let i = 0; i < own.length; i++) idx[c++] = own[i] + v;
    else for (let i = 0; i < n; i++) idx[c++] = i + v;
    v += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  out.setAttribute("finish", new THREE.BufferAttribute(fin, 4, true));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

/* ================================================================ transforms */

/** Rotation that turns +Z toward `n` (and keeps +Y as close to `up` as possible). */
export function faceQ(n: V3, up = UP) {
  const m = new THREE.Matrix4().lookAt(n, ZERO, Math.abs(n.dot(up)) > 0.98 ? FWD : up);
  return new THREE.Quaternion().setFromRotationMatrix(m);
}
export function M(p: V3, q?: THREE.Quaternion | THREE.Euler, s: number | V3 = 1) {
  const quat = q instanceof THREE.Euler ? new THREE.Quaternion().setFromEuler(q) : q ?? new THREE.Quaternion();
  return new THREE.Matrix4().compose(p, quat, typeof s === "number" ? V(s, s, s) : s);
}
export const E = (x: number, y: number, z: number, order: THREE.EulerOrder = "XYZ") => new THREE.Euler(x, y, z, order);
/** Rotation that points a part's +Y along `dir`. */
export const alignY = (dir: V3) => new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());

/* ================================================================ primitives */

export function scaleUV(g: THREE.BufferGeometry, su: number, sv: number) {
  const uv = g.attributes.uv;
  if (!uv) return g;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return g;
}

/** Profile points re-spaced evenly along their length (so stitch rows come out even). */
export function resample(pts: [number, number][], n: number) {
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = d[d.length - 1];
  const out: THREE.Vector2[] = [];
  let j = 0;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * L;
    while (j < d.length - 2 && d[j + 1] < t) j++;
    const k = (t - d[j]) / Math.max(1e-9, d[j + 1] - d[j]);
    out.push(new THREE.Vector2(
      Math.max(0, pts[j][0] + (pts[j + 1][0] - pts[j][0]) * k),
      pts[j][1] + (pts[j + 1][1] - pts[j][1]) * k,
    ));
  }
  return { pts: out, L };
}

let detail = 1;
/** Friends' minis are built by the same code with fewer segments. */
export function atDetail<T>(value: number, make: () => T) {
  detail = value;
  try {
    return make();
  } finally {
    detail = 1;
  }
}
export const seg = (n: number) => Math.max(8, Math.round(n * detail));

/**
 * A part worked in rounds around +Y. Profile = [radius, y] from one end to the other.
 * Where a round narrows, it is worked with half the stitches (as real decreases are), so stitches keep their size up to the closing ring.
 */
export function lathe(profile: [number, number][], o: { seg?: number; rows?: number; phi0?: number; phiLen?: number } = {}) {
  const want = seg(o.rows ?? 24), along = seg(o.seg ?? 32), phi0 = o.phi0 ?? Math.PI, phiLen = o.phiLen ?? Math.PI * 2;
  let len = 0;
  for (let i = 1; i < profile.length; i++) len += Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]);
  // rings of vertices fall on the edges between rounds of stitches
  const rounds = Math.max(1, Math.round(len / SH)), rows = rounds >= want ? Math.ceil(rounds / Math.max(1, Math.floor(rounds / want))) : rounds * Math.ceil(want / rounds);
  const { pts } = resample(profile, rows), maxR = Math.max(...pts.map((p) => p.x)), full = Math.max(4, Math.round((phiLen * maxR) / SW)), whole = phiLen > 6.28;
  const nr: number[] = [], ny: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const a = pts[Math.max(0, j - 1)], b = pts[Math.min(rows, j + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    nr.push((b.y - a.y) / l);
    ny.push(-(b.x - a.x) / l);
  }
  const strips: { from: number; to: number; count: number }[] = [];
  for (let j = 0; j < rows; j++) {
    const r = (pts[j].x + pts[j + 1].x) / 2, count = whole ? Math.max(5, Math.round(full / 2 ** Math.max(0, Math.round(Math.log2(maxR / Math.max(1e-4, r)))))) : full, last = strips[strips.length - 1];
    if (last && last.count === count) last.to = j + 1;
    else strips.push({ from: j, to: j + 1, count });
  }
  const n = along + 1, verts = strips.reduce((s, b) => s + (b.to - b.from + 1) * n, 0), quads = rows * along;
  const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), uv = new Float32Array(verts * 2), idx = new Uint16Array(quads * 6);
  const sin = new Float32Array(n), cos = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    sin[i] = Math.sin(phi0 + (i / along) * phiLen);
    cos[i] = Math.cos(phi0 + (i / along) * phiLen);
  }
  let k = 0, c = 0;
  for (const s of strips)
    for (let j = s.from; j <= s.to; j++)
      for (let i = 0; i < n; i++, k++) {
        pos[k * 3] = pts[j].x * sin[i]; pos[k * 3 + 1] = pts[j].y; pos[k * 3 + 2] = pts[j].x * cos[i];
        nor[k * 3] = nr[j] * sin[i]; nor[k * 3 + 1] = ny[j]; nor[k * 3 + 2] = nr[j] * cos[i];
        uv[k * 2] = (i / along) * s.count; uv[k * 2 + 1] = (j / rows) * rounds;
        if (j < s.to && i < along) {
          idx.set([k, k + 1, k + n, k + 1, k + n + 1, k + n], c);
          c += 6;
        }
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

export function ellProfile(rx: number, ry: number, a0 = -Math.PI / 2, a1 = Math.PI / 2, n = 24): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [Math.cos(a) * rx, Math.sin(a) * ry] as [number, number];
  });
}

/** Crocheted ellipsoid (rounds around Y). */
export function ellipsoid(rx: number, ry: number, rz: number, s = 28, rows = 18) {
  const g = lathe(ellProfile(rx, ry), { seg: s, rows });
  g.scale(1, 1, rz / rx);
  return g;
}

/** Plain smooth ellipsoid (felt, gloss, beads): no stitch UVs needed. */
export function blob(rx: number, ry: number, rz: number, s = 16) {
  const g = new THREE.SphereGeometry(1, seg(s), Math.max(6, seg(Math.round(s * 0.7))));
  g.scale(rx, ry, rz);
  return g;
}

/** Capsule hanging down -Y from the origin (arms, legs). r0 = far end, r1 = root. */
export function capsule(L: number, r0: number, r1: number, s = 18) {
  const p: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    p.push([Math.sin(a) * r0, -L - Math.cos(a) * r0]);
  }
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI / 2 + (i / 8) * (Math.PI / 2);
    p.push([Math.sin(a) * r1, -Math.cos(a) * r1]);
  }
  return lathe(p, { seg: s, rows: 16 });
}

/** Open tube of yarn (sleeves, cuffs) along -Y from the origin. */
export function sleeve(L: number, r0: number, r1: number) {
  return lathe([[r0, -L], [(r0 + r1) / 2, -L / 2], [r1, 0]], { seg: 20, rows: 6 });
}

export function tube(pts: V3[], r: number, o: { seg?: number; radial?: number; closed?: boolean; stitch?: boolean } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts, !!o.closed, "catmullrom", 0.5);
  const g = new THREE.TubeGeometry(curve, seg(o.seg ?? 24), r, Math.max(5, seg(o.radial ?? 8)), !!o.closed);
  if (o.stitch !== false) scaleUV(g, curve.getLength() / SH, Math.max(3, Math.round((Math.PI * 2 * r) / SW)));
  return g;
}

/** A tube that changes thickness on its way: hat tips, horns. `radius` runs from t = 0 to 1. */
export function taper(pts: V3[], radius: (t: number) => number, o: { seg?: number; radial?: number; flat?: number } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5), long = seg(o.seg ?? 24), around = seg(o.radial ?? 24);
  const g = new THREE.TubeGeometry(curve, long, 1, around), p = g.attributes.position, c = V(), v = V();
  let widest = 0;
  for (let i = 0; i <= long; i++) {
    const r = Math.max(1e-3, radius(i / long));
    widest = Math.max(widest, r);
    curve.getPointAt(i / long, c);
    for (let j = 0; j <= around; j++) {
      const k = i * (around + 1) + j;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r);
      p.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z * (o.flat ?? 1));
    }
  }
  g.computeVertexNormals();
  // both ends of a ring share a normal, so no seam shows
  const n = g.attributes.normal;
  for (let i = 0; i <= long; i++) {
    const a = i * (around + 1), b = a + around;
    v.fromBufferAttribute(n, a).add(c.fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  return scaleUV(g, curve.getLength() / SH, Math.max(4, Math.round((Math.PI * 2 * widest) / SW)));
}

export function ring(R: number, r: number, stitch = true) {
  const g = new THREE.TorusGeometry(R, r, seg(10), seg(48));
  g.rotateX(Math.PI / 2);
  if (stitch) scaleUV(g, Math.round((Math.PI * 2 * R) / SW), Math.max(3, Math.round((Math.PI * 2 * r) / SH)));
  return g;
}

/** A flat outline with soft edges, standing in the XY plane. */
export function puffy(pts: [number, number][], depth: number, bevel: number, stitch = false) {
  const g = plate(pts, depth, bevel, 1.1, detail < 1 ? 2 : 4);
  return stitch ? scaleUV(g, 1 / SW, 1 / SH) : g;
}

export function cone(r: number, h: number, tip = 0.25) {
  return lathe([[0, 0], [r, 0], [r * 0.92, h * 0.25], [r * 0.55, h * 0.7], [r * tip, h * 0.95], [0, h]], { seg: 20, rows: 12 });
}

/** Fuzzy pompom: a sphere with every vertex nudged in or out. */
export function pompom(r: number, seed = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail < 1 ? 2 : 3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V(p.getX(i), p.getY(i), p.getZ(i));
    const k = 1 + 0.09 * Math.sin(v.x * 91 + seed) * Math.sin(v.y * 77) * Math.sin(v.z * 83 + seed);
    v.multiplyScalar(k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return scaleUV(g, 6, 6);
}

/* ================================================================ rig */

export interface Ell { c: V3; r: V3 }

/** Point + outward normal on an ellipsoid. theta = up from the equator, phi = around from +Z toward +X. */
export function onEll(e: Ell, theta: number, phi: number, out = 0) {
  const d = V(Math.sin(phi) * Math.cos(theta), Math.sin(theta), Math.cos(phi) * Math.cos(theta));
  const p = V(e.c.x + e.r.x * d.x, e.c.y + e.r.y * d.y, e.c.z + e.r.z * d.z);
  const n = V(d.x / e.r.x, d.y / e.r.y, d.z / e.r.z).normalize();
  return { p: p.addScaledVector(n, out), n };
}

export interface Shape {
  head: [number, number, number];
  body: [number, number];
  eyes: { th: number; ph: number; s: number };
  cheek: { th: number; ph: number };
  belly: number;
  arms: "arm" | "wing" | "flipper";
  feet: "leg" | "foot";
  /** limbs in the accent colour (sheep's dark legs) */
  limbAccent?: boolean;
}

export const SHAPES: Record<AnimalId, Shape> = {
  panda: { head: [.62, .53, .54], body: [.51, .81], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 0, arms: "arm", feet: "leg", limbAccent: true },
  hamster: { head: [.65, .49, .51], body: [.5, .59], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 1, arms: "arm", feet: "leg" },
  cow: { head: [.61, .5, .54], body: [.45, .91], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 0, arms: "arm", feet: "leg", limbAccent: true },
  duck: { head: [.56, .45, .52], body: [.52, .69], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 0, arms: "wing", feet: "foot" },
  seal: { head: [.6, .43, .54], body: [.54, .57], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 1, arms: "flipper", feet: "leg" },
  fox: { head: [.62, .45, .51], body: [.39, .84], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: .9, arms: "arm", feet: "leg" },
  otter: { head: [.55, .43, .5], body: [.4, 1.01], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 1.1, arms: "arm", feet: "leg" },
  lion: { head: [.51, .48, .49], body: [.46, .83], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 0, arms: "arm", feet: "leg" },
  elephant: { head: [.59, .52, .54], body: [.52, .84], eyes: { th: .06, ph: .46, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 0, arms: "arm", feet: "leg" },
  giraffe: { head: [.48, .46, .47], body: [.39, 1.24], eyes: { th: .06, ph: .46, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 0, arms: "arm", feet: "leg" },
  deer: { head: [.51, .46, .49], body: [.38, .94], eyes: { th: .06, ph: .46, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: .84, arms: "arm", feet: "leg" },
  koala: { head: [.61, .51, .53], body: [.46, .76], eyes: { th: .06, ph: .46, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 1, arms: "arm", feet: "leg" },
  hedgehog: { head: [.55, .46, .53], body: [.49, .72], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 1, arms: "arm", feet: "leg" },
  squirrel: { head: [.55, .47, .52], body: [.4, .78], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: .9, arms: "arm", feet: "leg" },
  sloth: { head: [.58, .45, .51], body: [.43, .98], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 1, arms: "arm", feet: "leg" },
  turtle: { head: [.56, .43, .51], body: [.51, .69], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 1.1, arms: "flipper", feet: "leg" },
  octopus: { head: [.66, .58, .61], body: [.43, .36], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 0, arms: "arm", feet: "leg" },
  whale: { head: [.69, .45, .72], body: [.53, .42], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 1, arms: "flipper", feet: "leg" },
  unicorn: { head: [.55, .5, .54], body: [.43, .89], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 0, arms: "arm", feet: "leg" },
  capybara: { head: [.57, .48, .57], body: [.51, .84], eyes: { th: .06, ph: .36, s: 1 }, cheek: { th: -.19, ph: .62 }, belly: 0, arms: "arm", feet: "leg" },
  bear: { head: [0.6, 0.52, 0.54], body: [0.48, 0.8], eyes: { th: 0.02, ph: 0.36, s: 1 }, cheek: { th: -0.2, ph: 0.6 }, belly: 1, arms: "arm", feet: "leg" },
  bunny: { head: [0.56, 0.5, 0.52], body: [0.39, 0.93], eyes: { th: 0.0, ph: 0.34, s: 1 }, cheek: { th: -0.2, ph: 0.56 }, belly: 0, arms: "arm", feet: "leg" },
  cat: { head: [0.64, 0.46, 0.53], body: [0.44, 0.84], eyes: { th: 0.02, ph: 0.36, s: 1 }, cheek: { th: -0.2, ph: 0.6 }, belly: 0, arms: "arm", feet: "leg" },
  puppy: { head: [0.58, 0.52, 0.55], body: [0.46, 0.86], eyes: { th: 0.06, ph: 0.34, s: 1 }, cheek: { th: -0.18, ph: 0.6 }, belly: 0, arms: "arm", feet: "leg" },
  frog: { head: [0.66, 0.44, 0.52], body: [0.51, 0.67], eyes: { th: 0, ph: 0, s: 1.1 }, cheek: { th: -0.18, ph: 0.62 }, belly: 1.05, arms: "arm", feet: "leg" },
  chick: { head: [0.56, 0.52, 0.54], body: [0.51, 0.62], eyes: { th: 0.06, ph: 0.32, s: 0.9 }, cheek: { th: -0.16, ph: 0.56 }, belly: 0, arms: "wing", feet: "foot" },
  piggy: { head: [0.6, 0.52, 0.54], body: [0.54, 0.72], eyes: { th: 0.12, ph: 0.36, s: 0.9 }, cheek: { th: -0.18, ph: 0.64 }, belly: 0, arms: "arm", feet: "leg" },
  penguin: { head: [0.5, 0.46, 0.48], body: [0.48, 1.02], eyes: { th: 0.06, ph: 0.27, s: 0.9 }, cheek: { th: -0.16, ph: 0.48 }, belly: 1.25, arms: "flipper", feet: "foot" },
  dino: { head: [0.54, 0.5, 0.54], body: [0.5, 0.96], eyes: { th: 0.16, ph: 0.4, s: 0.95 }, cheek: { th: -0.08, ph: 0.66 }, belly: 1.05, arms: "arm", feet: "leg" },
  sheep: { head: [0.5, 0.5, 0.5], body: [0.51, 0.77], eyes: { th: -0.02, ph: 0.32, s: 0.9 }, cheek: { th: -0.22, ph: 0.54 }, belly: 0, arms: "arm", feet: "leg", limbAccent: true },
};

export const STUFF = { slim: 0.88, round: 1, chubby: 1.15 } as const;

export function bodyProfile(R: number, H: number, n = 40): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    const s = Math.sin(a), c = Math.cos(a);
    // fuller sides, flat bottom (it sits), wider toward the bottom
    const r = R * Math.pow(s, 0.7) * (1 + 0.1 * c);
    const f = c > 0 ? Math.pow(c, 0.55) : -Math.pow(-c, 0.9);
    out.push([r, (H * (1 - f)) / 2]);
  }
  return out;
}

export function radiusAt(profile: [number, number][], y: number) {
  if (y <= profile[0][1]) return profile[0][0];
  for (let i = 1; i < profile.length; i++) {
    if (profile[i][1] >= y) {
      const [r0, y0] = profile[i - 1], [r1, y1] = profile[i];
      return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-9, y1 - y0);
    }
  }
  return profile[profile.length - 1][0];
}

export interface Rig {
  shape: Shape;
  profile: [number, number][];
  R: number;
  H: number;
  head: Ell;
  /** neck ring: height + radius of a collar around where head meets body */
  neckY: number;
  neckR: number;
  shoulder: [V3, V3];
  armQ: [THREE.Quaternion, THREE.Quaternion];
  armL: [number, number];
  armR: number;
  hip: [V3, V3];
  legQ: [THREE.Quaternion, THREE.Quaternion];
  legL: number;
  legR: number;
  /** distance from the axis to the doll's outline at height y (for the crochet hook during the reveal) */
  outline: (y: number) => number;
  holding: boolean;
  /** standing on its feet */
  standing: boolean;
  /** which arm is up, or -1 */
  waving: number;
  /** collects the raised arm and its sleeve, so it can wave on its own */
  waver: Bucket | null;
}

export function makeRig(d: DollDoc, side = 0): Rig {
  const shape = SHAPES[d.animal];
  const k = STUFF[d.stuffing];
  const R = shape.body[0] * k, H = shape.body[1] * (0.96 + (k - 1) * 0.3);
  const hk = 1 + (k - 1) * 0.35;
  const [hx, hy, hz] = shape.head;
  const head: Ell = { c: V(0, H + hy * hk * 0.72, 0.02), r: V(hx * hk, hy * hk, hz * hk) };
  const profile = bodyProfile(R, H);
  if (d.animal === "giraffe") {
    for (const point of profile) if (point[1] > H * .44) {
      point[0] = Math.min(point[0], R * Math.max(.44, 1 - (point[1] / H - .44) * 2.35));
    }
  }
  const neckY = H - 0.06;
  const headRAt = (y: number) => {
    const t = (y - head.c.y) / head.r.y;
    return Math.abs(t) >= 1 ? 0 : head.r.x * Math.sqrt(1 - t * t);
  };
  const neckR = Math.max(radiusAt(profile, neckY), headRAt(neckY)) + 0.03;
  const holding = d.hold.kind !== "none";
  const sy = H * 0.76;
  const sx = radiusAt(profile, sy) * 0.86;
  const length = d.animal === "sloth" ? .55 : d.animal === "hamster" ? .18 : shape.arms === "wing" ? 0.22 : 0.3 * (0.95 + (k - 1) * 0.4), armR = 0.1 * hk;
  // arms hang down and out; holding something they come forward and in
  const fwd = holding ? -1.05 : -0.22, out = holding ? 0.2 : 0.42;
  const armQ: [THREE.Quaternion, THREE.Quaternion] = [
    new THREE.Quaternion().setFromEuler(E(fwd, 0, -out)),
    new THREE.Quaternion().setFromEuler(E(fwd, 0, out)),
  ];
  // the free arm goes up to wave; when cheering, both do
  const waving = d.pose === "wave" || d.pose === "cheer" ? (side < 0 ? 0 : 1) : -1, up = (i: number) => i === waving || (d.pose === "cheer" && !holding);
  const armL: [number, number] = [length, length];
  const shoulder: [V3, V3] = [V(-sx, sy, .02), V(sx, sy, .02)];
  for (const i of [0, 1] as const) {
    const sign = i === 0 ? -1 : 1;
    const pair = side === -sign && d.pose !== "nap" && !holding;
    // up, out and a little forward, so the paw shows beside the big head
    if (up(i) && !pair) {
      armL[i] = length * 1.3;
      armQ[i].setFromUnitVectors(V(0, -1, 0), V(sign * .84, .42, .34).normalize());
    }
    if ((!pair && !holding) || (up(i) && !pair)) continue;
    const target = pair ? V(sign * .63, .43, .29) : V(sign * .205, H * .53, R + .09);
    const delta = target.sub(shoulder[i]);
    armL[i] = delta.length();
    armQ[i].setFromUnitVectors(V(0, -1, 0), delta.normalize());
  }
  const legR = 0.125 * hk, legL = shape.feet === "foot" ? 0.06 : 0.27 * (0.95 + (k - 1) * 0.3);
  const standing = d.pose === "stand" || waving >= 0;
  const hipY = standing ? .1 : legR + 0.02;
  const hx2 = R * 0.42;
  const hip: [V3, V3] = [V(-hx2, hipY, R * 0.42), V(hx2, hipY, R * 0.42)];
  const legQ: [THREE.Quaternion, THREE.Quaternion] = [
    new THREE.Quaternion().setFromEuler(E(standing ? -.13 : -Math.PI / 2 + 0.08, -0.32, 0, "YXZ")),
    new THREE.Quaternion().setFromEuler(E(standing ? -.13 : -Math.PI / 2 + 0.08, 0.32, 0, "YXZ")),
  ];
  return {
    shape, profile, R, H, head, neckY, neckR,
    shoulder,
    armQ, armL, armR, hip, legQ, legL, legR, holding, standing, waving, waver: null,
    outline: (y) => Math.max(radiusAt(profile, Math.min(H, Math.max(0, y))) * (y <= H ? 1 : 0), headRAt(y)),
  };
}

/** Where a held item sits (in front of the tummy, between the paws). */
export function holdAnchor(rig: Rig) {
  const y = rig.H * .53;
  return V(0, y, radiusAt(rig.profile, y) + 0.1);
}

/* ================================================================ shared by body and clothes */

export const THREAD = "#3A2A30";

/** An embroidered line on an ellipsoid, given as (theta, phi) samples. */
export function stitchLine(b: Bucket, e: Ell, pts: [number, number][], color: string, r = 0.012) {
  const v = pts.map(([t, p]) => onEll(e, t, p, 0.004).p);
  b.add("felt", tube(v, r, { seg: 10, radial: 5, stitch: false }), color);
}

export function arc(t0: number, p0: number, span: number, bend: number, n = 8): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = i / n - 0.5;
    return [t0 + bend * (1 - 4 * s * s), p0 + s * span] as [number, number];
  });
}

/** A shell that follows the body profile between y0 and y1, `off` outside it. */
export function bodyShell(rig: Rig, y0: number, y1: number, off: number, o: { phi0?: number; phiLen?: number } = {}) {
  const n = 16;
  const p: [number, number][] = Array.from({ length: n + 1 }, (_, i) => {
    const y = y0 + ((y1 - y0) * i) / n;
    return [radiusAt(rig.profile, y) + off, y];
  });
  return lathe(p, { seg: 36, rows: 14, ...o });
}

/** Push vertices of a lathe band in and out around the axis (knitted ribbing). */
export function rib(g: THREE.BufferGeometry, count: number, depth: number) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const a = Math.atan2(x, z);
    const k = 1 + depth * Math.cos(a * count);
    p.setXYZ(i, x * k, p.getY(i), z * k);
  }
  g.computeVertexNormals();
  return g;
}

/* ================================================================ things sewn on */

/** How wide a surface is at height y: the body itself, or the cloth over it. */
export type Skin = (y: number) => number;
export const bodySkin = (rig: Rig, off = 0): Skin => (y) => radiusAt(rig.profile, y) + off;

/** Point + outward normal on a surface around +Y. phi = around from +Z toward +X. */
export function onSkin(skin: Skin, y: number, phi: number, out = 0) {
  const n = V(Math.sin(phi), (skin(y - 0.02) - skin(y + 0.02)) / 0.04, Math.cos(phi)).normalize(), r = skin(y);
  return { p: V(Math.sin(phi) * r, y, Math.cos(phi) * r).addScaledVector(n, out), n };
}
/** Where to sew something flat onto that surface. */
export function sewOn(skin: Skin, y: number, phi: number, out = 0, roll = 0) {
  const { p, n } = onSkin(skin, y, phi, out);
  return M(p, faceQ(n)).multiply(M(ZERO, E(0, 0, roll)));
}

/** A strip of cloth lying on a surface, through [phi, y] points. */
export function strap(skin: Skin, points: [number, number][], width: number | ((t: number) => number), out = 0.01) {
  const line = new THREE.SplineCurve(points.map(([a, y]) => new THREE.Vector2(a, y))), long = Math.max(8, points.length * 7), across = 4;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let run = 0, before: V3 | null = null;
  for (let i = 0; i <= long; i++) {
    const t = i / long, c = line.getPoint(t), a = line.getPoint(Math.max(0, t - 0.02)), b = line.getPoint(Math.min(1, t + 0.02)), r = Math.max(0.05, skin(c.y));
    const dx = (b.x - a.x) * r, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, w = typeof width === "function" ? width(t) : width;
    const mid = onSkin(skin, c.y, c.x).p;
    run += before ? mid.distanceTo(before) : 0;
    before = mid;
    for (let j = 0; j <= across; j++) {
      const s = j / across - 0.5, at = onSkin(skin, c.y + (dx / l) * s * w, c.x - ((dy / l) * s * w) / r, out + 0.008 * (1 - 4 * s * s));
      pos.push(at.p.x, at.p.y, at.p.z);
      uv.push((s * w) / SW, run / SH);
      if (i < long && j < across) {
        const k = i * (across + 1) + j;
        idx.push(k, k + 1, k + across + 1, k + 1, k + across + 2, k + across + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A sheet of cloth falling from radius r0 at the top to r1 at the bottom, with soft folds that deepen on the way down. */
export function skirt(r0: number, y0: number, r1: number, y1: number, folds: number, depth: number, curve = 0.8) {
  const g = lathe(Array.from({ length: 13 }, (_, i) => {
    const t = 1 - i / 12;
    return [r0 + (r1 - r0) * Math.pow(t, curve), y0 - (y0 - y1) * t] as [number, number];
  }), { seg: Math.max(44, folds * 8), rows: 12 });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (y0 - y) / (y0 - y1), k = 1 + (depth / r1) * t * t * Math.cos(Math.atan2(x, z) * folds);
    p.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/** A five-petal felt flower lying in the XY plane. */
export function flower(b: Bucket, m: THREE.Matrix4, color: string, size = 1, heart = "#FFD166") {
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    b.add("felt", blob(0.035 * size, 0.05 * size, 0.014 * size, 10), color, m.clone().multiply(M(V(Math.sin(a) * 0.045 * size, Math.cos(a) * 0.045 * size, 0), E(0, 0, -a))));
  }
  b.add("felt", blob(0.025 * size, 0.025 * size, 0.02 * size, 10), heart, m.clone().multiply(M(V(0, 0, 0.012 * size))));
}

/** A row of soft bumps around a circle: fur trims, whipped cream, clouds. */
export function fluff(b: Bucket, m: THREE.Matrix4, R: number, r: number, color: string, squash = 1) {
  const n = Math.max(6, Math.round((Math.PI * 2 * R) / (r * 1.35)));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    b.add("felt", blob(r * (0.94 + 0.12 * Math.sin(i * 2.4)), r, r, 9), color, m.clone().multiply(M(V(Math.sin(a) * R, 0, Math.cos(a) * R * squash))));
  }
}
