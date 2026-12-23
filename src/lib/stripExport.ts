"use client";

import { drawVideoCredit } from "./video";
import { drawMark, loadMark } from "./watermark";
import { LAYOUT_BY_ID, type StripDoc } from "./strip";
import { applyFilter, fontFamily, loadImage, readyDoc, renderStrip } from "./stripRender";
import { paintLight } from "./stripArt";

const toBlob = (c: HTMLCanvasElement, type = "image/png", q?: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("export failed"))), type, q));

async function stripCanvas(doc: StripDoc, scale: number) {
  await readyDoc(doc);
  const c = document.createElement("canvas");
  renderStrip(c, doc, { scale });
  return c;
}

/** Crisp PNG of the strip itself (2× for printing). */
export async function exportPNG(doc: StripDoc) {
  return toBlob(await stripCanvas(doc, 2));
}

function coverDraw(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, W: number, H: number) {
  const s = Math.max(W / img.width, H / img.height);
  ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
}

function placeStrip(ctx: CanvasRenderingContext2D, strip: HTMLCanvasElement, W: number, H: number, maxW: number, maxH: number, cy: number, tilt = 0) {
  const s = Math.min(maxW / strip.width, maxH / strip.height);
  const w = strip.width * s, h = strip.height * s;
  ctx.save();
  ctx.translate(W / 2, cy);
  ctx.rotate(tilt);
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.drawImage(strip, -w / 2, -h / 2, w, h);
  ctx.restore();
}

/** 1080×1920 story: blurred first photo behind, strip floating on top. */
export async function exportStory(doc: StripDoc) {
  const strip = await stripCanvas(doc, 1.5);
  const W = 1080, H = 1920;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = doc.paper.color;
  ctx.fillRect(0, 0, W, H);
  const first = doc.slots.find((s) => s.photo)?.photo;
  if (first) {
    try {
      const img = await loadImage(first);
      ctx.filter = "blur(40px) saturate(1.2)"; // decorative only; falls back to a plain colour where unsupported
      coverDraw(ctx, img, W, H);
      ctx.filter = "none";
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.fillRect(0, 0, W, H);
    } catch { /* keep colour */ }
  }
  placeStrip(ctx, strip, W, H, W * 0.78, H * 0.82, H / 2, -0.03);
  drawMark(ctx, W / 2, H - 84, 300); // the one on the strip is too small to read in a story
  return toBlob(c);
}

/** Phone lock-screen wallpaper (1170×2532): clock space on top, strip below. */
export async function exportWallpaper(doc: StripDoc) {
  const strip = await stripCanvas(doc, 1.5);
  const W = 1170, H = 2532;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, doc.paper.color);
  g.addColorStop(1, "#FFFFFF");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // leave the top ~30% free for the system clock
  placeStrip(ctx, strip, W, H, W * 0.72, H * 0.6, H * 0.64, 0.02);
  return toBlob(c);
}

/** ~6 s montage: each photo flashes full-frame with the film filter, caption types on, then the strip lands. */
export async function exportVideo(doc: StripDoc, onProgress?: (p: number) => void): Promise<{ blob: Blob; ext: string } | null> {
  if (typeof MediaRecorder === "undefined") return null;
  const types = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
  const mime = types.find((t) => MediaRecorder.isTypeSupported(t));
  if (!mime) return null;

  await loadMark();
  const strip = await stripCanvas(doc, 1.2);
  const photos = await Promise.all(
    doc.slots.filter((s) => s.photo).map(async (s) => {
      const img = await loadImage(s.photo!);
      const t = document.createElement("canvas");
      t.width = 720;
      t.height = 960;
      const x = t.getContext("2d", { willReadFrequently: true })!;
      coverDraw(x, img, 720, 960);
      const d = x.getImageData(0, 0, 720, 960);
      applyFilter(d, doc.filter, 5);
      x.putImageData(d, 0, 0);
      if (doc.light) paintLight(x, doc.light, 720, 960, s.photo!.length);
      return t;
    }),
  );

  const W = 720, H = 1280;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const stream = c.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3_500_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const stopped = new Promise<void>((r) => (rec.onstop = () => r()));

  const { family, weight } = fontFamily(doc.caption.font);
  const caption = doc.caption.text || "";
  const per = 0.55; // seconds per photo flash
  const flashes = photos.length ? Math.max(photos.length * 2, 6) : 0;
  const total = flashes * per + 2.6;
  rec.start(200);
  const t0 = performance.now();
  await new Promise<void>((done) => {
    const frame = () => {
      const t = (performance.now() - t0) / 1000;
      onProgress?.(Math.min(1, t / total));
      ctx.fillStyle = doc.paper.color;
      ctx.fillRect(0, 0, W, H);
      if (t < flashes * per && photos.length) {
        const i = Math.floor(t / per) % photos.length;
        const local = (t % per) / per;
        ctx.save();
        ctx.translate(W / 2, H / 2 - 60);
        ctx.rotate((i % 2 ? 1 : -1) * 0.03);
        const s = 1.04 - local * 0.04;
        ctx.scale(s, s);
        // stamp-style white border
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(-330, -440, 660, 880);
        ctx.drawImage(photos[i], -300, -410, 600, 800);
        ctx.restore();
        if (local < 0.12) { ctx.fillStyle = `rgba(255,255,255,${1 - local / 0.12})`; ctx.fillRect(0, 0, W, H); }
        const chars = Math.floor((t / (flashes * per)) * caption.length * 1.2);
        ctx.font = `${weight} 52px ${family}`;
        ctx.textAlign = "center";
        ctx.fillStyle = doc.caption.color;
        ctx.fillText(caption.slice(0, chars), W / 2, H - 120);
      } else {
        const k = Math.min(1, (t - flashes * per) / 0.8);
        const ease = 1 - Math.pow(1 - k, 3);
        ctx.save();
        ctx.globalAlpha = ease;
        placeStrip(ctx, strip, W, H, W * 0.8, H * 0.86, H / 2 + (1 - ease) * 200, -0.02 * ease);
        ctx.restore();
      }
      drawVideoCredit(ctx);
      if (t < total) requestAnimationFrame(frame);
      else done();
    };
    requestAnimationFrame(frame);
  });
  rec.stop();
  await stopped;
  stream.getTracks().forEach((tr) => tr.stop());
  return { blob: new Blob(chunks, { type: mime.split(";")[0] }), ext: mime.startsWith("video/mp4") ? "mp4" : "webm" };
}

export const layoutAspect = (doc: StripDoc) => LAYOUT_BY_ID[doc.layout].W / LAYOUT_BY_ID[doc.layout].H;
