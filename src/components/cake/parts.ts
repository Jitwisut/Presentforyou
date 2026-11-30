// Procedural cake parts. No model files: tiers are extruded outlines, decorations are merged primitives,
// text/photos are canvas textures (so Thai text shapes correctly with the page's own fonts).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  CAKE_FONTS, flavorOf, fillingOf, outlineCache, radiusAt,
  type BorderKind, type CakeDoc, type CakeShape, type CookieShape, type FontId, type TipKind, type TopperKind,
} from "@/lib/cake";
import { flowerParts } from "../bouquet/geometry";

const Y = new THREE.Vector3(0, 1, 0);

function merge(list: THREE.BufferGeometry[]) {
  const m = mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => {
    // mergeGeometries needs identical attribute sets
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((g.attributes.position.count) * 2), 2));
    return g;
  }), false)!;
  m.computeVertexNormals();
  return m;
}

function sphere(r: number, x = 0, y = 0, z = 0, seg = 10) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2));
  g.translate(x, y, z);
  return g;
}

/* ================================================================ tiers */

const BEVEL = 0.045;

/** One cake tier: the outline extruded upward, soft bevelled edges, base at y=0, top at y=h. */
export function tierGeometry(shape: CakeShape, r: number, h: number) {
  // inset the outline along its normals (not radially) so that after the bevel grows it back out,
  // the finished surface sits exactly on outline × r for every shape (decorations rely on that)
  const pts = outlineCache(shape);
  const n = pts.length;
  const s = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const [px, pz] = pts[(i + n - 1) % n], [x, z] = pts[i], [nx, nz] = pts[(i + 1) % n];
    let tx = nx - px, tz = nz - pz;
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl;
    tz /= tl;
    // outward normal of a counter-clockwise outline (x right, z toward viewer)
    let ox = tz, oz = -tx;
    if (ox * x + oz * z < 0) { ox = -ox; oz = -oz; }
    const ix = x * r - ox * BEVEL, iz = z * r - oz * BEVEL;
    if (i) s.lineTo(ix, -iz);
    else s.moveTo(ix, -iz);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.05, h - BEVEL * 2), steps: 14, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 4, curveSegments: 4,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, BEVEL, 0);
  g.computeVertexNormals();
  return g;
}

/** Triangle fan from the centre: safe for every outline here (all are star-shaped from the centre). */
function fan(pts: [number, number][], k: number, y: number) {
  const v: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length];
    v.push(0, y, 0, x2 * k, y, z2 * k, x1 * k, y, z1 * k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  return g;
}

/** Paint frosting colours into vertex colours (smooth / naked layers / ombre / stripes). */
export function paintTier(g: THREE.BufferGeometry, doc: CakeDoc, h: number) {
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const a = new THREE.Color(doc.frost.color);
  const b = new THREE.Color(doc.frost.color2);
  const sponge = new THREE.Color(flavorOf(doc.flavor).sponge);
  const fill = new THREE.Color(fillingOf(doc.filling).color);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = Math.min(1, Math.max(0, y / h));
    const top = y > h - BEVEL * 0.6;
    switch (doc.frost.style) {
      case "ombre":
        c.copy(b).lerp(a, Math.pow(t, 0.9));
        break;
      case "stripes": {
        const ang = Math.atan2(z, x);
        c.copy(top ? a : Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 24) % 2 ? a : b);
        break;
      }
      case "naked": {
        if (top) c.copy(a);
        else {
          // sponge / filling / sponge / filling / sponge, thinly scraped with cream
          const band = Math.floor(t * 5);
          c.copy(band % 2 ? fill : sponge).lerp(a, band % 2 ? 0.35 : 0.42);
        }
        break;
      }
      default:
        c.copy(a);
    }
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

/** Cake board: the bottom outline grown outward, with scallops. */
export function boardGeometry(shape: CakeShape, r: number) {
  const pts = outlineCache(shape);
  const s = new THREE.Shape();
  const n = pts.length;
  pts.forEach(([x, z], i) => {
    const scallop = 1 + 0.025 * Math.cos((i / n) * Math.PI * 2 * 24);
    const k = (r + 0.22) * scallop;
    if (i) s.lineTo(x * k, -z * k);
    else s.moveTo(x * k, -z * k);
  });
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -0.05, 0);
  return g;
}

/** Ganache drip: a skirt hanging from the top edge with uneven drips, plus a cap on top. */
export function dripGeometry(shape: CakeShape, r: number, h: number, seed = 7) {
  const pts = outlineCache(shape);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const n = pts.length;
  const lens = pts.map(() => 0);
  for (let i = 0; i < n; i += 4) {
    const L = 0.05 + rnd() * (rnd() < 0.35 ? 0.32 : 0.14);
    for (let j = 0; j < 4; j++) lens[(i + j) % n] = L * (1 - Math.abs(j - 1.5) / 3.5);
  }
  const k = r + 0.01;
  const verts: number[] = [];
  const top = h + 0.004;
  for (let i = 0; i < n; i++) {
    const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % n];
    const a = [x1 * k, top, z1 * k], b = [x2 * k, top, z2 * k];
    const c = [x2 * k, top - Math.min(h * 0.9, lens[(i + 1) % n]) - 0.03, z2 * k], d = [x1 * k, top - Math.min(h * 0.9, lens[i]) - 0.03, z1 * k];
    verts.push(...a, ...d, ...c, ...a, ...c, ...b);
  }
  const skirt = new THREE.BufferGeometry();
  skirt.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  const cap = fan(pts, k, top + 0.002);
  // drops at the end of the longer drips
  const drops: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i += 4) {
    const L = lens[(i + 1) % n];
    if (L > 0.1) {
      const [x, z] = pts[(i + 1) % n];
      drops.push(sphere(0.028, x * (k + 0.005), top - Math.min(h * 0.9, L) - 0.03, z * (k + 0.005), 8));
    }
  }
  return merge([skirt, cap, ...drops]);
}

/* ================================================================ surface maths */

export interface TierInfo { r: number; y: number; h: number }

/** World position + outward normal + tangent for a stored coordinate. */
export function surface(shape: CakeShape, tier: TierInfo, face: 0 | 1, a: number, b: number) {
  if (face === 0) {
    return { pos: new THREE.Vector3(a * tier.r, tier.y + tier.h, b * tier.r), normal: Y.clone(), tangent: new THREE.Vector3(1, 0, 0) };
  }
  const k = radiusAt(shape, a);
  const p = new THREE.Vector3(Math.cos(a) * k * tier.r, tier.y + b * tier.h, Math.sin(a) * k * tier.r);
  const e = 0.01;
  const k1 = radiusAt(shape, a - e), k2 = radiusAt(shape, a + e);
  const t = new THREE.Vector3(Math.cos(a + e) * k2 - Math.cos(a - e) * k1, 0, Math.sin(a + e) * k2 - Math.sin(a - e) * k1).normalize();
  const normal = new THREE.Vector3(t.z, 0, -t.x);
  if (normal.dot(new THREE.Vector3(p.x, 0, p.z)) < 0) normal.negate();
  return { pos: p, normal, tangent: t };
}

/** Evenly spaced points along a tier's outline (for borders / side décor). */
export function perimeter(shape: CakeShape, r: number, spacing: number) {
  const pts = outlineCache(shape).map(([x, z]) => new THREE.Vector2(x * r, z * r));
  const lens: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const l = pts[i].distanceTo(pts[(i + 1) % pts.length]);
    lens.push(l);
    total += l;
  }
  const count = Math.max(6, Math.round(total / spacing));
  const out: { p: THREE.Vector2; t: THREE.Vector2; u: number }[] = [];
  let seg = 0, acc = 0;
  for (let i = 0; i < count; i++) {
    const d = (i / count) * total;
    while (acc + lens[seg] < d) acc += lens[seg++];
    const f = (d - acc) / lens[seg];
    const a = pts[seg], b = pts[(seg + 1) % pts.length];
    out.push({ p: a.clone().lerp(b, f), t: b.clone().sub(a).normalize(), u: i / count });
  }
  return out;
}

/** Matrix that stands a dollop (built along +Y) on a surface with its "front" along the tangent. */
export function placeMatrix(pos: THREE.Vector3, normal: THREE.Vector3, tangent: THREE.Vector3, scale = 1, spin = 0) {
  const n = normal.clone().normalize();
  const t = tangent.clone().sub(n.clone().multiplyScalar(tangent.dot(n))).normalize();
  if (!isFinite(t.x)) t.set(1, 0, 0);
  const bi = new THREE.Vector3().crossVectors(t, n);
  const m = new THREE.Matrix4().makeBasis(t, n, bi);
  if (spin) m.multiply(new THREE.Matrix4().makeRotationY(spin));
  m.scale(new THREE.Vector3(scale, scale, scale));
  m.setPosition(pos);
  return m;
}

/* ================================================================ dollops (piping / borders) */

/** "Kiss" shape: a lathe from a round base to a point, with ridges for star tips. */
function kiss(r: number, h: number, ridges: number, twist = 0) {
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    prof.push(new THREE.Vector2(r * Math.sin(Math.PI * 0.5 * (1 - t)) * (1 - t * 0.15) + 0.001, h * (t < 0.5 ? t * 1.2 : 0.6 + (t - 0.5) * 0.8)));
  }
  const g = new THREE.LatheGeometry(prof, 24);
  if (ridges) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(z, x) + twist * (y / h);
      const k = 1 + 0.22 * Math.cos(a * ridges);
      const rr = Math.hypot(x, z) * k;
      p.setXYZ(i, Math.cos(a) * rr, y, Math.sin(a) * rr);
    }
  }
  g.computeVertexNormals();
  return g;
}

function teardrop(len: number, r: number) {
  // lying along +X, rising in +Y
  const g = new THREE.SphereGeometry(1, 14, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const taper = 1 - (x + 1) * 0.38;
    p.setXYZ(i, x * len, Math.max(0, y) * r * 1.1 * taper + y * 0.002, z * r * taper);
  }
  g.computeVertexNormals();
  return g;
}

function rosette(r: number) {
  // a piped rose: a rising spiral of icing
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const a = t * Math.PI * 5;
    const rr = r * (1 - t) * 0.85 + r * 0.08;
    pts.push(new THREE.Vector3(Math.cos(a) * rr, r * 0.25 + t * r * 0.45, Math.sin(a) * rr));
  }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, r * 0.26, 8, false);
  return merge([g, sphere(r * 0.26, pts[40].x, pts[40].y, pts[40].z, 8)]);
}

function leaf(len: number) {
  const g = new THREE.SphereGeometry(1, 10, 8);
  g.scale(len, 0.012, len * 0.42);
  g.translate(len * 0.85, 0.012, 0);
  return g;
}

const dollopCache = new Map<string, THREE.BufferGeometry>();
export function dollop(kind: TipKind | BorderKind) {
  let g = dollopCache.get(kind);
  if (g) return g;
  switch (kind) {
    case "round": g = sphere(0.04, 0, 0.016, 0, 10); break;
    case "bead": g = sphere(0.04, 0, 0.022, 0, 12); break;
    case "star": g = kiss(0.062, 0.1, 8, 0.8); break;
    case "rosette": g = rosette(0.085); break;
    case "shell": { const t = teardrop(0.07, 0.05); t.translate(0.024, 0, 0); g = t; break; }
    case "leaf": g = leaf(0.075); break;
    case "rope": { const t = new THREE.TorusGeometry(0.03, 0.017, 6, 12); t.rotateZ(Math.PI / 2); t.rotateY(0.7); t.translate(0, 0.02, 0); g = t; break; }
    case "ruffle": {
      const t = new THREE.CylinderGeometry(0.06, 0.06, 0.012, 12, 1, false, 0, Math.PI);
      t.rotateX(Math.PI / 2);
      t.rotateY(Math.PI / 2);
      g = t;
      break;
    }
    default: g = sphere(0.03);
  }
  dollopCache.set(kind, g);
  return g;
}

/** Recommended spacing when piping a line with a tip. */
export const TIP_SPACING: Record<TipKind, number> = { round: 0.022, bead: 0.07, star: 0.09, rosette: 0.15, shell: 0.085, leaf: 0.1 };

/* ================================================================ toppers */

export interface TopperPart { geo: THREE.BufferGeometry; color: string | "main"; outline?: boolean; basic?: boolean }

function lathe(prof: [number, number][], seg = 16) {
  return new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), seg);
}

function shapeExtrude(points: [number, number][], depth: number, bevel = 0.008) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function heartPoints(size: number, n = 40): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return [(16 * Math.pow(Math.sin(t), 3) / 17) * size, ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17) * size] as [number, number];
  });
}
export function starPoints(size: number, spikes = 5, inner = 0.48): [number, number][] {
  return Array.from({ length: spikes * 2 }, (_, i) => {
    const a = Math.PI / 2 + (i / (spikes * 2)) * Math.PI * 2;
    const r = i % 2 ? size * inner : size;
    return [Math.cos(a) * r, Math.sin(a) * r] as [number, number];
  });
}

function build(kind: TopperKind): TopperPart[] {
  switch (kind) {
    case "strawberry": {
      const body = lathe([[0.001, 0], [0.03, 0.012], [0.055, 0.05], [0.058, 0.08], [0.045, 0.11], [0.001, 0.12]]);
      body.rotateX(Math.PI);
      body.translate(0, 0.12, 0);
      const seeds: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4, y = 0.025 + (i % 5) * 0.018;
        const rr = 0.03 + y * 0.35;
        seeds.push(sphere(0.006, Math.cos(a) * rr, y + 0.01, Math.sin(a) * rr, 4));
      }
      const leaves = merge(Array.from({ length: 5 }, (_, i) => {
        const l = leaf(0.035);
        l.rotateZ(0.35);
        l.rotateY((i / 5) * Math.PI * 2);
        l.translate(0, 0.118, 0);
        return l;
      }));
      return [{ geo: body, color: "#E5484D", outline: true }, { geo: merge(seeds), color: "#FFE08A" }, { geo: leaves, color: "#6FA86B" }];
    }
    case "blueberry":
      return [{ geo: sphere(0.034, 0, 0.032, 0, 12), color: "#4B5BA8", outline: true }, { geo: new THREE.TorusGeometry(0.01, 0.004, 4, 8).rotateX(Math.PI / 2).translate(0, 0.064, 0), color: "#2E3570" }];
    case "cherry": {
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.07, 0), new THREE.Vector3(0.01, 0.13, 0), new THREE.Vector3(0.045, 0.16, 0));
      return [{ geo: sphere(0.04, 0, 0.038, 0, 14), color: "#C8102E", outline: true }, { geo: new THREE.TubeGeometry(curve, 8, 0.005, 4), color: "#6B8E3A" }];
    }
    case "raspberry": {
      const d: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 22; i++) {
        const phi = Math.acos(1 - (i / 22) * 1.6), th = i * 2.4;
        d.push(sphere(0.016, Math.sin(phi) * Math.cos(th) * 0.035, 0.03 + Math.cos(phi) * 0.035, Math.sin(phi) * Math.sin(th) * 0.035, 6));
      }
      return [{ geo: merge(d), color: "#D64566", outline: true }];
    }
    case "kiwi": {
      const disc = new THREE.CylinderGeometry(0.06, 0.06, 0.014, 20).rotateX(Math.PI / 2).translate(0, 0.06, 0);
      const inner = new THREE.CylinderGeometry(0.052, 0.052, 0.016, 20).rotateX(Math.PI / 2).translate(0, 0.06, 0);
      const core = new THREE.CylinderGeometry(0.016, 0.016, 0.018, 10).rotateX(Math.PI / 2).translate(0, 0.06, 0);
      const seeds = merge(Array.from({ length: 12 }, (_, i) => sphere(0.004, Math.cos(i * 0.52) * 0.026, 0.06 + Math.sin(i * 0.52) * 0.026, 0.009, 4)));
      return [{ geo: disc, color: "#8A6A3D", outline: true }, { geo: inner, color: "#8CC63F" }, { geo: core, color: "#F4F1D0" }, { geo: seeds, color: "#222" }];
    }
    case "orange": {
      const half = new THREE.CylinderGeometry(0.065, 0.065, 0.014, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 0, 0);
      const inner = new THREE.CylinderGeometry(0.056, 0.056, 0.016, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
      return [{ geo: half, color: "#F28C28", outline: true }, { geo: inner, color: "#FFC15E" }];
    }
    case "macaron": {
      const shell = (y: number) => { const g = new THREE.SphereGeometry(0.048, 16, 8); g.scale(1, 0.42, 1); g.translate(0, y, 0); return g; };
      const fill = new THREE.CylinderGeometry(0.042, 0.042, 0.016, 16).translate(0, 0.04, 0);
      return [{ geo: merge([shell(0.022), shell(0.058)]), color: "main", outline: true }, { geo: fill, color: "#FFF8EE" }];
    }
    case "chocolate": {
      const g = shapeExtrude([[-0.05, 0], [0.05, 0], [0.03, 0.11], [-0.04, 0.09]], 0.012);
      g.rotateX(-0.25);
      return [{ geo: g, color: "#4A2C21", outline: true }];
    }
    case "pearl":
      return [{ geo: sphere(0.03, 0, 0.028, 0, 14), color: "main", outline: true }];
    case "heartcookie":
    case "starcookie": {
      const pts = kind === "heartcookie" ? heartPoints(0.06) : starPoints(0.065);
      const base = shapeExtrude(pts, 0.014);
      const icing = shapeExtrude(pts.map(([x, y]) => [x * 0.85, y * 0.85] as [number, number]), 0.006, 0.004);
      icing.translate(0, 0, 0.012);
      [base, icing].forEach((g) => { g.rotateX(-0.35); g.translate(0, 0.07, 0); });
      return [{ geo: base, color: "#D9A066", outline: true }, { geo: icing, color: "main" }];
    }
    case "rose": {
      const parts = flowerParts("rose");
      const g = parts[0].geo.clone();
      g.scale(0.32, 0.32, 0.32);
      return [{ geo: g, color: "main", outline: true }];
    }
    case "daisy": {
      const [p, c] = flowerParts("daisy");
      const g1 = p.geo.clone().scale(0.3, 0.3, 0.3).translate(0, 0.01, 0);
      const g2 = c.geo.clone().scale(0.3, 0.3, 0.3).translate(0, 0.01, 0);
      return [{ geo: g1, color: "main", outline: true }, { geo: g2, color: "#FFC93C" }];
    }
    case "babysbreath": {
      const [d] = flowerParts("babysbreath");
      return [{ geo: d.geo.clone().scale(0.4, 0.4, 0.4), color: "#FFFFFF" }];
    }
    case "mint":
      return [{ geo: merge([leaf(0.05).rotateY(0.3), leaf(0.045).rotateY(2.4), leaf(0.04).rotateY(4.3)].map((g) => g.rotateZ(0.25))), color: "#5FAE6E", outline: true }];
    case "bow": {
      const loop = (s: number) => { const t = new THREE.TorusGeometry(0.032, 0.011, 6, 14); t.scale(1.3, 0.8, 0.6); t.translate(0.04 * s, 0, 0); t.rotateZ(0.25 * s); return t; };
      const tail = (s: number) => { const b = new THREE.BoxGeometry(0.016, 0.06, 0.008); b.rotateZ(0.5 * s); b.translate(0.022 * s, -0.035, 0); return b; };
      const g = merge([loop(1), loop(-1), sphere(0.016, 0, 0, 0, 8), tail(1), tail(-1)]);
      g.rotateX(-0.3);
      g.translate(0, 0.06, 0);
      return [{ geo: g, color: "main", outline: true }];
    }
    case "crown": {
      const band = new THREE.CylinderGeometry(0.07, 0.065, 0.04, 20, 1, true).translate(0, 0.02, 0);
      const spikes = merge(Array.from({ length: 6 }, (_, i) => new THREE.ConeGeometry(0.018, 0.05, 6).translate(Math.cos(i * 1.047) * 0.068, 0.065, Math.sin(i * 1.047) * 0.068)));
      const gems = merge(Array.from({ length: 6 }, (_, i) => sphere(0.009, Math.cos(i * 1.047 + 0.5) * 0.07, 0.02, Math.sin(i * 1.047 + 0.5) * 0.07, 6)));
      return [{ geo: merge([band, spikes]), color: "main", outline: true }, { geo: gems, color: "#FF6B8B" }];
    }
    case "butterfly": {
      const wing = (sx: number, sy: number, rx: number, ry: number) => { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(rx, 0.006, ry); g.translate(sx * rx * 0.9, 0, sy * ry * 0.7); return g; };
      const L = merge([wing(-1, -1, 0.045, 0.04), wing(-1, 1, 0.035, 0.03)]);
      const R = merge([wing(1, -1, 0.045, 0.04), wing(1, 1, 0.035, 0.03)]);
      L.rotateZ(0.55); R.rotateZ(-0.55);
      const body = new THREE.CapsuleGeometry(0.007, 0.06, 4, 8).rotateX(Math.PI / 2);
      return [{ geo: merge([L, R]).translate(0, 0.07, 0), color: "main", outline: true }, { geo: body.translate(0, 0.07, 0), color: "#3B2F4A" }];
    }
  }
}

const topperCache = new Map<TopperKind, TopperPart[]>();
export function topperParts(kind: TopperKind) {
  let p = topperCache.get(kind);
  if (!p) {
    p = build(kind);
    topperCache.set(kind, p);
  }
  return p;
}

/* ================================================================ sprinkles */

const sprinkleCache = new Map<string, THREE.BufferGeometry>();
export function sprinkleGeometry(kind: string) {
  let g = sprinkleCache.get(kind);
  if (g) return g;
  switch (kind) {
    case "jimmies": g = new THREE.CapsuleGeometry(0.009, 0.04, 2, 6).rotateZ(Math.PI / 2).translate(0, 0.008, 0); break;
    case "nonpareils": g = sphere(0.01, 0, 0.007, 0, 6); break;
    case "pearls": g = sphere(0.018, 0, 0.014, 0, 10); break;
    case "confetti": g = new THREE.CylinderGeometry(0.02, 0.02, 0.006, 12).translate(0, 0.004, 0); break;
    case "stars": g = shapeExtrude(starPoints(0.024), 0.006, 0.003).rotateX(-Math.PI / 2).translate(0, 0.006, 0); break;
    default: g = shapeExtrude(heartPoints(0.022), 0.006, 0.003).rotateX(-Math.PI / 2).translate(0, 0.006, 0);
  }
  sprinkleCache.set(kind, g);
  return g;
}

/* ================================================================ candles */

export const CANDLE_H = 0.34;

function stripeTexture(color: string) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, 64, 128);
  ctx.strokeStyle = color;
  ctx.lineWidth = 14;
  for (let y = -128; y < 256; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(64, y + 64);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const stripeCache = new Map<string, THREE.CanvasTexture>();
export function candleStripes(color: string) {
  let t = stripeCache.get(color);
  if (!t) {
    t = stripeTexture(color);
    stripeCache.set(color, t);
  }
  return t;
}

let _stick: THREE.BufferGeometry | null = null;
export function stickCandle() {
  if (!_stick) _stick = new THREE.CylinderGeometry(0.018, 0.018, 1, 14, 1).translate(0, 0.5, 0);
  return _stick;
}

let _spiral: THREE.BufferGeometry | null = null;
export function spiralCandle() {
  if (!_spiral) {
    const g = new THREE.CylinderGeometry(0.024, 0.024, 1, 24, 24).translate(0, 0.5, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(z, x);
      const r = Math.hypot(x, z) * (1 + 0.28 * Math.cos(3 * a + y * 26));
      p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
    }
    g.computeVertexNormals();
    _spiral = g;
  }
  return _spiral;
}

/** Chubby digit strokes in a 0.6 × 1 box (x right, y up). [points, smooth] */
const DIGITS: Record<string, [number, number][][]> = {
  "0": [Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [0.3 + Math.sin(a) * 0.26, 0.5 + Math.cos(a) * 0.46] as [number, number]; })],
  "1": [[[0.12, 0.78], [0.32, 0.98], [0.32, 0.02]]],
  "2": [[[0.06, 0.76], [0.14, 0.93], [0.32, 0.99], [0.5, 0.9], [0.54, 0.72], [0.42, 0.5], [0.06, 0.04], [0.56, 0.04]]],
  "3": [[[0.06, 0.88], [0.3, 0.99], [0.52, 0.86], [0.48, 0.64], [0.28, 0.54], [0.5, 0.44], [0.55, 0.2], [0.32, 0.01], [0.05, 0.12]]],
  "4": [[[0.42, 0.02], [0.42, 0.98], [0.04, 0.32], [0.6, 0.32]]],
  "5": [[[0.54, 0.98], [0.12, 0.98], [0.08, 0.56], [0.32, 0.62], [0.54, 0.44], [0.52, 0.16], [0.3, 0.01], [0.06, 0.1]]],
  "6": [[[0.5, 0.95], [0.28, 0.92], [0.1, 0.66], [0.07, 0.3], [0.18, 0.06], [0.36, 0.01], [0.53, 0.16], [0.52, 0.4], [0.32, 0.53], [0.1, 0.42]]],
  "7": [[[0.04, 0.98], [0.58, 0.98], [0.2, 0.02]]],
  "8": [
    Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [0.3 + Math.sin(a) * 0.2, 0.76 + Math.cos(a) * 0.22] as [number, number]; }),
    Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [0.3 + Math.sin(a) * 0.26, 0.28 + Math.cos(a) * 0.27] as [number, number]; }),
  ],
  "9": [],
};
DIGITS["9"] = DIGITS["6"].map((s) => s.map(([x, y]) => [0.6 - x, 1 - y] as [number, number]));
const SHARP = new Set(["1", "4", "7"]);

const digitCache = new Map<string, THREE.BufferGeometry>();
/** A number-candle digit, ~0.32 tall, base at y=0, centred on x. */
export function digitGeometry(ch: string) {
  let g = digitCache.get(ch);
  if (g) return g;
  const strokes = DIGITS[ch] ?? DIGITS["0"];
  const H = 0.3, R = 0.034;
  const parts: THREE.BufferGeometry[] = [];
  for (const s of strokes) {
    const pts = s.map(([x, y]) => new THREE.Vector3((x - 0.3) * H, y * H * 0.92 + R, 0));
    if (SHARP.has(ch)) {
      for (let i = 0; i < pts.length - 1; i++) parts.push(new THREE.TubeGeometry(new THREE.LineCurve3(pts[i], pts[i + 1]), 4, R, 10, false));
      pts.forEach((p) => parts.push(sphere(R, p.x, p.y, p.z, 10)));
    } else {
      parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 40, R, 10, false));
      parts.push(sphere(R, pts[0].x, pts[0].y, 0, 10), sphere(R, pts[pts.length - 1].x, pts[pts.length - 1].y, 0, 10));
    }
  }
  g = merge(parts);
  digitCache.set(ch, g);
  return g;
}
/** Where the wick sits on top of a digit (relative to the digit's origin). */
export function digitTop(ch: string): [number, number] {
  const strokes = DIGITS[ch] ?? DIGITS["0"];
  let best: [number, number] = [0.3, -1];
  for (const s of strokes) for (const [x, y] of s) if (y > best[1]) best = [x, y];
  return [(best[0] - 0.3) * 0.3, best[1] * 0.3 * 0.92 + 0.034 * 2];
}

let _flame: THREE.BufferGeometry | null = null;
export function flameGeometry() {
  if (!_flame) _flame = lathe([[0.001, 0], [0.016, 0.014], [0.019, 0.03], [0.012, 0.055], [0.001, 0.08]], 12);
  return _flame;
}

let _glow: THREE.CanvasTexture | null = null;
export function glowTexture() {
  if (!_glow) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,220,140,0.9)");
    g.addColorStop(0.35, "rgba(255,180,90,0.35)");
    g.addColorStop(1, "rgba(255,160,80,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    _glow = new THREE.CanvasTexture(c);
  }
  return _glow;
}

/* ================================================================ canvas textures */

function cssFont(id: FontId) {
  const f = CAKE_FONTS.find((x) => x.id === id) ?? CAKE_FONTS[0];
  const fam = getComputedStyle(document.documentElement).getPropertyValue(f.cssVar).trim() || "sans-serif";
  return { fam, weight: f.weight };
}

/** Piped-icing lettering on a transparent canvas. Returns texture + aspect (w/h). */
export function writingTexture(text: string, color: string, font: FontId) {
  const { fam, weight } = cssFont(font);
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d")!;
  const size = 120;
  ctx.font = `${weight} ${size}px ${fam}`;
  const w = Math.min(2048, Math.ceil(ctx.measureText(text).width + 60));
  c.width = w;
  c.height = 200;
  ctx.font = `${weight} ${size}px ${fam}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  // soft shadow then a lighter rim → looks piped
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, 104);
  ctx.shadowColor = "transparent";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.strokeText(text, w / 2 - 1, 101);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { tex: t, aspect: w / 200 };
}

function cookiePath(ctx: CanvasRenderingContext2D, shape: CookieShape, w: number, h: number) {
  ctx.beginPath();
  if (shape === "heart") {
    heartPoints(Math.min(w, h * 1.1) * 0.5, 60).forEach(([x, y], i) => (i ? ctx.lineTo(w / 2 + x, h / 2 - y + 8) : ctx.moveTo(w / 2 + x, h / 2 - y + 8)));
  } else if (shape === "star") {
    starPoints(Math.min(w, h) * 0.52, 5, 0.55).forEach(([x, y], i) => (i ? ctx.lineTo(w / 2 + x, h / 2 - y + 6) : ctx.moveTo(w / 2 + x, h / 2 - y + 6)));
  } else if (shape === "cloud") {
    const r = h * 0.28;
    for (let i = 0; i < 5; i++) ctx.arc(w * 0.2 + i * w * 0.15, h * 0.5 + (i % 2 ? -r * 0.5 : r * 0.2), r, 0, Math.PI * 2);
  } else {
    ctx.roundRect(8, 8, w - 16, h - 16, h * 0.32);
  }
  ctx.closePath();
}

/** The cookie plaque standing on top: cookie base + icing + text. back=true draws the plain back. */
export function cookieTexture(text: string, shape: CookieShape, color: string, back = false) {
  const c = document.createElement("canvas");
  const W = shape === "plaque" || shape === "cloud" ? 512 : 360, H = shape === "plaque" || shape === "cloud" ? 220 : 340;
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  cookiePath(ctx, shape, W, H);
  ctx.fillStyle = "#D9A066";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#A8743F";
  ctx.stroke();
  if (!back) {
    ctx.save();
    ctx.translate(W * 0.06, H * 0.06);
    ctx.scale(0.88, 0.88);
    cookiePath(ctx, shape, W, H);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
    const { fam, weight } = cssFont("mali");
    let size = 86;
    ctx.font = `${weight} ${size}px ${fam}`;
    while (ctx.measureText(text).width > W * 0.72 && size > 30) ctx.font = `${weight} ${(size -= 4)}px ${fam}`;
    ctx.fillStyle = "#3B2F4A";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, W / 2, H / 2 + (shape === "heart" ? -6 : 4));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return { tex: t, aspect: W / H };
}

/** Edible photo print: the image cover-fitted into the tier's outline with a soft cream rim. */
export function photoTexture(img: HTMLImageElement | ImageBitmap, shape: CakeShape) {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d")!;
  const pts = outlineCache(shape);
  ctx.beginPath();
  pts.forEach(([x, z], i) => (i ? ctx.lineTo(S / 2 + x * S * 0.48, S / 2 + z * S * 0.48) : ctx.moveTo(S / 2 + x * S * 0.48, S / 2 + z * S * 0.48)));
  ctx.closePath();
  ctx.save();
  ctx.clip();
  const sc = Math.max(S / img.width, S / img.height);
  ctx.drawImage(img, (S - img.width * sc) / 2, (S - img.height * sc) / 2, img.width * sc, img.height * sc);
  ctx.restore();
  ctx.lineWidth = 10;
  ctx.strokeStyle = "rgba(255,250,240,0.95)";
  ctx.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Inside of the cake for the cut face: sponge / filling layers, frosting on top and on the outer edge. */
export function crossSectionTexture(doc: CakeDoc) {
  const W = 256, H = 256;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const sponge = flavorOf(doc.flavor).sponge, fill = fillingOf(doc.filling).color;
  const frost = doc.frost.style === "naked" ? null : doc.frost.color;
  const top = 20;
  const bands = [sponge, fill, sponge, fill, sponge];
  const weights = [3, 1, 3, 1, 3];
  const total = weights.reduce((a, b) => a + b, 0);
  let y = H;
  bands.forEach((col, i) => {
    const bh = ((H - top) * weights[i]) / total;
    ctx.fillStyle = col;
    ctx.fillRect(0, y - bh, W, bh);
    if (i % 2 === 0) {
      // crumb texture
      ctx.fillStyle = "rgba(0,0,0,0.06)";
      for (let k = 0; k < 90; k++) ctx.fillRect(Math.random() * W, y - Math.random() * bh, 2, 2);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      for (let k = 0; k < 60; k++) ctx.fillRect(Math.random() * W, y - Math.random() * bh, 2, 2);
    }
    y -= bh;
  });
  ctx.fillStyle = doc.frost.color;
  ctx.fillRect(0, 0, W, top);
  if (frost) {
    ctx.fillStyle = frost;
    ctx.fillRect(W - 12, 0, 12, H);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
