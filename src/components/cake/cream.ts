// Everything squeezed, spread or poured: the frosted tiers, the drip and the piped cream.
// Decorations are placed on `outline × r`, so frosting textures only ever cut inwards from that surface.
import * as THREE from "three";
import { fillingOf, flavorOf, outline, type BorderKind, type CakeDoc, type CakeShape, type FrostStyle, type TipKind } from "@/lib/cake";
import { GOLDEN, ball, lerp, merge, petal, seeded, shade, smooth, v3 } from "../three/shapes";

/* ================================================================ outlines and lofts */

interface Rim { x: number; z: number; ox: number; oz: number }
const rims = new Map<string, Rim[]>();
/** The tier outline with its outward normals, evenly spaced. */
function rim(shape: CakeShape, n: number, reach = 1): Rim[] {
  const key = shape + n;
  let out = rims.get(key);
  if (!out) {
    const pts = outline(shape, n);
    out = pts.map(([x, z], i) => {
      const [px, pz] = pts[(i + n - reach) % n], [nx, nz] = pts[(i + reach) % n];
      let ox = nz - pz, oz = px - nx;
      const l = Math.hypot(ox, oz) || 1;
      ox /= l; oz /= l;
      return ox * x + oz * z < 0 ? { x, z, ox: -ox, oz: -oz } : { x, z, ox, oz };
    });
    rims.set(key, out);
  }
  return out;
}

type Fill = (row: number, i: number, p: number[], uv: number[], c: number[]) => void;
/** A closed tube of rows around the outline, bottom to top or centre to rim, with one smooth normal along the seam. */
function loft(rows: number, columns: number, fill: Fill) {
  const w = columns + 1, count = rows * w;
  const pos = new Float32Array(count * 3), uv = new Float32Array(count * 2), col = new Float32Array(count * 3);
  const p = [0, 0, 0], t = [0, 0], c = [1, 1, 1];
  for (let r = 0, k = 0; r < rows; r++) for (let i = 0; i < w; i++, k++) {
    fill(r, i, p, t, c);
    pos.set(p, k * 3); uv.set(t, k * 2); col.set(c, k * 3);
  }
  const idx = new Uint16Array((rows - 1) * columns * 6);
  for (let r = 0, k = 0; r < rows - 1; r++) for (let i = 0; i < columns; i++, k += 6) {
    const a = r * w + i, d = a + w;
    idx.set([a, d, a + 1, a + 1, d, d + 1], k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  const n = g.attributes.normal.array as Float32Array;
  for (let r = 0; r < rows; r++) {
    const a = r * w * 3, b = a + columns * 3, s = [n[a] + n[b], n[a + 1] + n[b + 1], n[a + 2] + n[b + 2]], l = Math.hypot(...s) || 1;
    for (let q = 0; q < 3; q++) n[a + q] = n[b + q] = s[q] / l;
  }
  return g;
}

/* ================================================================ frosted tiers */

const BEVEL = 0.045;
const tierBevel = (shape: CakeShape, r: number) => (shape === "round" || shape === "square" || shape === "heart" ? BEVEL : Math.min(BEVEL, r * 0.045));

const wave = (x: number) => Math.sin(x * Math.PI * 2);
/** Cheap wandering value in -1..1 that closes on itself around the cake (s = 0..1). */
const drift = (s: number, t: number, k: number) => 0.5 * wave(s * 3 + 0.31 * wave(t * 1.7 + k) + k * 0.37) + 0.3 * wave(s * 7 + t * 2.3 + k) + 0.2 * wave(s * 13 - t * 3.1 + k * 2);

/** How deep the spatula, comb or nozzle cuts into the side: s = way around, t = height, both 0..1. */
const CUT: Partial<Record<FrostStyle, { rows: number; columns: number; depth: (s: number, t: number, around: number, h: number) => number }>> = {
  rustic: { rows: 34, columns: 192, depth: (s, t) => 0.02 * (0.5 - 0.5 * Math.sin((t * 5.5 + 0.35 * drift(s, t, 1)) * Math.PI * 2)) ** 1.6 },
  comb: { rows: 60, columns: 144, depth: (_, t, __, h) => 0.013 * (1 - Math.abs(Math.sin((t * h) / 0.07 * Math.PI)) ** 0.7) },
  waves: { rows: 60, columns: 192, depth: (s, t, around, h) => 0.013 * (1 - Math.abs(Math.sin(((t * h) / 0.075 + 0.42 * wave(s * Math.round(around / 0.42))) * Math.PI)) ** 0.7) },
  ruffles: { rows: 54, columns: 288, depth: (s, t, around, h) => {
    const n = Math.max(3, Math.round(h / 0.095)), f = 1 - ((t * n) % 1), row = Math.floor(t * n);
    return 0.055 * (1 - f ** 0.7) + 0.017 * (0.5 + 0.5 * wave(s * Math.round(around / 0.15) + row * 0.5 + 0.12 * drift(s, row, 2))) * f;
  } },
  pleats: { rows: 12, columns: 384, depth: (s, _, around) => 0.02 * (1 - Math.abs(Math.cos(s * Math.round(around / 0.085) * Math.PI)) ** 0.75) },
};

/** Painted patterns need points where the colour turns. */
const SMOOTH_ROWS: Partial<Record<FrostStyle, number>> = { naked: 22, bands: 22, rainbow: 22, marble: 22, ombre: 12, candy: 12 };

/** One cake tier: base at y=0, top at y=h, softly rounded edges. */
export function tierGeometry(shape: CakeShape, r: number, h: number, style: FrostStyle = "smooth") {
  const bevel = tierBevel(shape, r), cut = CUT[style], C = cut?.columns ?? 192, edge = rim(shape, C);
  const around = 6.6 * r, side = cut?.rows ?? SMOOTH_ROWS[style] ?? 6, rows: { off: number; y: number; k: number }[] = [];
  rows.push({ off: 0, y: 0, k: 0 }, { off: -bevel, y: 0, k: 1 });
  for (let i = 1; i <= 3; i++) { const a = (i / 3) * (Math.PI / 2); rows.push({ off: -bevel * (1 - Math.sin(a)), y: bevel * (1 - Math.cos(a)), k: 1 }); }
  for (let i = 1; i < side; i++) rows.push({ off: 0, y: lerp(bevel, h - bevel, i / side), k: 1 });
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); rows.push({ off: -bevel * (1 - Math.cos(a)), y: h - bevel * (1 - Math.sin(a)), k: 1 }); }
  // a painted pattern needs more points on top than plain cream
  const rings = style === "marble" ? [0.94, 0.86, 0.77, 0.68, 0.59, 0.5, 0.41, 0.32, 0.23, 0.14, 0.06, 0] : [0.8, 0.55, 0.3, 0.1, 0];
  for (const k of rings) rows.push({ off: -bevel, y: h, k });
  const g = loft(rows.length, C, (row, i, p, uv) => {
    const { off, y, k } = rows[row], e = edge[i % C], s = i / C, t = y / h;
    const d = off - (cut && k === 1 && y > 0 ? cut.depth(s, t, around, h) * smooth(h - y, 0, bevel) : 0);
    p[0] = (e.x * r + e.ox * d) * k; p[1] = y; p[2] = (e.z * r + e.oz * d) * k;
    // brush strokes run around the side, and in circles on top
    const onTop = row >= rows.length - rings.length - 1;
    uv[0] = s * Math.max(2, Math.round(around / 1.1)); uv[1] = onTop ? 0.4 + (k * r) / 0.9 : y / 0.9;
  });
  return g;
}

const RAINBOW = ["#FFB3C7", "#FFD9A8", "#FFF1A8", "#BFE8C6", "#B5DBFF", "#D6C4FF"].map((c) => new THREE.Color(c));

/** Paint the frosting colours into vertex colours. */
export function paintTier(g: THREE.BufferGeometry, doc: Pick<CakeDoc, "frost" | "flavor" | "filling">, h: number) {
  const pos = g.attributes.position, col = g.attributes.color;
  const a = new THREE.Color(doc.frost.color), b = new THREE.Color(doc.frost.color2);
  const sponge = new THREE.Color(flavorOf(doc.flavor).sponge), fill = new THREE.Color(fillingOf(doc.filling).color), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), t = Math.min(1, Math.max(0, y / h)), top = y > h - BEVEL * 0.6;
    const turn = (Math.atan2(z, x) + Math.PI) / (Math.PI * 2);
    switch (doc.frost.style) {
      case "ombre": c.copy(b).lerp(a, Math.pow(t, 0.9)); break;
      case "stripes": c.copy(top ? a : Math.floor(turn * 24) % 2 ? a : b); break;
      case "candy": { const s = turn * 14 + t * 1.6; c.copy(a); if (!top) c.lerp(b, smooth(Math.abs(((s % 1) + 1) % 1 - 0.5), 0.2, 0.3)); break; }
      case "bands": { const s = t * 5; c.copy(a); if (!top) c.lerp(b, [1, 0.62, 0.36, 0.15, 0][Math.min(4, Math.floor(s))]); break; }
      case "ruffles": { const f = (t * Math.max(3, Math.round(h / 0.095))) % 1; c.copy(b).lerp(a, 0.25 + 0.75 * t); if (!top) c.multiplyScalar(1 - 0.24 * f ** 3); break; }
      case "marble": {
        // thin veins along a wandering sheet, with a soft haze beside them
        const v = Math.abs(Math.sin((x * 1.5 + z * 0.9 + y * 2.1) * 2.6 + 1.3 * Math.sin(x * 3.1 + y * 4 + 0.6) + 1.1 * Math.sin(z * 3.7 - y * 3.3 + x)));
        c.copy(a).lerp(b, 0.62 * (1 - smooth(v, 0.03, 0.34)) + 0.24 * (1 - smooth(v, 0.2, 0.85))); break;
      }
      case "rainbow": {
        const s = Math.min(4.999, (1 - t) * 5), k = Math.floor(s);
        if (top) c.copy(RAINBOW[0]).lerp(a, 0.35); else c.copy(RAINBOW[k]).lerp(RAINBOW[k + 1], smooth(s - k, 0.25, 0.75));
        break;
      }
      case "naked": {
        if (top) { c.copy(a); break; }
        // sponge / filling / sponge / filling / sponge, unevenly scraped with cream
        const s = t * 5, band = Math.min(4, Math.floor(s)), near = Math.min(s - band, band + 1 - s);
        const patch = 0.13 * drift(turn, t * 0.6, 3);
        c.copy(band % 2 ? fill : sponge).lerp(a, (band % 2 ? 0.35 : 0.42) + patch).multiplyScalar(1 - 0.05 * (1 - smooth(near, 0, 0.12)));
        break;
      }
      default: c.copy(a);
    }
    if (!top) c.multiplyScalar(1 - 0.17 * (1 - t) ** 9);
    col.setXYZ(i, c.r, c.g, c.b);
  }
  return g;
}

let strokes: THREE.DataTexture | null = null;
/** Fine spatula marks as a small tiling normal map, so the cream looks spread without extra triangles. */
export function creamStrokes() {
  if (strokes) return strokes;
  const S = 128, rnd = seeded(41), height = new Float32Array(S * S);
  const lines = Array.from({ length: 34 }, () => ({ y: rnd() * S, w: 0.8 + rnd() * 2.6, a: (rnd() - 0.42) * 1.1, bend: (rnd() - 0.5) * 5, from: rnd() * 6.3 }));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x / S) * Math.PI * 2;
    let v = 0;
    for (const l of lines) {
      let d = Math.abs(y - l.y - l.bend * Math.sin(u + l.from));
      d = Math.min(d, S - d);
      if (d < l.w * 3) v += l.a * Math.exp(-((d / l.w) ** 2)) * (0.6 + 0.4 * Math.sin(u + l.from * 3));
    }
    height[y * S + x] = v;
  }
  const data = new Uint8Array(S * S * 4), at = (x: number, y: number) => height[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const nx = at(x - 1, y) - at(x + 1, y), ny = at(x, y - 1) - at(x, y + 1), l = Math.hypot(nx, ny, 1);
    data.set([(nx / l) * 127 + 128, (ny / l) * 127 + 128, (1 / l) * 127 + 128, 255], (y * S + x) * 4);
  }
  strokes = new THREE.DataTexture(data, S, S);
  strokes.wrapS = strokes.wrapT = THREE.RepeatWrapping;
  strokes.magFilter = THREE.LinearFilter;
  strokes.minFilter = THREE.LinearMipmapLinearFilter;
  strokes.generateMipmaps = true;
  strokes.anisotropy = 4;
  strokes.needsUpdate = true;
  return strokes;
}

/* ================================================================ drip */

/** Ganache: one glossy sheet over the top that rolls over the edge and runs down in rounded fingers. */
export function dripGeometry(shape: CakeShape, r: number, h: number, seed = 7) {
  // finger places and lengths are counted in 192nds of the outline, so sent cakes keep theirs
  const N = 192, fine = 2, C = N * fine, edge = rim(shape, C, 5), rnd = seeded(seed), bevel = tierBevel(shape, r);
  const maxL = Math.min(h * 0.8, 0.32), count = Math.round(N / 11), fingers: { c: number; a: number; w: number }[] = [];
  for (let k = 0; k < count; k++) fingers.push({ c: ((k + rnd() * 0.6) / count) * N, a: 0.03 + rnd() * (rnd() < 0.4 ? maxL : maxL * 0.45), w: 2.6 + rnd() * 2.8 });
  const len = new Float32Array(C), body = new Float32Array(C);
  for (let i = 0; i < C; i++) {
    let L = 0.03;
    for (const f of fingers) {
      const d = Math.abs(i / fine - f.c), x = Math.min(d, N - d) / f.w;
      const l = 0.03 + f.a * Math.exp(-(x ** 4) * 0.9) * (1 - 0.12 * Math.min(1, x * x));
      if (l > L) { L = l; body[i] = Math.exp(-(x * x) * 1.5); }
    }
    len[i] = Math.min(maxL, L);
  }
  const lip: [number, number, number][] = [[0, 0, h + 0.006], [0.5, 0, h + 0.006], [1, -bevel - 0.005, h + 0.006], [1, -bevel * 0.49, h + 0.004], [1, -0.004, h - 0.01], [1, 0.007, h - 0.03]];
  const M = 13;
  return loft(lip.length + M, C, (from, i, p, _, c) => {
    const row = lip.length + M - 1 - from; // bottom to top
    const e = edge[i % C], L = len[i % C], b = body[i % C];
    let k = 1, off = 0, y = 0, s = 1;
    if (row < lip.length) [k, off, y] = lip[row];
    else {
      const t = (row - lip.length + 1) / M, end = t === 1;
      const swell = Math.exp(-(((t - 0.84) / 0.13) ** 2)) * Math.min(1, L / 0.12) * 0.013 * b;
      off = end ? 0.001 : 0.006 + 0.008 * b * smooth(t, 0, 0.3) + swell;
      y = h - 0.03 - t * (L - 0.03) - (end ? 0.004 : 0);
      s = 0.97 - t * 0.12;
    }
    p[0] = (e.x * r) * k + e.ox * off; p[1] = y; p[2] = (e.z * r) * k + e.oz * off;
    c.fill(s);
  });
}

/* ================================================================ piped cream */

/** Cream out of a star nozzle: a ridged rope along `at(t)` with radius `size(t)`. */
function rope(at: (t: number) => THREE.Vector3, size: (t: number) => number, o: { seg: number; radial?: number; ridges?: number; deep?: number; twist?: number }) {
  const { seg, radial = 18, ridges = 6, deep = 0.18, twist = 0 } = o, pts = Array.from({ length: seg + 1 }, (_, i) => at(i / seg));
  const side = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3();
  const pos = new Float32Array((seg + 1) * (radial + 1) * 3), col = new Float32Array(pos.length), idx: number[] = [];
  for (let i = 0, k = 0; i <= seg; i++) {
    dir.subVectors(pts[Math.min(seg, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    if (!i && side.set(0, 1, 0).cross(dir).lengthSq() < 1e-4) side.set(1, 0, 0);
    side.addScaledVector(dir, -side.dot(dir)).normalize();
    up.crossVectors(dir, side);
    for (let j = 0; j <= radial; j++, k++) {
      const a = (j / radial) * Math.PI * 2, wavy = Math.cos((a + twist * (i / seg)) * ridges), w = size(i / seg) * (1 + deep * wavy);
      const x = Math.cos(a) * w, y = Math.sin(a) * w;
      pos.set([pts[i].x + side.x * x + up.x * y, pts[i].y + side.y * x + up.y * y, pts[i].z + side.z * x + up.z * y], k * 3);
      col.fill(0.93 + 0.07 * wavy, k * 3, k * 3 + 3);
      if (i < seg && j < radial) idx.push(k, k + 1, k + radial + 1, k + 1, k + radial + 2, k + radial + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A squeezed star or drop: wide at the base, twisted up to a point. */
function kiss(r: number, h: number, ridges: number, twist: number, deep = 0.17) {
  const g = new THREE.SphereGeometry(1, ridges ? ridges * 5 : 18, 9, 0, Math.PI * 2, 0, Math.PI * 0.62), p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = Math.acos(THREE.MathUtils.clamp(p.getY(i), -1, 1)) / (Math.PI * 0.62), a = Math.atan2(p.getZ(i), p.getX(i)), y = 1 - v;
    const body = Math.sin(Math.PI * Math.min(1, v ** 0.85 * 0.62)) * (v < 0.25 ? 0.75 + v : 1), wavy = ridges ? Math.cos(a * ridges + twist * ridges * y) : 0;
    const w = r * body * (1 + deep * wavy * smooth(v, 0, 0.25));
    p.setXYZ(i, Math.cos(a) * w, h * y ** 0.92, Math.sin(a) * w);
    col.fill((0.9 + 0.1 * y) * (1 + 0.06 * wavy), i * 3, i * 3 + 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Lying along +X, rising in +Y, with the fan of ridges a shell nozzle leaves. */
function shell(len: number, r: number) {
  const g = new THREE.SphereGeometry(1, 26, 10, -Math.PI / 2, Math.PI).rotateZ(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), taper = 1 - (x + 1) * 0.38, wavy = Math.cos(Math.atan2(z, Math.max(0, y) + 1e-4) * 9), ridge = 1 + 0.09 * wavy * (1 - Math.abs(x));
    p.setXYZ(i, x * len, Math.max(0, y) * r * 1.15 * taper * ridge + y * 0.002, z * r * taper * ridge);
    col.fill(0.92 + 0.07 * wavy, i * 3, i * 3 + 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function rosette(r: number) {
  const turns = 2.6;
  return rope((t) => { const a = t * Math.PI * 2 * turns, w = r * (0.86 * (1 - t) ** 0.85 + 0.03); return v3(Math.cos(a) * w, r * (0.24 + 0.56 * t), Math.sin(a) * w); },
    (t) => r * (0.3 - 0.1 * t) * (t > 0.93 ? Math.max(0.05, (1 - t) / 0.07) : 1), { seg: 44, radial: 11, ridges: 5, deep: 0.2, twist: 5 });
}

/** Soft-serve: rings of cream stacked into a tall peak. */
function softServe(r: number, h: number) {
  return merge([ball(r * 0.6, 0, r * 0.2, 0, 10), rope((t) => { const a = t * Math.PI * 2 * 3.4, w = r * 0.72 * (1 - t) ** 0.8; return v3(Math.cos(a) * w, h * (0.13 + 0.87 * t ** 0.9), Math.sin(a) * w); },
    (t) => r * (0.42 - 0.3 * t) * (t > 0.95 ? Math.max(0.04, (1 - t) / 0.05) : 1), { seg: 48, radial: 10, ridges: 5, deep: 0.17, twist: 7 })]);
}

/** A leaf nozzle pulls a pointed leaf with a groove down the middle. */
function creamLeaf(len: number) {
  const g = petal({ w: len * 0.44, len: len * 1.75, cup: -0.35, curl: 0.35, widest: 0.38, base: 0.55, tip: "point", segU: 8, segV: 9, shadeBase: 0.86 }), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = g.attributes.uv.getX(i) * 2 - 1; p.setZ(i, p.getZ(i) + len * 0.14 * Math.min(1, Math.abs(u) * 2.4) * (1 - Math.abs(u) ** 4) + 0.004); }
  g.computeVertexNormals();
  return solid(g.rotateX(Math.PI / 2).rotateY(Math.PI / 2).scale(1, -1, 1), true).translate(0, 0.008, 0);
}
/** Frosting is drawn one-sided: give a thin sheet its back. */
function solid(g: THREE.BufferGeometry, flip = false) {
  const back = g.clone(), turn = (x: THREE.BufferGeometry) => { const a = x.index!; for (let i = 0; i < a.count; i += 3) { const t = a.getX(i); a.setX(i, a.getX(i + 2)); a.setX(i + 2, t); } x.computeVertexNormals(); };
  back.setIndex(back.index!.clone());
  if (flip) { g.setIndex(g.index!.clone()); turn(g); } else turn(back);
  back.computeVertexNormals();
  return merge([g, back]);
}

/** One wave of a standing frill, exactly as wide as the border spacing so the waves join up. */
function frill(width: number, height: number) {
  const U = 12, V = 5, pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const s = i / U, t = j / V, w = Math.sin(s * Math.PI * 2);
    pos.push((s - 0.5) * width + 0.012 * t * Math.sin(s * Math.PI * 4), t * height * (1 + 0.1 * Math.cos(s * Math.PI * 4)), 0.004 + t * 0.018 + w * 0.02 * t ** 0.8);
    const k = 0.78 + 0.22 * t + 0.07 * w * t; col.push(k, k, k);
    if (i < U && j < V) { const a = j * (U + 1) + i; idx.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return solid(g);
}

/** Five round petals and a dot, the way a drop-flower nozzle leaves them. */
export function dropFlower(r: number) {
  const petals = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2, g = ball(1, 0, 0, 0, 8); g.scale(r * 0.52, r * 0.24, r * 0.44).rotateZ(0.22).translate(r * 0.55, r * 0.2, 0).rotateY(a); return shade(g, (x, _, z) => 0.82 + 0.18 * Math.min(1, Math.hypot(x, z) / r)); });
  return merge(petals);
}

function grass() {
  const rnd = seeded(23);
  return merge(Array.from({ length: 16 }, (_, i) => { const a = i * GOLDEN, d = 0.006 + 0.034 * Math.sqrt(i / 16), lean = 0.012 + rnd() * 0.03, h = 0.06 + rnd() * 0.04;
    return shade(rope((t) => v3(Math.cos(a) * (d + lean * t * t), h * t, Math.sin(a) * (d + lean * t * t)), (t) => 0.0075 * (1 - t * 0.75), { seg: 4, radial: 5, ridges: 0, deep: 0 }), (_, y) => 0.72 + 0.28 * Math.min(1, y / 0.08)); }));
}

function creamHeart() {
  // two shells meeting at the point
  return merge([-1, 1].map((s) => shell(0.05, 0.038).translate(0.018, 0, 0).rotateY(s * 0.52).translate(0, 0, s * 0.021)));
}
function cloud() {
  return merge([[-0.026, 0.026, 0.004, 0.03], [0.008, 0.036, 0, 0.038], [0.034, 0.022, -0.004, 0.026], [0.006, 0.022, 0.024, 0.026]].map(([x, y, z, r]) => shade(ball(r, x, y, z, 11), (_, py) => 0.86 + 0.14 * Math.min(1, py / 0.06))));
}

const made = new Map<string, THREE.BufferGeometry>();
export function dollop(kind: TipKind | BorderKind) {
  let g = made.get(kind);
  if (!g) made.set(kind, (g = build(kind)));
  return g;
}
function build(kind: TipKind | BorderKind): THREE.BufferGeometry {
  switch (kind) {
    case "round": return merge([ball(0.04, 0, 0.016, 0, 16)]);
    case "bead": return merge([ball(0.04, 0, 0.022, 0, 14)]);
    case "pearl": return merge([ball(0.037, 0, 0.026, 0, 14), ball(0.017, 0.036, 0.013, 0.012, 7)]);
    case "star": return kiss(0.069, 0.104, 8, 0.7);
    case "rosette": return rosette(0.085);
    case "swirl": return softServe(0.075, 0.17);
    case "shell": return shell(0.07, 0.05).translate(0.024, 0, 0);
    case "heart": return creamHeart();
    case "leaf": return creamLeaf(0.075);
    case "flower": return merge([dropFlower(0.058), shade(ball(0.014, 0, 0.022, 0, 10), 0.9)]);
    case "grass": return grass();
    case "cloud": return cloud();
    case "rope": return rope((t) => v3(-0.05 + 0.1 * t, 0.02 + 0.026 * Math.sin(t * Math.PI), 0.024 - 0.048 * t), (t) => 0.021 * Math.sin(Math.PI * (0.16 + 0.68 * t)), { seg: 9, radial: 13, ridges: 5, deep: 0.13, twist: 1.2 });
    case "ruffle": return frill(0.0875, 0.075);
    default: return merge([ball(0.03)]);
  }
}

/** Recommended spacing when piping a line with a tip. */
export const TIP_SPACING: Record<TipKind, number> = { round: 0.022, bead: 0.07, star: 0.09, rosette: 0.15, shell: 0.085, leaf: 0.1, swirl: 0.13, flower: 0.1, grass: 0.06, heart: 0.09, cloud: 0.09 };

