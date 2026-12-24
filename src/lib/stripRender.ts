"use client";
// One renderer for the photobooth strip: editor preview, PNG/story/wallpaper/video exports and the 3D booth texture.
import {
  FONTS, LAYOUT_BY_ID, PATTERNS, STAMP_SHAPES,
  type EdgeId, type FilterId, type FontId, type LightId, type PatternId, type ShapeId, type SlotDef, type StripDoc, type StripItem,
} from "./strip";
import { STICKERS, stickerDataUrl } from "./stickers";
import { doodle, type DoodleId } from "./doodles";
import { developed, mountOver, mountUnder, outline, paintFrame, paintLight, paintTile, paintTrim, stampDoodle, trace, traceEdge } from "./stripArt";
import { drawMark, loadMark } from "./watermark";

/* ------------------------------------------------------------------ assets */
const images = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(src: string): Promise<HTMLImageElement> {
  let p = images.get(src);
  if (!p) {
    p = new Promise((res, rej) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = src;
    });
    images.set(src, p);
  }
  return p;
}

export function fontFamily(id: FontId) {
  const f = FONTS.find((x) => x.id === id) ?? FONTS[0];
  const fam = typeof document !== "undefined" ? getComputedStyle(document.querySelector("[data-booth-fonts]") ?? document.documentElement).getPropertyValue(f.cssVar).trim() : "";
  return { family: `${fam || ""}${fam ? ", " : ""}${f.fallback}`, weight: f.weight };
}

/** Wait for every image + font a doc needs so a render is complete (exports, booth texture). */
export async function preloadDoc(doc: StripDoc) {
  const srcs = [
    ...doc.slots.map((s) => s.photo).filter(Boolean) as string[],
    ...doc.items.filter((i) => i.kind === "sticker").map((i) => stickerDataUrl(i.key)),
  ];
  await Promise.allSettled(srcs.map(loadImage));
  const fonts = new Set<FontId>([doc.caption.font, ...doc.items.filter((i) => i.font).map((i) => i.font!)]);
  await Promise.allSettled([...fonts].map((id) => {
    const { family, weight } = fontFamily(id);
    return document.fonts.load(`${weight} 40px ${family}`, "กขabc");
  }));
}

/* ------------------------------------------------------------------ film filters (pixel ops: same result on every browser) */
const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
export function applyFilter(data: ImageData, id: FilterId, seed = 1) {
  if (id === "none" || developed(data, id)) return;
  const d = data.data;
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const w = data.width, h = data.height, cx = w / 2, cy = h / 2, maxR = Math.hypot(cx, cy);
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    switch (id) {
      case "mono": { const c = clamp((l - 128) * 1.15 + 128); r = g = b = c; break; }
      case "warm": r = r * 1.08 + 12; g = g * 1.02 + 4; b = b * 0.88; break;
      case "faded": r = r * 0.82 + 38; g = g * 0.82 + 36; b = b * 0.8 + 44; break;
      case "rosy": { // two-tone riso: plum shadows → pink highlights
        const t = l / 255;
        r = 92 + t * (255 - 92); g = 44 + t * (214 - 44); b = 96 + t * (226 - 96); break;
      }
      case "cool": r = r * 0.9; g = g * 1.0 + 4; b = b * 1.1 + 14; break;
      case "vintage": {
        const sr = 0.393 * r + 0.769 * g + 0.189 * b, sg = 0.349 * r + 0.686 * g + 0.168 * b, sb = 0.272 * r + 0.534 * g + 0.131 * b;
        r = sr * 0.75 + r * 0.25; g = sg * 0.75 + g * 0.25; b = sb * 0.75 + b * 0.25;
        const p = (i / 4) | 0, x = p % w, y = (p / w) | 0;
        const v = 1 - Math.pow(Math.hypot(x - cx, y - cy) / maxR, 2) * 0.55;
        const n = (rnd() - 0.5) * 26;
        r = r * v + n; g = g * v + n; b = b * v + n; break;
      }
      case "dreamy": r = r * 0.85 + 48; g = g * 0.82 + 40; b = b * 0.85 + 52; break;
    }
    d[i] = clamp(r); d[i + 1] = clamp(g); d[i + 2] = clamp(b);
  }
}

/* ------------------------------------------------------------------ shapes */
export function shapePath(ctx: CanvasRenderingContext2D | Path2D, shape: ShapeId, w: number, h: number) {
  const p = ctx as CanvasRenderingContext2D;
  switch (shape) {
    case "round": p.roundRect(0, 0, w, h, Math.min(w, h) * 0.12); break;
    case "oval": p.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); break;
    case "arch": p.moveTo(0, h); p.lineTo(0, w / 2); p.arc(w / 2, w / 2, w / 2, Math.PI, 0); p.lineTo(w, h); p.closePath(); break;
    case "heart":
      p.moveTo(w / 2, h);
      p.bezierCurveTo(w * -0.15, h * 0.62, w * 0.02, h * -0.05, w / 2, h * 0.22);
      p.bezierCurveTo(w * 0.98, h * -0.05, w * 1.15, h * 0.62, w / 2, h);
      p.closePath();
      break;
    case "rect": p.rect(0, 0, w, h); break;
    default: trace(p, outline(shape, w, h));
  }
}

/* ------------------------------------------------------------------ photo in slot (cached per settings) */
const slotCache = new Map<string, HTMLCanvasElement>();
function slotCanvas(img: HTMLImageElement, src: string, w: number, h: number, zoom: number, panX: number, panY: number, filter: FilterId, light?: LightId) {
  const key = [src, w, h, zoom.toFixed(2), panX.toFixed(2), panY.toFixed(2), filter, light].join("|");
  const hit = slotCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  const x = c.getContext("2d", { willReadFrequently: true })!;
  const cover = Math.max(w / img.width, h / img.height) * zoom;
  const dw = img.width * cover, dh = img.height * cover;
  const ox = (w - dw) / 2 + panX * Math.max(0, (dw - w) / 2);
  const oy = (h - dh) / 2 + panY * Math.max(0, (dh - h) / 2);
  x.drawImage(img, ox, oy, dw, dh);
  if (filter !== "none") {
    const data = x.getImageData(0, 0, c.width, c.height);
    applyFilter(data, filter, src.length);
    x.putImageData(data, 0, 0);
  }
  if (light) paintLight(x, light, w, h, src.length + Math.round(w));
  if (slotCache.size > 80) slotCache.delete(slotCache.keys().next().value!);
  slotCache.set(key, c);
  return c;
}

/* ------------------------------------------------------------------ paper */
function edgePath(ctx: CanvasRenderingContext2D, edge: EdgeId, W: number, H: number) {
  ctx.beginPath();
  if (edge === "rounded") return ctx.roundRect(0, 0, W, H, 36);
  if (edge === "plain") return ctx.rect(0, 0, W, H);
  if (traceEdge(ctx, edge, W, H)) return;
  const step = edge === "stamp" ? 28 : edge === "scallop" ? 36 : edge === "zigzag" ? 24 : 18;
  const amp = edge === "torn" ? 9 : 12;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sideCurve = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / step));
    const ux = (x1 - x0) / len, uy = (y1 - y0) / len, nx = -uy, ny = ux; // inward normal
    for (let i = 0; i < n; i++) {
      const ax = x0 + ux * (len * i) / n, ay = y0 + uy * (len * i) / n;
      const bx = x0 + ux * (len * (i + 1)) / n, by = y0 + uy * (len * (i + 1)) / n;
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      if (edge === "scallop") ctx.quadraticCurveTo(mx - nx * amp * 1.4, my - ny * amp * 1.4, bx, by);
      else if (edge === "zigzag") { ctx.lineTo(mx + nx * amp, my + ny * amp); ctx.lineTo(bx, by); }
      else if (edge === "stamp") { ctx.lineTo(ax + ux * step * 0.3, ay + uy * step * 0.3); ctx.arc(mx, my, step * 0.22, Math.atan2(-uy, -ux), Math.atan2(uy, ux), true); ctx.lineTo(bx, by); }
      else ctx.lineTo(bx + nx * (rnd() * amp), by + ny * (rnd() * amp));
    }
  };
  const m = edge === "scallop" ? amp * 1.4 : 0;
  ctx.moveTo(m, m);
  sideCurve(m, m, W - m, m);
  sideCurve(W - m, m, W - m, H - m);
  sideCurve(W - m, H - m, m, H - m);
  sideCurve(m, H - m, m, m);
  ctx.closePath();
}

function paintPattern(ctx: CanvasRenderingContext2D, pattern: PatternId, color: string, W: number, H: number) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const g = 44;
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  switch (pattern) {
    case "dots":
      for (let y = 0; y < H + g; y += g) for (let x = (y / g) % 2 ? g / 2 : 0; x < W + g; x += g) { ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); }
      break;
    case "grid":
      ctx.lineWidth = 2;
      for (let x = 0; x < W; x += g) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += g) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      break;
    case "stripes":
      ctx.lineWidth = 14;
      for (let x = -H; x < W + H; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.stroke(); }
      break;
    case "gingham":
      ctx.globalAlpha = 0.45;
      for (let x = 0; x < W; x += 60) ctx.fillRect(x, 0, 30, H);
      for (let y = 0; y < H; y += 60) ctx.fillRect(0, y, W, 30);
      break;
    case "hearts":
      ctx.font = "28px sans-serif";
      for (let y = 30; y < H; y += 70) for (let x = (y / 70) % 2 ? 50 : 15; x < W; x += 70) ctx.fillText("♥", x, y);
      break;
    case "stars":
      ctx.font = "24px sans-serif";
      for (let i = 0; i < (W * H) / 9000; i++) ctx.fillText(rnd() > 0.5 ? "✦" : "·", rnd() * W, rnd() * H);
      break;
    case "confetti":
      for (let i = 0; i < (W * H) / 7000; i++) {
        ctx.save();
        ctx.translate(rnd() * W, rnd() * H);
        ctx.rotate(rnd() * 6);
        ctx.fillStyle = ["#F48FB1", "#FFC93C", "#7FC8A9", "#9F86E8", "#6FA8F5"][(rnd() * 5) | 0];
        ctx.fillRect(-7, -3, 14, 6);
        ctx.restore();
      }
      break;
    case "none": break;
    default: paintTile(ctx, pattern, color, W, H);
  }
  ctx.restore();
}

/** A piece of paper on its own: the strip's background and the little samples in the editor. */
export function paintPaper(ctx: CanvasRenderingContext2D, paper: StripDoc["paper"], W: number, H: number) {
  edgePath(ctx, paper.edge, W, H);
  ctx.clip();
  ctx.fillStyle = paper.color;
  ctx.fillRect(0, 0, W, H);
  if (paper.fade) {
    const down = ctx.createLinearGradient(0, 0, 0, H);
    down.addColorStop(0.1, paper.color);
    down.addColorStop(0.9, paper.fade);
    ctx.fillStyle = down;
    ctx.fillRect(0, 0, W, H);
  }
  paintPattern(ctx, paper.pattern, paper.patternColor, W, H);
}

/* ------------------------------------------------------------------ stamps / text */
const FIRST_STAMPS = new Set(["s:heart", "s:star", "s:flower", "s:sparkle", "s:smile", "s:paw"]);
function drawStamp(ctx: CanvasRenderingContext2D, key: string, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.88;
  if (FIRST_STAMPS.has(key)) {
    const s = 60;
    ctx.beginPath();
    switch (key) {
      case "s:heart": ctx.translate(-s / 2, -s / 2); shapePath(ctx, "heart", s, s); ctx.fill(); break;
      case "s:star": for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.22 : s * 0.5, a = (i / 10) * Math.PI * 2 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); break;
      case "s:flower": for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ctx.moveTo(0, 0); ctx.ellipse(Math.cos(a) * 16, Math.sin(a) * 16, 16, 11, a, 0, 7); } ctx.fill(); ctx.globalCompositeOperation = "destination-out"; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill(); break;
      case "s:sparkle": ctx.moveTo(0, -30); ctx.quadraticCurveTo(4, -4, 30, 0); ctx.quadraticCurveTo(4, 4, 0, 30); ctx.quadraticCurveTo(-4, 4, -30, 0); ctx.quadraticCurveTo(-4, -4, 0, -30); ctx.fill(); break;
      case "s:smile": ctx.lineWidth = 6; ctx.arc(0, 0, 26, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(-9, -6, 4, 0, 7); ctx.arc(9, -6, 4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(0, 2, 13, 0.3, Math.PI - 0.3); ctx.stroke(); break;
      case "s:paw": ctx.ellipse(0, 10, 15, 12, 0, 0, 7); ctx.fill(); [[-16, -8], [-6, -18], [6, -18], [16, -8]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); }); break;
    }
  } else if (key.startsWith("s:") && doodle(key.slice(2))) {
    stampDoodle(ctx, key.slice(2) as DoodleId, color);
    ctx.restore();
    return;
  } else {
    const { family } = fontFamily("chonburi");
    ctx.font = `400 40px ${family}`;
    const w = ctx.measureText(key).width + 36;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -32, w, 64, 12);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(key, 0, 2);
  }
  // rubber texture: knock out a few specks
  ctx.globalCompositeOperation = "destination-out";
  let seed = key.length * 31 + 1;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc((rnd() - 0.5) * 120, (rnd() - 0.5) * 60, rnd() * 2.2, 0, 7); ctx.fill(); }
  ctx.restore();
}

function drawText(ctx: CanvasRenderingContext2D, text: string, font: FontId, color: string, size: number, maxW?: number) {
  const { family, weight } = fontFamily(font);
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = text.split("\n");
  lines.forEach((line, i) => ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * size * 1.25, maxW));
}

/** Busier papers came later than plain captions: a rim keeps the words readable on them. */
const NEW_PATTERNS = new Set(PATTERNS.slice(8).map((p) => p.id));
const light = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114; };
function rim(ctx: CanvasRenderingContext2D, { caption, paper }: StripDoc, size: number, maxW: number) {
  const { family, weight } = fontFamily(caption.font), under = paper.fade ?? paper.color;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = size * 0.3;
  ctx.strokeStyle = Math.abs(light(under) - light(caption.color)) > 80 ? under : light(caption.color) > 140 ? "#3B2F4A" : "#FFFFFF";
  ctx.strokeText(caption.text, 0, 0, maxW);
}

/** Natural half-size of an item before scale (for hit-testing + handles in the editor). */
export function itemBox(ctx: CanvasRenderingContext2D, it: StripItem): { w: number; h: number } {
  if (it.kind === "sticker") return { w: 120, h: 120 };
  if (it.kind === "stamp") {
    if (STAMP_SHAPES.includes(it.key)) return { w: 70, h: 70 };
    const { family } = fontFamily("chonburi");
    ctx.font = `400 40px ${family}`;
    return { w: ctx.measureText(it.key).width + 40, h: 70 };
  }
  const { family, weight } = fontFamily(it.font ?? "mali");
  ctx.font = `${weight} 56px ${family}`;
  const lines = it.key.split("\n");
  return { w: Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20, h: lines.length * 70 };
}

function drawItem(ctx: CanvasRenderingContext2D, it: StripItem, W: number, H: number) {
  ctx.save();
  ctx.translate(it.x * W, it.y * H);
  ctx.rotate(it.rot);
  ctx.scale(it.scale, it.scale);
  if (it.kind === "sticker") {
    // drawn only once decoded; readyDoc() guarantees this before exports
    const img = decoded.get(stickerDataUrl(it.key));
    if (img) {
      ctx.shadowColor = "rgba(59,47,74,0.25)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.drawImage(img, -60, -60, 120, 120);
    }
  } else if (it.kind === "stamp") {
    drawStamp(ctx, it.key, it.color ?? "#E5566F");
  } else {
    drawText(ctx, it.key, it.font ?? "mali", it.color ?? "#3B2F4A", 56);
  }
  ctx.restore();
}

/* decoded image registry so drawing stays synchronous */
const decoded = new Map<string, HTMLImageElement>();
export async function ensureDecoded(srcs: string[]) {
  await Promise.all(srcs.map(async (s) => {
    if (decoded.has(s)) return;
    try { decoded.set(s, await loadImage(s)); } catch { /* broken image: skip */ }
  }));
}

/* ------------------------------------------------------------------ main render */
export interface RenderOpts { scale?: number; highlightSlot?: number | null; dateText?: string }

/** Synchronous: draws with whatever images are already decoded. Call ensureDecoded()/preloadDoc() first for complete output. */
export function renderStrip(canvas: HTMLCanvasElement, doc: StripDoc, opts: RenderOpts = {}) {
  const L = LAYOUT_BY_ID[doc.layout];
  const s = opts.scale ?? 1;
  const W = L.W, H = L.H;
  if (canvas.width !== Math.round(W * s) || canvas.height !== Math.round(H * s)) {
    canvas.width = Math.round(W * s);
    canvas.height = Math.round(H * s);
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(s, s);

  // paper + edge
  ctx.save();
  paintPaper(ctx, doc.paper, W, H);

  if (L.film) {
    ctx.fillStyle = "#16120F";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = doc.paper.color === "#2E2320" ? "#FFF6EC" : doc.paper.color;
    for (let y = 20; y < H; y += 60) { ctx.beginPath(); ctx.roundRect(22, y, 34, 26, 5); ctx.roundRect(W - 56, y, 34, 26, 5); ctx.fill(); }
  }

  // slots
  L.slots.forEach((def, i) => drawSlot(ctx, def, doc, i, opts.highlightSlot === i));
  if (doc.trim) paintTrim(ctx, doc.trim, W, H, s);

  // caption + date
  if (doc.caption.text) {
    ctx.save();
    ctx.translate(L.caption.x, L.caption.y);
    if (!L.film && (doc.paper.fade || NEW_PATTERNS.has(doc.paper.pattern))) rim(ctx, doc, L.caption.size, L.caption.w);
    drawText(ctx, doc.caption.text, doc.caption.font, doc.caption.color, L.caption.size, L.caption.w);
    ctx.restore();
  }
  if (doc.caption.date) {
    const last = L.slots[L.slots.length - 1];
    ctx.save();
    ctx.translate(last.x + last.w - 20, last.y + last.h - 24);
    ctx.rotate(((last.rot ?? 0) * Math.PI) / 180);
    const { family } = fontFamily("mono");
    ctx.font = `400 34px ${family}`;
    ctx.textAlign = "right";
    ctx.fillStyle = "#FF8A1F";
    ctx.shadowColor = "#FF5A00";
    ctx.shadowBlur = 8;
    ctx.fillText(opts.dateText ?? filmDate(), 0, 0);
    ctx.restore();
  }

  // stickers / stamps / text
  doc.items.forEach((it) => drawItem(ctx, it, W, H));
  ctx.restore();

  // brand mark, small, on the paper's bottom edge
  drawMark(ctx, W / 2, H - 24, W > 700 ? 160 : 140);
}

function drawSlot(ctx: CanvasRenderingContext2D, def: SlotDef, doc: StripDoc, i: number, highlight: boolean) {
  const st = doc.slots[i];
  const shape = def.shape ?? "rect";
  ctx.save();
  ctx.translate(def.x + def.w / 2, def.y + def.h / 2);
  ctx.rotate(((def.rot ?? 0) * Math.PI) / 180);
  ctx.translate(-def.w / 2, -def.h / 2);

  if (def.frame === "polaroid") {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.18)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = "#FFFDF8";
    ctx.fillRect(-26, -26, def.w + 52, def.h + 120);
    ctx.restore();
  }
  if (def.frame === "stamp") mountUnder(ctx, def.w, def.h);

  ctx.save();
  ctx.beginPath();
  shapePath(ctx, shape, def.w, def.h);
  ctx.clip();
  const img = st?.photo ? decoded.get(st.photo) : undefined;
  if (img && st.photo) {
    ctx.drawImage(slotCanvas(img, st.photo, def.w, def.h, st.zoom, st.panX, st.panY, doc.filter, doc.light), 0, 0);
  } else {
    ctx.fillStyle = "rgba(59,47,74,0.12)";
    ctx.fillRect(0, 0, def.w, def.h);
    ctx.fillStyle = "rgba(59,47,74,0.45)";
    ctx.font = "700 72px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), def.w / 2, def.h / 2);
  }
  ctx.restore();

  if (doc.frame) paintFrame(ctx, doc.frame.id, doc.frame.color, shape, def.w, def.h);
  if (def.frame === "clip" || def.frame === "pin") mountOver(ctx, def.frame, def.w);
  if (def.frame === "tape") {
    ctx.save();
    ctx.translate(def.w / 2, -8);
    ctx.rotate(-0.06);
    ctx.fillStyle = "rgba(255, 226, 160, 0.85)";
    ctx.fillRect(-70, -18, 140, 36);
    ctx.restore();
  }
  if (highlight) {
    ctx.beginPath();
    shapePath(ctx, shape, def.w, def.h);
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#F48FB1";
    ctx.setLineDash([18, 12]);
    ctx.stroke();
  }
  ctx.restore();
}

export function filmDate(d = new Date()) {
  return `'${String(d.getFullYear()).slice(2)} ${d.getMonth() + 1} ${d.getDate()}`;
}

/** Load everything the doc references so renderStrip draws it fully. */
export async function readyDoc(doc: StripDoc) {
  await loadMark();
  await ensureDecoded([
    ...(doc.slots.map((s) => s.photo).filter(Boolean) as string[]),
    ...doc.items.filter((i) => i.kind === "sticker" && STICKERS[i.key]).map((i) => stickerDataUrl(i.key)),
  ]);
  await preloadDoc(doc);
}

/**
 * One slot's photo on its own (crop, zoom/pan and filter as in the strip, but upright and without frame or shape),
 * at most `max` px on its longer side. Null for an empty slot. Call after readyDoc(doc).
 */
export function renderSlotPhoto(doc: StripDoc, i: number, max = 1000): HTMLCanvasElement | null {
  const def = LAYOUT_BY_ID[doc.layout].slots[i];
  const st = doc.slots[i];
  const img = st?.photo ? decoded.get(st.photo) : undefined;
  if (!def || !st?.photo || !img) return null;
  const s = max / Math.max(def.w, def.h);
  return slotCanvas(img, st.photo, def.w * s, def.h * s, st.zoom, st.panX, st.panY, doc.filter, doc.light);
}
