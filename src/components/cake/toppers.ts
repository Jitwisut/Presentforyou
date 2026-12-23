// Everything set on top of the cake: fruit, sweets, flowers, little animals and ornaments. All of it is built here in code.
// Each stands on y=0 and faces +Z; most are about 0.1 tall (the scene enlarges them 1.6×).
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { TopperKind } from "@/lib/cake";
import type { FlowerKind, PickKind } from "@/lib/bouquet";
import { smallFlower } from "../bouquet/flowers";
import { bowGeometry } from "../bouquet/ribbon";
import { GOLDEN, ball, heartPoints, lerp, merge, petal, seeded, shade, smooth, stalk, starPoints, v3 } from "../three/shapes";
import type { Finish } from "../three/look";
import { dollop, dropFlower } from "./cream";

export interface TopperPart { geo: THREE.BufferGeometry; color: string; finish: Finish; /** takes the colour the sender picked */ main?: boolean }
type Raw = [geo: THREE.BufferGeometry | THREE.BufferGeometry[], color: string, finish?: Finish];

/* ---------------------------------------------------------------- small helpers */

const lathe = (prof: [number, number][], seg = 28) => new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const egg = (r: number, sx: number, sy: number, sz: number, x = 0, y = 0, z = 0, seg = 18) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)).scale(sx, sy, sz).translate(x, y, z);
const rod = (r1: number, r2: number, h: number, seg = 24, open = false) => new THREE.CylinderGeometry(r1, r2, h, seg, 1, open);
/** Reshape a geometry point by point, then smooth it again. */
function bend(g: THREE.BufferGeometry, fn: (p: THREE.Vector3) => void) {
  const a = g.attributes.position, p = new THREE.Vector3();
  for (let i = 0; i < a.count; i++) { fn(p.fromBufferAttribute(a, i)); a.setXYZ(i, p.x, p.y, p.z); }
  g.computeVertexNormals();
  return g;
}
/** A flat outline with soft edges, standing in the XY plane. */
export function plate(points: [number, number][] | THREE.Shape, depth: number, bevel = 0.008, soft = 0.7, segments = 3) {
  const s = Array.isArray(points) ? new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))) : points;
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: segments, curveSegments: 12, steps: 1 });
  return toCreasedNormals(g.translate(0, 0, -depth / 2), soft);
}
/** The star with its tips and corners rounded off. */
function softStar(size: number, inner = 0.52) {
  const p = starPoints(size, 5, inner).map(([x, y]) => new THREE.Vector2(x, y)), s = new THREE.Shape(), n = p.length;
  p.forEach((c, i) => { const from = c.clone().lerp(p[(i + n - 1) % n], 0.3), to = c.clone().lerp(p[(i + 1) % n], 0.3); if (i) s.lineTo(from.x, from.y); else s.moveTo(from.x, from.y); s.quadraticCurveTo(c.x, c.y, to.x, to.y); });
  s.closePath();
  return s;
}
const mint = (len: number, turn: number, lift = 0.35) => {
  const g = petal({ w: len * 0.34, len, cup: 0.12, curl: 0.22, widest: 0.42, tip: "point", segU: 6, segV: 8, shadeBase: 0.72 }), c = g.attributes.color, uv = g.attributes.uv;
  for (let i = 0; i < c.count; i++) { const u = Math.abs(uv.getX(i) * 2 - 1), k = 1 - 0.16 * smooth(0.2 - u, 0, 0.2) + 0.08 * Math.sin(uv.getY(i) * 26 - u * 7); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
  return g.rotateX(Math.PI / 2 - lift).rotateY(turn);
};
/** Bouquets are lit from the front; on a cake the shaded petals would go grey. */
function paler(g: THREE.BufferGeometry) {
  const c = g.attributes.color;
  if (c) for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) ** 0.45, c.getY(i) ** 0.45, c.getZ(i) ** 0.45);
  return g;
}
/** A small bouquet flower, shrunk to fit a cake. */
const bloom = (kind: FlowerKind, size: number, y = 0, tilt = 0): Raw[] => smallFlower(kind).map((p) => [paler(p.geo).scale(size, size, size).rotateX(tilt).translate(0, y, 0), p.role === "petal" ? "main" : p.color ?? "#FFFFFF", p.finish ?? "petal"]);
/** A bouquet decoration without its stick. */
const charm = (kind: PickKind, size: number, drop: number, sticks = 1): Raw[] => {
  const parts = smallFlower(kind);
  return parts.slice(0, parts.length - sticks).map((p) => [p.geo.translate(0, -drop, 0).scale(size, size, size), p.role === "petal" ? "main" : p.color ?? "#FFFFFF", p.finish ?? "petal"]);
};
const drupes = (n: number, r: number, bump: number, cy: number, tall = 1) => Array.from({ length: n }, (_, i) => {
  const y = 1 - ((i + 0.5) / n) * 1.75, w = Math.sqrt(1 - y * y), a = i * GOLDEN;
  return shade(ball(bump, w * Math.cos(a) * r, cy + y * r * tall, w * Math.sin(a) * r, 9), 0.86 + 0.14 * (y * 0.5 + 0.5));
});

/* ---------------------------------------------------------------- little animals: a round head and body, sitting */

function friend(o: { ears: THREE.BufferGeometry[]; muzzle: string; extra?: Raw[]; belly?: boolean }): Raw[] {
  const fur = [egg(0.047, 1.08, 0.94, 0.95, 0, 0.098, 0, 22), egg(0.04, 1, 1.02, 0.9, 0, 0.036, 0, 18),
    ...[-1, 1].flatMap((s) => [egg(0.014, 1, 1.5, 1, s * 0.034, 0.048, 0.017, 10).rotateZ(-s * 0.12), egg(0.016, 1, 0.85, 1.4, s * 0.024, 0.013, 0.03, 10)]), ...o.ears];
  const pale = [egg(0.018, 1.15, 0.85, 0.75, 0, 0.087, 0.04, 12), ...(o.belly === false ? [] : [egg(0.025, 1, 1.1, 0.45, 0, 0.037, 0.026, 12)])];
  const face = [...[-1, 1].map((s) => ball(0.0062, s * 0.02, 0.103, 0.0415, 9)), egg(0.0055, 1.3, 0.85, 0.8, 0, 0.0935, 0.0535, 8)];
  const blush = [-1, 1].map((s) => egg(0.0085, 1.1, 0.75, 0.4, s * 0.032, 0.091, 0.034, 9));
  return [[fur, "main", "frosting"], [pale, o.muzzle, "frosting"], [face, "#33262B", "glaze"], [blush, "#FF9DAE", "frosting"], ...(o.extra ?? [])];
}
const neckBow = (color: string): Raw => [bowGeometry().clone().scale(0.17, 0.17, 0.17).translate(0, 0.063, 0.041), color, "satin"];

/* ---------------------------------------------------------------- the catalog */

function build(kind: TopperKind): Raw[] {
  switch (kind) {
    /* ---- fruit */
    case "strawberry": {
      const prof: [number, number][] = [[0.001, 0], [0.014, 0.004], [0.031, 0.02], [0.047, 0.046], [0.056, 0.074], [0.0555, 0.094], [0.043, 0.111], [0.018, 0.119], [0.001, 0.12]], sink = -0.012;
      const curve = new THREE.CatmullRomCurve3(prof.map(([x, y]) => v3(x, y, 0))), smoothProf = Array.from({ length: 23 }, (_, i) => curve.getPoint(i / 22)).map((p) => [Math.max(0.0005, p.x), p.y] as [number, number]);
      const wide = (y: number) => { const i = Math.max(1, smoothProf.findIndex((p) => p[1] >= y)), [r1, y1] = smoothProf[i - 1], [r2, y2] = smoothProf[i]; return lerp(r1, r2, (y - y1) / Math.max(1e-6, y2 - y1)); };
      const seeds = Array.from({ length: 34 }, (_, i) => { const y = 0.012 + (i / 34) * 0.09, a = i * GOLDEN, r = wide(y) - 0.0008; return egg(1, 0.0032, 0.0056, 0.002, 0, 0, 0, 6).rotateY(Math.PI / 2 - a).translate(Math.cos(a) * r, y + sink, Math.sin(a) * r); });
      const body = shade(lathe(smoothProf, 30).translate(0, sink, 0), (_, y) => (y > 0.088 ? [1, 1 + (y - 0.088) * 22, 1 + (y - 0.088) * 18] : 0.92 + 0.08 * smooth(y, 0, 0.05)));
      const leaves = Array.from({ length: 7 }, (_, i) => mint(0.043, (i / 7) * Math.PI * 2, i % 2 ? 0.15 : 0.32).translate(0, 0.106, 0));
      return [[body, "#E8414F", "glaze"], [seeds, "#FFE08A", "glaze"], [[...leaves, stalk([v3(0, 0.104, 0), v3(0.002, 0.12, 0), v3(0.007, 0.131, 0)], 0.0048, 5, 7)], "#67A963", "leaf"]];
    }
    case "blueberry": {
      const body = shade(ball(0.034, 0, 0.032, 0, 24), (_, y) => { const k = 0.88 + 0.32 * smooth(y, 0.02, 0.066); return [k, k, 0.95 + 0.12 * k]; });
      const crown = Array.from({ length: 5 }, (_, i) => petal({ w: 0.0055, len: 0.012, tip: "point", segU: 2, segV: 3 }).rotateX(0.5).translate(0, 0.0625, 0.007).rotateY((i / 5) * Math.PI * 2));
      return [[body, "#4B5BA8", "matte"], [[...crown, rod(0.0075, 0.0075, 0.002, 12).translate(0, 0.0645, 0)], "#2E3570", "leaf"]];
    }
    case "cherry": {
      const body = bend(new THREE.SphereGeometry(0.04, 28, 20), (p) => { const r = Math.hypot(p.x, p.z); if (p.y > 0) p.y -= 0.013 * Math.exp(-((r / 0.012) ** 2)); p.y *= 0.95; }).translate(0, 0.038, 0);
      return [[body, "#C8102E", "glaze"], [[stalk([v3(0, 0.066, 0), v3(0.006, 0.105, 0), v3(0.022, 0.14, 0), v3(0.047, 0.16, 0)], 0.0036, 12, 6, 1.1), ball(0.0062, 0.047, 0.16, 0, 8)], "#6B8E3A", "leaf"]];
    }
    case "raspberry": return [[drupes(40, 0.033, 0.0125, 0.037, 1.05), "#DB4668", "glaze"]];
    case "blackberry": return [[drupes(38, 0.031, 0.0128, 0.04, 1.2), "#43284F", "glaze"], [[0, 1, 2, 3, 4].map((i) => mint(0.026, i * 1.257, 0.2).translate(0, 0.076, 0)), "#7DAF6C", "leaf"]];
    case "kiwi":
    case "lemon": {
      const kiwi = kind === "kiwi", R = 0.062, front = new THREE.RingGeometry(0.0001, R * 0.94, 80, 10);
      const paint = (x: number, y: number): [number, number, number] => {
        const r = Math.hypot(x, y) / R, a = Math.atan2(y, x);
        if (kiwi) { const ray = 0.06 * Math.cos(a * 22) * smooth(r, 0.25, 0.4); return r < 0.27 ? [1.75, 1.18, 3] : [0.9 + ray + 0.25 * smooth(r, 0.5, 0.95) * 0.2, 0.95 + ray, 0.95 + ray]; }
        const wedge = Math.abs(((a / (Math.PI * 2)) * 9 + 9) % 1 - 0.5), pith = Math.max(smooth(wedge, 0.42, 0.475), smooth(r, 0.86, 0.92), 1 - smooth(r, 0.06, 0.12));
        return [1, lerp(0.98, 1.12, pith), lerp(0.85, 2.3, pith)];
      };
      const flat = [front, front.clone().rotateY(Math.PI)].map((g, i) => shade(g.translate(0, 0, i ? -0.0092 : 0.0092), (x, y) => paint(x, y)));
      const rind = shade(new THREE.TorusGeometry(R * 0.965, 0.0088, 8, 56), 1);
      const seeds = kiwi ? Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2, r = R * (i % 2 ? 0.4 : 0.47); return egg(1, 0.0022, 0.0042, 0.0014, 0, 0, 0, 6).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * r, Math.sin(a) * r, 0.0098); }) : [];
      return [[flat, kiwi ? "#8CC63F" : "#FFDF5A", "glaze"], [rind, kiwi ? "#8A6A3D" : "#F7C52B", kiwi ? "matte" : "glaze"], ...(kiwi ? [[seeds, "#2A2420", "glaze"] as Raw] : [])]
        .map(([g, c, f]) => [(Array.isArray(g) ? g : [g]).map((x) => (x as THREE.BufferGeometry).translate(0, 0.06, 0)), c, f] as Raw);
    }
    case "orange": {
      // a half slice standing on its cut edge side
      const half = (r: number, z: number) => shade(new THREE.RingGeometry(0.0001, r, 54, 9, -Math.PI / 2, Math.PI).translate(0, 0, z), (x, y) => {
        const q = Math.hypot(x, y) / r, wedge = Math.abs((((Math.atan2(y, x) + Math.PI / 2) / Math.PI) * 5) % 1 - 0.5), pith = Math.max(smooth(wedge, 0.42, 0.475), smooth(q, 0.88, 0.94), 1 - smooth(q, 0.07, 0.13));
        return [1, lerp(0.9, 1.45, pith), lerp(0.7, 3.4, pith)];
      });
      const back = half(0.061, -0.0085), idx = back.index!; for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i); idx.setX(i, idx.getX(i + 2)); idx.setX(i + 2, a); } back.computeVertexNormals();
      const cut = new THREE.PlaneGeometry(0.017, 0.122).rotateY(-Math.PI / 2);
      return [[[half(0.061, 0.0085), back, cut], "#FFB04A", "glaze"], [new THREE.TorusGeometry(0.0605, 0.0086, 8, 32, Math.PI).rotateZ(-Math.PI / 2), "#F28C28", "glaze"]].map(([g, c, f]) => [(Array.isArray(g) ? g : [g]).map((x) => (x as THREE.BufferGeometry).rotateZ(Math.PI / 2)), c, f] as Raw);
    }
    case "watermelon": {
      const tri = plate([[-0.056, 0.012], [-0.03, 0.004], [0, 0.001], [0.03, 0.004], [0.056, 0.012], [0.004, 0.108], [-0.004, 0.108]], 0.014, 0.004);
      const base = (y0: number, y1: number, z: number) => plate([[-0.061, y0 + 0.012], [-0.032, y0 + 0.004], [0, y0], [0.032, y0 + 0.004], [0.061, y0 + 0.012], [0.056, y1 + 0.012], [0.03, y1 + 0.004], [0, y1], [-0.03, y1 + 0.004], [-0.056, y1 + 0.012]], z, 0.003);
      const seeds = [[-0.022, 0.034], [0.02, 0.036], [0, 0.028], [-0.01, 0.056], [0.012, 0.06], [0.001, 0.08]].flatMap(([x, y]) => [1, -1].map((s) => egg(1, 0.0032, 0.0055, 0.002, x, y, s * 0.0112, 7)));
      return [[tri, "#F2555F", "glaze"], [base(-0.004, 0.006, 0.0155), "#F5F7D8", "glaze"], [base(-0.012, -0.004, 0.016), "#3E8E4E", "glaze"], [seeds, "#33232A", "glaze"]].map(([g, c, f]) => [(Array.isArray(g) ? g : [g]).map((x) => (x as THREE.BufferGeometry).translate(0, 0.012, 0)), c, f] as Raw);
    }
    case "grape": {
      const spots: [number, number, number][] = [[0, 0.018, 0], [-0.02, 0.032, 0.008], [0.02, 0.032, 0.006], [0, 0.036, -0.018], [0, 0.04, 0.022], [-0.032, 0.055, 0], [0.032, 0.056, 0], [-0.014, 0.058, 0.022], [0.016, 0.06, 0.02], [-0.012, 0.058, -0.022], [0.016, 0.058, -0.02], [0, 0.074, 0.006], [-0.026, 0.078, 0.012], [0.027, 0.079, 0.008], [0.002, 0.08, -0.018]];
      return [[spots.map(([x, y, z]) => shade(ball(0.0175, x, y, z, 14), 0.82 + y * 2.2)), "main", "glaze"], [[stalk([v3(0, 0.088, 0), v3(0.002, 0.108, 0), v3(0.012, 0.118, 0)], 0.0036, 6, 6)], "#8A6A45", "leaf"], [[mint(0.045, 0.7, 0.2).translate(0, 0.1, 0), mint(0.038, -1.9, 0.15).translate(0, 0.1, 0)], "#6FAE62", "leaf"]];
    }
    case "peach": {
      const body = bend(new THREE.SphereGeometry(0.05, 32, 22), (p) => { const r = Math.hypot(p.x, p.z), a = Math.atan2(p.x, p.z); p.multiplyScalar(1 - 0.09 * Math.exp(-((a / 0.22) ** 2)) * smooth(r, 0.004, 0.03)); if (p.y > 0) p.y -= 0.013 * Math.exp(-((r / 0.013) ** 2)); });
      shade(body, (x, y) => { const k = smooth(x * 0.8 + y * 0.6, -0.03, 0.045); return [1, lerp(1.12, 0.72, k), lerp(1.15, 0.78, k)]; });
      return [[body.translate(0, 0.046, 0), "#FFB98E", "frosting"], [stalk([v3(0, 0.082, 0), v3(0.003, 0.102, 0)], 0.004, 3, 6), "#7A5A3C", "leaf"], [[mint(0.05, 1.1, 0.35).translate(0, 0.09, 0), mint(0.042, -2.2, 0.2).translate(0, 0.09, 0)], "#74AE64", "leaf"]];
    }
    case "mango": {
      // a scored cheek, the way it is served
      const cubes: THREE.BufferGeometry[] = [];
      for (let i = -2; i <= 2; i++) for (let j = -3; j <= 3; j++) {
        const u = (i + 0.0) / 2.6, w = j / 3.7, q = u * u + w * w; if (q > 0.86) continue;
        const y = 0.026 + 0.034 * (1 - q), g = new THREE.BoxGeometry(0.0128, 0.03, 0.0128);
        cubes.push(shade(g.rotateZ(-u * 0.55).rotateX(w * 0.55).translate(u * 0.045, y, w * 0.062), (_, py) => 0.88 + 0.12 * smooth(py, 0.02, 0.05)));
      }
      const skin = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.044, 0.03, 0.06).translate(0, 0.03, 0);
      return [[cubes, "#FFB92E", "glaze"], [skin, "#F39A2C", "glaze"]];
    }
    case "lychee": {
      const body = bend(new THREE.SphereGeometry(0.036, 30, 22), (p) => { const y = Math.acos(p.y / 0.036), a = Math.atan2(p.z, p.x); p.multiplyScalar(1 + 0.05 * Math.sin(y * 13) * Math.sin(a * Math.max(4, Math.round(13 * Math.sin(y))))); p.y *= 1.08; }).translate(0, 0.038, 0);
      return [[body, "#D94A5E", "matte"], [stalk([v3(0, 0.074, 0), v3(0.004, 0.094, 0)], 0.0034, 3, 6), "#8A6A45", "leaf"], [[mint(0.04, 0.5, 0.25).translate(0, 0.08, 0)], "#6FAE62", "leaf"]];
    }

    /* ---- sweets */
    case "macaron": {
      const shell = (y: number, up: boolean) => { const g = new THREE.SphereGeometry(0.048, 30, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.44, 1); if (!up) g.rotateX(Math.PI); return g.translate(0, y, 0); };
      const foot = (y: number) => bend(new THREE.TorusGeometry(0.0445, 0.0052, 6, 60).rotateX(Math.PI / 2), (p) => { const a = Math.atan2(p.z, p.x), k = 1 + 0.02 * Math.sin(a * 23) + 0.014 * Math.sin(a * 37); p.x *= k; p.z *= k; }).translate(0, y, 0);
      return [[[shell(0.049, true), shell(0.0275, false), ...[foot(0.0475), foot(0.029)].map((g) => shade(g, 0.94))], "main", "cookie"], [rod(0.0425, 0.0425, 0.014, 30).translate(0, 0.0382, 0), "#FFF8EE", "frosting"]];
    }
    case "chocolate": {
      const bar = new THREE.BoxGeometry(0.084, 0.108, 0.011), tiles: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) for (const s of [1, -1]) { const g = new THREE.CylinderGeometry(0.0235, 0.0275, 0.005, 4).rotateY(Math.PI / 4).rotateX(s * Math.PI / 2); tiles.push(toCreasedNormals(g.scale(1, 0.84, 1).translate((i - 0.5) * 0.041, (j - 1) * 0.0355, s * 0.0078), 0.4)); }
      return [[[toCreasedNormals(bar, 0.4), ...tiles].map((g) => g.rotateZ(0.12).rotateX(-0.2).translate(0, 0.052, 0)), "#54301F", "glaze"]];
    }
    case "pearl": return [[ball(0.03, 0, 0.028, 0, 26), "main", "pearl"]];
    case "heartcookie":
    case "starcookie": {
      const heart = kind === "heartcookie", s = heart ? heartPoints(0.06, 48) : softStar(0.069), inner = heart ? heartPoints(0.0505, 48) : softStar(0.0565);
      const lie = (g: THREE.BufferGeometry) => g.rotateX(-0.35).translate(0, 0.07, 0);
      const dots = Array.from({ length: 7 }, (_, i) => { const a = i * GOLDEN, r = 0.031 * Math.sqrt(i / 7); return ball(0.0032, Math.cos(a) * r, Math.sin(a) * r, 0.0215, 7); });
      return [[lie(shade(plate(s, 0.012, 0.005), (x, y) => 0.95 + 0.05 * Math.sin(x * 190) * Math.sin(y * 170))), "#D9A066", "cookie"], [lie(plate(inner, 0.005, 0.0035).translate(0, 0, 0.012)), "main", "frosting"], [dots.map(lie), "#FFFFFF", "pearl"]];
    }
    case "donut": {
      const ring = new THREE.TorusGeometry(0.04, 0.021, 16, 36).rotateX(Math.PI / 2).translate(0, 0.021, 0), rnd = seeded(9);
      const icing = bend(new THREE.TorusGeometry(0.04, 0.0222, 14, 48).rotateX(Math.PI / 2), (p) => { const a = Math.atan2(p.z, p.x), r = Math.hypot(p.x, p.z) - 0.04, low = 0.002 + 0.004 * Math.sin(a * 6) + 0.003 * Math.sin(a * 9 + 1); if (p.y < low) { p.y = low; const k = 0.04 + r * 0.94; p.x = Math.cos(a) * k; p.z = Math.sin(a) * k; } }).translate(0, 0.0218, 0);
      const bits = Array.from({ length: 26 }, (_, i) => { const a = i * GOLDEN, t = (rnd() - 0.5) * 1.9, r = 0.04 + Math.sin(t) * 0.0225, g = new THREE.CapsuleGeometry(0.0017, 0.007, 2, 5).rotateX(Math.PI / 2).rotateY(rnd() * 6).rotateZ(-t * 0.9).rotateY(-a);
        const c = new THREE.Color(["#FF6F96", "#FFD34D", "#7FB6FF", "#7FD4BE", "#FFFFFF"][i % 5]); return shade(g.translate(Math.cos(a) * r, 0.0222 + Math.cos(t) * 0.0225, Math.sin(a) * r), [c.r, c.g, c.b]); });
      const stand = (g: THREE.BufferGeometry) => g.rotateX(0.42).translate(0, 0.016, 0);
      return [[stand(ring), "#DFA462", "cookie"], [stand(icing), "main", "glaze"], [bits.map(stand), "#FFFFFF", "glaze"]];
    }
    case "cupcake": {
      const cup = bend(rod(0.043, 0.032, 0.05, 72, true).translate(0, 0.025, 0), (p) => { const a = Math.atan2(p.z, p.x), k = 1 + 0.04 * Math.cos(a * 24); p.x *= k; p.z *= k; });
      const top = dollop("swirl").clone().scale(0.62, 0.42, 0.62).translate(0, 0.052, 0), cake = egg(0.042, 1, 0.42, 1, 0, 0.048, 0, 20);
      return [[shade(cup, (x, _, z) => 0.88 + 0.12 * Math.cos(Math.atan2(z, x) * 24)), "#FFE9C9", "paper"], [cake, "#C98F5A", "cookie"], [top, "main", "frosting"], [ball(0.0115, 0, 0.128, 0, 12), "#D3203B", "glaze"]];
    }
    case "icecream": {
      const melt = bend(new THREE.SphereGeometry(0.045, 40, 18), (p) => { const a = Math.atan2(p.z, p.x); if (p.y < -0.008) { const k = 1.12 + 0.13 * Math.sin(a * 5) + 0.07 * Math.sin(a * 8 + 1); p.x *= k; p.z *= k; p.y = Math.max(-0.032, p.y * 0.95); } else { const k = 1 + 0.012 * Math.sin(p.y * 400 + a * 3); p.x *= k; p.z *= k; } }).translate(0, 0.031, 0);
      const cone = new THREE.ConeGeometry(0.037, 0.1, 40, 14, true).translate(0, 0.05, 0); shade(cone, (x, y, z) => { const a = Math.atan2(z, x) * 3.2; return 0.86 + 0.14 * Math.min(1, 2.4 * Math.min(Math.abs(Math.sin(a + y * 70)), Math.abs(Math.sin(a - y * 70)))); });
      const tip = [new THREE.TorusGeometry(0.036, 0.0042, 7, 36).rotateX(Math.PI / 2), cone].map((g) => g.rotateZ(-0.26).translate(0.008, 0.056, 0));
      return [[melt, "main", "frosting"], [tip, "#E4AE6B", "cookie"]];
    }
    case "lollipop": return charm("lollipop", 0.62, 0.05, 0);
    case "sandwich": {
      const wafer = (y: number, up: number) => { const g = rod(0.048, 0.048, 0.012, 56).translate(0, y, 0), nubs = Array.from({ length: 24 }, (_, i) => ball(0.0042, Math.cos((i / 24) * 6.283) * 0.043, y + up * 0.006, Math.sin((i / 24) * 6.283) * 0.043, 6)); return [toCreasedNormals(g, 0.5), ...nubs, new THREE.TorusGeometry(0.029, 0.0018, 5, 40).rotateX(Math.PI / 2).translate(0, y + up * 0.0062, 0), ...[0, 1, 2, 3].map((i) => dropFlower(0.008).scale(1, 0.4, 1).translate(Math.cos(i * 1.57) * 0.013, y + up * 0.0062, Math.sin(i * 1.57) * 0.013))]; };
      const lean = (g: THREE.BufferGeometry) => g.rotateX(1.05).translate(0, 0.045, 0);
      return [[[...wafer(-0.012, -1), ...wafer(0.012, 1)].map(lean), "main", "cookie"], [lean(toCreasedNormals(rod(0.044, 0.044, 0.014, 40), 0.5)), "#FFF9EE", "frosting"]];
    }
    case "marshmallow": {
      const one = (r: number, x: number, z: number, y: number, tip: number) => lathe([[0.0005, 0], [r * 0.82, 0.0005], [r * 0.97, r * 0.16], [r, r * 0.4], [r, r * 1.2], [r * 0.97, r * 1.44], [r * 0.82, r * 1.6], [0.0005, r * 1.61]], 24).rotateZ(tip).translate(x, y, z);
      return [[[one(0.026, -0.022, 0.004, 0, 0), one(0.026, 0.03, 0.002, 0, 0.05), one(0.026, 0.004, 0, 0.041, -0.12)], "main", "frosting"]];
    }
    case "wafer": {
      const stick = (x: number, z: number, lean: number, h: number) => shade(new THREE.CylinderGeometry(0.0127, 0.0127, h, 20, 40, true),
        (px, py, pz) => lerp(0.35, 1, smooth(Math.cos(Math.atan2(pz, px) + py * 190), -0.35, 0.05))).translate(0, h / 2, 0).rotateZ(lean).translate(x, 0, z);
      const tip = (x: number, z: number, lean: number, h: number) => new THREE.TorusGeometry(0.0095, 0.0034, 6, 18).rotateX(Math.PI / 2).translate(0, h, 0).rotateZ(lean).translate(x, 0, z);
      const all: [number, number, number, number][] = [[-0.012, 0, 0.17, 0.15], [0.014, 0.006, -0.12, 0.165], [0.002, -0.016, 0.02, 0.14]];
      return [[all.map((a) => stick(...a)), "#EDC48A", "cookie"], [all.map((a) => tip(...a)), "main", "glaze"]];
    }
    case "pudding": {
      const body = lathe([[0.0005, 0], [0.05, 0], [0.052, 0.006], [0.0495, 0.02], [0.043, 0.05], [0.0395, 0.058], [0.0005, 0.0585]], 36);
      const sauce = bend(new THREE.SphereGeometry(0.0425, 44, 14, 0, Math.PI * 2, 0, Math.PI / 2), (p) => { const a = Math.atan2(p.z, p.x), run = 0.012 + 0.011 * Math.max(0, Math.sin(a * 5)) + 0.006 * Math.sin(a * 3 + 1); p.y = p.y > 0.012 ? 0.0605 + p.y * 0.05 : 0.0605 - (1 - p.y / 0.012) * run; const k = p.y < 0.058 ? 1.03 + (0.058 - p.y) * 3.2 : 1; p.x *= k; p.z *= k; });
      return [[body, "#FFD983", "glaze"], [sauce, "#8A4A1C", "glaze"], [dollop("star").clone().scale(0.42, 0.42, 0.42).translate(0, 0.06, 0), "#FFFFFF", "frosting"], [ball(0.0095, 0, 0.106, 0, 12), "#D3203B", "glaze"]];
    }
    case "chocball": {
      const foil = bend(new THREE.IcosahedronGeometry(0.038, 5), (p) => { p.multiplyScalar(1 + 0.028 * Math.sin(p.x * 260) * Math.sin(p.y * 230 + 1) + 0.02 * Math.sin(p.z * 310 + p.x * 90)); }).translate(0, 0.043, 0);
      const cup = bend(rod(0.046, 0.03, 0.02, 72, true).translate(0, 0.01, 0), (p) => { const k = 1 + 0.05 * Math.cos(Math.atan2(p.z, p.x) * 20); p.x *= k; p.z *= k; });
      return [[foil, "main", "metal"], [cup, "#6B4130", "paper"], [egg(1, 0.012, 0.002, 0.009, 0, 0.0815, 0, 14), "#FFF8E7", "gloss"]];
    }

    /* ---- flowers */
    case "rose": return bloom("rose", 0.34, 0.012);
    case "daisy": return bloom("daisy", 0.32, 0.012);
    case "babysbreath": return bloom("babysbreath", 0.4);
    case "peony": return bloom("peony", 0.3, 0.012);
    case "tulip": return [...bloom("tulip", 0.34, 0.05), [[stalk([v3(0, 0, 0), v3(0, 0.055, 0)], 0.007, 3, 7, 1), mint(0.09, 0.4, 1.15).translate(0, 0.002, 0), mint(0.075, 3.3, 1.05).translate(0, 0.002, 0)], "#76B06C", "leaf"]];
    case "sunflower": return bloom("sunflower", 0.31, 0.03, 0.5);
    case "hydrangea": return bloom("hydrangea", 0.3, 0.012);
    case "lavender": return [-0.24, 0.02, 0.26].flatMap((lean, i) => bloom("lavender", 0.27 - i * 0.02).map(([g, c, f]) => [(g as THREE.BufferGeometry).rotateZ(lean).translate(-lean * 0.02, 0.004, i * 0.008 - 0.008), c, f] as Raw));
    case "orchid": return bloom("orchid", 0.36, 0.055, 1.05);
    case "plumeria": return bloom("plumeria", 0.32, 0.012);
    case "eucalyptus": return bloom("eucalyptus", 0.3).map(([g, , f]) => [(g as THREE.BufferGeometry).rotateX(0.85).translate(0, 0.012, 0), "#9CC9B4", f] as Raw);
    case "mint": return [[[mint(0.1, 0.3 + Math.PI / 2, 0.22), mint(0.09, 2.4 + Math.PI / 2, 0.2), mint(0.08, 4.3 + Math.PI / 2, 0.26), mint(0.036, 1.4, 0.8).translate(0, 0.006, 0)], "#5FAE6E", "leaf"]];

    /* ---- characters */
    case "bear": {
      const ear = (r: number, z: number) => [-1, 1].map((s) => ball(r, s * 0.036, 0.135, z, 12));
      return friend({ ears: ear(0.0175, 0), muzzle: "#FFF1DE", extra: [[ear(0.0105, 0.0095), "#FFE3CB", "frosting"], neckBow("#F2668B")] });
    }
    case "bunny": {
      const ear = (s: number, k: number, z: number) => egg(0.0145 * k, 0.92, 2.75, 0.55, 0, 0.034, 0, 14).rotateZ(-s * 0.2).translate(s * 0.019, 0.13, z);
      return friend({ ears: [-1, 1].map((s) => ear(s, 1, 0)), muzzle: "#FFFFFF", extra: [[[-1, 1].map((s) => ear(s, 0.66, 0.0045).translate(0, 0.009, 0)), "#FFB3C7", "frosting"], neckBow("#8EC5FF")] });
    }
    case "cat": {
      const ear = (s: number, k: number, z: number) => new THREE.ConeGeometry(0.018 * k, 0.034 * k, 14).scale(1, 1, 0.62).rotateZ(-s * 0.3).translate(s * 0.031, 0.142, z);
      const tail = stalk([v3(0.024, 0.02, -0.03), v3(0.058, 0.024, -0.028), v3(0.066, 0.052, -0.014), v3(0.056, 0.074, -0.01)], 0.0085, 12, 8, 0.8), whiskers = [-1, 1].flatMap((s) => [0.0035, -0.0035].map((d) => stalk([v3(s * 0.02, 0.0895 + d, 0.045), v3(s * 0.047, 0.0905 + d * 2.4, 0.037)], 0.0008, 2, 4, 0.6)));
      return friend({ ears: [...[-1, 1].map((s) => ear(s, 1, 0)), tail, ball(0.0068, 0.056, 0.074, -0.01, 8)], muzzle: "#FFF8EE", extra: [[[-1, 1].map((s) => ear(s, 0.6, 0.006)), "#FFB3C7", "frosting"], [whiskers, "#6A5A60", "matte"], [[new THREE.TorusGeometry(0.031, 0.004, 7, 28).rotateX(Math.PI / 2).translate(0, 0.066, 0.004)], "#E5484D", "satin"], [ball(0.0072, 0, 0.0615, 0.037, 10), "#F2C14E", "metal"]] });
    }
    case "chick": return [[[egg(0.044, 1, 0.94, 0.96, 0, 0.044, 0, 22), egg(0.032, 1, 0.97, 0.97, 0, 0.09, 0.006, 18), ...[-1, 1].map((s) => egg(0.02, 0.42, 0.78, 1.1, 0, 0, 0, 12).rotateX(0.35).rotateZ(-s * 0.2).translate(s * 0.043, 0.049, -0.004)), ...[-0.3, 0.05, 0.4].map((a) => egg(0.0045, 0.8, 2.5, 0.8, 0, 0.007, 0, 8).rotateZ(a).translate(0, 0.118, 0.004))], "main", "frosting"],
      [[new THREE.ConeGeometry(0.0075, 0.014, 10).rotateX(Math.PI / 2).scale(1.25, 0.8, 1).translate(0, 0.086, 0.0425), ...[-1, 1].map((s) => egg(0.009, 1, 0.45, 1.5, s * 0.016, 0.004, 0.03, 8))], "#F59A3C", "glaze"],
      [[-1, 1].map((s) => ball(0.0048, s * 0.0145, 0.096, 0.0335, 8)), "#33262B", "glaze"], [[-1, 1].map((s) => egg(0.0062, 1.1, 0.75, 0.4, s * 0.0225, 0.085, 0.029, 8)), "#FF9DAE", "frosting"]];

    /* ---- ornaments */
    case "bow": return [[bowGeometry().clone().scale(0.34, 0.34, 0.34).rotateX(-0.45).translate(0, 0.1, 0), "main", "satin"]];
    case "crown": {
      // a band rising into six tall points, each with a bead, and a gem between every two
      const wall = (r: number) => bend(new THREE.CylinderGeometry(r, r - 0.005, 0.034, 96, 7, true).translate(0, 0.017, 0), (p) => {
        const t = Math.max(0, p.y / 0.034 - 0.35) / 0.65, near = Math.abs((((Math.atan2(p.z, p.x) / Math.PI) * 3 + 6.5) % 1) - 0.5) * 2;
        p.y += t * (1 - near) ** 1.35 * 0.052;
      });
      const inside = wall(0.0675), idx = inside.index!;
      for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i); idx.setX(i, idx.getX(i + 2)); idx.setX(i + 2, a); }
      inside.computeVertexNormals();
      const six = (turn: number, r: number, y: number, size: number) => Array.from({ length: 6 }, (_, i) => ball(size, Math.cos(((i + turn) * Math.PI) / 3) * r, y, Math.sin(((i + turn) * Math.PI) / 3) * r, 12));
      return [[[wall(0.07), inside, new THREE.TorusGeometry(0.067, 0.005, 8, 48).rotateX(Math.PI / 2).translate(0, 0.004, 0), ...six(0, 0.069, 0.09, 0.0085)], "main", "metal"], [six(0.5, 0.07, 0.019, 0.009), "#FF6B8B", "glaze"]];
    }
    case "butterfly": {
      const [wings, body] = charm("butterfly", 0.42, 0.31);
      const land = (r: Raw): Raw => [(r[0] as THREE.BufferGeometry).rotateX(-1.12).translate(0, 0.075, 0), r[1], r[2]];
      return [land([wings[0], "main", "petal"]), land([body[0], "#5B4A6E", "matte"])];
    }
    case "star": return [[plate(softStar(0.062), 0.008, 0.012, 1.1, 5).translate(0, 0.108, 0), "main", "metal"], [rod(0.0024, 0.0024, 0.062, 7).translate(0, 0.03, 0), "#EBD9BD", "matte"]];
    case "heart": return [[plate(heartPoints(0.056, 48), 0.012, 0.013, 1.1, 5).translate(0, 0.108, 0), "main", "glaze"], [rod(0.0024, 0.0024, 0.066, 7).translate(0, 0.03, 0), "#EBD9BD", "matte"]];
    case "moon": return charm("moon", 0.56, 0.17);
    case "cloud": return [[[[-0.045, 0.028, 0, 0.026], [-0.014, 0.046, -0.002, 0.036], [0.024, 0.04, 0, 0.032], [0.052, 0.026, 0, 0.023], [0.004, 0.026, 0.016, 0.027], [-0.026, 0.024, 0.014, 0.022], [0.032, 0.022, 0.014, 0.021]].map(([x, y, z, r]) => shade(ball(r, x, y, z, 18), (_, py) => 0.88 + 0.12 * smooth(py, 0, 0.05))), "main", "frosting"],
      [[-1, 1].map((s) => ball(0.0042, s * 0.0135, 0.034, 0.041, 8)), "#4A3A52", "glaze"], [[-1, 1].map((s) => egg(0.0062, 1.2, 0.75, 0.4, s * 0.025, 0.0275, 0.0385, 8)), "#FF9DAE", "frosting"]];
    case "rainbow": {
      const arcs: Raw[] = ["#FF8FA6", "#FFC27A", "#FFE58A", "#A5DDB4", "#9CCBFF", "#C3A9F5"].map((c, i) => [new THREE.TorusGeometry(0.076 - i * 0.0092, 0.0051, 8, 36, Math.PI).scale(1, 1, 1.5), c, "frosting"]);
      return [...arcs, [[-1, 1].flatMap((s) => [ball(0.0165, s * 0.053, 0.012, 0.004, 12), ball(0.0135, s * 0.071, 0.01, 0, 11), ball(0.012, s * 0.039, 0.009, 0.004, 11)]), "#FFFFFF", "frosting"]];
    }
    case "balloon": {
      const one = (x: number, y: number, z: number, k: number) => bend(new THREE.SphereGeometry(0.034 * k, 20, 15), (p) => { if (p.y < 0) { const t = 1 - 0.3 * smooth(-p.y, 0, 0.034 * k); p.x *= t; p.z *= t; p.y *= 1.2; } }).translate(x, y, z);
      const spots: [number, number, number, number][] = [[0, 0.175, 0, 1], [-0.045, 0.142, 0.01, 0.92], [0.044, 0.138, 0.006, 0.9]];
      return [[[one(...spots[0])], "main", "glaze"], [[one(...spots[1])], "#FFFFFF", "glaze"], [[one(...spots[2])], "#FFE08A", "glaze"], [spots.map(([x, y, z, k]) => stalk([v3(0, 0, 0), v3(x * 0.25, y * 0.35, z), v3(x, y - 0.04 * k, z)], 0.0013, 8, 4, 1)), "#FFFFFF", "matte"]];
    }
    case "giftbox": return charm("giftbox", 0.52, 0.1775);
    case "gradcap": return charm("gradcap", 0.44, 0.235);
    case "ring": {
      const band = new THREE.TorusGeometry(0.034, 0.0042, 10, 44).translate(0, 0.036, 0), claws = [0, 1, 2, 3].map((i) => stalk([v3(0, 0.069, 0), v3(Math.cos(i * 1.57 + 0.78) * 0.0145, 0.092, Math.sin(i * 1.57 + 0.78) * 0.0145)], 0.0018, 2, 5, 1));
      const gem = new THREE.CylinderGeometry(0.0125, 0.0195, 0.0075, 10, 1).translate(0, 0.0965, 0).toNonIndexed(), base = new THREE.ConeGeometry(0.0195, 0.022, 10, 1).rotateX(Math.PI).translate(0, 0.0817, 0).toNonIndexed();
      [gem, base].forEach((g) => g.computeVertexNormals());
      return [[[band, ...claws], "main", "metal"], [[gem, base], "#DDF3FF", "pearl"]];
    }
    case "mushroom": {
      const cap = (k: number, x: number, h: number) => lathe([[0.0005, 0.036], [0.016, 0.034], [0.031, 0.024], [0.039, 0.008], [0.038, 0], [0.03, -0.003], [0.0005, 0.001]].map(([a, b]) => [a * k, b * k + h] as [number, number]), 26).translate(x, 0, 0);
      const stem = (k: number, x: number, h: number) => lathe([[0.0005, 0], [0.016 * k, 0], [0.0145 * k, h * 0.4], [0.0125 * k, h]], 16).translate(x, 0, 0);
      const spots = Array.from({ length: 9 }, (_, i) => { const a = i * GOLDEN, r = 0.011 + (i / 9) * 0.021; return egg(0.0052 - (i % 3) * 0.0008, 1, 0.5, 1, Math.cos(a) * r - 0.012, 0.052 + 0.0355 - r * r * 21, Math.sin(a) * r, 8); });
      return [[[cap(1, -0.012, 0.052), cap(0.62, 0.036, 0.03)], "main", "glaze"], [[stem(1, -0.012, 0.054), stem(0.7, 0.036, 0.032)], "#FFF3DF", "matte"], [spots, "#FFFFFF", "matte"]];
    }
  }
}

const cache = new Map<TopperKind, TopperPart[]>();
/** Redrawn shapes brought to the size they have on cakes already sent. */
const FIT: Partial<Record<TopperKind, [number, number, number]>> = { strawberry: [1.13, 1.13, 1.13] };
/** The pieces of a topper. Fixed colours of the same finish are painted into one mesh, so a kind costs two to four draws however many are on the cake. */
export function topperParts(kind: TopperKind) {
  let parts = cache.get(kind);
  if (parts) return parts;
  const mine: Partial<Record<Finish, THREE.BufferGeometry[]>> = {}, rest: Partial<Record<Finish, THREE.BufferGeometry[]>> = {}, c = new THREE.Color();
  for (const [geo, color, finish = "matte"] of build(kind)) {
    const list = Array.isArray(geo) ? geo : [geo];
    if (color === "main") { (mine[finish] ??= []).push(...list); continue; }
    const one = merge(list), paint = one.attributes.color;
    c.set(color);
    for (let i = 0; i < paint.count; i++) paint.setXYZ(i, paint.getX(i) * c.r, paint.getY(i) * c.g, paint.getZ(i) * c.b);
    (rest[finish] ??= []).push(one);
  }
  parts = [...Object.entries(mine).map(([finish, g]) => ({ geo: merge(g), color: "#FFFFFF", finish: finish as Finish, main: true })), ...Object.entries(rest).map(([finish, g]) => ({ geo: merge(g), color: "#FFFFFF", finish: finish as Finish }))];
  const size = FIT[kind];
  if (size) for (const { geo } of parts) geo.scale(...size);
  cache.set(kind, parts);
  return parts;
}
