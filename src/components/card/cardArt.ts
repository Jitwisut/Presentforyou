// The newer drawings a card can carry: landscapes, paper cut-outs, page frames, materials, ties and the pop-up. This file
// is fetched only when a card uses one of them, so plain cards stay light. All drawn by our own code, no pictures from outside.
import type { TrimId } from "@/lib/strip";
import { FACE_ASPECT, type Face, type Pop } from "@/lib/card";
import { drawDoodle } from "@/lib/doodles";
import { drawTrim } from "@/lib/stripArt";
import type { PropId, StageId, TieId } from "@/lib/ask";
import { canvas, skin } from "../ask/art";
import { CUTOUTS } from "../ask/cutouts";
import { painter } from "../ask/pen";
import { STAGE_ART, STRIP_W, paintStrip } from "../ask/stages";
import { TIE_Y, tieColors } from "./tie";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** Finished drawings, newest last; a drag redraws the page many times a second. */
const kept = new Map<string, HTMLCanvasElement>();
function keep(key: string, w: number, h: number, paint: (ctx: Ctx, c: HTMLCanvasElement) => void) {
  let c = kept.get(key);
  if (c) kept.delete(key);
  else paint((c = canvas(w, h)).getContext("2d")!, c);
  kept.set(key, c);
  if (kept.size > 70) kept.delete(kept.keys().next().value!);
  return c;
}

/** A paper cut-out with its white rim, `w` pixels wide around the middle. */
export function drawCutout(ctx: Ctx, id: PropId, w: number, shadow = true) {
  const k = Math.max(1, Math.abs(ctx.getTransform().a) + Math.abs(ctx.getTransform().b)), S = Math.min(640, Math.max(64, Math.ceil((w * k) / 64) * 64));
  const c = keep(`${id}@${S}${shadow}`, S, S, (x) => {
    const pad = S * 0.07, px = S - pad * 2, art = canvas(S, S), a = art.getContext("2d")!;
    a.setTransform(px, 0, 0, -px, pad, S - pad);
    CUTOUTS[id](painter(a, px));
    const white = canvas(S, S), r = white.getContext("2d")!, rim = S * 0.028;
    for (let i = 0; i < 20; i++) r.drawImage(art, Math.cos((i / 20) * TAU) * rim, Math.sin((i / 20) * TAU) * rim);
    r.globalCompositeOperation = "source-in";
    r.fillStyle = "#FFFDF9";
    r.fillRect(0, 0, S, S);
    if (shadow) { x.shadowColor = "rgba(59,47,74,0.34)"; x.shadowBlur = S * 0.026; x.shadowOffsetY = S * 0.012; }
    x.drawImage(white, 0, 0);
    x.shadowColor = "transparent";
    x.drawImage(art, 0, 0);
  });
  ctx.drawImage(c, -w / 2, -w / 2, w, w);
}

/** Hills, sea or a town along the bottom of a page. */
export function drawScenery(ctx: Ctx, id: Exclude<StageId, "none">, W: number, H: number) {
  const tall = Math.round(W * 0.86);
  ctx.drawImage(keep(`${id}#${W}`, W, tall, (x) => {
    const { wash, ground, bits, back, front } = STAGE_ART[id], px = W / (STRIP_W - 0.04), line = tall - W * 0.19;
    const air = x.createLinearGradient(0, 0, 0, line);
    air.addColorStop(0, `${wash}00`);
    air.addColorStop(1, `${wash}CC`);
    x.fillStyle = air;
    x.fillRect(0, 0, W, line);
    x.fillStyle = ground;
    x.fillRect(0, line - 1, W, tall - line + 1);
    for (let i = 0; i < 12; i++) { const [d, color] = bits[i % bits.length]; drawDoodle(x, d, ((i * 337) % 1000) / 1000 * W, line + W * (0.03 + ((i * 211) % 100) / 100 * 0.12), W * (0.02 + (i % 3) * 0.006), i, color); }
    for (const [strip, foot] of [[back, line + W * 0.01], [front, tall + W * 0.005]] as const) {
      x.save();
      x.setTransform(px, 0, 0, -px, W / 2, foot);
      paintStrip(x, strip, px);
      x.restore();
    }
  }), 0, H - tall);
}

const GOLD: [number, string][] = [[0, "#C9912F"], [0.25, "#FBE7A6"], [0.45, "#D9A441"], [0.7, "#FFF3C9"], [1, "#C08A2B"]];
export function drawFrame(ctx: Ctx, id: NonNullable<Face["frame"]>, W: number, H: number, tint: string | undefined) {
  ctx.drawImage(keep(`${id}|${W}|${tint}`, W, H, (x) => {
    const u = W / 1000, h = H / u;
    x.scale(u, u);
    const gold = x.createLinearGradient(0, 0, 1000, h);
    GOLD.forEach(([at, c]) => gold.addColorStop(at, c));
    x.strokeStyle = x.fillStyle = tint ?? gold;
    if (id === "double") {
      for (const [inset, wide] of [[52, 8], [72, 3]]) { x.lineWidth = wide; x.beginPath(); x.roundRect(inset, inset, 1000 - inset * 2, h - inset * 2, 34); x.stroke(); }
      for (const [a, b] of [[62, 62], [938, 62], [62, h - 62], [938, h - 62]]) { x.beginPath(); x.arc(a, b, 15, 0, TAU); x.fill(); }
    } else if (id === "lace") {
      x.strokeStyle = x.fillStyle = tint ?? "#FFFFFF";
      const row = (n: number, ax: number, ay: number, dx: number, dy: number) => {
        const l = Math.hypot(dx, dy), step = l / n;
        x.save(); x.translate(ax, ay); x.rotate(Math.atan2(dy, dx));
        for (let i = 0; i < n; i++) { const c = (i + 0.5) * step; x.beginPath(); x.arc(c, 16, step / 2, 0, Math.PI); x.arc(c, 20, step / 5, Math.PI, 0, true); x.fill(); x.beginPath(); x.arc(c, 58, 5, 0, TAU); x.fill(); }
        x.fillRect(0, 0, l, 18);
        x.restore();
      };
      x.globalAlpha = 0.9;
      row(20, 0, 0, 1000, 0); row(27, 1000, 0, 0, h); row(20, 1000, h, -1000, 0); row(27, 0, h, 0, -h);
    } else {
      const k = 0.78;
      x.scale(k, k);
      drawTrim(x, id as TrimId, 1000 / k, h / k);
    }
  }), 0, 0, W, H);
}

/** What the paper is made of. Inside pages take it lighter, so handwriting stays readable. */
export function drawSkin(ctx: Ctx, id: NonNullable<Face["skin"]>, W: number, H: number) {
  ctx.drawImage(keep(`skin${id}|${W}`, W, H, (x) => { x.scale(W / 1024, W / 1024); skin(x, id, 1024, (H / W) * 1024, false); }), 0, 0, W, H);
}

/* ------------------------------------------------------------------ the pop-up over the fold */

export interface PopPiece { kind: "back" | "front" | "item"; id: PropId | StageId; x: number; y: number; size: number; z: number }
/** Where everything stands: x from the fold, y up from the foot of the card, page width = 1, z = how far it rises. */
export function popPieces(pop: Pop): PopPiece[] {
  const n = pop.items.length, size = n < 4 ? 0.34 : 0.28, gap = n < 4 ? 0.36 : 0.27, base = pop.stage ? 0.13 : 0.09;
  const items = pop.items.map((id, i): PopPiece => { const k = i - (n - 1) / 2, near = Math.abs(k) < 0.6; return { kind: "item", id, x: k * gap, y: base + (near && n > 2 ? 0.035 : 0), size: size * (near && n > 2 ? 1.12 : 1), z: near ? 0.17 : 0.21 }; });
  if (!pop.stage) return items;
  return [{ kind: "back", id: pop.stage, x: 0, y: 0.19, size: 1, z: 0.09 }, ...items, { kind: "front", id: pop.stage, x: 0, y: 0.055, size: 1, z: 0.3 }];
}

/** The pop-up seen flat, for the saved picture, the plain card and as a guide in the editor. (`foldX`, `foot`) = bottom of the fold. */
export function drawPop(ctx: Ctx, pop: Pop, W: number, foldX: number, foot: number) {
  for (const p of popPieces(pop)) {
    ctx.save();
    ctx.translate(foldX + p.x * W, foot - p.y * W);
    if (p.kind === "item") { ctx.translate(0, (-p.size * W) / 2); drawCutout(ctx, p.id as PropId, p.size * W); }
    else {
      const strip = STAGE_ART[p.id as Exclude<StageId, "none">][p.kind], tall = (strip.h + 0.04) * W;
      const c = keep(`pop${p.id}${p.kind}${W}`, STRIP_W * W + 8, tall + 8, (x, own) => {
        const art = canvas(own.width, own.height), a = art.getContext("2d")!;
        a.setTransform(W, 0, 0, -W, own.width / 2, own.height - 4);
        paintStrip(a, strip, W);
        const white = canvas(own.width, own.height), r = white.getContext("2d")!, rim = W * 0.008;
        for (let i = 0; i < 14; i++) r.drawImage(art, Math.cos((i / 14) * TAU) * rim, Math.sin((i / 14) * TAU) * rim);
        r.globalCompositeOperation = "source-in"; r.fillStyle = "#FFFDF9"; r.fillRect(0, 0, own.width, own.height);
        x.shadowColor = "rgba(59,47,74,0.3)"; x.shadowBlur = W * 0.012;
        x.drawImage(white, 0, 0); x.shadowColor = "transparent"; x.drawImage(art, 0, 0);
      });
      ctx.drawImage(c, -c.width / 2, 4 - c.height);
    }
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ what is tied around the cover */

export function drawTie(ctx: Ctx, id: TieId, W: number, cover: string) {
  const y = TIE_Y * W, tone = tieColors(cover);
  const band = (h: number, stops: [number, string][]) => {
    const g = ctx.createLinearGradient(0, y - (h * W) / 2, 0, y + (h * W) / 2);
    stops.forEach(([at, c]) => g.addColorStop(at, c));
    ctx.save(); ctx.shadowColor = "rgba(59,47,74,0.3)"; ctx.shadowBlur = W * 0.012; ctx.shadowOffsetY = W * 0.005; ctx.fillStyle = g; ctx.fillRect(0, y - (h * W) / 2, W, h * W); ctx.restore();
  };
  const disc = (x: number, b: number, r: number, a: string, z: string) => { const g = ctx.createRadialGradient(x - r * 0.35, b - r * 0.4, r * 0.1, x, b, r); g.addColorStop(0, a); g.addColorStop(1, z); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, b, r, 0, TAU); ctx.fill(); };
  const lift = () => { ctx.shadowColor = "rgba(59,47,74,0.35)"; ctx.shadowBlur = W * 0.014; ctx.shadowOffsetY = W * 0.006; };
  ctx.save();
  if (id === "bow") {
    band(0.05, [[0, tone.ribbonLow], [0.4, tone.ribbon], [1, tone.ribbonLow]]);
    lift(); drawDoodle(ctx, "bow", W * 0.72, y + W * 0.004, W * 0.27, 0, tone.ribbon);
    ctx.shadowColor = "transparent"; disc(W * 0.72, y, W * 0.024, tone.ribbon, tone.ribbonLow);
  } else if (id === "seal") {
    ctx.strokeStyle = "#C9A574"; ctx.lineWidth = W * 0.008;
    for (const o of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, y + o * W * 0.012); ctx.lineTo(W, y - o * W * 0.012); ctx.stroke(); }
    lift(); ctx.beginPath();
    for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU, r = W * (0.082 + Math.sin(a * 5) * 0.004 + Math.sin(a * 3 + 1) * 0.0035); ctx.lineTo(W / 2 + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.fillStyle = tone.wax; ctx.fill(); ctx.shadowColor = "transparent"; disc(W / 2, y, W * 0.062, tone.wax, tone.waxLow); drawDoodle(ctx, "heart", W / 2, y, W * 0.066, 0, tone.waxMark);
  } else if (id === "lace") {
    lift(); ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.rect(0, y - W * 0.024, W, W * 0.048);
    for (let i = 0; i < 24; i++) for (const s of [-1, 1]) { const x = ((i + 0.5) / 24) * W; ctx.moveTo(x + W * 0.022, y + s * W * 0.026); ctx.arc(x, y + s * W * 0.026, W * 0.022, 0, TAU); }
    ctx.fill(); ctx.shadowColor = "transparent"; ctx.fillStyle = "rgba(90,50,80,0.22)";
    for (let i = 0; i < 24; i++) { ctx.beginPath(); ctx.ellipse(((i + 0.5) / 24) * W, y, W * 0.008, W * 0.014, 0, 0, TAU); ctx.fill(); }
  } else if (id === "belt") {
    band(0.068, [[0, "#8E5A35"], [0.4, "#BC8155"], [1, "#8A5632"]]);
    ctx.strokeStyle = "#F3D3A2"; ctx.lineWidth = W * 0.004; ctx.setLineDash([W * 0.018, W * 0.012]);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, y + s * W * 0.026); ctx.lineTo(W, y + s * W * 0.026); ctx.stroke(); }
    ctx.setLineDash([]); lift(); ctx.strokeStyle = "#EDBE57"; ctx.lineWidth = W * 0.013; ctx.beginPath(); ctx.roundRect(W * 0.77, y - W * 0.05, W * 0.092, W * 0.1, W * 0.01); ctx.moveTo(W * 0.79, y); ctx.lineTo(W * 0.868, y); ctx.stroke();
  } else if (id === "pearls") {
    lift();
    for (let i = 0; i < 37; i++) { const t = i / 36 - 0.5; disc((t + 0.5) * W, y - W * 0.013 + W * 0.03 * (1 - 4 * t * t), W * 0.0138, "#FFFFFF", i % 6 === 3 ? "#F3BFCC" : "#E6DAD6"); }
    drawDoodle(ctx, "heart", W / 2, y + W * 0.05, W * 0.075, 0, "#E9B65A");
  } else {
    // paper tape across the corners
    for (const [x, b, t, c] of [[0.1, 0.1, -0.78, "#FFD98A"], [0.9, 0.1, 0.78, "#FFB3C7"], [0.9, FACE_ASPECT - 0.1, -0.78, "#A9DBC3"], [0.1, FACE_ASPECT - 0.1, 0.78, "#C6AEF2"]] as [number, number, number, string][]) {
      ctx.save(); ctx.translate(x * W, b * W); ctx.rotate(t); ctx.globalAlpha = 0.88; ctx.fillStyle = c; ctx.fillRect(-W * 0.2, -W * 0.032, W * 0.4, W * 0.064);
      ctx.globalAlpha = 0.7; for (let i = 0; i < 7; i++) drawDoodle(ctx, i % 2 ? "heart" : "sparkle", W * (-0.17 + i * 0.056), 0, W * 0.03, 0, "#FFFFFF");
      ctx.restore();
    }
  }
  ctx.restore();
}
