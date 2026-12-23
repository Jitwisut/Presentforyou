// Everything a strip gained after its first version: more photo shapes, paper edges, patterns, films, frames, corner
// pieces and light. Kept away from stripRender.ts, whose drawing must never change: old strips are redrawn on every open.
import { doodleImage, drawDoodle, type DoodleId } from "./doodles";
import type { EdgeId, FilterId, FrameId, LightId, PatternId, ShapeId, TrimId } from "./strip";

type Ctx = CanvasRenderingContext2D;
type Point = [number, number];
const TAU = Math.PI * 2;
const random = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/* ------------------------------------------------------------------ photo shapes */

/** How far a ray from the middle travels before it leaves a circle (0 when it misses). */
const leave = (dx: number, dy: number, x: number, y: number, r: number) => {
  const along = dx * x + dy * y, d = along * along - (x * x + y * y - r * r);
  return d < 0 ? 0 : along + Math.sqrt(d);
};
const leavePolygon = (dx: number, dy: number, points: Point[]) => {
  let far = 0;
  points.forEach(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length], ex = bx - ax, ey = by - ay, det = ex * dy - ey * dx;
    if (Math.abs(det) < 1e-9) return;
    const t = (ex * ay - ey * ax) / det, u = (dx * ay - dy * ax) / det;
    if (u >= 0 && u <= 1) far = Math.max(far, t);
  });
  return far;
};
const radial = (far: (dx: number, dy: number, turn: number) => number, n = 120): Point[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU, dx = Math.sin(a), dy = -Math.cos(a), r = far(dx, dy, a);
    return [dx * r, dy * r];
  });
const EARS: Point[][] = [[[-0.98, -0.95], [-0.2, -0.62], [-0.9, 0.1]], [[0.98, -0.95], [0.2, -0.62], [0.9, 0.1]]];
const made: Partial<Record<ShapeId, () => Point[]>> = {
  star: () => radial((_x, _y, a) => 1 - 0.4 * Math.pow(Math.abs(Math.sin(a * 2.5)), 0.85), 160),
  flower: () => radial((_x, _y, a) => 0.66 + 0.34 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.7), 160),
  badge: () => radial((_x, _y, a) => 0.93 + 0.07 * Math.abs(Math.cos(a * 9)), 216),
  squircle: () => radial((x, y) => 1 / Math.pow(x ** 4 + y ** 4, 0.25)),
  hex: () => radial((x, y) => leavePolygon(x, y, Array.from({ length: 6 }, (_, i) => [Math.sin((i * TAU) / 6), -Math.cos((i * TAU) / 6)])), 180),
  cloud: () => radial((x, y) => Math.max(leave(x, y, -0.62, 0.12, 0.42), leave(x, y, -0.2, -0.24, 0.5), leave(x, y, 0.36, -0.12, 0.46), leave(x, y, 0.74, 0.2, 0.34), leave(x, y, -0.3, 0.3, 0.36), leave(x, y, 0.26, 0.32, 0.36), leave(x, y, -0.02, 0.4, 0.3)), 160),
  cat: () => radial((x, y) => Math.max(1 / Math.hypot(x / 0.98, y / 0.8), ...EARS.map((ear) => leavePolygon(x, y, ear))), 200),
};
const units = new Map<ShapeId, Point[]>();
/** A shape's outline stretched to w × h. Old shapes are listed too, so frames can follow them. */
export function outline(shape: ShapeId, w: number, h: number): Point[] {
  if (shape === "slantL") return [[0, 0], [w, 0], [w - 97, h], [0, h]];
  if (shape === "slantR") return [[97, 0], [w, 0], [w, h], [0, h]];
  if (shape === "rect") return [[0, 0], [w, 0], [w, h], [0, h]];
  if (shape === "arch") return [...Array.from({ length: 41 }, (_, i): Point => [w / 2 - Math.cos((i / 40) * Math.PI) * (w / 2), w / 2 - Math.sin((i / 40) * Math.PI) * (w / 2)]), [w, h], [0, h]];
  if (shape === "oval") return radial(() => 1).map(([x, y]) => [((x + 1) * w) / 2, ((y + 1) * h) / 2]);
  if (shape === "round") {
    const r = Math.min(w, h) * 0.12;
    return ([[w - r, r, -1], [w - r, h - r, 0], [r, h - r, 1], [r, r, 2]] as const).flatMap(([x, y, q]) =>
      Array.from({ length: 7 }, (_, i): Point => [x + Math.cos(((q + i / 6) * Math.PI) / 2) * r, y + Math.sin(((q + i / 6) * Math.PI) / 2) * r]));
  }
  if (shape === "heart") {
    const curve = (a: Point, b: Point, c: Point, d: Point) => Array.from({ length: 40 }, (_, i): Point => {
      const t = i / 40, u = 1 - t, at = (k: 0 | 1) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
      return [at(0) * w, at(1) * h];
    });
    return [...curve([0.5, 1], [-0.15, 0.62], [0.02, -0.05], [0.5, 0.22]), ...curve([0.5, 0.22], [0.98, -0.05], [1.15, 0.62], [0.5, 1])];
  }
  let unit = units.get(shape);
  if (!unit) {
    const raw = made[shape]?.();
    if (!raw) return outline("rect", w, h);
    const xs = raw.map((p) => p[0]), ys = raw.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), wide = Math.max(...xs) - x0, tall = Math.max(...ys) - y0;
    units.set(shape, (unit = raw.map(([x, y]) => [(x - x0) / wide, (y - y0) / tall])));
  }
  return unit.map(([x, y]) => [x * w, y * h]);
}
export function trace(ctx: Ctx, points: Point[]) {
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/** Evenly spaced points along a closed outline, with the direction of travel. */
function walk(points: Point[], step: number): { x: number; y: number; turn: number }[] {
  const sides = points.map((a, i) => { const b = points[(i + 1) % points.length]; return { a, dx: b[0] - a[0], dy: b[1] - a[1], l: Math.hypot(b[0] - a[0], b[1] - a[1]) }; });
  const total = sides.reduce((sum, s) => sum + s.l, 0), n = Math.max(4, Math.round(total / step)), out = [];
  let k = 0, before = 0;
  for (let i = 0; i < n; i++) {
    const at = (i / n) * total;
    while (k < sides.length - 1 && before + sides[k].l < at) before += sides[k++].l;
    const s = sides[k], t = s.l ? (at - before) / s.l : 0;
    out.push({ x: s.a[0] + s.dx * t, y: s.a[1] + s.dy * t, turn: Math.atan2(s.dy, s.dx) });
  }
  return out;
}

/* ------------------------------------------------------------------ paper edges */

/** Adds the edge to the path; false when it is one of the first six. */
export function traceEdge(ctx: Ctx, edge: EdgeId, W: number, H: number): boolean {
  const side = (n: number, x0: number, y0: number, x1: number, y1: number, each: (ax: number, ay: number, bx: number, by: number, nx: number, ny: number) => void) => {
    const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l;
    for (let i = 0; i < n; i++) each(x0 + (ux * l * i) / n, y0 + (uy * l * i) / n, x0 + (ux * l * (i + 1)) / n, y0 + (uy * l * (i + 1)) / n, -uy, ux);
  };
  const ring = (m: number, step: number, each: Parameters<typeof side>[5]) => {
    const across = Math.max(2, Math.round((W - 2 * m) / step)), down = Math.max(2, Math.round((H - 2 * m) / step));
    ctx.moveTo(m, m);
    side(across, m, m, W - m, m, each);
    side(down, W - m, m, W - m, H - m, each);
    side(across, W - m, H - m, m, H - m, each);
    side(down, m, H - m, m, m, each);
    ctx.closePath();
  };
  const hole = (x: number, y: number, r: number) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU, true); };
  switch (edge) {
    case "wave":
      ring(9, 76, (ax, ay, bx, by, nx, ny) => ctx.bezierCurveTo(ax + (bx - ax) * 0.4 - nx * 16, ay + (by - ay) * 0.4 - ny * 16, ax + (bx - ax) * 0.6 + nx * 16, ay + (by - ay) * 0.6 + ny * 16, bx, by));
      return true;
    case "cloud":
      ring(17, 104, (ax, ay, bx, by, nx, ny) => ctx.bezierCurveTo(ax + (bx - ax) * 0.02 - nx * 22, ay + (by - ay) * 0.02 - ny * 22, bx - (bx - ax) * 0.02 - nx * 22, by - (by - ay) * 0.02 - ny * 22, bx, by));
      return true;
    case "lace":
      ring(13, 40, (ax, ay, bx, by, nx, ny) => ctx.bezierCurveTo(ax - nx * 17, ay - ny * 17, bx - nx * 17, by - ny * 17, bx, by));
      ring2(13, 40);
      return true;
    case "notch":
      ctx.moveTo(48, 0); ctx.lineTo(W - 48, 0); ctx.arc(W, 0, 48, Math.PI, Math.PI / 2, true);
      ctx.lineTo(W, H - 48); ctx.arc(W, H, 48, -Math.PI / 2, Math.PI, true);
      ctx.lineTo(48, H); ctx.arc(0, H, 48, 0, -Math.PI / 2, true);
      ctx.lineTo(0, 48); ctx.arc(0, 0, 48, Math.PI / 2, 0, true); ctx.closePath();
      return true;
    case "ticket": {
      const r = 26, bites = Math.max(3, Math.round(H / 150));
      ctx.moveTo(18, 0); ctx.lineTo(W - 18, 0); ctx.arcTo(W, 0, W, 18, 18);
      for (let i = 1; i < bites; i++) ctx.arc(W, (H * i) / bites, r, -Math.PI / 2, Math.PI / 2, true);
      ctx.lineTo(W, H - 18); ctx.arcTo(W, H, W - 18, H, 18); ctx.lineTo(18, H); ctx.arcTo(0, H, 0, H - 18, 18);
      for (let i = bites - 1; i > 0; i--) ctx.arc(0, (H * i) / bites, r, Math.PI / 2, -Math.PI / 2, true);
      ctx.lineTo(0, 18); ctx.arcTo(0, 0, 18, 0, 18); ctx.closePath();
      return true;
    }
    case "tag":
      ctx.moveTo(84, 0); ctx.lineTo(W - 84, 0); ctx.lineTo(W, 66); ctx.lineTo(W, H - 20); ctx.arcTo(W, H, W - 20, H, 20);
      ctx.lineTo(20, H); ctx.arcTo(0, H, 0, H - 20, 20); ctx.lineTo(0, 66); ctx.closePath();
      hole(W / 2, 23, 12);
      return true;
  }
  return false;

  function ring2(m: number, step: number) {
    const across = Math.max(2, Math.round((W - 2 * m) / step)), down = Math.max(2, Math.round((H - 2 * m) / step));
    for (let i = 0; i < across; i++) { const x = m + ((W - 2 * m) * (i + 0.5)) / across; hole(x, m + 3, 5.5); if (Math.abs(x - W / 2) > 100) hole(x, H - m - 3, 5.5); }
    for (let i = 1; i < down - 1; i++) { const y = m + ((H - 2 * m) * (i + 0.5)) / down; hole(m + 3, y, 5.5); hole(W - m - 3, y, 5.5); }
  }
}

/* ------------------------------------------------------------------ paper patterns */

const SCATTER: Partial<Record<PatternId, [DoodleId, number, number]>> = {
  blossoms: ["daisy", 34, 78], leaves: ["leaf", 32, 74], clouds: ["cloud", 46, 96], bows: ["bow", 36, 84], paws: ["paw", 30, 72], cherries: ["cherry", 34, 80],
  sparkles: ["sparkle", 30, 66], berries: ["strawberry", 34, 78], fish: ["fish", 38, 82], notes: ["note", 32, 78], moons: ["moon", 32, 76],
};
const tiles = new Map<string, HTMLCanvasElement>();
export function paintTile(ctx: Ctx, pattern: PatternId, color: string, W: number, H: number) {
  const key = pattern + color;
  let tile = tiles.get(key);
  if (!tile) {
    tile = document.createElement("canvas");
    const x = tile.getContext("2d")!, scatter = SCATTER[pattern];
    const size = (n: number, m = n) => { tile!.width = n * 2; tile!.height = m * 2; x.scale(2, 2); x.fillStyle = x.strokeStyle = color; };
    if (scatter) {
      const [id, s, g] = scatter;
      size(g * 2);
      ([[0.5, 0.5, -0.25], [1.5, 0.5, 0.2], [0, 1.5, 0.3], [2, 1.5, 0.3], [1, 1.5, -0.2]] as const).forEach(([a, b, t]) => drawDoodle(x, id, a * g, b * g, s, t, color));
      x.beginPath();
      [[0, 0.5], [2, 0.5], [1, 0.5], [0.5, 1.5], [1.5, 1.5]].forEach(([a, b]) => { x.moveTo(a * g + 3, b * g); x.arc(a * g, b * g, 3, 0, TAU); });
      x.fill();
    } else if (pattern === "checker") {
      size(80); x.fillRect(0, 0, 40, 40); x.fillRect(40, 40, 40, 40);
    } else if (pattern === "diamonds") {
      size(56, 88); x.beginPath(); x.moveTo(28, 0); x.lineTo(56, 44); x.lineTo(28, 88); x.lineTo(0, 44); x.fill();
      x.globalCompositeOperation = "destination-out"; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(56, 88); x.moveTo(56, 0); x.lineTo(0, 88); x.stroke();
    } else if (pattern === "waves") {
      size(80, 40); x.lineWidth = 6; x.lineCap = "round";
      x.beginPath(); x.moveTo(-40, 20); for (let i = -1; i < 3; i++) x.quadraticCurveTo(i * 40 + 20, i % 2 ? 36 : 4, (i + 1) * 40, 20); x.stroke();
    } else if (pattern === "scales") {
      size(60, 60); x.lineWidth = 4;
      [[30, 0], [0, 30], [60, 30], [30, 60]].forEach(([a, b]) => [28, 17].forEach((r) => { x.beginPath(); x.arc(a, b, r, 0, Math.PI); x.stroke(); }));
    } else {
      size(120); x.globalAlpha = 0.5; x.fillRect(0, 0, 60, 60); x.globalAlpha = 0.85; x.fillRect(60, 60, 60, 60);
      x.globalAlpha = 1; x.lineWidth = 2; x.setLineDash([7, 5]); [[0, 0], [60, 0], [0, 60], [60, 60]].forEach(([a, b]) => x.strokeRect(a + 5, b + 5, 50, 50));
      drawDoodle(x, "heart", 90, 30, 26, 0, color); drawDoodle(x, "daisy", 30, 90, 28, 0, color);
    }
    if (tiles.size > 30) tiles.delete(tiles.keys().next().value!);
    tiles.set(key, tile);
  }
  const fill = ctx.createPattern(tile, "repeat")!;
  fill.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]));
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, W, H);
}

/* ------------------------------------------------------------------ films */

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
const ramp = (t: number, stops: [number, number, number][], k: 0 | 1 | 2) => {
  const at = t * (stops.length - 1), i = Math.min(stops.length - 2, at | 0);
  return stops[i][k] + (stops[i + 1][k] - stops[i][k]) * (at - i);
};
const SUNSET: [number, number, number][] = [[58, 26, 92], [214, 84, 104], [255, 170, 110], [255, 240, 206]];
const NEON: [number, number, number][] = [[24, 10, 74], [150, 30, 170], [255, 84, 178], [150, 246, 255]];
/** Pixel work, so a photo comes out the same in every browser. False when the film is one of the first eight. */
export function developed(image: ImageData, id: FilterId): boolean {
  const d = image.data, w = image.width, h = image.height;
  const tone = (each: (r: number, g: number, b: number, l: number) => [number, number, number]) => {
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, b] = each(d[i], d[i + 1], d[i + 2], 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      d[i] = clamp(r); d[i + 1] = clamp(g); d[i + 2] = clamp(b);
    }
    return true;
  };
  switch (id) {
    case "honey": return tone((r, g, b) => [r * 1.02 + 20, g * 0.98 + 10, b * 0.74 + 8]);
    case "mint": return tone((r, g, b, l) => [r * 0.78 + l * 0.08 + 22, g * 0.86 + l * 0.08 + 30, b * 0.8 + l * 0.08 + 30]);
    case "sunset": return tone((r, g, b, l) => { const t = l / 255; return [r * 0.45 + ramp(t, SUNSET, 0) * 0.55, g * 0.45 + ramp(t, SUNSET, 1) * 0.55, b * 0.45 + ramp(t, SUNSET, 2) * 0.55]; });
    case "neon": return tone((_r, _g, _b, l) => { const t = Math.min(1, l / 240); return [ramp(t, NEON, 0), ramp(t, NEON, 1), ramp(t, NEON, 2)]; });
    case "night": return tone((r, g, b, l) => [r * 0.52 + l * 0.08 + 6, g * 0.6 + l * 0.1 + 10, b * 0.76 + l * 0.2 + 34]);
    case "candy": return tone((r, g, b, l) => [l + (r - l) * 1.45 + 16, l + (g - l) * 1.4 + 8, l + (b - l) * 1.4 + 14]);
    case "chrome": return tone((r, g, b, l) => { const k = (l - 118) * 0.2, s = 1.22; return [l + (r - l) * s + k + (l > 128 ? 8 : -8), l + (g - l) * s + k + 1, l + (b - l) * s + k + (l > 128 ? -8 : 10)]; });
    case "comic": {
      const cell = Math.max(4, w / 74);
      let i = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
        const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        // ink dots on a slanted grid, larger in the shadows
        const u = (x + y) / cell, v = (x - y) / cell, dx = u - Math.floor(u) - 0.5, dy = v - Math.floor(v) - 0.5;
        const ink = Math.hypot(dx, dy) < 0.62 * (1 - l / 175);
        for (let k = 0; k < 3; k++) { const c = clamp(l + (d[i + k] - l) * 1.6 + 14); d[i + k] = ink ? c * 0.34 : Math.round(c / 42) * 42; }
      }
      return true;
    }
    case "pixel": {
      const cell = Math.max(4, Math.round(w / 52));
      for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
        let r = 0, g = 0, b = 0, n = 0;
        const x1 = Math.min(w, x + cell), y1 = Math.min(h, y + cell);
        for (let q = y; q < y1; q += 2) for (let p = x; p < x1; p += 2) { const i = (q * w + p) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
        const l = (r + g + b) / 3 / n, step = (v: number) => clamp(Math.round((l + (v / n - l) * 1.3) / 28) * 28);
        const R = step(r), G = step(g), B = step(b);
        for (let q = y; q < y1; q++) for (let p = x; p < x1; p++) { const i = (q * w + p) * 4; d[i] = R; d[i + 1] = G; d[i + 2] = B; }
      }
      return true;
    }
    case "sketch": {
      const l = new Float32Array(w * h), reach = Math.max(1, Math.round(w / 420));
      for (let i = 0; i < l.length; i++) l[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
      const at = (x: number, y: number) => l[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const edge = Math.abs(at(x + reach, y) - at(x - reach, y)) + Math.abs(at(x, y + reach) - at(x, y - reach));
        const hatch = l[y * w + x] < 105 && (x + y) % (7 * reach) < 2 * reach ? 46 : 0, ink = Math.min(1, (edge * 2.4 + hatch) / 200), i = (y * w + x) * 4;
        d[i] = 255 - ink * 178; d[i + 1] = 250 - ink * 186; d[i + 2] = 240 - ink * 158;
      }
      return true;
    }
  }
  return false;
}

/* ------------------------------------------------------------------ light on the photos */

export function paintLight(ctx: Ctx, id: LightId, w: number, h: number, seed = 1) {
  const rnd = random(seed * 7919 + 17), s = Math.min(w, h);
  const glow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + "00");
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  switch (id) {
    case "sun": glow(w, h * 0.15, w * 0.95, "#FF8A2BCC"); glow(w * 1.02, h * 0.3, w * 0.5, "#FFE08ACC"); glow(0, h, w * 0.5, "#FF5A3C77"); break;
    case "pink": glow(0, h * 0.2, w * 0.95, "#FF5FA2BB"); glow(w, h * 0.95, w * 0.7, "#A66BFF99"); glow(0, 0, w * 0.4, "#FFD0E4BB"); break;
    case "prism": {
      ctx.translate(w * 0.5, h * 0.5); ctx.rotate(-0.62);
      const band = w * 0.62, g = ctx.createLinearGradient(-band / 2, 0, band / 2, 0);
      ["#FF4D6D00", "#FF4D6D88", "#FFB34788", "#FFF07A88", "#6BE8A188", "#5AB8FF88", "#A877FF88", "#A877FF00"].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
      ctx.fillStyle = g; ctx.fillRect(-band / 2, -h * 1.4, band, h * 2.8);
      break;
    }
    case "window":
      ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "rgba(96,78,128,0.5)"; ctx.beginPath(); ctx.rect(0, 0, w, h);
      // four panes of sunlight are left out of the shade
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const pw = w * 0.3, ph = h * 0.3, x = w * 0.2 + a * (pw + w * 0.045), y = h * 0.14 + b * (ph + h * 0.045), k = -0.22;
        const p = ([[x, y], [x, y + ph], [x + pw, y + ph], [x + pw, y]] as Point[]).map(([px, py]): Point => [px + (py - h / 2) * k, py + (px - w / 2) * 0.12]);
        trace(ctx, p);
      }
      ctx.fill("evenodd"); break;
    case "bokeh":
      for (let i = 0; i < 22; i++) { const r = s * (0.03 + rnd() * 0.075), x = rnd() * w, y = rnd() * h * (i % 3 ? 0.45 : 1); ctx.fillStyle = ["#FFD98A", "#FF9FB8", "#9FD8FF", "#FFF4D6"][i % 4]; ctx.globalAlpha = 0.18 + rnd() * 0.3; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
      break;
    case "hearts": case "twinkle": case "snow": {
      const kind: DoodleId = id === "hearts" ? "heart" : id === "snow" ? "snowflake" : "sparkle", colors = id === "hearts" ? ["#FF7FA6", "#FFC2D4", "#FFFFFF"] : id === "snow" ? ["#FFFFFF"] : ["#FFF6CF", "#FFFFFF", "#FFD9EC"];
      ctx.globalCompositeOperation = "source-over";
      for (let i = 0; i < 26; i++) {
        // keep them near the rim, off the faces
        const a = rnd() * TAU, far = 0.7 + rnd() * 0.5, x = w / 2 + Math.cos(a) * far * w * 0.5, y = h / 2 + Math.sin(a) * far * h * 0.5;
        ctx.globalAlpha = 0.55 + rnd() * 0.4;
        drawDoodle(ctx, kind, x, y, s * (0.03 + rnd() * rnd() * 0.12), id === "twinkle" ? 0 : rnd() - 0.5, colors[i % colors.length]);
      }
      break;
    }
    case "dust":
      ctx.fillStyle = "#FFF3D6"; ctx.strokeStyle = "#FFF3D6"; ctx.lineWidth = Math.max(1, s / 380);
      for (let i = 0; i < 70; i++) { ctx.globalAlpha = 0.25 + rnd() * 0.5; ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, (rnd() * s) / 260 + 0.6, 0, TAU); ctx.fill(); }
      for (let i = 0; i < 9; i++) { const x = rnd() * w, y = rnd() * h, l = h * (0.1 + rnd() * 0.5); ctx.globalAlpha = 0.14 + rnd() * 0.24; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (rnd() - 0.5) * w * 0.05, y + l / 2, x + (rnd() - 0.5) * w * 0.02, y + l); ctx.stroke(); }
      ctx.globalAlpha = 1; glow(w, 0, w * 0.6, "#FFB76B55"); break;
    case "corner": {
      ctx.globalCompositeOperation = "multiply";
      const g = ctx.createRadialGradient(w / 2, h / 2, s * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.56);
      g.addColorStop(0, "#FFFFFF"); g.addColorStop(1, "#3E2E56"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); break;
    }
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ frames around the photos */

export function paintFrame(ctx: Ctx, id: FrameId, color: string, shape: ShapeId, w: number, h: number) {
  const points = outline(shape, w, h), t = Math.max(9, Math.min(w, h) * 0.026);
  const line = (width: number, stroke: string | CanvasGradient, dash: number[] = []) => { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.setLineDash(dash); ctx.beginPath(); trace(ctx, points); ctx.stroke(); };
  const bead = (size: number, step: number, each: (x: number, y: number, turn: number, i: number) => void) => walk(points, step * size).forEach((p, i) => each(p.x, p.y, p.turn, i));
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "butt";
  switch (id) {
    case "white": ctx.shadowColor = "rgba(59,47,74,0.28)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5; line(t * 1.7, "#FFFFFF"); break;
    case "gold": {
      const g = ctx.createLinearGradient(0, 0, w, h);
      ["#B8832F", "#FFE9A6", "#D9A441", "#FFF3C4", "#B8832F"].forEach((c, i) => g.addColorStop(i / 4, c));
      line(t * 1.25, g); line(t * 0.22, "rgba(110,72,20,0.55)"); break;
    }
    case "double": line(t * 1.5, color); line(t * 0.6, "#FFFFFF"); break;
    case "stitch": line(t * 1.7, "#FFFFFF"); line(t * 0.45, color, [t * 1.5, t]); break;
    case "neon": ctx.shadowColor = color; ctx.shadowBlur = 34; line(t * 0.9, color); ctx.shadowBlur = 16; line(t * 0.8, color); ctx.shadowBlur = 0; line(t * 0.3, "#FFFFFF"); break;
    case "pearls":
      bead(t, 1.75, (x, y) => {
        const g = ctx.createRadialGradient(x - t * 0.3, y - t * 0.35, t * 0.08, x, y, t * 0.95);
        g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.55, "#F7EEE6"); g.addColorStop(1, "#C9B7BF");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, t * 0.9, 0, TAU); ctx.fill();
      });
      break;
    case "lace":
      ctx.fillStyle = "#FFFFFF";
      bead(t, 2, (x, y) => { ctx.beginPath(); ctx.arc(x, y, t * 1.25, 0, TAU); ctx.fill(); });
      ctx.fillStyle = color; bead(t, 2, (x, y) => { ctx.beginPath(); ctx.arc(x, y, t * 0.42, 0, TAU); ctx.fill(); });
      break;
    case "candy": line(t * 1.5, "#FFFFFF"); line(t * 1.5, color, [t * 1.6, t * 1.6]); break;
    case "rainbow": ["#A98BEA", "#7DB9F5", "#8AD6A8", "#FFD75E", "#FF8FA8"].forEach((c, i) => line(t * (2.3 - i * 0.46), c)); break;
    case "hearts": line(t * 0.4, color); bead(t, 5, (x, y, _turn, i) => { drawDoodle(ctx, "heart", x, y, t * (i % 2 ? 2 : 2.8), 0, "#FFFFFF"); drawDoodle(ctx, "heart", x, y, t * (i % 2 ? 1.5 : 2.2), 0, color); }); break;
    case "corners":
      if (shape !== "rect" && shape !== "round" && shape !== "squircle") { line(t * 1.5, color); line(t * 0.6, "#FFFFFF"); break; }
      ctx.shadowColor = "rgba(59,47,74,0.3)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      for (const [x, y, a] of [[0, 0, 0], [w, 0, 1], [w, h, 2], [0, h, 3]]) {
        ctx.save(); ctx.translate(x, y); ctx.rotate((a * Math.PI) / 2);
        const k = t * 5; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-t * 0.7, -t * 0.7); ctx.lineTo(k, -t * 0.7); ctx.lineTo(-t * 0.7, k); ctx.closePath(); ctx.fill();
        ctx.shadowColor = "transparent"; ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = t * 0.22; ctx.setLineDash([t * 0.6, t * 0.45]); ctx.beginPath(); ctx.moveTo(k * 0.72, 0); ctx.lineTo(0, k * 0.72); ctx.stroke();
        ctx.restore();
      }
  }
  ctx.restore();
}

/** The frames a layout brings with it: a perforated stamp behind the photo, a clip or a pin over it. */
export function mountUnder(ctx: Ctx, w: number, h: number) {
  const m = 34, W = w + m * 2, H = h + m * 2, step = 26;
  ctx.save();
  ctx.shadowColor = "rgba(59,47,74,0.25)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
  ctx.translate(-m, -m);
  ctx.fillStyle = "#FFFDF8";
  ctx.beginPath(); ctx.moveTo(0, 0);
  const bites = (n: number, x0: number, y0: number, x1: number, y1: number) => {
    const ux = (x1 - x0) / n, uy = (y1 - y0) / n, a = Math.atan2(uy, ux);
    for (let i = 0; i < n; i++) { ctx.lineTo(x0 + ux * (i + 0.24), y0 + uy * (i + 0.24)); ctx.arc(x0 + ux * (i + 0.5), y0 + uy * (i + 0.5), Math.hypot(ux, uy) * 0.26, a + Math.PI, a, true); }
    ctx.lineTo(x1, y1);
  };
  const nx = Math.round(W / step), ny = Math.round(H / step);
  bites(nx, 0, 0, W, 0); bites(ny, W, 0, W, H); bites(nx, W, H, 0, H); bites(ny, 0, H, 0, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
export function mountOver(ctx: Ctx, kind: "clip" | "pin", w: number) {
  ctx.save();
  ctx.shadowColor = "rgba(59,47,74,0.35)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 4;
  if (kind === "pin") {
    ctx.fillStyle = "#E5566F"; ctx.beginPath(); ctx.arc(w / 2, 14, 24, 0, TAU); ctx.fill();
    ctx.shadowColor = "transparent"; ctx.fillStyle = "#F58A9C"; ctx.beginPath(); ctx.arc(w / 2, 11, 14, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.beginPath(); ctx.arc(w / 2 - 6, 6, 5, 0, TAU); ctx.fill();
  } else {
    ctx.translate(w * 0.8, -34); ctx.rotate(0.08); ctx.lineCap = "round"; ctx.lineWidth = 8; ctx.strokeStyle = "#8FA3C4";
    ctx.beginPath(); ctx.moveTo(-9, 74); ctx.lineTo(-9, 26); ctx.arc(4, 26, 13, Math.PI, 0); ctx.lineTo(17, 104); ctx.arc(-3, 104, 20, 0, Math.PI); ctx.lineTo(-23, 20); ctx.arc(2, 20, 25, Math.PI, 0); ctx.lineTo(27, 84); ctx.stroke();
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ corner pieces */

export function drawTrim(ctx: Ctx, id: TrimId, W: number, H: number) {
  const u = Math.min(W, H, 1100) / 100, rnd = random(97);
  const put = (kind: DoodleId, x: number, y: number, size: number, turn: number, color: string) => drawDoodle(ctx, kind, x, y, size * u, turn, color);
  const soft = () => { ctx.shadowColor = "rgba(59,47,74,0.22)"; ctx.shadowBlur = u * 1.2; ctx.shadowOffsetY = u * 0.5; };
  const flower = (x: number, y: number, size: number, color: string, turn = 0) => {
    put("flower", x, y, size, turn, color); ctx.fillStyle = "#FFD45E"; ctx.beginPath(); ctx.arc(x, y, size * u * 0.13, 0, TAU); ctx.fill();
  };
  /** The four corners, turned so that x and y always point into the page. */
  const corners = (each: (n: number) => void) => [[0, 0, 1, 1], [W, 0, -1, 1], [W, H, -1, -1], [0, H, 1, -1]].forEach(([x, y, a, b], n) => { ctx.save(); ctx.translate(x, y); ctx.scale(a, b); each(n); ctx.restore(); });
  /** Small things down both sides and along the top; the middle of the bottom belongs to the caption and our mark. */
  const rim = (n: number, each: (x: number, y: number, i: number) => void) => {
    for (let i = 0; i < n; i++) {
      const t = (i + rnd() * 0.7) / n, down = i % 5 !== 4, x = down ? (i % 2 ? W - u * (1 + rnd() * 6) : u * (1 + rnd() * 6)) : W * (0.1 + rnd() * 0.8), y = down ? H * t : u * (1 + rnd() * 4);
      each(x, y, i);
    }
  };
  const swag = (each: (x: number, y: number, turn: number, i: number) => void, cord: string, dip = 7) => {
    const spans = Math.max(2, Math.round(W / (u * 42))), wide = W / spans;
    ctx.strokeStyle = cord; ctx.lineWidth = u * 0.45; ctx.beginPath(); ctx.moveTo(0, u * 1.5);
    for (let k = 0; k < spans; k++) ctx.quadraticCurveTo((k + 0.5) * wide, u * (1.5 + dip * 2), (k + 1) * wide, u * 1.5);
    ctx.stroke();
    let i = 0;
    for (let k = 0; k < spans; k++) for (let j = 0; j < 5; j++) { const t = (j + 0.5) / 5; each((k + t) * wide, u * (1.5 + dip * 4 * t * (1 - t)), Math.atan2(u * dip * 4 * (1 - 2 * t), wide), i++); }
  };
  soft();
  switch (id) {
    case "flowers":
      corners((n) => {
        const big = n % 2 === 0, k = big ? 1 : 0.68;
        for (const [x, y, s, t] of [[20, 4, 15, 0.7], [4, 20, 15, 0.9], [15, 14, 14, 0.8], [27, 3, 10, 0.5], [3, 27, 10, 1.1]]) put("leaf", x * u * k, y * u * k, s * k, t + Math.PI / 2, n % 2 ? "#9BCB9F" : "#7FB98A");
        flower(8 * u * k, 8 * u * k, 21 * k, big ? "#FF9DB5" : "#C6AEF2", 0.2); flower(21 * u * k, 5 * u * k, 13 * k, "#FFF7EF"); flower(5 * u * k, 21 * u * k, 13 * k, big ? "#C6AEF2" : "#FFB98F", 0.5);
        put("daisy", 15 * u * k, 19 * u * k, 8 * k, 0, "#FFFFFF");
      });
      break;
    case "ivy":
      for (const side of [0, 1]) {
        const at = (y: number) => (side ? W - u * 3 : u * 3) + Math.sin(y / (u * 9) + side * 2) * u * 1.8;
        ctx.strokeStyle = "#6FA57C"; ctx.lineWidth = u * 0.7; ctx.beginPath(); for (let y = 0; y <= H; y += u * 2) ctx.lineTo(at(y), y); ctx.stroke();
        for (let y = u * 4, i = 0; y < H; y += u * 6.4, i++) { put("leaf", at(y) + (i % 2 ? 1 : -1) * u * 2.4, y, 6.6, (i % 2 ? 0.8 : -1.9) + side, i % 3 ? "#82BE8B" : "#A5D5A2"); if (i % 5 === 2) flower(at(y), y + u * 2, 7.4, side ? "#FFC1D2" : "#FFF3E4"); }
      }
      break;
    case "hearts": rim(34, (x, y, i) => put("heart", x, y, 4 + rnd() * 8, rnd() - 0.5, ["#FF8FAB", "#FFC2D1", "#E5566F", "#FFFFFF"][i % 4])); break;
    case "bows":
      corners((n) => { const up = n < 2; if (!up) ctx.scale(1, -1); put("bow", 11 * u, (up ? 9 : -9) * u, up ? 23 : 14, 0, up ? "#FF9DB5" : "#FFC7D5"); });
      break;
    case "stars": rim(38, (x, y, i) => put(i % 7 === 3 ? "moon" : i % 3 ? "star" : "sparkle", x, y, 4 + rnd() * 7, rnd() - 0.5, ["#FFD45E", "#FFE9A8", "#C6AEF2", "#FFFFFF"][i % 4])); break;
    case "lights":
      swag((x, y, _t, i) => {
        const c = ["#FFD45E", "#FF8FAB", "#8AD6A8", "#8CC4FF"][i % 4];
        ctx.shadowColor = c; ctx.shadowBlur = u * 5; ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y + u * 2.4, u * 1.7, u * 2.3, 0, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0; ctx.fillStyle = "#5B4A6B"; ctx.fillRect(x - u * 0.8, y - u * 0.4, u * 1.6, u * 1.2);
        ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.beginPath(); ctx.ellipse(x - u * 0.5, y + u * 1.8, u * 0.4, u * 0.8, 0.3, 0, TAU); ctx.fill();
      }, "#5B4A6B");
      break;
    case "flags":
      swag((x, y, turn, i) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.fillStyle = ["#FF8FAB", "#FFD45E", "#8AD6A8", "#8CC4FF", "#C6AEF2"][i % 5]; ctx.beginPath(); ctx.moveTo(-u * 3.3, 0); ctx.lineTo(u * 3.3, 0); ctx.lineTo(0, u * 7); ctx.fill(); ctx.restore(); }, "#FFFFFF");
      break;
    case "party":
      rim(46, (x, y, i) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rnd() * 6); ctx.fillStyle = ["#FF8FAB", "#FFD45E", "#8AD6A8", "#8CC4FF", "#C6AEF2"][i % 5]; ctx.beginPath(); ctx.roundRect(-u * 1.6, -u * 0.5, u * 3.2, u, u * 0.5); ctx.fill(); ctx.restore(); });
      for (const [x, y, c] of [[7, 26, "#FF8FAB"], [15, 18, "#8CC4FF"]] as const) for (const side of [0, 1]) {
        const X = side ? W - x * u : x * u, Y = H - y * u - side * 5 * u;
        ctx.strokeStyle = "rgba(91,74,107,0.7)"; ctx.lineWidth = u * 0.3; ctx.beginPath(); ctx.moveTo(X, Y + u * 6); ctx.quadraticCurveTo(X + u * 2, Y + u * 12, X - u, H); ctx.stroke();
        ctx.fillStyle = side ? (c === "#FF8FAB" ? "#FFD45E" : "#C6AEF2") : c; ctx.beginPath(); ctx.ellipse(X, Y, u * 5.4, u * 6.4, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.ellipse(X - u * 2, Y - u * 2.4, u, u * 1.7, 0.5, 0, TAU); ctx.fill();
      }
      break;
    case "clouds":
      corners((n) => { ctx.scale(1, n > 1 ? -1 : 1); const f = n > 1 ? -1 : 1; put("cloud", 24 * u, 3 * u * f, 13, 0, "#D3E2FF"); put("cloud", 3 * u, 18 * u * f, 13, 0, "#FFDCE8"); put("cloud", 7 * u, 5 * u * f, 23, 0, "#FFFFFF"); });
      break;
    case "sea":
      rim(24, (x, y) => { ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = u * 0.5; ctx.beginPath(); ctx.arc(x, y, u * (0.8 + rnd() * 2), 0, TAU); ctx.stroke(); });
      for (const side of [1, -1]) {
        ctx.save(); ctx.translate(side > 0 ? 0 : W, H); ctx.scale(side, 1);
        for (const [far, c] of [[34, "#8FD3EA"], [26, "#5FB7DA"]] as const) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, (-far / 2) * u); ctx.bezierCurveTo(far * 0.3 * u, (-far / 1.5) * u, far * 0.5 * u, (-far / 6) * u, far * u, 0); ctx.fill(); }
        put("shell", 9 * u, -5 * u, 11, 0.1, side > 0 ? "#FFC1B0" : "#FFE3B8"); put("star", 20 * u, -3.5 * u, 8, 0.3, "#FFB07F"); put("fish", 8 * u, -24 * u, 12, -0.1, side > 0 ? "#FF9E6B" : "#FFD45E");
        ctx.restore();
      }
      break;
    case "snow": {
      ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, u * 5);
      const n = Math.round(W / (u * 7)); for (let i = 0; i < n; i++) { const deep = u * (3 + rnd() * 7); ctx.bezierCurveTo((i + 0.2) * (W / n), deep + u * 3, (i + 0.8) * (W / n), deep + u * 3, (i + 1) * (W / n), u * 3.4); }
      ctx.lineTo(W, 0); ctx.closePath(); ctx.fill();
      for (const x of [0, W]) { ctx.beginPath(); ctx.ellipse(x, H, u * 27, u * 9, 0, 0, TAU); ctx.fill(); }
      rim(20, (x, y) => put("snowflake", x, y + u * 8, 4 + rnd() * 5, rnd(), "#FFFFFF"));
      break;
    }
    case "fruit":
      corners((n) => { const f = n > 1 ? -1 : 1; ctx.scale(1, f); put("leaf", 17 * u, 5 * u * f, 11, 2.3, "#8CC98C"); put(n % 2 ? "cherry" : "strawberry", 8 * u, 8 * u * f, 18, n % 2 ? 0.1 : 0.4, n % 2 ? "#D93F5C" : "#F2607A"); put(n % 2 ? "strawberry" : "cherry", 5 * u, 23 * u * f, 11, -0.2, n % 2 ? "#F2607A" : "#D93F5C"); });
  }
}
let last: { key: string; canvas: HTMLCanvasElement } | null = null;
/** Corner pieces have soft shadows, so the finished layer is kept while the sender drags a sticker over it. */
export function paintTrim(ctx: Ctx, id: TrimId, W: number, H: number, scale: number) {
  const key = [id, W, H, scale].join();
  if (last?.key !== key) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    const layer = canvas.getContext("2d")!;
    layer.scale(scale, scale);
    drawTrim(layer, id, W, H);
    last = { key, canvas };
  }
  ctx.drawImage(last.canvas, 0, 0, W, H);
}

const stamped = new Map<string, HTMLCanvasElement>();
/** A rubber stamp of one of our doodles: a few specks of ink are missing, never the paper or the photo under it. */
export function stampDoodle(ctx: Ctx, id: DoodleId, color: string) {
  const key = id + color;
  let c = stamped.get(key);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = 210;
    const x = c.getContext("2d")!, rnd = random(id.length * 31 + 1);
    x.drawImage(doodleImage(id, 210, color), 0, 0);
    x.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(rnd() * 210, rnd() * 210, rnd() * 5, 0, TAU); x.fill(); }
    if (stamped.size > 40) stamped.delete(stamped.keys().next().value!);
    stamped.set(key, c);
  }
  ctx.globalAlpha = 0.9;
  ctx.drawImage(c, -35, -35, 70, 70);
}
