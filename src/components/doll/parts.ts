// Procedural crochet doll. No model files: every part is a lathe (worked in rounds, like real amigurumi),
// a tube or a small extruded shape. Parts are grouped by material ("bucket") and merged, so a whole doll is a
// handful of draw calls; each part carries its yarn colour as a vertex colour and stitch-scaled UVs so one
// shared stitch texture covers everything at the same stitch size.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { bowGeometry, merge } from "../bouquet/geometry";
import { heartPoints, starPoints } from "../three/shapes";
import type { AnimalId, DollDoc } from "@/lib/doll";

export type MatKind = "yarn" | "felt" | "gloss" | "metal" | "satin" | "plastic" | "clear";
export type Geos = Partial<Record<MatKind, THREE.BufferGeometry>>;

/** One stitch, in world units. */
const SW = 0.066, SH = 0.058;

type V3 = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const FWD = V(0, 0, 1);
const ZERO = V();

/* ================================================================ buckets */

function paint(g: THREE.BufferGeometry, color: string) {
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    a[i * 3] = c.r;
    a[i * 3 + 1] = c.g;
    a[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g;
}

export class Bucket {
  private lists: Partial<Record<MatKind, THREE.BufferGeometry[]>> = {};
  add(kind: MatKind, g: THREE.BufferGeometry, color: string, m?: THREE.Matrix4) {
    paint(g, color);
    if (m) g.applyMatrix4(m);
    (this.lists[kind] ??= []).push(g);
    return this;
  }
  /** Add an already-coloured geometry as is. */
  keep(kind: MatKind, g: THREE.BufferGeometry) {
    (this.lists[kind] ??= []).push(g);
    return this;
  }
  build(): Geos {
    const out: Geos = {};
    for (const k of Object.keys(this.lists) as MatKind[]) {
      const l = this.lists[k]!;
      if (!l.length) continue;
      out[k] = merge(l);
      l.forEach((g) => g.dispose());
    }
    return out;
  }
}

/* ================================================================ transforms */

/** Rotation that turns +Z toward `n` (and keeps +Y as close to `up` as possible). */
function faceQ(n: V3, up = UP) {
  const m = new THREE.Matrix4().lookAt(n, ZERO, Math.abs(n.dot(up)) > 0.98 ? FWD : up);
  return new THREE.Quaternion().setFromRotationMatrix(m);
}
function M(p: V3, q?: THREE.Quaternion | THREE.Euler, s: number | V3 = 1) {
  const quat = q instanceof THREE.Euler ? new THREE.Quaternion().setFromEuler(q) : q ?? new THREE.Quaternion();
  return new THREE.Matrix4().compose(p, quat, typeof s === "number" ? V(s, s, s) : s);
}
const E = (x: number, y: number, z: number, order: THREE.EulerOrder = "XYZ") => new THREE.Euler(x, y, z, order);
/** Rotation that points a part's +Y along `dir`. */
const alignY = (dir: V3) => new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());

/* ================================================================ primitives */

function scaleUV(g: THREE.BufferGeometry, su: number, sv: number) {
  const uv = g.attributes.uv;
  if (!uv) return g;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return g;
}

/** Profile points re-spaced evenly along their length (so stitch rows come out even). */
function resample(pts: [number, number][], n: number) {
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

let DETAIL = 1;
const seg = (n: number) => Math.max(8, Math.round(n * DETAIL));

/** A part worked in rounds around +Y. Profile = [radius, y] from one end to the other. */
function lathe(profile: [number, number][], o: { seg?: number; rows?: number; phi0?: number; phiLen?: number } = {}) {
  const { pts, L } = resample(profile, seg(o.rows ?? 24));
  const maxR = Math.max(...pts.map((p) => p.x));
  const phiLen = o.phiLen ?? Math.PI * 2;
  // seam at the back, like the jog of a real spiral
  const g = new THREE.LatheGeometry(pts, seg(o.seg ?? 32), o.phi0 ?? Math.PI, phiLen);
  return scaleUV(g, Math.max(4, Math.round((phiLen * maxR) / SW)), L / SH);
}

function ellProfile(rx: number, ry: number, a0 = -Math.PI / 2, a1 = Math.PI / 2, n = 24): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [Math.cos(a) * rx, Math.sin(a) * ry] as [number, number];
  });
}

/** Crocheted ellipsoid (rounds around Y). */
function ellipsoid(rx: number, ry: number, rz: number, s = 28, rows = 18) {
  const g = lathe(ellProfile(rx, ry), { seg: s, rows });
  g.scale(1, 1, rz / rx);
  return g;
}

/** Plain smooth ellipsoid (felt, gloss, beads): no stitch UVs needed. */
function blob(rx: number, ry: number, rz: number, s = 16) {
  const g = new THREE.SphereGeometry(1, seg(s), Math.max(6, seg(Math.round(s * 0.7))));
  g.scale(rx, ry, rz);
  return g;
}

/** Capsule hanging down -Y from the origin (arms, legs). r0 = far end, r1 = root. */
function capsule(L: number, r0: number, r1: number, s = 18) {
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
function sleeve(L: number, r0: number, r1: number) {
  return lathe([[r0, -L], [(r0 + r1) / 2, -L / 2], [r1, 0]], { seg: 20, rows: 6 });
}

function tube(pts: V3[], r: number, o: { seg?: number; radial?: number; closed?: boolean; stitch?: boolean } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts, !!o.closed, "catmullrom", 0.5);
  const g = new THREE.TubeGeometry(curve, seg(o.seg ?? 24), r, Math.max(5, seg(o.radial ?? 8)), !!o.closed);
  if (o.stitch !== false) scaleUV(g, curve.getLength() / SH, Math.max(3, Math.round((Math.PI * 2 * r) / SW)));
  return g;
}

function ring(R: number, r: number, stitch = true) {
  const g = new THREE.TorusGeometry(R, r, seg(10), seg(48));
  g.rotateX(Math.PI / 2);
  if (stitch) scaleUV(g, Math.round((Math.PI * 2 * R) / SW), Math.max(3, Math.round((Math.PI * 2 * r) / SH)));
  return g;
}

function puffy(pts: [number, number][], depth: number, bevel: number, stitch = false) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 10, steps: 1 });
  g.translate(0, 0, -depth / 2);
  if (stitch) scaleUV(g, 1 / SW, 1 / SH);
  g.computeVertexNormals();
  return g;
}

function cone(r: number, h: number, tip = 0.25) {
  return lathe([[0, 0], [r, 0], [r * 0.92, h * 0.25], [r * 0.55, h * 0.7], [r * tip, h * 0.95], [0, h]], { seg: 20, rows: 12 });
}

/** Fuzzy pompom: a sphere with every vertex nudged in or out. */
function pompom(r: number, seed = 1) {
  const g = new THREE.IcosahedronGeometry(r, DETAIL < 1 ? 2 : 3);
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

interface Ell { c: V3; r: V3 }

/** Point + outward normal on an ellipsoid. theta = up from the equator, phi = around from +Z toward +X. */
function onEll(e: Ell, theta: number, phi: number, out = 0) {
  const d = V(Math.sin(phi) * Math.cos(theta), Math.sin(theta), Math.cos(phi) * Math.cos(theta));
  const p = V(e.c.x + e.r.x * d.x, e.c.y + e.r.y * d.y, e.c.z + e.r.z * d.z);
  const n = V(d.x / e.r.x, d.y / e.r.y, d.z / e.r.z).normalize();
  return { p: p.addScaledVector(n, out), n };
}

interface Shape {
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

const SHAPES: Record<AnimalId, Shape> = {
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

const STUFF = { slim: 0.88, round: 1, chubby: 1.15 } as const;

function bodyProfile(R: number, H: number, n = 40): [number, number][] {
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

function radiusAt(profile: [number, number][], y: number) {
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
  const armL: [number, number] = [length, length];
  const shoulder: [V3, V3] = [V(-sx, sy, .02), V(sx, sy, .02)];
  for (const i of [0, 1] as const) {
    const sign = i === 0 ? -1 : 1;
    const pair = side === -sign && d.pose !== "nap" && !holding;
    if (!pair && !holding) continue;
    const target = pair ? V(sign * .63, .43, .29) : V(sign * .205, H * .53, R + .09);
    const delta = target.sub(shoulder[i]);
    armL[i] = delta.length();
    armQ[i].setFromUnitVectors(V(0, -1, 0), delta.normalize());
  }
  const legR = 0.125 * hk, legL = shape.feet === "foot" ? 0.06 : 0.27 * (0.95 + (k - 1) * 0.3);
  const standing = d.pose === "stand";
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
    armQ, armL, armR, hip, legQ, legL, legR, holding,
    outline: (y) => Math.max(radiusAt(profile, Math.min(H, Math.max(0, y))) * (y <= H ? 1 : 0), headRAt(y)),
  };
}

/** Where a held item sits (in front of the tummy, between the paws). */
export function holdAnchor(rig: Rig) {
  const y = rig.H * .53;
  return V(0, y, radiusAt(rig.profile, y) + 0.1);
}

/* ================================================================ body */

const THREAD = "#3A2A30";

/** An embroidered line on an ellipsoid, given as (theta, phi) samples. */
function stitchLine(b: Bucket, e: Ell, pts: [number, number][], color: string, r = 0.012) {
  const v = pts.map(([t, p]) => onEll(e, t, p, 0.004).p);
  b.add("felt", tube(v, r, { seg: 10, radial: 5, stitch: false }), color);
}

function arc(t0: number, p0: number, span: number, bend: number, n = 8): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = i / n - 0.5;
    return [t0 + bend * (1 - 4 * s * s), p0 + s * span] as [number, number];
  });
}

function eyes(b: Bucket, d: DollDoc, rig: Rig, mini: boolean) {
  const e = rig.head;
  const S = rig.shape.eyes;
  const col = d.face.eyeColor;
  const kind = mini ? "bead" : d.face.eyes;
  for (const side of [-1, 1] as const) {
    let surf = e, th = S.th, ph = side * S.ph * (e.r.x / 0.6);
    if (d.animal === "frog") {
      // eyes sit on the two bumps on top
      const bump = onEll(e, 0.55, side * 0.42, -0.02);
      surf = { c: bump.p, r: V(0.15, 0.15, 0.15) };
      th = 0.18;
      ph = side * 0.12;
    }
    const at = onEll(surf, th, ph, 0);
    const n = at.n.clone().lerp(FWD, 0.35).normalize();
    const q = faceQ(n);
    const sc = S.s;
    const k = side === 1 && kind === "wink" ? "happy" : kind === "wink" ? "button" : kind;
    if (k === "happy" || k === "sleepy") {
      const span = 0.16 * sc / Math.max(0.3, surf.r.x);
      stitchLine(b, surf, arc(th + (k === "happy" ? -0.02 : 0.02), ph, span, k === "happy" ? 0.06 : -0.06), col, 0.014);
      if (k === "sleepy") {
        for (const s of [-0.35, 0, 0.35]) stitchLine(b, surf, [[th - 0.035, ph + s * span * 0.6], [th - 0.075, ph + s * span * 0.75]], col, 0.009);
      }
      continue;
    }
    if (k === "heart") {
      const g = puffy(heartPoints(0.075 * sc, 32), 0.02, 0.012);
      b.add("gloss", g, "#F0506E", M(at.p.clone().addScaledVector(at.n, 0.01), q));
      continue;
    }
    const r = (k === "bead" ? 0.04 : k === "sparkle" ? 0.078 : 0.062) * sc;
    const g = k === "oval" ? blob(0.045 * sc, 0.07 * sc, 0.032) : blob(r, r, r * 0.55);
    b.add("gloss", g, col, M(at.p, q));
    if (!mini) {
      const hl = (dx: number, dy: number, rr: number) =>
        b.add("gloss", blob(rr, rr, rr * 0.5, 8), "#FFFFFF", M(at.p, q).multiply(M(V(dx, dy, r * 0.5))));
      hl(-r * 0.35, r * 0.38, r * 0.28);
      if (k === "sparkle") hl(r * 0.32, -r * 0.3, r * 0.15);
    }
  }
}

/** Muzzle/snout surface the nose and mouth sit on (or the head itself). */
function snout(b: Bucket, d: DollDoc, rig: Rig): { surf: Ell; mouthTh: number; noseTh: number } {
  const e = rig.head;
  switch (d.animal) {
    case "duck":
      for (const offset of [-.21, -.11]) b.add("yarn", ellipsoid(.177, .048, .15), d.accent, M(onEll(e, offset, 0).p));
      return { surf: e, mouthTh: -.4, noseTh: -.1 };
    case "koala":
      b.add("felt", blob(.094, .129, .067), THREAD, M(onEll(e, -.1, 0).p));
      return { surf: e, mouthTh: -.39, noseTh: -.1 };
    case "cow":
    case "unicorn":
    case "giraffe":
    case "capybara": {
      const surf = { c: onEll(e, -.27, 0, -.049).p, r: V(.246, .152, .145) };
      b.add("yarn", ellipsoid(.246, .152, .145), d.animal === "capybara" ? d.accent : "#FFB6AE", M(surf.c));
      for (const side of [-1, 1]) b.add("felt", blob(.022, .03, .014), THREAD, M(onEll(surf, .32, side * .37).p));
      return { surf, mouthTh: -.13, noseTh: .32 };
    }
    case "panda":
    case "sloth":
    case "hedgehog":
    case "bear":
    case "deer":
    case "fox":
    case "otter":
    case "squirrel":
    case "seal":
    case "lion":
    case "puppy": {
      const big = d.animal === "puppy" ? 1.15 : 1;
      const at = onEll(e, -0.3, 0, -0.07);
      const r = V(0.19 * big, 0.14 * big, 0.13 * big);
      b.add("yarn", ellipsoid(r.x, r.y, r.z, 20, 10), ["panda","lion","sloth","hedgehog"].includes(d.animal) ? "#FFF4E0" : d.accent, M(at.p));
      const surf = { c: at.p, r };
      const nose = onEll(surf, 0.35, 0, -0.005);
      b.add("gloss", blob(0.055 * big, 0.04 * big, 0.03), "#3A2A30", M(nose.p, faceQ(nose.n)));
      return { surf, mouthTh: 0.05, noseTh: 0.35 };
    }
    case "piggy": {
      const at = onEll(e, -0.2, 0, -0.02);
      const g = lathe([[0, 0], [0.13, 0], [0.135, 0.06], [0.12, 0.09], [0, 0.095]], { seg: 22, rows: 8 });
      const n = at.n.clone().lerp(FWD, 0.5).normalize();
      b.add("yarn", g, d.accent, M(at.p, alignY(n)));
      const front = at.p.clone().addScaledVector(n, 0.095);
      for (const s of [-1, 1]) b.add("felt", blob(0.022, 0.034, 0.012, 8), "#B85A78", M(front.clone().add(V(s * 0.045, 0, 0)), faceQ(n)));
      return { surf: e, mouthTh: -0.48, noseTh: -0.2 };
    }
    case "dino": {
      const at = onEll(e, -0.2, 0, -0.12);
      const r = V(0.3, 0.2, 0.25);
      b.add("yarn", ellipsoid(r.x, r.y, r.z, 24, 12), d.color, M(at.p));
      const surf = { c: at.p, r };
      for (const s of [-1, 1]) {
        const n = onEll(surf, 0.32, s * 0.28, 0);
        b.add("felt", blob(0.018, 0.012, 0.01, 8), THREAD, M(n.p, faceQ(n.n)));
      }
      return { surf, mouthTh: -0.1, noseTh: 0.3 };
    }
    case "hamster":
    case "cat":
    case "bunny":
    case "sheep": {
      const nose = onEll(e, -0.14, 0, 0.004);
      const g = d.animal === "cat" ? puffy([[-0.04, 0.02], [0.04, 0.02], [0, -0.025]], 0.012, 0.01) : blob(0.035, 0.026, 0.02, 10);
      b.add("felt", g, d.animal === "sheep" ? THREAD : "#FF8FAB", M(nose.p, faceQ(nose.n)));
      if (d.animal === "cat") {
        for (const s of [-1, 1])
          for (const t of [-0.12, -0.17]) stitchLine(b, e, [[t, s * 0.3], [t + (t + 0.145) * 0.6, s * 0.52]], THREAD, 0.007);
      }
      return { surf: e, mouthTh: -0.2, noseTh: -0.14 };
    }
    case "chick":
    case "penguin": {
      const at = onEll(e, -0.12, 0, -0.02);
      const g = cone(0.075, 0.13, 0.15);
      g.scale(1, 1, 0.75);
      b.add("yarn", g, "#FFA552", M(at.p, alignY(at.n.clone().lerp(FWD, 0.6))));
      return { surf: e, mouthTh: -0.3, noseTh: -0.12 };
    }
    default:
      return { surf: e, mouthTh: -0.22, noseTh: -0.12 };
  }
}

function mouth(b: Bucket, d: DollDoc, s: { surf: Ell; mouthTh: number }, mini: boolean) {
  const kind = mini ? "smile" : d.face.mouth;
  if (kind === "none" || d.animal === "duck" || d.animal === "elephant" || d.animal === "chick" || d.animal === "penguin") return;
  const e = s.surf, th = s.mouthTh;
  const w = 0.13 / Math.max(0.12, e.r.x) * (d.animal === "frog" ? 1.8 : 1);
  if (kind === "smile" || kind === "tongue") stitchLine(b, e, arc(th, 0, w, -0.035), THREAD);
  if (kind === "w") {
    stitchLine(b, e, arc(th, -w * 0.28, w * 0.55, -0.03, 6), THREAD);
    stitchLine(b, e, arc(th, w * 0.28, w * 0.55, -0.03, 6), THREAD);
  }
  if (kind === "open") {
    const at = onEll(e, th - 0.04, 0, -0.004);
    b.add("felt", puffy(Array.from({ length: 13 }, (_, i) => {
      const a = Math.PI + (i / 12) * Math.PI;
      return [Math.cos(a) * 0.05, Math.sin(a) * 0.045 + 0.012] as [number, number];
    }), 0.008, 0.008), "#B8475F", M(at.p, faceQ(at.n)));
  }
  if (kind === "tongue") {
    const at = onEll(e, th - 0.06, 0.02, 0.0);
    b.add("felt", blob(0.028, 0.034, 0.014, 10), "#FF7F96", M(at.p, faceQ(at.n.clone().lerp(V(0, -1, 0), 0.4).normalize())));
  }
}

function ears(b: Bucket, d: DollDoc, rig: Rig) {
  const e = rig.head;
  // short ears come out through "holes" in a hat that covers the crown instead of sinking into it
  const lift = ["beanie", "bucket", "sunhat"].includes(d.head.kind) ? 0.05 : 0;
  for (const s of [-1, 1] as const) {
    switch (d.animal) {
      case "bear": {
        // round ears up on the crown so they break the head's silhouette
        const at = onEll(e, 0.77, s * 1.22, .063 + lift);
        const q = faceQ(at.n.clone().lerp(FWD, 0.55).normalize());
        b.add("yarn", ellipsoid(0.16, 0.15, 0.07, 20, 10), d.color, M(at.p, q));
        b.add("yarn", ellipsoid(0.085, 0.085, 0.03, 16, 6), d.accent, M(at.p, q).multiply(M(V(0, -0.01, 0.045))));
        break;
      }
      case "bunny": {
        const at = onEll(e, 0.92, s * 0.32, -0.05);
        const m = M(at.p, E(-0.12, 0, -s * 0.2)).multiply(M(V(0, 0.27, 0)));
        b.add("yarn", ellipsoid(0.1, 0.31, 0.055, 18, 14), d.color, m);
        b.add("yarn", ellipsoid(0.055, 0.21, 0.02, 14, 10), d.accent, m.clone().multiply(M(V(0, -0.02, 0.042))));
        break;
      }
      case "unicorn":
      case "fox":
      case "cat":
      case "piggy": {
        const pig = d.animal === "piggy";
        // cones only rise until their base meets the head, so they never float before the hat pops on
        const at = onEll(e, pig ? 0.55 : 0.67, s * (pig ? 1.1 : .94), -.015 + lift * 0.7);
        const g = cone(pig ? 0.13 : 0.15, pig ? .23 : .32, 0.12);
        g.scale(1, 1, 0.5);
        const q = faceQ(FWD, at.n.clone().lerp(UP, 0.4).normalize());
        const m = M(at.p, q).multiply(M(ZERO, E(pig ? 0.55 : 0, 0, 0)));
        b.add("yarn", g, d.color, m);
        const inner = cone(pig ? 0.08 : 0.09, pig ? .155 : .22, 0.1);
        inner.scale(1, 1, 0.3);
        b.add("yarn", inner, d.accent, m.clone().multiply(M(V(0, 0.015, 0.03))));
        break;
      }
      case "puppy": {
        // floppy: top tucked into the upper side of the head, hanging down and flaring out
        const at = onEll(e, 0.02, s * 1.42, 0.05);
        const m = M(at.p.clone().add(V(0, -0.03, -0.02)), E(0.12, s * .57, s * 0.42, "ZYX"));
        b.add("yarn", ellipsoid(0.13, 0.3, 0.055, 18, 12), d.accent, m);
        break;
      }
      case "frog": {
        const at = onEll(e, 0.55, s * 0.42, -0.02);
        b.add("yarn", ellipsoid(0.15, 0.15, 0.15, 20, 12), d.color, M(at.p));
        break;
      }
      case "sheep": {
        const at = onEll(e, 0.15, s * 1.35, -0.02);
        const m = M(at.p.clone().add(V(s * 0.1, -0.02, 0.02)), E(0, 0, s * (Math.PI / 2 - 0.35)));
        b.add("yarn", ellipsoid(0.07, 0.15, 0.045, 14, 10), d.accent, m);
        break;
      }
      default:
        break;
    }
  }
  if (d.animal === "chick") {
    for (const [p, t] of [[0, 0], [-0.08, -0.35], [0.08, 0.35]] as const) {
      const at = onEll(e, 1.3, p, .028);
      b.add("yarn", ellipsoid(0.03, 0.1, 0.03, 10, 8), d.color, M(at.p.clone().add(V(0, 0.07, 0)), E(0, 0, t)));
    }
  }
  if (d.animal === "sheep" && !["beanie", "sunhat", "bucket", "beret"].includes(d.head.kind)) {
    // a cap of bobbles over the top and back of the head
    let i = 0;
    for (let th = 0.32; th < 1.45; th += 0.26) {
      const n = Math.max(1, Math.round(Math.cos(th) * 11));
      for (let k = 0; k < n; k++) {
        const ph = ((k + (i % 2) * 0.5) / n) * Math.PI * 2;
        // keep the face clear
        if (th < 0.75 && Math.cos(ph) > 0.35) continue;
        const at = onEll(e, th, ph, 0.01);
        b.add("yarn", pompom(0.1 + ((k * 7) % 3) * 0.012, k + i), d.color, M(at.p));
      }
      i++;
    }
  }
}

// Small embroidered details follow the head surface even when stuffing changes.
function speciesDetails(b: Bucket, d: DollDoc, rig: Rig, moving: Bucket) {
  const { head: e, H, R } = rig;
  const { color: c, accent: a, animal: id } = d;
  const cream = "#FFF3D8", pink = "#FFABB5", dark = "#523745";
  const ball = (p: V3, x: number, y: number, z: number, color: string, roll = 0) =>
    b.add("yarn", ellipsoid(x, y, z, 16, 10), color, M(p, E(0, 0, roll)));
  const mark = (th: number, ph: number, x: number, y: number, color: string, roll = 0) => {
    const { p, n } = onEll(e, th, ph, -0.009);
    b.add("felt", blob(x, y, .023, 14), color, M(p, faceQ(n)).multiply(M(ZERO, E(0, 0, roll))));
  };
  const cord = (points: V3[], width: number, color: string) => {
    b.add("yarn", tube(points, width, { seg: 14 }), color);
    ball(points[points.length - 1], width, width, width, color);
  };
  const at = (x: number, y: number, z = 0) => e.c.clone().add(V(x, y, z));
  const leaf = (p: V3, roll: number) => ball(p, .044, .096, .026, "#76B898", roll);
  const blossom = (p: V3) => {
    for (let j = 0; j < 5; j++) {
      const t = j * Math.PI * .4;
      ball(p.clone().add(V(.048 * Math.cos(t), .048 * Math.sin(t), 0)), .039, .039, .029, pink);
    }
    ball(p.clone().add(V(0, 0, .03)), .034, .034, .028, "#FFDA77");
  };
  for (const s of [-1, 1]) {
    const side = (x: number, y: number, z = 0) => at(s * x, y, z);
    const ear = (x: number, y: number, w: number, h: number, col: string, inner: string, tilt = .36) => {
      ball(side(x, y), w, h, .105, col, -s * tilt);
      ball(side(x, y, .07), w * .64, h * .68, .05, inner, -s * tilt);
    };
    switch (id) {
      case "panda":
        ear(.42, .39, .18, .18, a, "#786472");
        mark(.06, s * .38, .146, .167, a, s * .5);
        break;
      case "hamster":
        ear(.43, .34, .143, .14, c, pink);
        ball(side(.34, -.16, .32), .205, .19, .135, a);
        break;
      case "cow":
      case "giraffe":
      case "deer": {
        ear(e.r.x, .21, .094, .19, c, id === "cow" ? a : pink, 1.12);
        const horn = id === "cow" ? "#F5CB87" : "#965F47";
        cord([side(.19, .35), side(.22, .49), side(.25, id === "cow" ? .56 : .65)], .044, horn);
        if (id === "giraffe") {
          ball(side(.25, .65), .078, .078, .078, a);
          for (let j = 0; j < 4; j++) {
            const y = H * (.38 + .15 * j), r = radiusAt(rig.profile, y);
            ball(V(s * r * .69, y, r * .65), .078, .068, .046, a);
          }
          mark(.45, s * .62, .074, .07, a);
        } else if (id === "deer") {
          cord([side(.22, .51), side(.36, .55), side(.4, .62)], .036, horn);
          for (let j = 0; j < 3; j++) mark(.36 + j * .105, s * (.58 - j * .1), .022, .032, cream);
          if (s === 1) blossom(side(.31, .42, .15));
        } else mark(.43, s * (s > 0 ? .7 : 1.3), .14, .12, a);
        break;
      }
      case "fox":
        mark(-.25, s * .34, .19, .093, a, s * .44);
        break;
      case "otter":
        ear(.5, .18, .091, .096, c, a);
        for (const t of [-.2, -.28]) stitchLine(b, e, [[t, s * .38], [t, s * .73]], dark, .006);
        break;
      case "lion": ear(.4, .36, .115, .115, c, pink); break;
      case "elephant": ear(.61, .04, .276, .35, c, a, .16);
        ball(side(.145, -.24, .51), .045, .11, .05, cream, s * .28); break;
      case "koala":
        ball(side(.55,.29), .255,.245,.156,c);
        ball(side(.55, .29, .145), .152, .16, .094, a);
        break;
      case "hedgehog": ear(.397, .24, .105, .1, c, pink); break;
      case "squirrel":
        ear(.35, .365, .103, .175, c, a);
        mark(.5, s * .19, .034, .14, a, -s * .2);
        break;
      case "sloth":
        mark(.035, s * .44, .183, .09, "#85503E", -s * .32);
        break;
      case "turtle":
        for (let j = 0; j < 3; j++) mark(.26 + .14 * j, s * (.64 - j * .14), .038, .039, "#58A78C");
        break;
      case "seal":
      case "whale":
        if (id === "seal") for (const t of [-.15, -.24]) stitchLine(b, e, [[t, s * .33], [t, s * .77]], dark, .007);
        break;
      case "capybara": ear(.36, .364, .091, .106, c, a); break;
    }
  }
  // Keep tails, the trunk and the little props on their own pivot.
  const fixed = b;
  if (["fox","otter","elephant","squirrel","whale","capybara","koala","sloth"].includes(id)) b = moving;
  switch (id) {
    case "fox":
      ball(V(.53, .46, -.34), .193, .433, .185, c, -.69);
      ball(V(.76, .72, -.34), .142, .21, .144, a, -.69);
      break;
    case "otter":
      if (d.hold.kind === "none") {
        for (let j = -2; j <= 2; j++) ball(V(j * .05, .41, R + .055), .049, .117, .052, pink, -j * .28);
        ball(V(0, .34, R + .11), .048, .048, .048, cream);
      }
      break;
    case "lion":
      for (let j = 0; j < 15; j++) {
        const t = j * 2 * Math.PI / 15;
        ball(at(.56 * Math.cos(t), .526 * Math.sin(t), .02), .165, .166, .17, j % 3 ? a : "#E48C43");
      }
      cord([V(0, .25, -.32), V(.48, .12, -.4), V(.66, .32, -.31)], .037, c);
      ball(V(.66, .32, -.31), .092, .116, .09, a);
      break;
    case "elephant":
      cord([at(0, -.05, .48), at(0, -.21, .64), at(.035, -.37, .71), at(.14, -.32, .78)], .089, c);
      ball(at(.14, -.32, .85), .048, .041, .018, a);
      break;
    case "koala":
    case "sloth":
      cord([V(-.22, H * .37, R), V(-.32, H * .53, R), V(-.42, H * .7, R)], .013, "#529472");
      leaf(V(-.44, H * .63, R), .94);
      leaf(V(-.338, H * .67, R), -.44);
      break;
    case "hedgehog":
      for (let j = 0; j < 5; j++) for (let i = 0; i < 11; i++) {
        const { p, n } = onEll(e, -.6 + i * .32, 1.38 + j * .84, -.066);
        b.add("yarn", cone(.109, .22, .36), (i+j)%2 ? "#955F48" : c, M(p, alignY(n)));
      }
      break;
    case "squirrel":
      cord([V(0, .27, -.36), V(.58, .26, -.5), V(.76, .78, -.48), V(.62, 1, -.43), V(.52, .84, -.42)], .16, c);
      b = fixed;
      if (d.hold.kind === "none") {
        ball(V(0, .31, R + .05), .116, .14, .12, "#DF985E");
        ball(V(0, .4, R + .05), .14, .066, .14, "#795042");
      }
      break;
    case "turtle":
      ball(V(0, .419, -.303), .594, .514, .318, "#387B68");
      for (let i = 0; i < 8; i++) {
        const t = i * Math.PI / 4;
        ball(V(.394 * Math.cos(t), .42 + .35 * Math.sin(t), -.51), .148, .14, .072, c);
      }
      blossom(V(0, .43, -.64));
      break;
    case "octopus":
      for (let j = 0; j < 8; j++) {
        const t = j * Math.PI / 4, end = V(.69 * Math.cos(t), .149, .69 * Math.sin(t));
        cord([V(.16 * Math.cos(t), .21, .16 * Math.sin(t)), V(.47 * Math.cos(t + .22), .117, .47 * Math.sin(t + .22)), end], .115, c);
        ball(end.clone().add(V(0, .085, 0)), .064, .044, .064, a);
      }
      blossom(at(.43, .37, .28));
      break;
    case "whale":
      if (d.head.kind === "none") for (const s of [-1, 1]) {
        cord([at(0, .42), at(.056 * s, .625), at(.187 * s, .603)], .032, "#69CDE1");
        ball(at(.22 * s, .564), .048, .06, .049, a);
      }
      break;
    case "unicorn": {
      const rainbow = ["#F692B7","#FFC580","#91DBCB","#B49BE6"];
      for (let i = 0; i < 8; i++) {
        ball(at(-.24 + i * .061, .443 - .017 * Math.abs(i-4), .166 - .1 * i), .12, .128, .14, rainbow[i%4]);
        ball(V(.22 + .039 * i, .27, -.46), .077, .237, .087, rainbow[i%4], -.53);
      }
      const horn = onEll(e, .93, 0).p;
      b.add("yarn", cone(.097, .354, .08), "#FFCF70", M(horn, E(.27, 0, 0)));
      for (let j = 0; j < 4; j++) b.add("metal", ring(.085 - j * .017, .013), cream, M(horn.clone().add(V(0, .04 + j * .062, .013 + j * .017)), E(.27, 0, 0)));
      break;
    }
    case "capybara":
      if (d.head.kind === "none") {
        ball(at(0, .597), .146, .133, .143, "#FF942F");
        leaf(at(.062, .741), -1.18);
      }
      break;
  }
}

function bodyAndLimbs(b: Bucket, d: DollDoc, rig: Rig, mini: boolean) {
  const sh = rig.shape;
  const limb = sh.limbAccent ? d.accent : d.color;
  // body + head
  b.add("yarn", lathe(rig.profile, { seg: 36, rows: 26 }), d.color);
  const headColor = ["sheep","hedgehog","sloth"].includes(d.animal) ? d.accent : d.color;
  b.add("yarn", ellipsoid(rig.head.r.x, rig.head.r.y, rig.head.r.z, 40, 26), headColor, M(rig.head.c));

  if (d.animal === "whale" || d.animal === "seal") {
    const tail = V(.89, .29, -.33);
    b.add("yarn", tube([V(.1,.24,0), V(.52,.164,-.26), tail], .15), d.color);
    for (const s of [-1,1]) b.add("yarn", ellipsoid(.114,.269,.066), d.color, M(tail.clone().add(V(.128*s,.152,0)), E(0,0,-s*.84)));
  }
  // belly patch / penguin's face mask
  if (sh.belly) {
    const y = rig.H * 0.42;
    const r = radiusAt(rig.profile, y);
    const s = sh.belly;
    b.add("yarn", ellipsoid(0.27 * s * (rig.R / 0.46), 0.3 * s, 0.1, 22, 10), d.accent, M(V(0, y, r - 0.06)));
  }
  if (d.animal === "penguin") {
    for (const s of [-1, 1]) {
      const at = onEll(rig.head, -0.04, s * 0.2, -0.065);
      b.add("yarn", ellipsoid(0.19, 0.25, 0.1, 18, 10), d.accent, M(at.p, E(0, 0, -s * 0.25)));
    }
  }

  if (d.animal === "octopus") return;
  // arms / wings / flippers
  for (const i of [0, 1] as const) {
    const s = i === 0 ? -1 : 1;
    const m = M(rig.shoulder[i], rig.armQ[i]);
    if (sh.arms === "arm" || rig.armL[i] > .32) {
      b.add("yarn", capsule(rig.armL[i], rig.armR * 1.05, rig.armR * 0.9), limb, m);
    } else {
      const g = ellipsoid(0.13, sh.arms === "wing" ? 0.18 : 0.26, 0.05, 16, 10);
      g.translate(0, sh.arms === "wing" ? -0.12 : -0.2, 0);
      b.add("yarn", g, d.color, M(rig.shoulder[i].clone().add(V(s * 0.07, 0, 0)), rig.armQ[i]).multiply(M(ZERO, E(0, s * 1.2, 0))));
    }
  }

  if (["seal","whale"].includes(d.animal)) return;
  // legs (sitting, pointing forward) or flat feet
  for (const i of [0, 1] as const) {
    if (sh.feet === "leg") {
      const m = M(rig.hip[i], rig.legQ[i]);
      b.add("yarn", capsule(rig.legL, rig.legR * 1.05, rig.legR), limb, m);
      if (!mini && (d.animal === "bear" || d.animal === "bunny" || d.animal === "cat" || d.animal === "puppy")) {
        // paw pad on the sole
        b.add("yarn", ellipsoid(0.075, 0.075, 0.02, 14, 4), d.accent, m.clone().multiply(M(V(0, -rig.legL - rig.legR * 1.05 + 0.005, 0), E(Math.PI / 2, 0, 0))));
      }
    } else {
      const s = i === 0 ? -1 : 1;
      const g = ellipsoid(0.1, 0.045, 0.16, 16, 8);
      b.add("yarn", g, "#FFA552", M(V(s * rig.R * 0.38, 0.035, rig.R * 0.62), E(0, s * 0.3, 0)));
    }
  }

  // tails
  const ty = 0.24;
  const back = V(0, ty, -radiusAt(rig.profile, ty) + 0.02);
  switch (d.animal) {
    case "bear":
    case "piggy":
      if (d.animal === "bear") b.add("yarn", ellipsoid(0.08, 0.08, 0.07, 14, 8), d.color, M(back));
      else b.add("yarn", tube(Array.from({ length: 14 }, (_, i) => {
        const t = i / 13, a = t * Math.PI * 3.2;
        return back.clone().add(V(Math.cos(a) * 0.05 * (1 - t * 0.4), t * 0.12 + Math.sin(a) * 0.05, -t * 0.08));
      }), 0.022, { seg: 24 }), d.color);
      break;
    case "bunny":
    case "sheep":
      b.add("yarn", pompom(0.1, 3), d.animal === "bunny" ? "#FFFFFF" : d.color, M(back.clone().add(V(0, 0, -0.03))));
      break;
    case "cat":
      b.add("yarn", tube([back, back.clone().add(V(0.12, -0.08, -0.22)), back.clone().add(V(0.3, 0.05, -0.3)), back.clone().add(V(0.38, 0.32, -0.25))], 0.045, { seg: 24 }), d.color);
      break;
    case "puppy":
      b.add("yarn", tube([back, back.clone().add(V(0.05, 0.12, -0.12)), back.clone().add(V(0.12, 0.26, -0.14))], 0.04, { seg: 12 }), d.color);
      break;
    case "dino": {
      const g = cone(0.2, 0.55, 0.1);
      b.add("yarn", g, d.color, M(back.clone().add(V(0, -0.08, 0.05)), E(-Math.PI / 2 - 0.25, 0, 0)));
      // spikes down the back, head to tail
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const y = rig.head.c.y + rig.head.r.y * 0.85 - t * (rig.head.c.y + rig.head.r.y * 0.85 - 0.3);
        const z = y > rig.H ? -Math.sqrt(Math.max(0, 1 - ((y - rig.head.c.y) / rig.head.r.y) ** 2)) * rig.head.r.z : -radiusAt(rig.profile, y);
        const sp = cone(0.06, 0.12, 0.1);
        sp.scale(0.5, 1, 1);
        b.add("yarn", sp, d.accent, M(V(0, y, z + 0.02), alignY(V(0, 1 - t, -1))));
      }
      break;
    }
    default:
      break;
  }
}

/* ================================================================ clothes */

/** A shell that follows the body profile between y0 and y1, `off` outside it. */
function bodyShell(rig: Rig, y0: number, y1: number, off: number, o: { phi0?: number; phiLen?: number } = {}) {
  const n = 16;
  const p: [number, number][] = Array.from({ length: n + 1 }, (_, i) => {
    const y = y0 + ((y1 - y0) * i) / n;
    return [radiusAt(rig.profile, y) + off, y];
  });
  return lathe(p, { seg: 36, rows: 14, ...o });
}

/** Push vertices of a lathe band in and out around the axis (knitted ribbing). */
function rib(g: THREE.BufferGeometry, count: number, depth: number) {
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

function sleeves(b: Bucket, rig: Rig, color: string, length: number, cuff?: string) {
  for (const i of [0, 1] as const) {
    if (rig.shape.arms !== "arm") continue;
    const m = M(rig.shoulder[i], rig.armQ[i]);
    const L = rig.armL[i] * length;
    b.add("yarn", sleeve(L + 0.06, rig.armR + 0.035, rig.armR + 0.05), color, m.clone().multiply(M(V(0, 0.06, 0))));
    if (cuff) b.add("yarn", rib(ring(rig.armR + 0.035, 0.026), 14, 0.06), cuff, m.clone().multiply(M(V(0, 0.06 - L - 0.06, 0))));
  }
}

function top(b: Bucket, d: DollDoc, rig: Rig) {
  const { kind, color, color2, stripes } = d.top;
  const H = rig.H, off = 0.026;
  const y1 = rig.neckY - 0.02;
  if (kind === "tee" || kind === "sweater") {
    const y0 = kind === "tee" ? H * 0.36 : H * 0.14;
    if (stripes) {
      const band = SH * 4;
      let k = 0;
      for (let y = y0; y < y1; y += band, k++) b.add("yarn", bodyShell(rig, y, Math.min(y1, y + band), off), k % 2 ? color2 : color);
    } else {
      b.add("yarn", bodyShell(rig, y0, y1, off), color);
    }
    const hemR = radiusAt(rig.profile, y0) + off;
    b.add("yarn", kind === "sweater" ? rib(ring(hemR, 0.035), 40, 0.04) : ring(hemR, 0.02), kind === "sweater" ? color : stripes ? color2 : color, M(V(0, y0, 0)));
    sleeves(b, rig, color, kind === "tee" ? 0.38 : 0.82, kind === "sweater" ? color : undefined);
    if (kind === "tee" && !stripes) {
      // a little heart on the chest
      const y = H * 0.66;
      b.add("felt", puffy(heartPoints(0.09, 32), 0.01, 0.012), color2, M(V(0.1, y, radiusAt(rig.profile, y) + off + 0.012), E(-0.2, 0.18, 0)));
    }
  } else if (kind === "dress") {
    const yw = H * 0.5;
    b.add("yarn", bodyShell(rig, yw, y1, off), color);
    const r0 = radiusAt(rig.profile, yw) + off, r1 = rig.R + 0.2;
    const skirt: [number, number][] = Array.from({ length: 13 }, (_, i) => {
      const t = 1 - i / 12;
      return [r0 + (r1 - r0) * Math.pow(t, 0.8), yw - (yw - 0.03) * t];
    });
    b.add("yarn", lathe(skirt, { seg: 44, rows: 12 }), color);
    b.add("yarn", rib(ring(r1, 0.03), 22, 0.08), color2, M(V(0, 0.03, 0)));
    b.add("satin", ring(r0 + 0.01, 0.024, false), color2, M(V(0, yw, 0)));
    sleeves(b, rig, color, 0.3);
  } else if (kind === "overalls") {
    const yw = H * 0.48;
    b.add("yarn", bodyShell(rig, 0.03, yw, off), color);
    // bib: the front of the chest only
    b.add("yarn", bodyShell(rig, yw - 0.02, H * 0.78, off, { phi0: -0.55, phiLen: 1.1 }), color);
    // leg cuffs
    if (rig.shape.feet === "leg")
      for (const i of [0, 1] as const) b.add("yarn", sleeve(0.12, rig.legR + 0.035, rig.legR + 0.045), color, M(rig.hip[i], rig.legQ[i]).multiply(M(V(0, 0.02, 0))));
    // straps over the shoulders + buttons + pocket
    const yb = H * 0.77, rb = radiusAt(rig.profile, yb) + off;
    for (const s of [-1, 1]) {
      const a = s * 0.42;
      const front = V(Math.sin(a) * rb, yb, Math.cos(a) * rb);
      const pts = [front, V(s * 0.2, rig.neckY + 0.02, 0.12), V(s * 0.22, rig.neckY + 0.02, -0.14), V(s * 0.16, yw + 0.05, -radiusAt(rig.profile, yw + 0.05) - off)];
      b.add("yarn", tube(pts, 0.022, { seg: 20 }), color);
      b.add("gloss", blob(0.026, 0.026, 0.012, 10), color2, M(front.clone().add(V(0, -0.02, 0.012)), faceQ(V(Math.sin(a), 0, Math.cos(a)))));
    }
    const yp = H * 0.6;
    b.add("felt", new RoundedBoxGeometry(0.16, 0.12, 0.014, 2, 0.01), color2, M(V(0, yp, radiusAt(rig.profile, yp) + off + 0.008), E(-0.15, 0, 0)));
  }
}

/* ================================================================ accessories */

export interface Extra { key: string; geos: Geos; at: V3 }

function neck(d: DollDoc, rig: Rig): Bucket | null {
  const { kind, color } = d.neck;
  if (kind === "none") return null;
  const b = new Bucket();
  const y = rig.neckY, R = rig.neckR;
  if (kind === "scarf") {
    b.add("yarn", rib(ring(R + 0.03, 0.07), 26, 0.05), color, M(V(0, y, 0)));
    const tail = ellipsoid(0.075, 0.24, 0.035, 14, 12);
    b.add("yarn", tail, color, M(V(-0.16, y - 0.2, R + 0.06), E(-0.25, 0.15, -0.18)));
    for (let i = 0; i < 4; i++) b.add("yarn", tube([V(-0.21 + i * 0.03, y - 0.42, R + 0.1), V(-0.22 + i * 0.03, y - 0.5, R + 0.11)], 0.009, { seg: 4, radial: 4 }), color);
  } else if (kind === "bowtie") {
    const g = bowGeometry().clone();
    b.add("satin", g, color, M(V(0, y - 0.02, R + 0.03), undefined, 0.85));
  } else if (kind === "bib") {
    const pts = Array.from({ length: 17 }, (_, i) => {
      const a = Math.PI + (i / 16) * Math.PI;
      return [Math.cos(a) * 0.26, Math.sin(a) * 0.24] as [number, number];
    });
    const front = radiusAt(rig.profile, y - 0.14) + 0.04;
    const m = M(V(0, y - 0.02, front), E(-0.32, 0, 0));
    b.add("felt", puffy(pts, 0.012, 0.01), color, m);
    b.add("felt", tube(pts.map(([x, yy]) => V(x * 1.02, yy * 1.02, 0.012)), 0.014, { seg: 24, radial: 5, stitch: false }), "#FFFFFF", m);
  } else if (kind === "bell") {
    b.add("satin", ring(R + 0.015, 0.028, false), color, M(V(0, y, 0)));
    const at = V(0, y - 0.07, R + 0.06);
    b.add("metal", blob(0.06, 0.06, 0.06, 18), "#FFD166", M(at));
    b.add("felt", new THREE.BoxGeometry(0.075, 0.012, 0.02), "#7A5A1A", M(at.clone().add(V(0, -0.015, 0.05))));
  } else if (kind === "pearls") {
    const n = 22;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      b.add("gloss", blob(0.032, 0.032, 0.032, 10), color, M(V(Math.sin(a) * (R + 0.02), y - 0.03 - Math.max(0, Math.cos(a)) * 0.06, Math.cos(a) * (R + 0.02))));
    }
  }
  return b;
}

function headItem(d: DollDoc, rig: Rig, kind = d.head.kind, color = d.head.color): Bucket | null {
  if (kind === "none") return null;
  const b = new Bucket();
  const e = rig.head;
  const top = V(e.c.x, e.c.y + e.r.y, e.c.z);
  const cap = (th0: number, off: number) => {
    const p = ellProfile(e.r.x + off, e.r.y + off, th0, Math.PI / 2, 14);
    const g = lathe(p, { seg: 40, rows: 12 });
    g.scale(1, 1, (e.r.z + off) / (e.r.x + off));
    return g;
  };
  if (kind === "beanie") {
    b.add("yarn", cap(0.3, 0.04), color, M(e.c));
    const brimY = Math.sin(0.3) * (e.r.y + 0.05);
    const R = Math.cos(0.3) * (e.r.x + 0.04);
    const brim = rib(lathe([[R, -0.09], [R + 0.045, -0.07], [R + 0.05, 0.06], [R, 0.09]], { seg: 48, rows: 6 }), 36, 0.025);
    brim.scale(1, 1, (e.r.z + 0.05) / (e.r.x + 0.05));
    b.add("yarn", brim, color, M(e.c.clone().add(V(0, brimY, 0))));
    b.add("yarn", pompom(0.13, 5), "#FFFFFF", M(top.clone().add(V(0, 0.1, 0))));
  } else if (kind === "beret") {
    // worn towards the back so ears in front stay visible
    const q = E(-0.28, 0, -0.2);
    b.add("yarn", ellipsoid(e.r.x * 0.8, 0.08, e.r.z * 0.8, 32, 10), color, M(top.clone().add(V(0.05, -0.05, -0.13)), q));
    b.add("yarn", lathe([[0.025, 0], [0.02, 0.06], [0, 0.07]], { seg: 10, rows: 4 }), color, M(top.clone().add(V(0.03, 0.02, -0.12)), q));
  } else if (kind === "crown") {
    const at = top.clone().add(V(0, -0.04, 0));
    const R = 0.19;
    b.add("metal", lathe([[R, 0], [R * 1.04, 0.1]], { seg: 32, rows: 3 }), "#FFD166", M(at));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const p = at.clone().add(V(Math.sin(a) * R * 1.04, 0.1, Math.cos(a) * R * 1.04));
      b.add("metal", cone(0.045, 0.1, 0.1), "#FFD166", M(p));
      b.add("gloss", blob(0.024, 0.024, 0.024, 10), "#FFFFFF", M(p.clone().add(V(0, 0.1, 0))));
      b.add("gloss", blob(0.022, 0.022, 0.012, 10), i % 2 ? "#6E8FD8" : "#FF5C8A", M(at.clone().add(V(Math.sin(a + 0.63) * R * 1.06, 0.05, Math.cos(a + 0.63) * R * 1.06)), faceQ(V(Math.sin(a + 0.63), 0, Math.cos(a + 0.63)))));
    }
  } else if (kind === "flowers") {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const ph = (i / n) * Math.PI * 2;
      const at = onEll(e, 0.5, ph, 0.02);
      const q = faceQ(at.n);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        b.add("felt", blob(0.035, 0.05, 0.014, 10), i % 2 ? color : "#FFFFFF", M(at.p, q).multiply(M(V(Math.sin(a) * 0.045, Math.cos(a) * 0.045, 0), E(0, 0, -a))));
      }
      b.add("felt", blob(0.025, 0.025, 0.02, 10), "#FFD166", M(at.p, q).multiply(M(V(0, 0, 0.012))));
      const lf = onEll(e, 0.47, ph + Math.PI / n, 0.015);
      b.add("felt", blob(0.022, 0.05, 0.01, 8), "#8CC084", M(lf.p, faceQ(lf.n)).multiply(M(ZERO, E(0, 0, 1.2))));
    }
  } else if (kind === "bow") {
    const at = onEll(e, 0.7, 0.62, 0.02);
    b.add("satin", bowGeometry().clone(), color, M(at.p, faceQ(at.n.clone().lerp(FWD, 0.4).normalize()), 1.25).multiply(M(ZERO, E(0, 0, -0.5))));
  } else if (kind === "party") {
    const at = top.clone().add(V(0.05, -0.05, 0));
    const h = 0.4, r = 0.17, bands = 5;
    for (let i = 0; i < bands; i++) {
      const t0 = i / bands, t1 = (i + 1) / bands;
      const g = lathe([[r * (1 - t0), h * t0], [r * (1 - t1) + 0.002, h * t1]], { seg: 28, rows: 3 });
      b.add("yarn", g, i % 2 ? "#FFFFFF" : color, M(at, E(0, 0, -0.18)));
    }
    b.add("yarn", pompom(0.06, 2), "#FFFFFF", M(at, E(0, 0, -0.18)).multiply(M(V(0, h + 0.03, 0))));
    b.add("yarn", ring(r, 0.022), "#FFFFFF", M(at, E(0, 0, -0.18)));
  } else if (kind === "sunhat" || kind === "bucket") {
    const sun = kind === "sunhat";
    // sits high and tipped back so the brim clears the eyes; short ears poke out of the crown
    const th0 = sun ? 0.5 : 0.48;
    const root = M(e.c, E(-0.12, 0, 0));
    b.add("yarn", cap(th0, 0.05), color, root);
    const y = Math.sin(th0) * (e.r.y + 0.05);
    const r0 = Math.cos(th0) * (e.r.x + 0.05);
    const brim: [number, number][] = sun
      ? [[r0, 0], [r0 + 0.16, -0.015], [r0 + 0.3, -0.05]]
      : [[r0, 0], [r0 + 0.08, -0.035], [r0 + 0.13, -0.075]];
    const g = lathe(brim, { seg: 48, rows: 6 });
    g.scale(1, 1, (e.r.z + 0.05) / (e.r.x + 0.05));
    b.add("yarn", g, color, root.clone().multiply(M(V(0, y, 0))));
    if (sun) {
      const band = ring(r0 + 0.01, 0.03, false);
      band.scale(1, 1, (e.r.z + 0.05) / (e.r.x + 0.05));
      b.add("satin", band, "#FF8FAB", root.clone().multiply(M(V(0, y + 0.03, 0))));
    }
  }
  return b;
}

function glassesItem(d: DollDoc, rig: Rig): Bucket | null {
  const { kind, color } = d.glasses;
  if (kind === "none") return null;
  const b = new Bucket();
  const e = rig.head;
  const S = rig.shape.eyes;
  const frog = d.animal === "frog";
  const centers: V3[] = [];
  for (const s of [-1, 1]) {
    let at;
    if (frog) {
      const bump = onEll(e, 0.55, s * 0.42, -0.02);
      at = onEll({ c: bump.p, r: V(0.15, 0.15, 0.15) }, 0.18, s * 0.12, 0.05);
    } else at = onEll(e, S.th, s * S.ph * (e.r.x / 0.6), 0.05);
    const c = at.p.clone().add(V(0, 0, 0.01));
    centers.push(c);
    const q = faceQ(FWD);
    let rim: V3[];
    let lens: THREE.BufferGeometry;
    if (kind === "round") {
      rim = Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return V(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0);
      });
      lens = new THREE.CircleGeometry(0.1, 24);
    } else {
      const pts = kind === "heart" ? heartPoints(0.12, 32) : starPoints(0.14, 5, 0.55);
      rim = pts.map(([x, y]) => V(x, y, 0));
      lens = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
    }
    b.add("plastic", tube(rim, 0.013, { closed: true, seg: 48, radial: 6, stitch: false }), color, M(c, q));
    b.add("clear", lens, kind === "round" ? "#FFFFFF" : kind === "heart" ? "#FF8FAB" : "#FFE08A", M(c, q));
    // arm back to the side of the head
    const ear = onEll(e, 0.1, s * 1.45, 0.01).p;
    b.add("plastic", tube([c.clone().add(V(s * 0.1, 0.02, -0.01)), c.clone().add(V(s * 0.16, 0.03, -0.12)), ear], 0.011, { seg: 10, radial: 5, stitch: false }), color);
  }
  const [l, r] = centers;
  const mid = l.clone().add(r).multiplyScalar(0.5).add(V(0, 0.03, 0.02));
  b.add("plastic", tube([l.clone().add(V(0.09, 0.02, 0)), mid, r.clone().add(V(-0.09, 0.02, 0))], 0.011, { seg: 8, radial: 5, stitch: false }), color);
  return b;
}

function holdItem(d: DollDoc, rig: Rig): Bucket | null {
  const { kind, color } = d.hold;
  if (kind === "none") return null;
  const b = new Bucket();
  const a = holdAnchor(rig);
  switch (kind) {
    case "heart":
      b.add("yarn", puffy(heartPoints(0.2, 40), 0.07, 0.05, true), color, M(a.clone().add(V(0, 0.02, 0.04)), E(-0.15, 0, 0)));
      break;
    case "flower": {
      b.add("felt", tube([a.clone().add(V(0, -0.12, 0.02)), a.clone().add(V(0.02, 0.1, 0.06)), a.clone().add(V(0.03, 0.3, 0.06))], 0.016, { seg: 10, radial: 6, stitch: false }), "#6FB07A");
      const head = a.clone().add(V(0.03, 0.34, 0.06));
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2 + 0.4;
        b.add("yarn", ellipsoid(0.06, 0.1, 0.035, 12, 8), color, M(head.clone().add(V(Math.sin(ang) * 0.04, 0, Math.cos(ang) * 0.04)), E(Math.cos(ang) * 0.35, ang, 0, "YXZ")));
      }
      b.add("felt", blob(0.04, 0.09, 0.012, 10), "#8CC084", M(a.clone().add(V(-0.05, 0.08, 0.07)), E(0, 0, 0.7)));
      break;
    }
    case "balloon": {
      const hand = a.clone().add(V(0.12, 0.04, 0));
      const ball = V(0.62, rig.head.c.y + rig.head.r.y + 0.35, 0.08);
      b.add("felt", tube([hand, hand.clone().lerp(ball, 0.4).add(V(0.06, 0, 0.02)), hand.clone().lerp(ball, 0.75).add(V(-0.05, 0, 0)), ball.clone().add(V(0, -0.3, 0))], 0.006, { seg: 30, radial: 4, stitch: false }), "#FFFFFF");
      b.add("plastic", blob(0.25, 0.3, 0.25, 28), color, M(ball));
      b.add("plastic", cone(0.04, 0.05, 0.4), color, M(ball.clone().add(V(0, -0.33, 0))));
      break;
    }
    case "letter": {
      const m = M(a.clone().add(V(0, 0.02, 0.03)), E(-0.2, 0, 0.08));
      b.add("felt", new RoundedBoxGeometry(0.34, 0.23, 0.025, 2, 0.008), color, m);
      b.add("felt", puffy([[-0.165, 0.11], [0.165, 0.11], [0, -0.02]], 0.004, 0.004), "#F3E3EC", m.clone().multiply(M(V(0, 0, 0.016))));
      b.add("felt", puffy(heartPoints(0.045, 24), 0.008, 0.006), "#F06B6B", m.clone().multiply(M(V(0, -0.015, 0.024))));
      break;
    }
    case "boba": {
      const m = M(a.clone().add(V(0, -0.06, 0.02)));
      b.add("clear", lathe([[0, 0], [0.085, 0], [0.1, 0.25]], { seg: 24, rows: 6 }), "#FFFFFF", m);
      b.add("plastic", lathe([[0, 0.01], [0.078, 0.01], [0.09, 0.2], [0, 0.2]], { seg: 24, rows: 6 }), color, m);
      for (let i = 0; i < 9; i++) {
        const ang = i * 2.4;
        b.add("gloss", blob(0.02, 0.02, 0.02, 8), "#3A2A30", m.clone().multiply(M(V(Math.sin(ang) * 0.05, 0.03 + (i % 3) * 0.018, Math.cos(ang) * 0.05))));
      }
      b.add("clear", ellipsoid(0.1, 0.04, 0.1, 20, 6), "#FFFFFF", m.clone().multiply(M(V(0, 0.25, 0))));
      b.add("plastic", tube([V(0.02, 0.05, 0), V(0.03, 0.3, 0), V(0.06, 0.4, 0.02)], 0.012, { seg: 6, radial: 6, stitch: false }), "#FF8FAB", m);
      break;
    }
    case "wand": {
      const base = a.clone().add(V(0.08, -0.05, 0.03));
      const tip = base.clone().add(V(0.1, 0.4, 0.08));
      b.add("plastic", tube([base, tip], 0.014, { seg: 4, radial: 6, stitch: false }), "#FFFFFF");
      b.add("yarn", puffy(starPoints(0.12, 5, 0.5), 0.04, 0.025, true), color, M(tip.clone().add(V(0, 0.08, 0)), E(0, 0, -0.2)));
      for (const s of [-1, 1]) b.add("satin", tube([tip, tip.clone().add(V(s * 0.06, -0.08, 0.02)), tip.clone().add(V(s * 0.04, -0.16, 0.04))], 0.008, { seg: 8, radial: 4, stitch: false }), "#FF8FAB");
      break;
    }
    case "carrot": {
      const g = cone(0.065, 0.34, 0.1);
      b.add("yarn", g, "#FFA552", M(a.clone().add(V(0.05, 0.12, 0.05)), E(0, 0, Math.PI - 0.5)));
      for (let k = 0; k < 3; k++) b.add("felt", blob(0.022, 0.08, 0.01, 8), "#7DBE6E", M(a.clone().add(V(0.12, 0.2, 0.05)), E(0, 0, -0.5 + (k - 1) * 0.45)).multiply(M(V(0, 0.07, 0))));
      break;
    }
    case "fish": {
      const m = M(a.clone().add(V(0, 0.03, 0.04)), E(0, 0, 0.12));
      b.add("yarn", ellipsoid(0.1, 0.2, 0.07, 18, 12), color, m.clone().multiply(M(ZERO, E(0, 0, Math.PI / 2))));
      b.add("yarn", puffy([[0, 0], [0.12, 0.08], [0.12, -0.08]], 0.025, 0.012, true), color, m.clone().multiply(M(V(0.17, 0, 0))));
      b.add("gloss", blob(0.018, 0.018, 0.01, 8), "#2B2233", m.clone().multiply(M(V(-0.12, 0.025, 0.06))));
      break;
    }
    case "gift": {
      const m = M(a.clone().add(V(0, 0.02, 0.04)), E(-0.1, 0.2, 0));
      b.add("felt", new RoundedBoxGeometry(0.26, 0.24, 0.24, 2, 0.02), color, m);
      b.add("satin", new THREE.BoxGeometry(0.27, 0.245, 0.05), "#FFFFFF", m);
      b.add("satin", new THREE.BoxGeometry(0.05, 0.245, 0.27), "#FFFFFF", m);
      b.add("satin", bowGeometry().clone(), "#FFFFFF", m.clone().multiply(M(V(0, 0.14, 0), E(-0.6, 0, 0), 0.7)));
      break;
    }
  }
  return b;
}

function backItem(d: DollDoc, rig: Rig): Bucket | null {
  const { kind, color } = d.back;
  if (kind === "none") return null;
  const b = new Bucket();
  const y = rig.H * 0.58;
  const z = -radiusAt(rig.profile, y);
  if (kind === "backpack") {
    const at = V(0, y, z - 0.1);
    b.add("yarn", new RoundedBoxGeometry(0.42, 0.42, 0.18, 3, 0.07), color, M(at));
    b.add("yarn", new RoundedBoxGeometry(0.43, 0.16, 0.06, 2, 0.03), "#FFFFFF", M(at.clone().add(V(0, 0.12, -0.08)), E(0.3, 0, 0)));
    b.add("gloss", blob(0.025, 0.025, 0.012, 10), "#F06B6B", M(at.clone().add(V(0, 0.06, -0.12)), faceQ(V(0, 0, -1))));
    for (const s of [-1, 1]) {
      const pts = [V(s * 0.14, y + 0.18, z - 0.05), V(s * 0.22, rig.neckY + 0.02, -0.05), V(s * 0.25, rig.neckY - 0.06, 0.18), V(s * 0.22, y - 0.05, -z * 0.98)];
      b.add("yarn", tube(pts, 0.022, { seg: 18 }), color);
    }
  } else if (kind === "angel" || kind === "butterfly") {
    for (const s of [-1, 1]) {
      const m = M(V(s * 0.08, y + 0.08, z - 0.02), E(0, s * 0.55, 0));
      if (kind === "angel") {
        const pts: [number, number][] = [[0, 0.05]];
        for (let i = 0; i <= 5; i++) {
          const t = i / 5;
          pts.push([s * (0.1 + t * 0.32), 0.18 - t * 0.12 + Math.sin(t * Math.PI) * 0.12]);
        }
        for (let i = 0; i < 4; i++) pts.push([s * (0.4 - i * 0.1), -0.12 + i * 0.03 - (i % 2) * 0.04]);
        pts.push([0, -0.04]);
        b.add("felt", puffy(pts, 0.02, 0.02), "#FFFFFF", m);
      } else {
        const lobe = (sx: number, sy: number, r: number): [number, number][] =>
          Array.from({ length: 20 }, (_, i) => {
            const a = (i / 20) * Math.PI * 2;
            return [s * (sx + Math.cos(a) * r * 1.1), sy + Math.sin(a) * r];
          });
        b.add("felt", puffy(lobe(0.2, 0.12, 0.16), 0.01, 0.01), color, m);
        b.add("felt", puffy(lobe(0.15, -0.1, 0.1), 0.01, 0.01), color, m);
        b.add("felt", blob(0.04, 0.04, 0.01, 10), "#FFFFFF", m.clone().multiply(M(V(s * 0.25, 0.15, -0.015))));
        b.add("felt", blob(0.03, 0.03, 0.01, 10), "#FFFFFF", m.clone().multiply(M(V(s * 0.16, -0.1, -0.015))));
      }
    }
  } else if (kind === "cape") {
    const top = rig.neckY - 0.01, R = rig.neckR + 0.01;
    const p: [number, number][] = [[R, top], [rig.R + 0.08, top - 0.3], [rig.R + 0.2, 0.06]];
    b.add("satin", lathe(p, { seg: 30, rows: 10, phi0: Math.PI * 0.42, phiLen: Math.PI * 1.16 }), color);
    b.add("satin", ring(R + 0.01, 0.026, false), color, M(V(0, top, 0)));
    b.add("gloss", blob(0.035, 0.035, 0.015, 10), "#FFD166", M(V(0, top - 0.02, R + 0.03)));
  }
  return b;
}

/* ================================================================ whole doll */

export interface DollBuild {
  body: Geos;
  eyelids: Geos;
  earParts: Geos;
  moving: Geos;
  /** accessories that pop on one by one after the knitting */
  extras: Extra[];
  rig: Rig;
  /** top of everything (hat, ears, balloon) */
  height: number;
}

function earTop(d: DollDoc, rig: Rig) {
  const t = rig.head.c.y + rig.head.r.y;
  if (d.animal === "bunny") return t + 0.52;
  if (d.animal === "cat") return t + 0.12;
  return t + 0.05;
}

export function buildDoll(d: DollDoc, mini = false, side = 0): DollBuild {
  if (d.pose === "hug") d = { ...d, hold: { kind: "heart", color: d.hold.kind === "heart" ? d.hold.color : "#EF567F" } };
  if (d.pose === "nap") d = { ...d, face: { ...d.face, eyes: "sleepy" } };
  DETAIL = mini ? 0.5 : 1;
  try {
    const rig = makeRig(d, side);
    const b = new Bucket();
    bodyAndLimbs(b, d, rig, mini);
    const motion = new Bucket();
    speciesDetails(b, d, rig, mini ? b : motion);
    const eyeBucket = new Bucket(), earBucket = new Bucket();
    ears(mini ? b : earBucket, d, rig);
    eyes(mini ? b : eyeBucket, d, rig, mini);
    const s = snout(b, d, rig);
    mouth(b, d, s, mini);
    if (d.face.cheeks && !(d.animal === "penguin" && mini)) {
      for (const side of [-1, 1]) {
        const at = onEll(rig.head, rig.shape.cheek.th, side * rig.shape.cheek.ph, 0.002);
        const tint = new THREE.Color(d.face.cheeks);
        for (let layer = 0; layer < 3; layer++) {
          const color = tint.clone().lerp(new THREE.Color(d.color), .55 - layer * .255);
          b.add("felt", blob(.085 - .014 * layer, .053 - .009 * layer, .012 + layer * .003, 12), "#" + color.getHexString(), M(at.p, faceQ(at.n)));
        }
      }
    }
    if (!mini) top(b, d, rig);

    const extras: Extra[] = [];
    const push = (key: string, bk: Bucket | null, at: V3) => bk && extras.push({ key, geos: bk.build(), at });
    const headTop = V(0, rig.head.c.y + rig.head.r.y, 0);
    let height = Math.max(earTop(d, rig), headTop.y);
    if (!mini) {
      push("back", backItem(d, rig), V(0, rig.H * 0.6, -rig.R));
      push("neck", neck(d, rig), V(0, rig.neckY, rig.neckR));
      push("glasses", glassesItem(d, rig), V(0, rig.head.c.y, rig.head.r.z));
      push("hold", holdItem(d, rig), holdAnchor(rig));
      if (d.hold.kind === "balloon") height = Math.max(height, rig.head.c.y + rig.head.r.y + 0.65);
    }
    const hat = headItem(d, rig);
    if (hat) {
      if (mini) {
        // minis wear their hat as part of the body (one mesh per material)
        const g = hat.build();
        for (const k of Object.keys(g) as MatKind[]) b.keep(k, g[k]!);
      } else push("head", hat, headTop);
      height = Math.max(height, headTop.y + (d.head.kind === "party" ? 0.42 : 0.15));
    }
    const body = b.build(), moving = motion.build(), earParts = earBucket.build(), eyelids = eyeBucket.build();
    for (const g of [...Object.values(body), ...Object.values(moving), ...Object.values(earParts)]) {
      g.computeBoundingBox();
      height = Math.max(height, g.boundingBox!.max.y);
    }
    return { body, extras, rig, height, earParts, eyelids, moving };
  } finally {
    DETAIL = 1;
  }
}

export function disposeBuild(x: DollBuild) {
  for (const g of [...Object.values(x.body), ...Object.values(x.moving), ...Object.values(x.earParts), ...Object.values(x.eyelids)]) g?.dispose();
  for (const e of x.extras) for (const g of Object.values(e.geos)) g?.dispose();
}

/* ================================================================ textures */

let _stitch: { map: THREE.CanvasTexture; normal: THREE.CanvasTexture; wound: THREE.CanvasTexture } | null = null;

/**
 * One single-crochet stitch per tile: two fat, twisted loops in a V over a darker gap. The colour map is a grey
 * shading multiplier (the vertex colour is the yarn); the same height field becomes the normal map.
 */
export function stitchTextures() {
  if (_stitch) return _stitch;
  const S = 64;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "rgb(180,180,180)";
  ctx.fillRect(0, 0, S, S);
  const loop = (cx: number, cy: number, rot: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    const g = ctx.createRadialGradient(-2, -4, 1, 0, 0, 20);
    g.addColorStop(0, "rgb(250,250,250)");
    g.addColorStop(0.6, "rgb(234,234,234)");
    g.addColorStop(1, "rgb(195,195,195)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13.6, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    // plies of the yarn
    ctx.strokeStyle = "rgba(185,185,185,0.48)";
    ctx.lineWidth = 1.2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 3 - 4, -16);
      ctx.bezierCurveTo(i * 3 + 1, -10, i * 3 + 4, 5, i * 3 + 1, 17);
      ctx.stroke();
    }
    ctx.restore();
  };
  // draw each V and its wrapped copies so the tile repeats seamlessly
  for (const ox of [-S, 0, S])
    for (const oy of [-S, 0, S]) {
      loop(S * 0.34 + ox, S * 0.5 + oy, -0.4);
      loop(S * 0.66 + ox, S * 0.5 + oy, 0.4);
    }
  const img = ctx.getImageData(0, 0, S, S);
  const h = (x: number, y: number) => img.data[(((y + S) % S) * S + ((x + S) % S)) * 4] / 255;
  const nc = document.createElement("canvas");
  nc.width = nc.height = S;
  const nctx = nc.getContext("2d")!;
  const out = nctx.createImageData(S, S);
  const k = 1.75;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = (h(x - 1, y) - h(x + 1, y)) * k, dy = (h(x, y + 1) - h(x, y - 1)) * k;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * S + x) * 4;
      out.data[i] = ((dx / l) * 0.5 + 0.5) * 255;
      out.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255;
      out.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  nctx.putImageData(out, 0, 0);
  const map = new THREE.CanvasTexture(c);
  // a shading multiplier, not a colour: keep the values linear so light yarn stays light
  map.colorSpace = THREE.NoColorSpace;
  const normal = new THREE.CanvasTexture(nc);
  for (const t of [map, normal]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  // a wound ball of yarn: many crossing strands
  const wc = document.createElement("canvas");
  wc.width = wc.height = 256;
  const w = wc.getContext("2d")!;
  w.fillStyle = "rgb(150,150,150)";
  w.fillRect(0, 0, 256, 256);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const y = rnd() * 256, a = (rnd() - 0.5) * 0.9;
    w.strokeStyle = rnd() < 0.5 ? "rgba(255,255,255,0.8)" : "rgba(210,210,210,0.8)";
    w.lineWidth = 3 + rnd() * 2;
    w.beginPath();
    w.moveTo(-20, y);
    w.lineTo(276, y + Math.tan(a) * 296);
    w.stroke();
  }
  const wound = new THREE.CanvasTexture(wc);
  wound.colorSpace = THREE.NoColorSpace;
  wound.wrapS = wound.wrapT = THREE.RepeatWrapping;
  _stitch = { map, normal, wound };
  return _stitch;
}
