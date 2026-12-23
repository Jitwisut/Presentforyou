// Words and the ticket, drawn on any canvas. No three.js here: the page that saves a ticket does not need the 3D code.
import { COVER_BY_ID, FONTS, tintOf, type AskDoc, type FontId, type Ticket } from "@/lib/ask";

export const INK = "#3B2F4A";

export function fontFamily(id: FontId) {
  const f = FONTS.find((x) => x.id === id) ?? FONTS[0];
  const fam = getComputedStyle(document.documentElement).getPropertyValue(f.cssVar).trim() || "sans-serif";
  return { fam, weight: f.weight };
}

/** Make sure the page font is loaded before anything is baked into a texture. */
export async function loadFont(id: FontId) {
  const { fam, weight } = fontFamily(id);
  const body = getComputedStyle(document.documentElement).getPropertyValue("--font-body").trim();
  await Promise.all([
    document.fonts?.load(`${weight} 64px ${fam}`, "กA1"),
    ...[500, 600, 700].map(w => body && document.fonts?.load(`${w} 64px ${body}`, "กA1")),
  ]).catch(() => {});
}

const seg = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("th", { granularity: "word" }) : null;

/** Thai has no spaces between words: break on word boundaries (Intl.Segmenter), then by character. */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    const words = (seg ? Array.from(seg.segment(para), (s) => s.segment) : para.split(/(\s+)/))
      .reduce<string[]>((all, w) => {
        // ๆ repeats the word before it, so the two stay on one line
        if (w.startsWith("ๆ") && all.length > 1 && !all[all.length - 1].trim()) all.push(all.splice(-2).join("") + w);
        else all.push(w);
        return all;
      }, []);
    let cur = "";
    for (const w of words) {
      const next = cur + w;
      if (ctx.measureText(next).width <= maxW || !cur) {
        if (ctx.measureText(next).width > maxW && !cur) {
          // a single word wider than the line: split it
          let part = "";
          for (const ch of Array.from(w)) {
            if (ctx.measureText(part + ch).width > maxW && part) { lines.push(part); part = ch; } else part += ch;
          }
          cur = part;
        } else cur = next;
      } else {
        lines.push(cur.trimEnd());
        cur = w.trimStart();
      }
    }
    lines.push(cur.trimEnd());
  }
  return lines;
}

/** Draw wrapped, centred text that shrinks to fit `maxLines`; returns the bottom y. `dry` only measures. */
export function textBlock(ctx: CanvasRenderingContext2D, text: string, opt: {
  x: number; y: number; w: number; size: number; min: number; maxLines: number; font: string; weight: number | string; color: string; lh?: number; dry?: boolean; maxH?: number;
}) {
  if (!text.trim()) return opt.y;
  let size = opt.size, lines: string[] = [];
  for (;; size = Math.max(opt.min, size - 4)) {
    ctx.font = `${opt.weight} ${size}px ${opt.font}`;
    lines = wrapText(ctx, text, opt.w);
    // Keep the question mark with the last word when the title almost fits.
    const orphan = lines.length > 1 && /^[?!]+$/.test(lines[lines.length - 1]);
    if (size <= opt.min || (lines.length <= opt.maxLines && !orphan && lines.length * size * (opt.lh ?? 1.55) <= (opt.maxH ?? Infinity))) break;
  }
  if (lines.length > opt.maxLines) {
    lines = lines.slice(0, opt.maxLines);
    lines[lines.length - 1] = lines[lines.length - 1].replace(/.{0,2}$/, "…");
  }
  const lh = size * (opt.lh ?? 1.55);
  if (opt.dry) return opt.y + lh * lines.length;
  ctx.fillStyle = opt.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((l, i) => ctx.fillText(l, opt.x, opt.y + lh * (i + 0.5)));
  return opt.y + lh * lines.length;
}

/* ------------------------------------------------------------------ ticket */

export function ticketWhen(t: Ticket) {
  if (!t.at) return { day: "วันไหนดี?", time: "" };
  const d = new Date(t.at);
  return {
    day: d.toLocaleDateString("th-TH", { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
    time: t.time ? d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) + " น." : "ทั้งวัน",
  };
}

/** Drawn into a canvas of any size (the 3D ticket face and the PNG the recipient saves share this). */
export function drawTicket(ctx: CanvasRenderingContext2D, W: number, H: number, doc: AskDoc, names: { to: string; from: string }) {
  const cv = COVER_BY_ID[doc.cover.color];
  const main = tintOf(cv);
  ctx.fillStyle = "#FFFDF8";
  ctx.fillRect(0, 0, W, H);
  // stub
  const stub = W * 0.26;
  ctx.fillStyle = main;
  ctx.fillRect(W - stub, 0, stub, H);
  ctx.setLineDash([H * 0.04, H * 0.035]);
  ctx.strokeStyle = "rgba(59,47,74,0.35)";
  ctx.lineWidth = W * 0.004;
  ctx.beginPath();
  ctx.moveTo(W - stub, H * 0.06);
  ctx.lineTo(W - stub, H * 0.94);
  ctx.stroke();
  ctx.setLineDash([]);
  const { fam, weight } = fontFamily(doc.font);
  const body = getComputedStyle(document.documentElement).getPropertyValue("--font-body").trim() || "sans-serif";
  const t = doc.ticket;
  const when = ticketWhen(t);
  const L = W * 0.06, mw = W - stub - L * 2;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = main;
  ctx.font = `700 ${H * 0.075}px ${body}`;
  ctx.fillText("ADMIT TWO ♡", L, H * 0.17);
  ctx.fillStyle = INK;
  let size = H * 0.16;
  ctx.font = `${weight} ${size}px ${fam}`;
  while (ctx.measureText(t.title || "ตั๋วนัด").width > mw && size > H * 0.08) { size -= 2; ctx.font = `${weight} ${size}px ${fam}`; }
  ctx.fillText(t.title || "ตั๋วนัด", L, H * 0.37);
  ctx.font = `600 ${H * 0.085}px ${body}`;
  ctx.fillText(`${when.day}`, L, H * 0.56);
  if (when.time) ctx.fillText(`${when.time}`, L, H * 0.69);
  if (t.place) {
    let place = `${t.place}`;
    while (ctx.measureText(place).width > mw && place.length > 4) place = place.slice(0, -2) + "…";
    ctx.fillText(place, L, H * 0.82);
  }
  if (t.note) {
    ctx.font = `500 ${H * 0.06}px ${body}`;
    ctx.fillStyle = "rgba(59,47,74,0.7)";
    let note = t.note;
    while (ctx.measureText(note).width > mw && note.length > 4) note = note.slice(0, -2) + "…";
    ctx.fillText(note, L, H * 0.93);
  }
  // stub text: who it's for, stacked and upright (sideways Thai is hard to read)
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = cv.pale ? INK : cv.ink;
  const cx = W - stub / 2, maxW = stub * 0.8;
  const fit = (text: string, weight: number, size: number) => {
    for (; size > H * 0.04; size -= 2) {
      ctx.font = `${weight} ${size}px ${body}`;
      if (ctx.measureText(text).width <= maxW) break;
    }
    let s = text;
    while (ctx.measureText(s).width > maxW && s.length > 2) s = s.slice(0, -2) + "…";
    return s;
  };
  ctx.fillText(fit(names.to || "คุณ", 700, H * 0.1), cx, H * 0.36);
  ctx.font = `700 ${H * 0.08}px ${body}`;
  ctx.fillText("♡", cx, H * 0.5);
  ctx.fillText(fit(names.from || "ฉัน", 700, H * 0.1), cx, H * 0.64);
  ctx.restore();
}
