"use client";
// Paper for the pop-up book. Every piece is painted once on a canvas; the cut line is traced from the paint, with a
// white margin around it, so picture and outline always match. Page prints, the cover, labels, polaroids and the
// ticket are canvas textures too. All drawings are our own.

import { shadeFold } from "../three/paperFold";
import * as THREE from "three";
import { COVER_BY_ID, daysSince, tintOf, type AskDoc, type AskPage, type FontId, type PropId, type StageId } from "@/lib/ask";
import { canvas, label, paperBase, pattern, skin } from "./art";
import { CUTOUTS } from "./cutouts";
import { CanvasPen, TAU, heart, painter } from "./pen";
import { INK, drawTicket, fontFamily, textBlock, wrapText } from "./print";
import { STAGE_ART, STRIP_W, paintStrip } from "./stages";

export { loadFont } from "./print";

type Pt = [number, number];
const coarse = () => window.matchMedia("(pointer: coarse)").matches;
const paperWhite = "#FFFDF9";

/* ------------------------------------------------------------------ the cut line */

// the four edges of a cell are 0 top, 1 right, 2 bottom, 3 left; each case walks with the paper on its left
const WALK: number[][] = [[], [2, 3], [1, 2], [1, 3], [0, 1], [0, 1, 2, 3], [0, 2], [0, 3], [3, 0], [2, 0], [3, 0, 1, 2], [1, 0], [3, 1], [2, 1], [3, 2], []];

/** Outlines of everything opaque in a picture: solids one way round, holes the other. */
export function traceEdges(alpha: (x: number, y: number) => number, w: number, h: number): Pt[][] {
  const W = w + 2, at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : alpha(x, y)), next = new Map<number, number>();
  const edge = (x: number, y: number, side: number) => (side === 0 ? ((y + 1) * W + x + 1) * 2 : side === 2 ? ((y + 2) * W + x + 1) * 2 : side === 3 ? ((y + 1) * W + x + 1) * 2 + 1 : ((y + 1) * W + x + 2) * 2 + 1);
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) {
    const walk = WALK[(at(x, y) > 127 ? 8 : 0) | (at(x + 1, y) > 127 ? 4 : 0) | (at(x + 1, y + 1) > 127 ? 2 : 0) | (at(x, y + 1) > 127 ? 1 : 0)];
    for (let i = 0; i < walk.length; i += 2) next.set(edge(x, y, walk[i]), edge(x, y, walk[i + 1]));
  }
  const point = (e: number): Pt => {
    const cell = e >> 1, x = (cell % W) - 1, y = Math.floor(cell / W) - 1, a = at(x, y), b = e & 1 ? at(x, y + 1) : at(x + 1, y), t = (127.5 - a) / (b - a || 1);
    return e & 1 ? [x + 0.5, y + 0.5 + t] : [x + 0.5 + t, y + 0.5];
  };
  const loops: Pt[][] = [];
  while (next.size) {
    const first = next.keys().next().value!, loop: Pt[] = [];
    for (let e: number | undefined = first; e !== undefined && next.has(e);) { const to: number = next.get(e)!; next.delete(e); loop.push(point(e)); e = to; }
    loops.push(loop);
  }
  return loops;
}

const area = (p: Pt[]) => p.reduce((sum, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return sum + x * b - a * y; }, 0) / 2;

/** Drop the points a straight line can do without. */
function simplify(loop: Pt[], slack: number): Pt[] {
  const keep = new Uint8Array(loop.length), mid = loop.length >> 1, stack: [number, number][] = [[0, mid], [mid, loop.length]];
  keep[0] = keep[mid] = 1;
  while (stack.length) {
    const [a, b] = stack.pop()!, [ax, ay] = loop[a], [bx, by] = loop[b % loop.length], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
    let far = 0, best = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((loop[i][0] - ax) * dy - (loop[i][1] - ay) * dx) / l; if (d > far) { far = d; best = i; } }
    if (far > slack) { keep[best] = 1; stack.push([a, best], [best, b]); }
  }
  return loop.filter((_, i) => keep[i]);
}

const inside = ([x, y]: Pt, loop: Pt[]) => {
  let odd = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) { const [ax, ay] = loop[i], [bx, by] = loop[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd; }
  return odd;
};

/* ------------------------------------------------------------------ sheets: one picture, one outline, one draw */

/** Thickness of a cut-out. */
const DEPTH = 0.014;
export interface Sheet { geo: THREE.BufferGeometry; map: THREE.Texture; /** how wide it is where it meets the page */ foot: [width: number, x: number] }

function finish(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Cut `loops` out of card. `box` = the area the picture covers: left, bottom, width, height. The card is darker along its cut edge. */
function cutCard(loops: Pt[][], box: [number, number, number, number]) {
  const solids = loops.filter((l) => area(l) > 0), holes = loops.filter((l) => area(l) < 0);
  const v = (l: Pt[]) => l.map(([x, y]) => new THREE.Vector2(x, y));
  const shapes = solids.map((l) => { const s = new THREE.Shape(v(l)); s.holes = holes.filter((h) => inside(h[0], l)).map((h) => new THREE.Path(v(h))); return s; });
  const g = new THREE.ExtrudeGeometry(shapes, { depth: DEPTH, bevelEnabled: false, curveSegments: 1 });
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, shade = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, (p.getX(i) - box[0]) / box[2], (p.getY(i) - box[1]) / box[3]);
    shade.fill(Math.abs(n.getZ(i)) > 0.5 ? 1 : 0.8, i * 3, i * 3 + 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(shade, 3));
  g.deleteAttribute("normal");
  g.clearGroups();
  g.computeBoundingBox();
  return g;
}

/** Print a painted picture on white card and cut around it. `px` = pixels per unit, (`ox`, `oy`) = where the picture's (0, 0) is. */
function cutAround(art: HTMLCanvasElement, px: number, ox: number, oy: number, margin: number, stand: boolean): Sheet {
  const { width: w, height: h } = art, r = margin * px;
  const rim = canvas(w, h), a = rim.getContext("2d")!;
  for (let i = 0; i < 20; i++) a.drawImage(art, Math.cos((i / 20) * TAU) * r, Math.sin((i / 20) * TAU) * r);
  // read the outline from a small copy
  const k = 1 / 3, small = canvas(w * k, h * k), s = small.getContext("2d", { willReadFrequently: true })!;
  s.imageSmoothingQuality = "high";
  s.drawImage(rim, 0, 0, small.width, small.height);
  const data = s.getImageData(0, 0, small.width, small.height).data;
  const loops = traceEdges((x, y) => data[(y * small.width + x) * 4 + 3], small.width, small.height).filter((l) => Math.abs(area(l)) > 14).map((l) => simplify(l, 0.22));
  const page = canvas(w, h), c = page.getContext("2d")!;
  c.fillStyle = paperWhite;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "rgba(92,58,86,0.3)";
  c.lineWidth = Math.max(2, px * 0.008);
  c.beginPath();
  for (const l of loops) { l.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x / k, y / k)); c.closePath(); }
  c.stroke();
  c.shadowColor = "rgba(72,38,66,0.34)";
  c.shadowBlur = r * 0.9;
  c.shadowOffsetY = r * 0.3;
  c.drawImage(art, 0, 0);
  const map = finish(page);
  // the picture has y down; turning it up also turns the loops the other way round
  const up = loops.map((l) => l.map(([x, y]): Pt => [x / k / px - ox, oy - y / k / px]));
  const solid = up.reduce((big, l) => (Math.abs(area(l)) > Math.abs(big) ? area(l) : big), 0) > 0 ? up : up.map((l) => l.reverse());
  const geo = cutCard(solid, [-ox, oy - h / px, w / px, h / px]), b = geo.boundingBox!.clone();
  if (stand) geo.translate(0, -b.min.y - margin * 0.5, 0);
  let l = 9, rr = -9;
  const p = geo.attributes.position, low = b.min.y + (b.max.y - b.min.y) * 0.07;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < low) { l = Math.min(l, p.getX(i)); rr = Math.max(rr, p.getX(i)); }
  return { geo, map, foot: [rr - l, (rr + l) / 2] };
}

const sheets = new Map<string, Sheet>();
const kept = (key: string, make: () => Sheet) => { let s = sheets.get(key); if (!s) sheets.set(key, (s = make())); return s; };

/** Light falls on the top of a cut-out and fades towards its foot. */
function light(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "rgba(255,255,255,0.2)");
  g.addColorStop(0.45, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(96,50,96,0.14)");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.shadowColor = "transparent";
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** A pop-up in a unit box: centred on x = 0, standing on y = 0. */
export const propSheet = (id: PropId) => kept(id, () => {
  const pad = 0.06, S = coarse() ? 336 : 450, px = S / (1 + pad * 2), c = canvas(S, S), ctx = c.getContext("2d")!;
  ctx.setTransform(px, 0, 0, -px, pad * px, S - pad * px);
  CUTOUTS[id](painter(ctx, px));
  light(ctx, S, S);
  return cutAround(c, px, 0.5 + pad, 1 + pad, 0.03, true);
});

/** One strip of scenery, as wide as the page. */
export const stageSheet = (id: Exclude<StageId, "none">, which: "back" | "front") => kept(`${id}:${which}`, () => {
  const strip = STAGE_ART[id][which], w = STRIP_W + 0.04, h = strip.h + 0.04, px = (coarse() ? 780 : 1050) / w, c = canvas(w * px, h * px), ctx = c.getContext("2d")!;
  ctx.setTransform(px, 0, 0, -px, (w / 2) * px, c.height - 0.02 * px);
  ctx.beginPath();
  ctx.rect(-STRIP_W / 2 + 0.01, 0, STRIP_W - 0.02, strip.h + 0.02);
  ctx.clip();
  paintStrip(ctx, strip, px);
  light(ctx, c.width, c.height);
  return cutAround(c, px, w / 2, strip.h + 0.02, 0.01, true);
});


/* ------------------------------------------------------------------ plain card: signs, photos, the ticket */

const arc = (x: number, y: number, r: number, from: number, to: number, n = 6): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const a = (from + ((to - from) * i) / n) * TAU; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
const cards = new Map<string, THREE.BufferGeometry>();
/** A card of w × h standing on y = 0, with rounded corners and, for tickets, a bite out of each side. */
export function cardGeometry(w: number, h: number, round = Math.min(w, h) * 0.32, notch = 0) {
  const key = [w, h, round, notch].join();
  let g = cards.get(key);
  if (!g) {
    const x = w / 2, bite = (side: number): Pt[] => (notch ? arc(side * x, h / 2, notch, side > 0 ? 0.75 : 0.25, side > 0 ? 0.25 : -0.25, 8) : []);
    const loop = [...arc(x - round, round, round, 0.75, 1), ...bite(1), ...arc(x - round, h - round, round, 0, 0.25), ...arc(round - x, h - round, round, 0.25, 0.5), ...bite(-1), ...arc(round - x, round, round, 0.5, 0.75)];
    cards.set(key, (g = cutCard([loop], [-x, 0, w, h])));
  }
  return g;
}

/* ------------------------------------------------------------------ page prints */

export type WallContent =
  | { kind: "page"; page: AskPage; num: number; total: number }
  | { kind: "question" }
  | { kind: "done" };

/** The standing page: the words of one spread (kept in the top ~60%, pop-ups stand in front of the rest). */
export function wallTexture(doc: AskDoc, content: WallContent, stage?: StageId) {
  const W = 1024, H = 1024;
  const size = coarse() ? 768 : W, c = canvas(size, size);
  const ctx = c.getContext("2d")!;
  ctx.scale(size / W, size / H);
  const accent = tintOf(COVER_BY_ID[doc.cover.color]);
  paperBase(ctx, W, H, doc);
  const set = stage && stage !== "none" ? STAGE_ART[stage] : null;
  if (set) {
    const sky = ctx.createLinearGradient(0, H * 0.42, 0, H);
    sky.addColorStop(0, set.wash + "00");
    sky.addColorStop(0.7, set.wash);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
  }
  shadeFold(ctx, W, H, "bottom", true);
  const { fam, weight } = fontFamily(doc.font);
  const body = getComputedStyle(document.documentElement).getPropertyValue("--font-body").trim() || "sans-serif";
  // scenery hides the foot of the page and border drawings its corners, so the words draw in a little
  const x = W / 2, w = doc.frame && !["clean", "double"].includes(doc.frame) ? W - 260 : W - 200;
  if (set) { ctx.translate(x * 0.16, 14); ctx.scale(0.84, 0.84); }

  if (content.kind === "page") {
    const p = content.page;
    let y = 110;
    if (p.kind === "quiz") {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(x - 90, 78, 180, 56, 28);
      ctx.fill();
      ctx.font = `700 38px ${body}`;
      ctx.fillStyle = COVER_BY_ID[doc.cover.color].pale ? INK : COVER_BY_ID[doc.cover.color].ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ควิซ ♡", x, 107);
      y = 160;
      const bottom = textBlock(ctx, p.title || "คำถาม?", { x, y, w, size: 84, min: 48, maxLines: 3, font: fam, weight, color: INK });
      ctx.font = `600 44px ${body}`;
      ctx.fillStyle = "rgba(59,47,74,0.85)";
      ctx.fillText("แตะคำตอบที่ป๊อปขึ้นมาข้างล่าง", x, Math.max(520, bottom + 50), w);
    } else if (p.kind === "count") {
      y = textBlock(ctx, p.title, { x, y, w, size: 64, min: 40, maxLines: 2, font: fam, weight, color: INK });
      const n = daysSince(p.since);
      ctx.font = `${weight} ${n === null ? 120 : 190}px ${fam}`;
      ctx.fillStyle = accent;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const num = n === null ? "? วัน" : n.toLocaleString("th-TH");
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineJoin = "round";
      ctx.strokeText(num, x, y + 120);
      ctx.fillText(num, x, y + 120);
      if (n !== null) {
        ctx.font = `${weight} 56px ${fam}`;
        ctx.fillStyle = INK;
        ctx.fillText("วัน", x, y + 250);
      }
      textBlock(ctx, p.body, { x, y: y + 300, w, size: 42, min: 30, maxLines: 2, font: body, weight: 500, color: "rgba(59,47,74,0.8)" });
    } else {
      y = textBlock(ctx, p.title, { x, y, w, size: 88, min: 50, maxLines: 3, font: fam, weight, color: INK, maxH: set ? 330 : undefined });
      textBlock(ctx, p.body, { x, y: y + 24, w: w - 40, size: 54, min: 32, maxLines: set ? 5 : 4, font: body, weight: 500, color: INK, maxH: set ? Math.max(150, 740 - y) : undefined });
    }
    if (!set) {
      ctx.font = `600 36px ${body}`;
      ctx.fillStyle = "rgba(59,47,74,0.7)";
      ctx.textAlign = "center";
      ctx.fillText(`${content.num} / ${content.total}`, x, H - 70);
    }
  } else if (content.kind === "question") {
    // hearts sprinkle
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < 10; i++) {
      const pen = new CanvasPen(), s = 30 + (i % 3) * 16;
      heart(pen, 0, 0, s);
      ctx.save();
      ctx.translate(120 + ((i * 271) % 780), 90 + ((i * 157) % 300));
      ctx.scale(1, -1);
      ctx.fill(pen.solid);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    textBlock(ctx, doc.question.text || "คำถามของคุณ?", { x, y: 170, w, size: 120, min: 64, maxLines: 3, font: fam, weight, color: INK, lh: 1.45 });
  } else {
    const y = textBlock(ctx, doc.done.title || "เย้!", { x, y: 120, w, size: 96, min: 56, maxLines: 2, font: fam, weight, color: INK });
    textBlock(ctx, doc.done.body, { x, y: y + 20, w: w - 40, size: 46, min: 32, maxLines: 3, font: body, weight: 500, color: "rgba(59,47,74,0.8)" });
  }
  return finish(c);
}

const floorCache = new Map<string, THREE.CanvasTexture>();
/** The lying page: plain paper with a soft frame, or the ground of its scenery. */
export function floorTexture(doc: AskDoc, stage?: StageId) {
  const key = [doc.paper, tintOf(COVER_BY_ID[doc.cover.color]), doc.frame, doc.print, stage].join("|");
  let t = floorCache.get(key);
  if (!t) {
    const c = canvas(512, 512), ctx = c.getContext("2d")!;
    ctx.scale(0.5, 0.5);
    paperBase(ctx, 1024, 1024, doc, stage ?? "none");
    shadeFold(ctx, 1024, 1024, "top", true);
    t = finish(c);
    if (floorCache.size > 24) floorCache.delete(floorCache.keys().next().value!);
    floorCache.set(key, t);
  }
  return t;
}

/* ------------------------------------------------------------------ cover */

export function coverTexture(doc: AskDoc) {
  const W = 1024, H = 1024;
  const size = coarse() ? 768 : W, c = canvas(size, size);
  const ctx = c.getContext("2d")!;
  ctx.scale(size / W, size / H);
  const cv = COVER_BY_ID[doc.cover.color], tint = tintOf(cv), bare = doc.cover.label === "none";
  ctx.fillStyle = cv.color;
  ctx.fillRect(0, 0, W, H);
  if (doc.cover.skin && doc.cover.skin !== "foil") skin(ctx, doc.cover.skin, W, H, !!cv.pale);
  ctx.globalAlpha = 0.28;
  pattern(ctx, doc.cover.pattern, W, H, cv.accent);
  ctx.globalAlpha = 1;
  if (doc.cover.skin === "foil") skin(ctx, "foil", W, H, !!cv.pale);
  shadeFold(ctx, W, H, "top", false);
  // label
  const { path, w, h, y: dy } = label(doc.cover.label), my = doc.cover.label === "heart" ? 500 : 510;
  ctx.save();
  ctx.translate(W / 2, my);
  if (!bare) {
    ctx.fillStyle = "#FFFFFF";
    ctx.shadowColor = "rgba(59,47,74,0.24)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fill(path);
    ctx.shadowColor = "transparent";
    // stitches just inside the edge, drawn as a wide line that the label itself cuts off
    ctx.strokeStyle = tint;
    if (doc.cover.label === undefined) { ctx.setLineDash([16, 12]); ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-336, -194, 672, 388, 44); ctx.stroke(); }
    else if (doc.cover.label !== "cloud") {
      // the same shape, a little smaller
      ctx.lineWidth = 6; ctx.setLineDash([16, 12]); ctx.save(); ctx.scale(0.93, 0.89);
      if (doc.cover.label === "scallop") { ctx.beginPath(); ctx.roundRect(-w / 2 - 20, -h / 2 + dy - 18, w + 40, h + 36, 60); ctx.stroke(); } else ctx.stroke(path);
      ctx.restore();
    }
    ctx.setLineDash([]);
  }
  ctx.restore();
  const { fam, weight } = fontFamily(doc.font);
  const body = getComputedStyle(document.documentElement).getPropertyValue("--font-body").trim() || "sans-serif";
  // title (+ "ถึง …") as one block, centred in the label whatever the number of lines
  const title = doc.cover.title || "ถึงเธอ";
  const to = doc.card.to.trim() ? `ถึง ${doc.card.to.trim()}` : "";
  const gap = 14, ink = bare ? cv.ink : INK;
  if (bare) { ctx.shadowColor = cv.pale || cv.ink !== "#FFFFFF" ? "rgba(255,255,255,0.7)" : "rgba(40,10,40,0.35)"; ctx.shadowBlur = 14; }
  const sOpt = { x: W / 2, y: 0, w, size: 52, min: 34, maxLines: 1, font: body, weight: 600, color: bare ? ink : "rgba(59,47,74,0.75)" };
  const sh = to ? gap + textBlock(ctx, to, { ...sOpt, dry: true }) : 0;
  const tOpt = { x: W / 2, y: 0, w, size: bare ? 132 : 104, min: 56, maxLines: 2, font: fam, weight, color: ink, lh: 1.35, maxH: doc.cover.label ? h - sh : undefined };
  const th = textBlock(ctx, title, { ...tOpt, dry: true });
  const y = textBlock(ctx, title, { ...tOpt, y: my + dy - (th + sh) / 2 });
  if (to) textBlock(ctx, to, { ...sOpt, y: y + gap });
  ctx.shadowColor = "transparent";
  if (doc.cover.tie === "washi") {
    for (const [x, ty, turn, color] of [[96, 96, -0.78, "#FFD98A"], [W - 96, 96, 0.78, "#FFB3C7"], [W - 100, H - 100, -0.78, "#A9DBC3"], [100, H - 100, 0.78, "#C6AEF2"]] as [number, number, number, string][]) {
      ctx.save(); ctx.translate(x, ty); ctx.rotate(turn); ctx.globalAlpha = 0.94; ctx.fillStyle = color; ctx.shadowColor = "rgba(59,47,74,0.25)"; ctx.shadowBlur = 8; ctx.fillRect(-190, -38, 380, 76); ctx.shadowColor = "transparent"; ctx.fillStyle = "rgba(255,255,255,0.75)";
      for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.arc(i * 36, (i % 2 ? 1 : -1) * 15, 8, 0, TAU); ctx.fill(); }
      ctx.restore();
    }
  }
  ctx.font = `600 34px ${body}`;
  ctx.fillStyle = cv.ink;
  ctx.globalAlpha = 0.75;
  ctx.textAlign = "center";
  ctx.fillText("presentmellow", W / 2, H - 80);
  ctx.globalAlpha = 1;
  return finish(c);
}

/* ------------------------------------------------------------------ signs (quiz choices, yes/no) */

/** Label text centred in its box (textBlock draws from the top; this wraps it to sit in the middle). */
export function centeredLabel(text: string, opts: { bg: string; color: string; font: FontId; w: number; h: number; border?: string }) {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = Math.round((S * opts.h) / opts.w);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = opts.bg;
  ctx.fillRect(0, 0, c.width, c.height);
  if (opts.border) {
    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(16, 16, c.width - 32, c.height - 32, Math.min(c.width, c.height) * 0.26);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const { fam, weight } = fontFamily(opts.font);
  const max = Math.min(110, c.height * 0.4);
  let size = max, lines: string[] = [];
  // Prefer one line at a reasonable size; fall back to two smaller lines.
  for (; size >= max * 0.62; size -= 4) {
    ctx.font = `${weight} ${size}px ${fam}`;
    lines = wrapText(ctx, text, c.width - 80);
    if (lines.length === 1) break;
  }
  if (lines.length !== 1) {
    for (size = max; size >= 28; size -= 4) {
      ctx.font = `${weight} ${size}px ${fam}`;
      lines = wrapText(ctx, text, c.width - 80);
      if (lines.length <= 2 && lines.length * size * 1.3 <= c.height - 50) break;
    }
  }
  const lh = size * 1.3;
  ctx.fillStyle = opts.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, c.width / 2, c.height / 2 + (i - (Math.min(2, lines.length) - 1) / 2) * lh));
  return finish(c);
}

/* ------------------------------------------------------------------ polaroids */

const imgCache = new Map<string, Promise<HTMLImageElement | null>>();
export function loadImage(url: string) {
  let p = imgCache.get(url);
  if (!p) {
    p = new Promise((res) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => res(img);
      img.onerror = () => res(null);
      img.src = url;
    });
    // Share concurrent loads without retaining full-size decoded photos after drawing.
    imgCache.set(url, p);
    void p.finally(() => imgCache.delete(url));
  }
  return p;
}

/** White-framed photo; the picture is drawn in once it loads (texture updates in place). */
export const POLAROID_W = 0.853;
export function polaroidTexture(url: string | null, caption: string, font: FontId, tint: string, hint: boolean) {
  const W = 512, H = 600;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const t = finish(c);
  const paint = (img: HTMLImageElement | null) => {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);
    const px = 34, py = 34, pw = W - 68, ph = 432;
    if (img) {
      const s = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
      const sw = pw / s, sh = ph / s;
      ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, px, py, pw, ph);
    } else {
      ctx.fillStyle = tint;
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      const pen = new CanvasPen();
      heart(pen, 0, 0, 120);
      ctx.save(); ctx.translate(W / 2, py + ph / 2); ctx.scale(1, -1); ctx.fill(pen.solid); ctx.restore();
      if (!url && hint) {
        ctx.font = `600 30px sans-serif`;
        ctx.fillStyle = "rgba(59,47,74,0.6)";
        ctx.textAlign = "center";
        ctx.fillText("ใส่รูปของคุณ", W / 2, py + ph / 2 + 110);
      }
    }
    if (caption) {
      const { fam, weight } = fontFamily(font);
      textBlock(ctx, caption, { x: W / 2, y: 476, w: W - 60, size: 44, min: 26, maxLines: 2, font: fam, weight, color: INK, lh: 1.25 });
    }
    t.needsUpdate = true;
  };
  paint(null);
  if (url) void loadImage(url).then(paint);
  return t;
}

/* ------------------------------------------------------------------ ticket */

export const TICKET_W = 1.0, TICKET_H = 0.48;
export function ticketTexture(doc: AskDoc) {
  const c = canvas(1024, (1024 * TICKET_H) / TICKET_W);
  drawTicket(c.getContext("2d")!, c.width, c.height, doc, { to: doc.card.to.trim(), from: doc.card.from.trim() });
  return finish(c);
}
