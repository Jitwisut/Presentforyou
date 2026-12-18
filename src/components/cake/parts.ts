// Procedural cake parts. No model files: tiers are extruded outlines, decorations are merged primitives,
// text/photos are canvas textures (so Thai text shapes correctly with the page's own fonts).
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  CAKE_FONTS, clampTop, flavorOf, fillingOf, outline, outlineCache, radiusAt,
  type BorderKind, type CakeDoc, type CakeShape, type CookieShape, type FontId, type TipKind, type TopperKind,
} from "@/lib/cake";
import type { Finish } from "../three/look";
import { bowGeometry, flowerParts, merge } from "../bouquet/geometry";

const Y = new THREE.Vector3(0, 1, 0);

/** Smooth shading across gentle angles, crisp across real edges (for extrusions). */
const creased = (g: THREE.BufferGeometry, angle = 0.6) => toCreasedNormals(g, angle);

function sphere(r: number, x = 0, y = 0, z = 0, seg = 16) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.7)));
  g.translate(x, y, z);
  return g;
}

/* ================================================================ tiers */

const BEVEL = 0.045;

function tierBevel(shape: CakeShape, r: number) {
  return shape === "round" || shape === "square" || shape === "heart" ? BEVEL : Math.min(BEVEL, r * 0.045);
}

/** One cake tier: the outline extruded upward, soft bevelled edges, base at y=0, top at y=h. */
export function tierGeometry(shape: CakeShape, r: number, h: number) {
  // inset the outline along its normals (not radially) so that after the bevel grows it back out,
  // the finished surface sits exactly on outline × r for every shape (decorations rely on that)
  const pts = outlineCache(shape);
  const n = pts.length;
  const s = new THREE.Shape();
  const bevel = tierBevel(shape, r);
  for (let i = 0; i < n; i++) {
    const [px, pz] = pts[(i + n - 1) % n], [x, z] = pts[i], [nx, nz] = pts[(i + 1) % n];
    let tx = nx - px, tz = nz - pz;
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl;
    tz /= tl;
    // outward normal of a counter-clockwise outline (x right, z toward viewer)
    let ox = tz, oz = -tx;
    if (ox * x + oz * z < 0) { ox = -ox; oz = -oz; }
    const ix = x * r - ox * bevel, iz = z * r - oz * bevel;
    if (i) s.lineTo(ix, -iz);
    else s.moveTo(ix, -iz);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.05, h - bevel * 2), steps: 14, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 4,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  return creased(g, 0.5);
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
    // Shaded base and faint spatula ridges follow the icing around the perimeter.
    if (!top) {
      const stroke = Math.sin(33 * t + 0.65 * Math.sin(5 * x + 3 * z));
      c.multiplyScalar(0.98 + 0.022 * stroke - 0.19 * (1 - t) ** 9);
    }
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

/** Cake board: the bottom outline grown outward, with scallops. */
const denseOutlines = new Map<CakeShape, [number, number][]>();
export function boardGeometry(shape: CakeShape, r: number) {
  let pts = denseOutlines.get(shape);
  if (!pts) {
    pts = outline(shape, 480);
    denseOutlines.set(shape, pts);
  }
  const s = new THREE.Shape();
  const n = pts.length;
  pts.forEach(([x, z], i) => {
    const scallop = 1 + 0.025 * Math.cos((i / n) * Math.PI * 2 * 24);
    const k = (r + 0.22) * scallop;
    if (i) s.lineTo(x * k, -z * k);
    else s.moveTo(x * k, -z * k);
  });
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 4 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -0.05, 0);
  return creased(g, 0.5);
}

/**
 * Ganache drip: one smooth glossy shell that covers the top, rolls over the rounded edge and runs down
 * the side in uneven drips with a bead at the end of each long one.
 */
export function dripGeometry(shape: CakeShape, r: number, h: number, seed = 7) {
  const base = outlineCache(shape);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  // upsample the outline for smooth drips
  const pts: [number, number][] = [];
  for (let i = 0; i < base.length; i++) {
    const [x1, z1] = base[i], [x2, z2] = base[(i + 1) % base.length];
    pts.push([x1, z1], [(x1 + x2) / 2, (z1 + z2) / 2]);
  }
  const C = pts.length;
  // outward normals along the outline
  // (tangent over a few neighbours so the offset follows the bisector at sharp corners like the heart's tip)
  const outN = pts.map(([x, z], i) => {
    const [px, pz] = pts[(i + C - 3) % C], [nx, nz] = pts[(i + 3) % C];
    let ox = nz - pz, oz = -(nx - px);
    const l = Math.hypot(ox, oz) || 1;
    ox /= l;
    oz /= l;
    if (ox * x + oz * z < 0) { ox = -ox; oz = -oz; }
    return [ox, oz] as [number, number];
  });
  // drip lengths: a base lip plus gaussian drips
  const maxL = Math.min(h * 0.8, 0.32);
  const drips: { c: number; a: number; w: number }[] = [];
  for (let k = 0; k < Math.round(C / 11); k++) {
    drips.push({ c: ((k + rnd() * 0.6) / Math.round(C / 11)) * C, a: 0.03 + rnd() * (rnd() < 0.4 ? maxL : maxL * 0.45), w: 2.6 + rnd() * 2.8 });
  }
  const lens = pts.map((_, i) => {
    let L = 0.03;
    for (const d of drips) {
      const dd = Math.min(Math.abs(i - d.c), C - Math.abs(i - d.c));
      L = Math.max(L, 0.03 + d.a * Math.exp(-((dd / d.w) ** 2)));
    }
    return Math.min(maxL, L);
  });

  // rows: centre → top → over the edge → down the side to the drip end
  const rows: ((i: number) => [number, number, number, number])[] = []; // → x, y, z, shade
  const P = (i: number, rad: number, off: number, y: number, sh: number): [number, number, number, number] => {
    const [x, z] = pts[i], [ox, oz] = outN[i];
    return [x * rad + ox * off, y, z * rad + oz * off, sh];
  };
  const top = h + 0.006;
  const bevel = tierBevel(shape, r);
  rows.push((i) => P(i, 0, 0, top, 1));
  rows.push((i) => P(i, r * 0.5, 0, top, 1));
  rows.push((i) => P(i, r, -bevel - 0.005, top, 1));
  rows.push((i) => P(i, r, -bevel * 0.49, h + 0.004, 1));
  rows.push((i) => P(i, r, -0.004, h - 0.01, 0.98));
  rows.push((i) => P(i, r, 0.007, h - 0.03, 0.96));
  const M = 12;
  for (let m = 1; m <= M; m++) {
    const t = m / M;
    rows.push((i) => {
      const L = lens[i];
      const y = h - 0.03 - t * (L - 0.03);
      // a little bead swells at the end, then tucks back in
      const bead = Math.exp(-(((t - 0.86) / 0.12) ** 2)) * Math.min(1, L / 0.12) * 0.006;
      const off = t === 1 ? 0.002 : 0.008 + bead;
      return P(i, r, off, t === 1 ? y - 0.008 : y, 0.95 - t * 0.12);
    });
  }
  const R = rows.length;
  const pos = new Float32Array(R * C * 3), col = new Float32Array(R * C * 3);
  for (let rr = 0; rr < R; rr++)
    for (let i = 0; i < C; i++) {
      const [x, y, z, sh] = rows[rr](i);
      const k = (rr * C + i) * 3;
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
      col[k] = col[k + 1] = col[k + 2] = sh;
    }
  // wind the triangles so the front faces point outwards (up on the cap), whatever the outline direction
  const v3 = (k: number) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
  const capN = new THREE.Vector3().crossVectors(v3(C + 1).sub(v3(C)), v3(2 * C).sub(v3(C)));
  const flip = capN.y < 0;
  const idx: number[] = [];
  for (let rr = 0; rr < R - 1; rr++)
    for (let i = 0; i < C; i++) {
      const a = rr * C + i, b = rr * C + ((i + 1) % C), c = a + C, d = b + C;
      if (flip) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  shell.setAttribute("color", new THREE.BufferAttribute(col, 3));
  shell.setIndex(idx);
  shell.computeVertexNormals();

  // beads at the end of the longer drips
  const drops: THREE.BufferGeometry[] = [];
  for (const d of drips) {
    const i = Math.round(d.c) % C;
    const L = lens[i];
    if (L < 0.09) continue;
    const rad = 0.014 + Math.min(0.008, L * 0.03);
    const [x, , z] = P(i, r, 0.006, 0, 0);
    const g = sphere(rad, x, h - L + rad * 0.2, z, 16);
    const c = new Float32Array(g.attributes.position.count * 3).fill(0.84);
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    drops.push(g);
  }
  return merge([shell, ...drops]);
}

/* ================================================================ surface maths */

export interface TierInfo { r: number; y: number; h: number }

/** World position + outward normal + tangent for a stored coordinate. */
export function surface(shape: CakeShape, tier: TierInfo, face: 0 | 1, a: number, b: number) {
  if (face === 0) {
    const [u, v] = clampTop(shape, a, b, 0.04);
    return { pos: new THREE.Vector3(u * tier.r, tier.y + tier.h, v * tier.r), normal: Y.clone(), tangent: new THREE.Vector3(1, 0, 0) };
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
  const g = new THREE.LatheGeometry(prof, 40);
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
  const g = new THREE.SphereGeometry(1, 22, 14);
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
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, r * 0.26, 10, false);
  return merge([g, sphere(r * 0.26, pts[40].x, pts[40].y, pts[40].z, 12)]);
}

function leaf(len: number) {
  const g = new THREE.SphereGeometry(1, 16, 10);
  g.scale(len, 0.012, len * 0.42);
  g.translate(len * 0.85, 0.012, 0);
  return g;
}

const dollopCache = new Map<string, THREE.BufferGeometry>();
export function dollop(kind: TipKind | BorderKind) {
  let g = dollopCache.get(kind);
  if (g) return g;
  switch (kind) {
    case "round": g = sphere(0.04, 0, 0.016, 0, 16); break;
    case "bead": g = sphere(0.04, 0, 0.022, 0, 18); break;
    case "star": g = kiss(0.062, 0.1, 8, 0.8); break;
    case "rosette": g = rosette(0.085); break;
    case "shell": { const t = teardrop(0.07, 0.05); t.translate(0.024, 0, 0); g = t; break; }
    case "leaf": g = leaf(0.075); break;
    case "rope": { const t = new THREE.TorusGeometry(0.03, 0.017, 10, 20); t.rotateZ(Math.PI / 2); t.rotateY(0.7); t.translate(0, 0.02, 0); g = t; break; }
    case "ruffle": {
      const t = new THREE.CylinderGeometry(0.06, 0.06, 0.012, 24, 1, false, 0, Math.PI);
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

export interface TopperPart { geo: THREE.BufferGeometry; color: string | "main"; finish?: Finish }

function lathe(prof: [number, number][], seg = 32) {
  return new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), seg);
}

function shapeExtrude(points: [number, number][], depth: number, bevel = 0.008) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 12 });
  g.translate(0, 0, -depth / 2);
  return creased(g, 0.7);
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
      // tip down (sunk a little into the cream), widest just under the leafy calyx
      const prof: [number, number][] = [[0.001, 0], [0.014, 0.006], [0.03, 0.022], [0.046, 0.048], [0.056, 0.076], [0.055, 0.096], [0.042, 0.112], [0.018, 0.12], [0.001, 0.121]];
      const sink = -0.012;
      const body = lathe(prof, 40).translate(0, sink, 0);
      const radiusAt = (y: number) => {
        for (let i = 0; i < prof.length - 1; i++) {
          const [r1, y1] = prof[i], [r2, y2] = prof[i + 1];
          if (y >= y1 && y <= y2) return r1 + ((y - y1) / (y2 - y1)) * (r2 - r1);
        }
        return 0;
      };
      const seeds: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 30; i++) {
        const y = 0.018 + (i / 30) * 0.08;
        const a = i * 2.39996;
        const rr = radiusAt(y) - 0.0015;
        const g = new THREE.SphereGeometry(1, 8, 6);
        g.scale(0.0035, 0.0055, 0.0025);
        g.rotateY(-a + Math.PI / 2);
        g.translate(Math.cos(a) * rr, y + sink, Math.sin(a) * rr);
        seeds.push(g);
      }
      const leaves = merge(Array.from({ length: 6 }, (_, i) => {
        const l = leaf(0.034);
        l.rotateZ(0.3);
        l.rotateY((i / 6) * Math.PI * 2);
        l.translate(0, 0.116 + sink, 0);
        return l;
      }));
      const stalkG = new THREE.CylinderGeometry(0.004, 0.006, 0.022, 10).translate(0, 0.128 + sink, 0);
      return [
        { geo: body, color: "#E5484D", finish: "glaze" },
        { geo: merge(seeds), color: "#FFE08A", finish: "glaze" },
        { geo: merge([leaves, stalkG]), color: "#6FA86B", finish: "leaf" },
      ];
    }
    case "blueberry":
      return [
        { geo: sphere(0.034, 0, 0.032, 0, 24), color: "#4B5BA8", finish: "matte" },
        { geo: new THREE.TorusGeometry(0.01, 0.004, 8, 16).rotateX(Math.PI / 2).translate(0, 0.064, 0), color: "#2E3570" },
      ];
    case "cherry": {
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.07, 0), new THREE.Vector3(0.01, 0.13, 0), new THREE.Vector3(0.045, 0.16, 0));
      return [
        { geo: sphere(0.04, 0, 0.038, 0, 28), color: "#C8102E", finish: "glaze" },
        { geo: new THREE.TubeGeometry(curve, 16, 0.005, 6), color: "#6B8E3A", finish: "leaf" },
      ];
    }
    case "raspberry": {
      const d: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 26; i++) {
        const phi = Math.acos(1 - (i / 26) * 1.6), th = i * 2.4;
        d.push(sphere(0.015, Math.sin(phi) * Math.cos(th) * 0.035, 0.03 + Math.cos(phi) * 0.035, Math.sin(phi) * Math.sin(th) * 0.035, 10));
      }
      return [{ geo: merge(d), color: "#D64566", finish: "glaze" }];
    }
    case "kiwi": {
      const disc = new THREE.CylinderGeometry(0.06, 0.06, 0.014, 40).rotateX(Math.PI / 2).translate(0, 0.06, 0);
      const inner = new THREE.CylinderGeometry(0.052, 0.052, 0.016, 40).rotateX(Math.PI / 2).translate(0, 0.06, 0);
      const core = new THREE.CylinderGeometry(0.016, 0.016, 0.018, 20).rotateX(Math.PI / 2).translate(0, 0.06, 0);
      const seeds = merge(Array.from({ length: 14 }, (_, i) => sphere(0.004, Math.cos(i * 0.449) * 0.026, 0.06 + Math.sin(i * 0.449) * 0.026, 0.009, 6)));
      return [
        { geo: disc, color: "#8A6A3D", finish: "matte" },
        { geo: inner, color: "#8CC63F", finish: "glaze" },
        { geo: core, color: "#F4F1D0", finish: "glaze" },
        { geo: seeds, color: "#2A2420", finish: "glaze" },
      ];
    }
    case "orange": {
      const half = new THREE.CylinderGeometry(0.065, 0.065, 0.014, 40, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
      const inner = new THREE.CylinderGeometry(0.056, 0.056, 0.016, 40, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
      return [{ geo: half, color: "#F28C28", finish: "glaze" }, { geo: inner, color: "#FFC15E", finish: "glaze" }];
    }
    case "macaron": {
      const shell = (y: number) => { const g = new THREE.SphereGeometry(0.048, 32, 14); g.scale(1, 0.42, 1); g.translate(0, y, 0); return g; };
      const fill = new THREE.CylinderGeometry(0.042, 0.042, 0.016, 32).translate(0, 0.04, 0);
      return [{ geo: merge([shell(0.022), shell(0.058)]), color: "main", finish: "cookie" }, { geo: fill, color: "#FFF8EE", finish: "frosting" }];
    }
    case "chocolate": {
      const g = shapeExtrude([[-0.05, 0], [0.05, 0], [0.03, 0.11], [-0.04, 0.09]], 0.012);
      g.rotateX(-0.25);
      return [{ geo: g, color: "#4A2C21", finish: "glaze" }];
    }
    case "pearl":
      return [{ geo: sphere(0.03, 0, 0.028, 0, 28), color: "main", finish: "pearl" }];
    case "heartcookie":
    case "starcookie": {
      const pts = kind === "heartcookie" ? heartPoints(0.06, 64) : starPoints(0.065);
      const base = shapeExtrude(pts, 0.014);
      const icing = shapeExtrude(pts.map(([x, y]) => [x * 0.85, y * 0.85] as [number, number]), 0.006, 0.004);
      icing.translate(0, 0, 0.012);
      [base, icing].forEach((g) => { g.rotateX(-0.35); g.translate(0, 0.07, 0); });
      return [{ geo: base, color: "#D9A066", finish: "cookie" }, { geo: icing, color: "main", finish: "frosting" }];
    }
    case "rose": {
      const parts = flowerParts("rose");
      const g = parts[0].geo.clone();
      g.scale(0.32, 0.32, 0.32);
      return [{ geo: g, color: "main", finish: "petal" }];
    }
    case "daisy": {
      const [p, c] = flowerParts("daisy");
      const g1 = p.geo.clone().scale(0.3, 0.3, 0.3).translate(0, 0.01, 0);
      const g2 = c.geo.clone().scale(0.3, 0.3, 0.3).translate(0, 0.01, 0);
      return [{ geo: g1, color: "main", finish: "petal" }, { geo: g2, color: "#FFC93C" }];
    }
    case "babysbreath": {
      const [d] = flowerParts("babysbreath");
      return [{ geo: d.geo.clone().scale(0.4, 0.4, 0.4), color: "#FFFFFF" }];
    }
    case "mint":
      return [{ geo: merge([leaf(0.05).rotateY(0.3), leaf(0.045).rotateY(2.4), leaf(0.04).rotateY(4.3)].map((g) => g.rotateZ(0.25))), color: "#5FAE6E", finish: "leaf" }];
    case "bow": {
      const g = bowGeometry().clone();
      g.scale(0.34, 0.34, 0.34);
      g.rotateX(-0.45);
      g.translate(0, 0.1, 0);
      return [{ geo: g, color: "main", finish: "satin" }];
    }
    case "crown": {
      const band = new THREE.CylinderGeometry(0.07, 0.065, 0.04, 48, 1, true).translate(0, 0.02, 0);
      const spikes = merge(Array.from({ length: 6 }, (_, i) => new THREE.ConeGeometry(0.018, 0.05, 16).translate(Math.cos(i * 1.047) * 0.068, 0.065, Math.sin(i * 1.047) * 0.068)));
      const tips = merge(Array.from({ length: 6 }, (_, i) => sphere(0.008, Math.cos(i * 1.047) * 0.068, 0.092, Math.sin(i * 1.047) * 0.068, 10)));
      const gems = merge(Array.from({ length: 6 }, (_, i) => sphere(0.009, Math.cos(i * 1.047 + 0.5) * 0.07, 0.02, Math.sin(i * 1.047 + 0.5) * 0.07, 12)));
      return [{ geo: merge([band, spikes, tips]), color: "main", finish: "metal" }, { geo: gems, color: "#FF6B8B", finish: "glaze" }];
    }
    case "butterfly": {
      const wing = (sx: number, sy: number, rx: number, ry: number) => { const g = new THREE.SphereGeometry(1, 24, 12); g.scale(rx, 0.006, ry); g.translate(sx * rx * 0.9, 0, sy * ry * 0.7); return g; };
      const L = merge([wing(-1, -1, 0.045, 0.04), wing(-1, 1, 0.035, 0.03)]);
      const R = merge([wing(1, -1, 0.045, 0.04), wing(1, 1, 0.035, 0.03)]);
      L.rotateZ(0.55); R.rotateZ(-0.55);
      const body = new THREE.CapsuleGeometry(0.007, 0.06, 6, 12).rotateX(Math.PI / 2);
      return [{ geo: merge([L, R]).translate(0, 0.07, 0), color: "main", finish: "matte" }, { geo: body.translate(0, 0.07, 0), color: "#5B4A6E" }];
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
    case "jimmies": g = new THREE.CapsuleGeometry(0.009, 0.04, 4, 10).rotateZ(Math.PI / 2).translate(0, 0.008, 0); break;
    case "nonpareils": g = sphere(0.01, 0, 0.007, 0, 10); break;
    case "pearls": g = sphere(0.018, 0, 0.014, 0, 16); break;
    case "confetti": g = new THREE.CylinderGeometry(0.02, 0.02, 0.006, 20).translate(0, 0.004, 0); break;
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
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, 128, 256);
  ctx.strokeStyle = color;
  ctx.lineWidth = 28;
  ctx.lineCap = "round";
  for (let y = -256; y < 512; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y + 128);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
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
  if (!_stick) _stick = new THREE.CylinderGeometry(0.018, 0.018, 1, 24, 1).translate(0, 0.5, 0);
  return _stick;
}

let _spiral: THREE.BufferGeometry | null = null;
export function spiralCandle() {
  if (!_spiral) {
    const g = new THREE.CylinderGeometry(0.024, 0.024, 1, 36, 48).translate(0, 0.5, 0);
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
      for (let i = 0; i < pts.length - 1; i++) parts.push(new THREE.TubeGeometry(new THREE.LineCurve3(pts[i], pts[i + 1]), 4, R, 16, false));
      pts.forEach((p) => parts.push(sphere(R, p.x, p.y, p.z, 16)));
    } else {
      parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 64, R, 16, false));
      parts.push(sphere(R, pts[0].x, pts[0].y, 0, 16), sphere(R, pts[pts.length - 1].x, pts[pts.length - 1].y, 0, 16));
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
  if (!_flame) _flame = lathe([[0.001, 0], [0.016, 0.014], [0.019, 0.03], [0.012, 0.055], [0.001, 0.08]], 24);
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
  t.anisotropy = 8;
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
  t.anisotropy = 8;
  return { tex: t, aspect: W / H };
}

/** Edible photo print: the image cover-fitted into the tier's outline with a soft cream rim. */
export function photoTexture(img: HTMLImageElement | ImageBitmap, shape: CakeShape) {
  const S = 1024;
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
  ctx.lineWidth = 20;
  ctx.strokeStyle = "rgba(255,250,240,0.95)";
  ctx.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Inside of the cake for the cut face: sponge / filling layers, frosting on top and on the outer edge. */
export function crossSectionTexture(doc: CakeDoc) {
  const W = 512, H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const sponge = flavorOf(doc.flavor).sponge, fill = fillingOf(doc.filling).color;
  const frost = doc.frost.style === "naked" ? null : doc.frost.color;
  const top = 40;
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
      for (let k = 0; k < 360; k++) ctx.fillRect(Math.random() * W, y - Math.random() * bh, 3, 3);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      for (let k = 0; k < 240; k++) ctx.fillRect(Math.random() * W, y - Math.random() * bh, 3, 3);
    }
    y -= bh;
  });
  ctx.fillStyle = doc.frost.color;
  ctx.fillRect(0, 0, W, top);
  if (frost) {
    ctx.fillStyle = frost;
    ctx.fillRect(W - 24, 0, 24, H);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
