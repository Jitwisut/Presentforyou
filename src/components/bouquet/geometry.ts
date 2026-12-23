// Stems and wrapping for the bouquet. Flowers, decorations and bows live in their own files.
import * as THREE from "three";
import { FLOWER_BY_KIND, type PaperPattern, type Stem } from "@/lib/bouquet";
import { LAYOUT, type BouquetLayout } from "./layout";
import { lerp, merge, petal, place, seeded, shade, stalk } from "../three/shapes";

export { flowerParts } from "./flowers";
export { merge } from "../three/shapes";
export { bowGeometry } from "./ribbon";

const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);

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

type RGB = [number, number, number];
const linear = (hex: string): RGB => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const STEM = linear("#7DB98A"), TWIG = linear("#76AE83"), STICK = linear("#EBD9BD");
const paint = (g: THREE.BufferGeometry, k: number, color: RGB) => shade(g, [color[0] * k, color[1] * k, color[2] * k]);
/** The leaf spray carries its own shading: tint it with the stem's green. */
function tint(g: THREE.BufferGeometry, color: RGB) {
  const c = g.attributes.color;
  for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * color[0], c.getY(i) * color[1], c.getZ(i) * color[2]);
  return g;
}

function wrappedStem(stem: Stem, head: THREE.Vector3, kind: "bloom" | "green" | "pick", tieY: number) {
  const tie = new THREE.Vector3(0, tieY, 0);
  const tube = new THREE.TubeGeometry(new THREE.LineCurve3(head, tie), 2, kind === "pick" ? 0.0075 : 0.014, 6, false);
  if (kind !== "bloom") return paint(tube, kind === "pick" ? 0.9 : 0.76, kind === "pick" ? STICK : TWIG);
  const base = head.clone().lerp(tie, Math.min(0.38, 0.155 / head.distanceTo(tie)));
  const leaves = (spray ??= leafSpray()).clone();
  const scale = Math.min(stem.scale, 1.15);
  leaves.scale(scale, scale, scale).rotateY(stem.theta).translate(base.x, base.y, base.z);
  return merge([paint(tube, 0.72, STEM), tint(leaves, STEM)]);
}

function exposedStem(stem: Stem, head: THREE.Vector3, kind: "bloom" | "green" | "pick", tieY: number, bottomY: number) {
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
  const tube = new THREE.TubeGeometry(curve, 18, kind === "bloom" ? 0.017 : kind === "green" ? 0.012 : 0.0075, 7, false);
  if (kind !== "bloom") return paint(tube, 1, kind === "pick" ? STICK : TWIG);

  const leaf = petal({ w: 0.052, len: 0.25, cup: 0.28, curl: 0.48, widest: 0.45, tip: "point", segU: 5, segV: 8, shadeBase: 0.65 });
  const leafBase = curve.getPointAt(0.52 + t * 0.19);
  place(leaf, 0.98, (x < 0 ? -1 : 1) * (0.9 + t * 0.48));
  leaf.translate(leafBase.x, leafBase.y, leafBase.z);
  const crown = (spray ??= leafSpray()).clone();
  const basePoint = curve.getPointAt(0.91);
  crown.scale(0.82, 0.82, 0.82).rotateY(angle).translate(basePoint.x, basePoint.y, basePoint.z);
  return merge([paint(tube, 1, STEM), tint(leaf, STEM), tint(crown, STEM)]);
}

export interface PlacedStem { stem: Stem; pos: THREE.Vector3 }
// Stem objects are replaced when edited, so moving one flower rebuilds one stem.
const stemCache = new WeakMap<Stem, { layout: BouquetLayout; pos: THREE.Vector3; geo: THREE.BufferGeometry }>();

/** Every stem and its leaves as one mesh. */
export function stemsGeometry(placed: PlacedStem[], layout: BouquetLayout) {
  if (!placed.length) return null;
  return merge(placed.map(({ stem, pos }) => {
    const hit = stemCache.get(stem);
    if (hit && hit.layout === layout && hit.pos.equals(pos)) return hit.geo;
    const def = FLOWER_BY_KIND[stem.kind], kind = def.group === "pick" ? "pick" : def.green ? "green" : "bloom";
    const geo = layout.plane === "front" ? exposedStem(stem, pos, kind, layout.tieY, layout.bottomY) : wrappedStem(stem, pos, kind, layout.tieY);
    stemCache.set(stem, { layout, pos, geo });
    return geo;
  }));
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
    const sheet = new THREE.PlaneGeometry(1, 1, 14, pts.length - start - 1);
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
      colors.fill(0.84 + 0.16 * u, j * 3, j * 3 + 3);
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
  shade(bed, (x, y, z) => lerp(0.66, 1, Math.min(1, Math.hypot(x, z) / R)));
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
  return shade(paper, (_x, y, z) => 0.88 + 0.12 * smooth(LAYOUT[style].tieY, 0.45, y + z * 0.35));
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
  return shade(geometry, (x, y) => 0.88 + 0.12 * smooth(-0.3, 1.3, y - 0.1 * x));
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
    return shade(sheet, (x, y) => 0.86 + 0.14 * smooth(-0.6, 0.6, y + side * x * 0.4));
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

/* ================================================================ textures */

const luminance = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
const mix = (hex: string, to: string, k: number) => "#" + new THREE.Color(hex).lerp(new THREE.Color(to), k).getHexString(THREE.SRGBColorSpace);

const paperCache = new Map<string, THREE.CanvasTexture>();
/** Printed paper with a faint fibre grain so it reads as paper. */
export function paperTexture(color: string, pattern: PaperPattern) {
  const key = color + pattern;
  const hit = paperCache.get(key);
  if (hit) return hit;
  const S = 512, k = S / 128;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = color;
  if (pattern === "ombre") {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0.1, mix(color, "#FFFFFF", 0.72));
    g.addColorStop(0.75, color);
    g.addColorStop(1, mix(color, "#B5476F", 0.3));
    ctx.fillStyle = g;
  }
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
  PRINT[pattern]?.(ctx, k, luminance(color) > 0.93 ? mix(color, "#E8809F", 0.42) : "rgba(255,255,255,0.78)", rnd);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  if (pattern === "ombre") tex.repeat.set(1, 1);
  else tex.repeat.set(6, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  paperCache.set(key, tex);
  return tex;
}

/** Repeats a small motif on a brick grid. */
function scatter(ctx: CanvasRenderingContext2D, k: number, step: number, draw: (i: number) => void) {
  for (let y = 0, i = 0; y < 128 / step; y++)
    for (let x = 0; x < 128 / step; x++, i++) {
      ctx.save();
      ctx.translate((x * step + (y % 2 ? step * 0.75 : step * 0.25)) * k, (y * step + step / 2) * k);
      ctx.scale(k, k);
      draw(i);
      ctx.restore();
    }
}

type Print = (ctx: CanvasRenderingContext2D, k: number, ink: string, rnd: () => number) => void;
const PRINT: Partial<Record<PaperPattern, Print>> = {
  dots: (ctx, k) => {
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    scatter(ctx, k, 32, () => { ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill(); });
  },
  stripes: (ctx, k) => {
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 9 * k;
    for (let x = -128; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x * k, 0);
      ctx.lineTo((x + 128) * k, 128 * k);
      ctx.stroke();
    }
  },
  hearts: (ctx, k, ink) => {
    ctx.fillStyle = ink;
    scatter(ctx, k, 32, (i) => {
      ctx.rotate(i % 2 ? 0.2 : -0.2);
      ctx.beginPath();
      ctx.moveTo(0, 7);
      ctx.bezierCurveTo(-11, -1, -6, -9, 0, -3);
      ctx.bezierCurveTo(6, -9, 11, -1, 0, 7);
      ctx.fill();
    });
  },
  stars: (ctx, k, ink) => {
    ctx.fillStyle = ink;
    scatter(ctx, k, 32, (i) => {
      const r = i % 3 ? 7 : 4;
      ctx.beginPath();
      for (let p = 0; p < 10; p++) { const a = (p / 10) * Math.PI * 2, q = p % 2 ? r * 0.44 : r; ctx.lineTo(Math.sin(a) * q, -Math.cos(a) * q); }
      ctx.fill();
    });
  },
  gingham: (ctx, k, ink) => {
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 128; i += 32) { ctx.fillRect(i * k, 0, 16 * k, 128 * k); ctx.fillRect(0, i * k, 128 * k, 16 * k); }
    ctx.globalAlpha = 1;
  },
  flowers: (ctx, k, ink) => scatter(ctx, k, 32, (i) => {
    ctx.rotate(i);
    ctx.fillStyle = ink;
    for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 3.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = "#FFCB5C";
    ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, Math.PI * 2); ctx.fill();
  }),
  letter: (ctx, k, ink, rnd) => {
    // handwriting-like lines; no real words, so nothing to misread
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.3 * k;
    for (let y = 8; y < 128; y += 16) {
      for (let x = 4; x < 120;) {
        const word = 10 + rnd() * 18;
        ctx.beginPath();
        for (let q = 0; q < word && x + q < 124; q += 0.6) ctx.lineTo((x + q) * k, (y + Math.sin(q * 1.6) * 2.2 + Math.sin(q * 0.55 + y) * 1.8) * k);
        ctx.stroke();
        x += word + 5;
      }
    }
  },
  gold: (ctx, k, _ink, rnd) => {
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = ["#E8B64A", "#F6D98A", "#C98F2B"][i % 3];
      ctx.save();
      ctx.translate(rnd() * 128 * k, rnd() * 128 * k);
      ctx.rotate(rnd() * 6);
      const r = (0.8 + rnd() * rnd() * 4) * k;
      ctx.beginPath();
      for (let p = 0; p < 6; p++) ctx.lineTo(Math.cos(p * 1.05) * r * (0.6 + rnd() * 0.6), Math.sin(p * 1.05) * r * (0.6 + rnd() * 0.6));
      ctx.fill();
      ctx.restore();
    }
  },
};
