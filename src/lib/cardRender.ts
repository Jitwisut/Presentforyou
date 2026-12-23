"use client";
// One renderer for a card face (cover / inside left / inside right): used by the editor canvas,
// the 3D card textures and image export, so all of them look the same.
import { FACE_ASPECT, tileOf, type CardDoc, type Face, type InkId, type Layer } from "./card";
import type { PropId } from "./ask";
import { drawDoodle, type DoodleId } from "./doodles";
import { outline, paintFrame, paintTile, trace } from "./stripArt";
import { fontFamily, loadImage } from "./stripRender";

export interface LayerBox { i: number; cx: number; cy: number; w: number; h: number; turn: number }

const INK = "#3B2F4A";

let art: typeof import("@/components/card/cardArt") | null = null;
/** The newer drawings, fetched once a card (or the editor's picker) needs them. */
export const loadArt = async () => (art ??= await import("@/components/card/cardArt"));
const needsArt = (f: Face) => !!(f.skin || f.art || f.frame || f.layers.some((l) => l.kind?.startsWith("p:")));

/** Wait for every photo, font and drawing a face uses, so the first render is complete. */
export async function preloadFace(face: Face) {
  const srcs = face.layers.filter((l) => l.t === "photo" && l.src).map((l) => l.src!);
  const fonts = new Set(face.layers.filter((l) => l.t === "text").map((l) => l.font ?? "mali"));
  await Promise.allSettled([
    ...(needsArt(face) ? [loadArt()] : []),
    ...srcs.map(loadImage),
    ...[...fonts].map((id) => {
      const { family, weight } = fontFamily(id);
      return document.fonts.load(`${weight} 40px ${family}`, "กขabc");
    }),
  ]);
}

function pattern(ctx: CanvasRenderingContext2D, W: number, H: number, kind: number, tint = "#FFFFFF") {
  if (!kind) return;
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = tint;
  ctx.strokeStyle = tint;
  const step = W / 9;
  if (kind === 2) {
    ctx.lineWidth = step / 3;
    for (let x = -H; x < W + H; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.stroke(); }
  } else if (kind === 5) {
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (((x / step) + (y / step)) % 2 < 1) ctx.fillRect(x, y, step, step);
  } else {
    let s = 7;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const n = kind === 1 ? 0 : 46;
    if (kind === 1) {
      for (let y = step / 2; y < H; y += step) for (let x = ((y / step) % 2) * step / 2; x < W; x += step) { ctx.beginPath(); ctx.arc(x, y, step / 8, 0, 7); ctx.fill(); }
    }
    for (let i = 0; i < n; i++) {
      const x = rnd() * W, y = rnd() * H, r = W * (0.006 + rnd() * 0.012);
      if (kind === 3) { ctx.save(); ctx.translate(x, y); drawShape(ctx, "heart", r * 2.2, tint, false); ctx.restore(); }
      else if (kind === 6) { ctx.fillStyle = ["#FFE066", "#F48FB1", "#6FA8F5", "#7FC8A9"][i % 4]; ctx.save(); ctx.translate(x, y); ctx.rotate(rnd() * 3); ctx.fillRect(-r, -r / 2, r * 2, r); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    }
  }
  ctx.restore();
}

/** Draw one of the built-in stickers centred on the origin; `r` is its half-size. */
export function drawShape(ctx: CanvasRenderingContext2D, kind: string, r: number, color: string, outline = true) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1, r * 0.08);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const fin = () => { ctx.fill(); if (outline) ctx.stroke(); };
  ctx.beginPath();
  switch (kind) {
    case "heart":
      ctx.moveTo(0, r * 0.85);
      ctx.bezierCurveTo(-r * 1.3, r * 0.05, -r * 0.9, -r * 0.95, 0, -r * 0.35);
      ctx.bezierCurveTo(r * 0.9, -r * 0.95, r * 1.3, r * 0.05, 0, r * 0.85);
      fin(); break;
    case "star":
    case "sparkle": {
      const pts = kind === "star" ? 5 : 4, inner = kind === "star" ? 0.45 : 0.22;
      for (let i = 0; i < pts * 2; i++) {
        const a = (i * Math.PI) / pts - Math.PI / 2, rr = i % 2 ? r * inner : r;
        if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); fin(); break;
    }
    case "flower":
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5;
        ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.45, 0, 7); fin();
      }
      ctx.fillStyle = "#FFE066"; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, 7); fin(); break;
    case "cloud":
      ctx.arc(-r * 0.5, r * 0.1, r * 0.4, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(-r * 0.1, -r * 0.2, r * 0.5, Math.PI, 0);
      ctx.arc(r * 0.5, r * 0.1, r * 0.4, Math.PI * 1.5, Math.PI * 0.5);
      ctx.closePath(); fin(); break;
    case "moon":
      ctx.arc(0, 0, r * 0.9, Math.PI * 0.3, Math.PI * 1.7);
      ctx.arc(r * 0.35, 0, r * 0.7, Math.PI * 1.55, Math.PI * 0.45, true);
      ctx.closePath(); fin(); break;
    case "snowflake":
      ctx.strokeStyle = color; ctx.lineWidth = r * 0.14;
      for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(-Math.cos(a) * r, -Math.sin(a) * r); }
      ctx.stroke(); break;
    case "balloon":
      ctx.ellipse(0, -r * 0.2, r * 0.6, r * 0.75, 0, 0, 7); fin();
      ctx.beginPath(); ctx.moveTo(0, r * 0.55); ctx.quadraticCurveTo(r * 0.2, r * 0.8, 0, r); ctx.stroke(); break;
    case "gift":
      ctx.rect(-r * 0.8, -r * 0.4, r * 1.6, r * 1.2); fin();
      ctx.fillStyle = "#FFFFFF"; ctx.fillRect(-r * 0.12, -r * 0.4, r * 0.24, r * 1.2);
      ctx.beginPath(); ctx.rect(-r * 0.9, -r * 0.7, r * 1.8, r * 0.3); ctx.fillStyle = color; fin();
      ctx.fillStyle = "#FFFFFF"; ctx.fillRect(-r * 0.12, -r * 0.7, r * 0.24, r * 0.3); break;
    case "tree":
      for (let i = 0; i < 3; i++) {
        const y = -r * 0.8 + i * r * 0.5, w = r * (0.5 + i * 0.3);
        ctx.beginPath(); ctx.moveTo(0, y - r * 0.3); ctx.lineTo(w, y + r * 0.4); ctx.lineTo(-w, y + r * 0.4); ctx.closePath(); fin();
      }
      ctx.fillStyle = "#A9744F"; ctx.fillRect(-r * 0.12, r * 0.6, r * 0.24, r * 0.3); break;
  }
  ctx.restore();
}

const FOILS: Partial<Record<InkId, string[]>> = {
  gold: ["#B8832F", "#FFE9A6", "#D9A441", "#FFF6D2", "#B8832F"], rose: ["#C06C7C", "#FFDDD6", "#D88B93", "#FFEDE6", "#B9606F"], silver: ["#8E97A8", "#FFFFFF", "#B4BDCC", "#F6F9FF", "#8791A3"],
  rainbow: ["#FF7F9F", "#FFB45E", "#FFE066", "#7FD49B", "#6FA8F5", "#B08CF0"],
};
/** One line of dressed-up lettering around (0, y). */
function letter(ctx: CanvasRenderingContext2D, ink: InkId, text: string, y: number, fs: number, w: number, color: string) {
  ctx.save();
  ctx.lineJoin = "round";
  const foil = FOILS[ink];
  if (foil) {
    const g = ctx.createLinearGradient(-w / 2, y - fs * 0.6, w / 2, y + fs * 0.6);
    foil.forEach((c, i) => g.addColorStop(i / (foil.length - 1), c));
    ctx.shadowColor = "rgba(45,25,40,0.35)"; ctx.shadowBlur = fs * 0.06; ctx.shadowOffsetY = fs * 0.04;
    ctx.strokeStyle = ink === "rainbow" ? "#FFFFFF" : foil[0]; ctx.lineWidth = fs * (ink === "rainbow" ? 0.16 : 0.035);
    ctx.strokeText(text, 0, y);
    ctx.shadowColor = "transparent"; ctx.fillStyle = g;
  } else if (ink === "outline") {
    ctx.shadowColor = "rgba(59,47,74,0.28)"; ctx.shadowBlur = fs * 0.1; ctx.shadowOffsetY = fs * 0.04;
    ctx.strokeStyle = color.toUpperCase() === "#FFFFFF" ? INK : "#FFFFFF"; ctx.lineWidth = fs * 0.24; ctx.strokeText(text, 0, y);
    ctx.shadowColor = "transparent";
  } else if (ink === "shadow") { ctx.shadowColor = "rgba(59,30,60,0.45)"; ctx.shadowBlur = fs * 0.16; ctx.shadowOffsetY = fs * 0.07; }
  else if (ink === "pop") {
    ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = fs * 0.2; ctx.strokeText(text, 0, y); ctx.strokeText(text, fs * 0.05, y + fs * 0.07);
    ctx.globalAlpha = 0.42;
    for (let i = 5; i > 0; i--) ctx.fillText(text, i * fs * 0.012, y + i * fs * 0.017);
    ctx.globalAlpha = 1;
  } else if (ink === "neon") {
    ctx.shadowColor = color.toUpperCase() === "#FFFFFF" ? "#FF6FC4" : color; ctx.shadowBlur = fs * 0.4;
    ctx.fillText(text, 0, y); ctx.fillText(text, 0, y);
    ctx.shadowBlur = fs * 0.12; ctx.fillStyle = "#FFFFFF";
  }
  ctx.fillText(text, 0, y);
  ctx.restore();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const seg = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("th", { granularity: "word" }) : null;
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    const words = seg ? [...seg.segment(para)].map((s) => s.segment) : para.split(/(?<= )/);
    let line = "";
    for (const w of words) {
      if (line && ctx.measureText(line + w).width > maxW) { lines.push(line.trimEnd()); line = w.trimStart(); } else line += w;
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

/**
 * Draw a face onto `ctx` (size W x W*FACE_ASPECT). Returns the box of each layer, for hit-testing.
 * Photos not yet loaded are skipped (call preloadFace first).
 */
export function renderFace(ctx: CanvasRenderingContext2D, W: number, face: Face, selected = -1): LayerBox[] {
  const H = W * FACE_ASPECT;
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, face.c1);
  g.addColorStop(1, face.c2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const tile = tileOf(face.pattern);
  if (tile) {
    const k = W / 620;
    ctx.save();
    ctx.globalAlpha = face.tint ? 0.42 : 0.34;
    ctx.scale(k, k);
    paintTile(ctx, tile, face.tint ?? "#FFFFFF", W / k, H / k);
    ctx.restore();
  } else pattern(ctx, W, H, face.pattern, face.tint);
  if (art && face.skin) art.drawSkin(ctx, face.skin, W, H);
  if (art && face.art) art.drawScenery(ctx, face.art, W, H);
  if (art && face.frame) art.drawFrame(ctx, face.frame, W, H, face.tint);

  const boxes: LayerBox[] = [];
  face.layers.forEach((l: Layer, i) => {
    const cx = (l.x / 100) * W, cy = (l.y / 100) * H;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((l.turn * Math.PI) / 180);
    let w = (l.size / 100) * W, h = w;
    if (l.t === "sticker" && l.kind) {
      if (l.kind.startsWith("e:")) {
        ctx.font = `${w}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(l.kind.slice(2), 0, w * 0.06);
      } else if (l.kind.startsWith("d:")) drawDoodle(ctx, l.kind.slice(2) as DoodleId, 0, 0, w, 0, l.color ?? "#F48FB1");
      else if (l.kind.startsWith("p:")) art?.drawCutout(ctx, l.kind.slice(2) as PropId, w);
      else drawShape(ctx, l.kind, w / 2, l.color ?? "#F48FB1");
    } else if (l.t === "photo" && l.src) {
      const img = loadedImages.get(l.src);
      if (img && l.cut) {
        // cut to a shape: the photo fills a box 4 wide and at most 5 high
        h = w * Math.min(1.25, Math.max(l.cut === "rect" || l.cut === "round" ? 0.6 : 1, img.height / img.width));
        const fit = Math.max(w / img.width, h / img.height), shape = outline(l.cut, w, h);
        ctx.save();
        ctx.translate(-w / 2, -h / 2);
        ctx.beginPath(); trace(ctx, shape);
        ctx.shadowColor = "rgba(59,47,74,.3)"; ctx.shadowBlur = W * 0.015; ctx.shadowOffsetY = W * 0.005; ctx.fillStyle = "#FFFFFF"; ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.save(); ctx.clip(); ctx.drawImage(img, (w - img.width * fit) / 2, (h - img.height * fit) / 2, img.width * fit, img.height * fit); ctx.restore();
        if (l.rim) paintFrame(ctx, l.rim, face.tint ?? "#F48FB1", l.cut, w, h);
        ctx.restore();
      } else if (img) {
        const ih = (img.height / img.width) * w, pad = w * 0.05;
        h = ih + pad * 2.8; w += pad * 2;
        ctx.fillStyle = "#FFFFFF";
        ctx.shadowColor = "rgba(59,47,74,.3)"; ctx.shadowBlur = W * 0.015; ctx.shadowOffsetY = W * 0.005;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.shadowColor = "transparent";
        ctx.drawImage(img, -w / 2 + pad, -h / 2 + pad, w - pad * 2, ih);
        if (l.rim) { ctx.save(); ctx.translate(-w / 2 + pad, -h / 2 + pad); paintFrame(ctx, l.rim, face.tint ?? "#F48FB1", "rect", w - pad * 2, ih); ctx.restore(); }
      }
    } else if (l.t === "text") {
      const { family, weight } = fontFamily(l.font ?? "mali");
      const fs = (l.size / 100) * W;
      ctx.font = `${weight} ${fs}px ${family}`;
      ctx.fillStyle = l.color ?? INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const maxW = ((l.w ?? 80) / 100) * W;
      const lines = wrap(ctx, l.text ?? "", maxW);
      const lh = fs * 1.45;
      w = Math.max(fs, ...lines.map((t) => ctx.measureText(t).width));
      lines.forEach((t, n) => { const y = (n - (lines.length - 1) / 2) * lh; if (l.ink) letter(ctx, l.ink, t, y, fs, w, l.color ?? INK); else ctx.fillText(t, 0, y); });
      h = lh * lines.length;
    }
    ctx.restore();
    boxes.push({ i, cx, cy, w, h, turn: l.turn });
    if (i === selected) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((l.turn * Math.PI) / 180);
      ctx.strokeStyle = "#9F86E8";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12);
      ctx.restore();
    }
  });

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const s of face.ink) {
    ctx.strokeStyle = s.c;
    ctx.lineWidth = (s.w / 1000) * W;
    ctx.beginPath();
    for (let k = 0; k < s.p.length; k += 2) {
      const x = (s.p[k] / 1000) * W, y = (s.p[k + 1] / 1000) * W;
      if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      if (s.p.length === 2) ctx.lineTo(x + 0.1, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  return boxes;
}

// Filled by preloadImages(); renderFace draws only photos that are already here.
const loadedImages = new Map<string, HTMLImageElement>();
export async function preloadImages(face: Face) {
  await Promise.allSettled(
    face.layers.filter((l) => l.t === "photo" && l.src && !loadedImages.has(l.src)).map(async (l) => loadedImages.set(l.src!, await loadImage(l.src!))),
  );
}

/** What lies on top of a page without being part of it: the tie on the cover, the pop-up over the fold. */
export async function drawExtras(ctx: CanvasRenderingContext2D, doc: Pick<CardDoc, "tie" | "pop"> & { faces: { cover: { c1: string } } }, key: "cover" | "left" | "right", W: number) {
  if (key === "cover" ? !doc.tie : !doc.pop) return;
  const { drawPop, drawTie } = await loadArt();
  if (key === "cover") drawTie(ctx, doc.tie!, W, doc.faces.cover.c1);
  else drawPop(ctx, doc.pop!, W, key === "left" ? W : 0, W * FACE_ASPECT);
}
