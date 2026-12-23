// Procedural cake parts. No model files: tiers are extruded outlines, decorations are merged primitives,
// text/photos are canvas textures (so Thai text shapes correctly with the page's own fonts).
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  CAKE_FONTS, clampTop, flavorOf, fillingOf, outline, outlineCache, radiusAt,
  type BoardStyle, type CakeDoc, type CakeShape, type CookieShape, type FontId, type SprinkleKind,
} from "@/lib/cake";
import type { Finish } from "../three/look";
import { heartPoints, merge, petal, shade, starPoints } from "../three/shapes";
import { dropFlower } from "./cream";
import { plate } from "./toppers";

const Y = new THREE.Vector3(0, 1, 0);

/** Smooth shading across gentle angles, crisp across real edges (for extrusions). */
const creased = (g: THREE.BufferGeometry, angle = 0.6) => toCreasedNormals(g, angle);

function sphere(r: number, x = 0, y = 0, z = 0, seg = 16) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.7)));
  g.translate(x, y, z);
  return g;
}

/* ================================================================ boards */

const denseOutlines = new Map<CakeShape, [number, number][]>();
function dense(shape: CakeShape) {
  let pts = denseOutlines.get(shape);
  if (!pts) denseOutlines.set(shape, (pts = outline(shape, 480)));
  return pts;
}
/** The cake's own outline, `grow` wider all round, as a flat slab with its top at y = `top`. */
function slab(shape: CakeShape, grow: (i: number, n: number) => number, depth: number, top: number, bevel = 0.012, holes: THREE.Path[] = []) {
  const pts = dense(shape), n = pts.length, s = new THREE.Shape(pts.map(([x, z], i) => new THREE.Vector2(x * grow(i, n), -z * grow(i, n))));
  s.holes = holes;
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 8 });
  return creased(g.rotateX(-Math.PI / 2).translate(0, top - depth - bevel, 0), 0.5);
}

/** How far the stand's foot reaches below the cake. */
export const STAND_FOOT = 0.62;
const BOARD_TOP = 0.002;

export interface BoardPart { geo: THREE.BufferGeometry; finish: Finish; /** default: the colour the sender picked */ color?: string }
/** What the cake stands on. `foot` = draw the stand's pedestal too (not inside the gift box). */
export function boardParts(shape: CakeShape, r: number, style: BoardStyle = "scallop", foot = false): BoardPart[] {
  const wide = r * Math.max(...outlineCache(shape).map(([x, z]) => Math.hypot(x, z)));
  switch (style) {
    case "plate":
    case "stand": {
      const R = wide + 0.24;
      const plate = new THREE.LatheGeometry([[0, -0.012], [R - 0.1, -0.012], [R - 0.05, -0.006], [R - 0.012, 0.018], [R, 0.022], [R + 0.004, 0.012], [R - 0.03, -0.02], [R - 0.1, -0.045], [0, -0.05]].reverse().map(([x, y]) => new THREE.Vector2(Math.max(0.0005, x), y)), 96);
      if (style === "plate") return [{ geo: plate, finish: "gloss" }, { geo: new THREE.TorusGeometry(R + 0.001, 0.005, 6, 120).rotateX(Math.PI / 2).translate(0, 0.019, 0), finish: "metal", color: "#E9C46A" }];
      const skirt = new THREE.CylinderGeometry(R + 0.004, R + 0.012, 0.1, 288, 3, true).translate(0, -0.036, 0), p = skirt.attributes.position;
      // the skirt hangs in scallops with a small ripple
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i)), t = (0.014 - p.getY(i)) / 0.1, drop = 0.62 + 0.38 * Math.abs(Math.cos(a * 12)) ** 0.6, k = 1 + (0.008 * Math.cos(a * 72) * t) / R;
        p.setXYZ(i, p.getX(i) * k, 0.016 - t * 0.1 * drop, p.getZ(i) * k);
      }
      skirt.computeVertexNormals();
      const parts: BoardPart[] = [{ geo: plate, finish: "gloss" }, { geo: skirt, finish: "ceramic" }];
      if (foot) {
        const F = -STAND_FOOT, base = Math.min(0.72, wide * 0.68);
        const leg = new THREE.LatheGeometry([[0.0005, F], [base, F], [base, F + 0.018], [base * 0.92, F + 0.035], [base * 0.5, F + 0.075], [0.13, F + 0.16], [0.095, F + 0.24], [0.145, F + 0.29], [0.095, F + 0.34], [0.11, F + 0.42], [0.24, F + 0.53], [0.36, -0.04]].map(([x, y]) => new THREE.Vector2(x, y)), 64);
        parts.push({ geo: leg, finish: "gloss" });
      }
      return parts;
    }
    case "wood": {
      const R = wide + 0.2, g = new THREE.CylinderGeometry(R, R * 0.985, 0.055, 96, 1).translate(0, -0.027, 0).toNonIndexed(), top = new THREE.RingGeometry(0.0005, R, 96, 34).rotateX(-Math.PI / 2).translate(0, BOARD_TOP, 0), p = top.attributes.position, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) + 0.13, z = p.getZ(i) - 0.07, a = Math.atan2(z, x), q = Math.hypot(x, z) + 0.012 * Math.sin(a * 3) + 0.007 * Math.sin(a * 7 + 2);
        c.fill(0.9 + 0.1 * Math.sin(q * 74), i * 3, i * 3 + 3);
      }
      top.setAttribute("color", new THREE.BufferAttribute(c, 3));
      return [{ geo: merge([top]), finish: "cookie" }, { geo: creased(g, 0.5), finish: "cookie", color: "#7A5236" }];
    }
    case "doily": {
      const pts = dense(shape), holes: THREE.Path[] = [], n = 48;
      for (let i = 0; i < n; i++) for (const [out, size] of [[0.27, 0.0165], [0.215, 0.0095]] as const) {
        const [x, z] = pts[Math.round(((i + (size > 0.01 ? 0 : 0.5)) / n) * 480) % 480], k = r + out;
        holes.push(new THREE.Path().absellipse(x * k, -z * k, size, size, 0, Math.PI * 2) as THREE.Path);
      }
      return [{ geo: slab(shape, (i, m) => r + 0.295 + 0.022 * Math.abs(Math.cos((i / m) * Math.PI * n)), 0.004, -0.012, 0, holes), finish: "paper", color: "#FFFFFF" }, { geo: slab(shape, () => r + 0.17, 0.026, 0, 0.008), finish: "gloss" }];
    }
    default: return [{ geo: slab(shape, (i, n) => (r + 0.22) * (1 + 0.025 * Math.cos((i / n) * Math.PI * 2 * 24)), 0.04, BOARD_TOP), finish: "gloss" }];
  }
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
    case "stars": g = plate(starPoints(0.024), 0.006, 0.003).rotateX(-Math.PI / 2).translate(0, 0.006, 0); break;
    case "gold": {
      // a torn, crumpled flake
      g = new THREE.CircleGeometry(0.021, 7);
      const p = g.attributes.position;
      for (let i = 1; i < p.count; i++) { const k = 0.6 + 0.55 * Math.abs(Math.sin(i * 2.3)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, 0.006 * Math.sin(i * 1.9)); }
      g = g.rotateX(-Math.PI / 2).translate(0, 0.006, 0).toNonIndexed();
      g.computeVertexNormals();
      break;
    }
    case "petals": g = petal({ w: 0.021, len: 0.042, cup: 0.5, curl: 0.5, tip: "notch", segU: 5, segV: 5, shadeBase: 0.82 }).rotateX(Math.PI / 2 - 0.12).translate(0, 0.004, -0.02); break;
    case "flowers": g = merge([dropFlower(0.0235), shade(sphere(0.0058, 0, 0.0085, 0, 8), [1, 0.82, 0.42])]); break;
    case "chips": g = new THREE.SphereGeometry(0.0145, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 - 0.35 * (p.getY(i) / 0.0167) ** 2; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } g.computeVertexNormals(); } break;
    case "snow": g = merge([0, 1, 2].flatMap((i) => [new THREE.BoxGeometry(0.043, 0.0032, 0.0042), ...[-1, 1].flatMap((s) => [-1, 1].map((t) => new THREE.BoxGeometry(0.011, 0.0032, 0.0034).translate(0.0055, 0, 0).rotateY(t * 0.9).translate(s * 0.0125, 0, 0).scale(s, 1, 1)))].map((b) => b.rotateY((i * Math.PI) / 3).translate(0, 0.004, 0)))); break;
    case "sugar": g = new THREE.OctahedronGeometry(0.0095).rotateZ(0.5).translate(0, 0.006, 0); break;
    default: g = plate(heartPoints(0.022), 0.006, 0.003).rotateX(-Math.PI / 2).translate(0, 0.006, 0);
  }
  sprinkleCache.set(kind, g);
  return g;
}

export const SPRINKLE_FINISH: Partial<Record<SprinkleKind, Finish>> = { gold: "metal", petals: "petal", flowers: "frosting", chips: "glaze", snow: "pearl", sugar: "pearl", pearls: "pearl" };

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

let _taper: THREE.BufferGeometry | null = null;
/** Slim and tapering, one unit tall. */
export function taperCandle() {
  return (_taper ??= new THREE.CylinderGeometry(0.0095, 0.0155, 1, 24, 1).translate(0, 0.5, 0));
}
const charms = new Map<string, THREE.BufferGeometry>();
export const CHARM_H = 0.092;
/** The wax heart or star on top of a candle, standing on y=0. */
export function candleCharm(kind: "heart" | "star") {
  let g = charms.get(kind);
  if (!g) charms.set(kind, (g = kind === "heart" ? plate(heartPoints(0.043, 44), 0.018, 0.011, 1.1, 4).translate(0, 0.05, 0) : plate(starPoints(0.049, 5, 0.52), 0.016, 0.01, 1.1, 4).translate(0, 0.046, 0)));
  return g;
}
let _spark: THREE.CanvasTexture | null = null;
/** The burst of a sparkler. */
export function sparkTexture() {
  if (_spark) return _spark;
  const c = document.createElement("canvas"), ctx = c.getContext("2d")!;
  c.width = c.height = 256;
  ctx.translate(128, 128);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 110);
  glow.addColorStop(0, "rgba(255,246,214,1)"); glow.addColorStop(0.12, "rgba(255,214,130,0.75)"); glow.addColorStop(0.45, "rgba(255,170,80,0.16)"); glow.addColorStop(1, "rgba(255,150,60,0)");
  ctx.fillStyle = glow; ctx.fillRect(-128, -128, 256, 256);
  ctx.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996, far = 52 + ((i * 37) % 68), near = 14 + ((i * 13) % 22), x = Math.cos(a), y = Math.sin(a);
    ctx.strokeStyle = i % 3 ? "rgba(255,226,150,0.95)" : "rgba(255,255,240,1)"; ctx.lineWidth = i % 4 ? 1.6 : 2.6;
    ctx.beginPath(); ctx.moveTo(x * near, y * near); ctx.lineTo(x * far, y * far); ctx.stroke();
    ctx.fillStyle = "#FFF6D8"; ctx.beginPath(); ctx.arc(x * far, y * far, i % 3 ? 2 : 3.4, 0, 7); ctx.fill();
  }
  _spark = new THREE.CanvasTexture(c);
  _spark.colorSpace = THREE.SRGBColorSpace;
  return _spark;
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
  if (!_flame) _flame = new THREE.LatheGeometry([[0.001, 0], [0.016, 0.014], [0.019, 0.03], [0.012, 0.055], [0.001, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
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

/** Outlines of the standing cookie, one unit wide (x right, y up). */
const COOKIE: Record<CookieShape, () => [number, number][]> = {
  plaque: () => round4(0.485, 0.2, 0.135), arch: () => [...Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI; return [Math.cos(a) * 0.46, 0.02 + Math.sin(a) * 0.33] as [number, number]; }), [-0.46, -0.24], [0.46, -0.24]],
  heart: () => heartPoints(0.5, 64).map(([x, y]) => [x, y - 0.02]), star: () => starPoints(0.5, 5, 0.57).map(([x, y]) => [x, y - 0.03]),
  round: () => polar(() => 0.44), flower: () => polar((a) => 0.39 + 0.075 * Math.abs(Math.cos(a * 4)) ** 0.6, 160),
  cloud: () => polar((a) => 0.43 + 0.045 * Math.abs(Math.sin(a * 3.5 + 0.6)) ** 0.7).map(([x, y]) => [x * 1.05, Math.max(-0.19, y * 0.52)]),
  bear: () => polar((a) => { const ear = Math.exp(-(((a - 0.93) / 0.25) ** 4)) + Math.exp(-(((a - Math.PI + 0.93) / 0.25) ** 4)); return 0.38 + 0.12 * ear; }).map(([x, y]) => [x * 1.05, y * 0.95 - 0.03]),
};
const polar = (r: (a: number) => number, n = 96) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * r(a), Math.sin(a) * r(a)] as [number, number]; });
const round4 = (w: number, h: number, r: number) => [[w - r, h - r, 0], [r - w, h - r, 1], [r - w, r - h, 2], [w - r, r - h, 3]].flatMap(([x, y, q]) => Array.from({ length: 9 }, (_, i) => { const a = (q + i / 8) * (Math.PI / 2); return [x + Math.cos(a) * r, y + Math.sin(a) * r] as [number, number]; }));

const cookies = new Map<CookieShape, { base: THREE.BufferGeometry; icing: THREE.BufferGeometry; bottom: number; top: number }>();
/** Baked base and icing of the standing cookie, one unit wide and centred. */
export function cookieGeometry(shape: CookieShape) {
  let made = cookies.get(shape);
  if (!made) {
    const pts = COOKIE[shape](), ys = pts.map((p) => p[1]);
    const base = plate(pts.map(([x, y]) => [x * 0.985, y * 0.985]), 0.032, 0.012, 0.7);
    made = { base, icing: plate(pts.map(([x, y]) => [x * 0.87, y * (shape === "plaque" || shape === "cloud" ? 0.8 : 0.87)]), 0.012, 0.008, 0.9).translate(0, 0, 0.032), bottom: Math.min(...ys), top: Math.max(...ys) };
    cookies.set(shape, made);
  }
  return made;
}

/** The words on the cookie, on a transparent 512×256 canvas one unit wide. */
export function cookieText(text: string, shape: CookieShape) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!, { fam, weight } = cssFont("mali"), room = shape === "plaque" || shape === "cloud" || shape === "arch" ? 372 : shape === "star" ? 250 : 300;
  let size = shape === "plaque" || shape === "cloud" || shape === "arch" ? 88 : 132;
  ctx.font = `${weight} ${size}px ${fam}`;
  while (ctx.measureText(text).width > room && size > 26) ctx.font = `${weight} ${(size -= 4)}px ${fam}`;
  ctx.fillStyle = "#3B2F4A";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 130);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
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
