// Flat decoration for the book: page borders and prints, and what the cover is made of. No three.js, so the editor can
// show true little samples of every choice.
import { COVER_BY_ID, tintOf, type AskDoc, type PageFrame, type SkinId, type StageId } from "@/lib/ask";
import { drawDoodle } from "@/lib/doodles";
import type { TrimId } from "@/lib/strip";
import { drawTrim, paintTile } from "@/lib/stripArt";
import { CanvasPen, TAU, heart, star } from "./pen";
import { STAGE_ART } from "./stages";

export const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  return c;
};

/* ------------------------------------------------------------------ pages */

const layers = new Map<string, HTMLCanvasElement>();
/** Border drawings are the photo strip's, a little smaller. They have soft shadows, so a finished one is kept for the next page. */
function border(ctx: CanvasRenderingContext2D, id: TrimId, W: number, H: number) {
  let c = layers.get(id);
  if (!c) {
    const k = 0.66, l = (c = canvas(768, 768)).getContext("2d")!;
    l.scale((768 / W) * k, (768 / H) * k);
    drawTrim(l, id, W / k, H / k);
    layers.set(id, c);
  }
  ctx.drawImage(c, 0, 0, W, H);
}
/** Garlands hang from the top of the standing page; lying down they would only fill the fold. */
const HANGING: PageFrame[] = ["lights", "flags", "snow"];

export function paperBase(ctx: CanvasRenderingContext2D, W: number, H: number, doc: AskDoc, floor?: StageId) {
  const accent = tintOf(COVER_BY_ID[doc.cover.color]), stage = floor && floor !== "none" ? STAGE_ART[floor] : null, frame = doc.frame;
  ctx.fillStyle = stage ? stage.ground : doc.paper;
  ctx.fillRect(0, 0, W, H);
  if (stage) {
    ctx.globalAlpha = 0.8;
    for (let i = 0; i < 34; i++) { const [id, color] = stage.bits[i % stage.bits.length]; drawDoodle(ctx, id, 60 + ((i * 337) % (W - 120)), 230 + ((i * 211) % (H - 300)), 34 + (i % 4) * 9, ((i * 7) % 10) / 10 - 0.5, color); }
    ctx.globalAlpha = 1;
  } else if (doc.print) {
    ctx.globalAlpha = 0.16;
    paintTile(ctx, doc.print, accent, W, H);
    ctx.globalAlpha = 1;
  }
  // paper fibre speckle
  ctx.fillStyle = "rgba(59,47,74,0.035)";
  for (let i = 0; i < 900; i++) ctx.fillRect((i * 997) % W, (i * 613) % H, 2, 2);
  if (stage && frame === undefined) return;
  ctx.strokeStyle = accent;
  const line = (inset: number, width: number, r: number) => { ctx.lineWidth = width; ctx.beginPath(); ctx.roundRect(inset, inset, W - inset * 2, H - inset * 2, r); ctx.stroke(); };
  if (frame === undefined || (floor !== undefined && HANGING.includes(frame))) {
    // hand-drawn dashed frame
    ctx.setLineDash([18, 14]);
    ctx.globalAlpha = 0.55;
    line(34, 6, 40);
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  } else if (frame === "double") { ctx.globalAlpha = 0.75; line(30, 9, 44); line(50, 3, 30); ctx.globalAlpha = 1; }
  else if (frame === "lace") {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.5;
    const n = 22, step = (W - 60) / n;
    for (const flip of [0, 1, 2, 3]) {
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate((flip * Math.PI) / 2); ctx.translate(-W / 2, -H / 2);
      for (let i = 0; i < n; i++) { const x = 30 + (i + 0.5) * step; ctx.beginPath(); ctx.arc(x, 30, step / 2, 0, Math.PI); ctx.arc(x, 30, step / 5, Math.PI, 0, true); ctx.fill(); ctx.beginPath(); ctx.arc(x, 62, 4.5, 0, TAU); ctx.fill(); }
      ctx.fillRect(12, 14, W - 24, 12);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } else if (frame !== "clean") border(ctx, frame, W, H);
}

/* ------------------------------------------------------------------ cover */

export function pattern(ctx: CanvasRenderingContext2D, id: AskDoc["cover"]["pattern"], W: number, H: number, color: string) {
  ctx.fillStyle = color;
  if (id === "dots") for (let y = 30, row = 0; y < H; y += 72, row++) for (let x = row % 2 ? 66 : 30; x < W; x += 72) { ctx.beginPath(); ctx.arc(x, y, 11, 0, TAU); ctx.fill(); }
  else if (id === "stripes") for (let x = -H; x < W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 40, 0); ctx.lineTo(x + 40 + H, H); ctx.lineTo(x + H, H); ctx.fill(); }
  else if (id === "gingham") { ctx.save(); ctx.globalAlpha *= 0.6; for (let x = 0; x < W; x += 96) ctx.fillRect(x, 0, 48, H); for (let y = 0; y < H; y += 96) ctx.fillRect(0, y, W, 48); ctx.restore(); }
  else if (id === "hearts" || id === "stars") {
    for (let y = 40, row = 0; y < H; y += 110, row++) for (let x = row % 2 ? 95 : 40; x < W; x += 110) {
      const pen = new CanvasPen();
      if (id === "hearts") heart(pen, 0, 0, 44); else star(pen, 0, 0, 24, 10);
      ctx.save(); ctx.translate(x, y); ctx.scale(1, -1); ctx.fill(pen.solid); ctx.restore();
    }
  } else if (id !== "plain") paintTile(ctx, id, color, W, H);
}

const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** The cloth or paper the cover is bound in, over its colour. */
export function skin(ctx: CanvasRenderingContext2D, id: SkinId, W: number, H: number, pale: boolean) {
  const rnd = dice(41);
  if (id === "linen" || id === "denim") {
    ctx.lineWidth = id === "denim" ? 3 : 2;
    for (let i = 0; i < W; i += 5) { ctx.strokeStyle = `rgba(${i % 10 ? "255,255,255" : "40,20,50"},${0.05 + rnd() * 0.09})`; ctx.beginPath(); if (id === "denim") { ctx.moveTo(i * 2 - H, 0); ctx.lineTo(i * 2, H); } else { ctx.moveTo(i, 0); ctx.lineTo(i, H); ctx.moveTo(0, i); ctx.lineTo(W, i); } ctx.stroke(); }
    if (id === "denim") { ctx.strokeStyle = "#F0B45C"; ctx.lineWidth = 6; ctx.setLineDash([22, 14]); for (const inset of [34, 52]) { ctx.beginPath(); ctx.roundRect(inset, inset, W - inset * 2, H - inset * 2, 36); ctx.stroke(); } ctx.setLineDash([]); }
  } else if (id === "velvet") {
    for (let i = 0; i < 40; i++) { const x = rnd() * W, y = rnd() * H, r = 90 + rnd() * 190, g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i % 2 ? "rgba(255,255,255,0.13)" : "rgba(50,10,50,0.12)"); g.addColorStop(1, "rgba(120,60,110,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  } else if (id === "marble") {
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.fillRect(0, 0, W, H); ctx.lineCap = "round";
    for (let v = 0; v < 9; v++) { let x = rnd() * W, y = -20; ctx.strokeStyle = v % 3 ? `rgba(92,78,120,${0.08 + rnd() * 0.12})` : "rgba(214,170,84,0.6)"; ctx.lineWidth = v % 3 ? 3 + rnd() * 9 : 4; ctx.beginPath(); ctx.moveTo(x, y); while (y < H + 40) { const nx = x + (rnd() - 0.42) * 170, ny = y + 60 + rnd() * 100; ctx.quadraticCurveTo(x + (rnd() - 0.5) * 120, (y + ny) / 2, nx, ny); x = nx; y = ny; } ctx.stroke(); }
  } else if (id === "glitter") {
    for (let i = 0; i < 5200; i++) { ctx.fillStyle = ["rgba(255,255,255,0.75)", "rgba(255,236,170,0.7)", "rgba(60,30,80,0.13)", "rgba(255,190,220,0.6)"][i % 4]; const s = 2 + rnd() * 5; ctx.fillRect(rnd() * W, rnd() * H, s, s); }
    ctx.fillStyle = "#FFFFFF"; for (let i = 0; i < 26; i++) drawDoodle(ctx, "sparkle", rnd() * W, rnd() * H, 26 + rnd() * 30, 0, "#FFFFFF");
  } else if (id === "kraft") {
    ctx.fillStyle = "rgba(196,154,108,0.62)"; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { ctx.fillStyle = i % 3 ? "rgba(90,52,24,0.16)" : "rgba(255,240,214,0.3)"; ctx.fillRect(rnd() * W, rnd() * H, 3 + rnd() * 14, 2); }
  } else {
    // gold foil: a pressed border and corner flowers
    const g = ctx.createLinearGradient(0, 0, W, H); [[0, "#C9912F"], [0.25, "#FBE7A6"], [0.45, "#D9A441"], [0.7, "#FFF3C9"], [1, "#C08A2B"]].forEach(([at, c]) => g.addColorStop(at as number, c as string));
    if (pale) ctx.globalAlpha = 0.95;
    ctx.strokeStyle = ctx.fillStyle = g;
    for (const [inset, wide] of [[44, 10], [66, 4]]) { ctx.lineWidth = wide; ctx.beginPath(); ctx.roundRect(inset, inset, W - inset * 2, H - inset * 2, 30); ctx.stroke(); }
    for (const [x, y] of [[112, 112], [W - 112, 112], [112, H - 112], [W - 112, H - 112]]) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ctx.ellipse(x + Math.cos(a) * 26, y + Math.sin(a) * 26, 22, 9, a, 0, TAU); ctx.closePath(); } ctx.fill(); }
    ctx.globalAlpha = 1;
  }
}

/** The outline of the title label around (0, 0), and how much of it the words may use. */
export function label(id: AskDoc["cover"]["label"]): { path: Path2D; w: number; h: number; y: number } {
  const p = new Path2D(), pen = new CanvasPen();
  const flip = (from: Path2D, sy: number) => { const out = new Path2D(); out.addPath(from, new DOMMatrix([1, 0, 0, sy, 0, 0])); return out; };
  switch (id) {
    case "heart": heart(pen, 0, 0, 720); return { path: flip(pen.solid, -0.84), w: 470, h: 250, y: -45 };
    case "cloud": for (const [x, y, r] of [[-250, 40, 130], [-130, -80, 150], [60, -100, 170], [220, -30, 140], [280, 70, 110], [-40, 60, 190], [120, 90, 150], [-190, 100, 110]]) { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } return { path: p, w: 560, h: 270, y: 5 };
    case "oval": p.ellipse(0, 0, 380, 225, 0, 0, TAU); return { path: p, w: 580, h: 270, y: 0 };
    case "scallop": {
      p.rect(-340, -185, 680, 370);
      const bump = (x: number, y: number) => { p.moveTo(x + 47, y); p.arc(x, y, 47, 0, TAU); };
      for (let i = 0; i <= 9; i++) for (const s of [-1, 1]) bump(-340 + (i * 680) / 9, s * 185);
      for (let i = 1; i < 5; i++) for (const s of [-1, 1]) bump(s * 340, -185 + i * 74);
      return { path: p, w: 610, h: 320, y: 0 };
    }
    case "banner": p.moveTo(-430, -70); p.lineTo(-330, -70); p.lineTo(-330, -130); p.quadraticCurveTo(0, -190, 330, -130); p.lineTo(330, -70); p.lineTo(430, -70); p.lineTo(390, 40); p.lineTo(430, 150); p.lineTo(300, 150); p.lineTo(300, 110); p.quadraticCurveTo(0, 60, -300, 110); p.lineTo(-300, 150); p.lineTo(-430, 150); p.lineTo(-390, 40); p.closePath(); return { path: p, w: 590, h: 205, y: -35 };
    case "arch": p.moveTo(-290, 240); p.lineTo(-290, -10); p.bezierCurveTo(-290, -330, 290, -330, 290, -10); p.lineTo(290, 240); p.closePath(); return { path: p, w: 500, h: 330, y: 15 };
    case "ticket": { const n = 40; p.moveTo(-370, -180); p.lineTo(370, -180); p.lineTo(370, -n); p.arc(370, 0, n, -Math.PI / 2, Math.PI / 2, true); p.lineTo(370, 180); p.lineTo(-370, 180); p.lineTo(-370, n); p.arc(-370, 0, n, Math.PI / 2, -Math.PI / 2, true); p.closePath(); return { path: p, w: 600, h: 310, y: 0 }; }
    default: p.roundRect(-362, -220, 724, 440, 60); return { path: p, w: 604, h: 380, y: 0 };
  }
}
