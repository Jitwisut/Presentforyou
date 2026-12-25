"use client";
import { buildShow, drawSky, makeBackdrop, random, type Burst } from "./fireworks";
import { recordScene } from "./video";
import { drawMark, loadMark } from "./watermark";
import type { CountdownDoc, Wish } from "./countdown";

const displayFont = () => getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "sans-serif";

function write(g: CanvasRenderingContext2D, text: string, y: number, size: number, weight = 700) {
  const { width } = g.canvas;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff";
  g.shadowColor = "#0e1433";
  g.shadowBlur = size / 4;
  let px = size;
  do {
    g.font = `${weight} ${px}px ${displayFont()}`;
    px *= 0.94;
  } while (px > 12 && g.measureText(text).width > width * 0.9);
  g.fillText(text, width / 2, y);
  g.shadowBlur = 0;
}

/** Story picture (1080×1920): everybody's firework in one sky, with their names. */
export async function countdownImage(doc: Pick<CountdownDoc, "headline" | "title" | "scene">, wishes: Wish[], gold = false): Promise<Blob> {
  await document.fonts?.ready;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const g = canvas.getContext("2d")!;
  const r = random(27);
  const bursts: Burst[] = wishes.slice(0, 14).map((w, i, all) => {
    const size = Math.max(0.15, 0.4 - all.length * 0.05);
    // keep every firework whole inside the picture
    const side = size + 0.03, top = size * 0.5625 + 0.04;
    return {
      at: 0, shape: w.shape, color: w.color, seed: 900 + i, size,
      x: all.length === 1 ? 0.5 : side + ((i * 0.61803 + 0.05) % 1) * (1 - side * 2),
      y: all.length === 1 ? 0.24 : top + r() * Math.max(0, 0.4 - top * 1.5),
    };
  });
  // a golden heart around the headline
  if (gold) bursts.push({ at: 0, x: 0.5, y: 0.47, size: 0.4, shape: 1, color: 1, seed: 7 });
  drawSky(g, { backdrop: makeBackdrop(doc.scene, 1080, 1920), bursts }, 0.75);
  write(g, doc.headline, 960, 118);
  const names: string[] = [];
  let line = "";
  g.font = `600 40px ${displayFont()}`;
  for (const { name } of wishes) {
    const next = line ? `${line} · ${name}` : name;
    if (line && g.measureText(next).width > 880) {
      names.push(line);
      line = name;
    } else line = next;
  }
  names.push(line);
  names.slice(0, 6).forEach((text, i) => write(g, i === 5 && names.length > 6 ? "และทุกคนในห้องนี้" : text, 1090 + i * 62, 40, 600));
  await loadMark();
  drawMark(g, 540, 1800, 340);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("compose failed"))), "image/png"));
}

const VIDEO_SECONDS = 10;

/** Vertical clip: 3, 2, 1, headline and the opening fireworks. Null where the browser cannot record. */
export async function countdownVideo(doc: Pick<CountdownDoc, "headline" | "title" | "scene">, wishes: Wish[], gold = false) {
  await document.fonts?.ready;
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1280;
  const g = canvas.getContext("2d")!;
  const sky = { backdrop: makeBackdrop(doc.scene, 720, 1280), bursts: buildShow(wishes, gold).bursts };
  let timer = 0;
  const animate = (on: boolean) => {
    window.clearInterval(timer);
    if (!on) return;
    const start = performance.now();
    const draw = () => {
      const t = (performance.now() - start) / 1000 - 3;
      drawSky(g, sky, t);
      if (t < 0) write(g, String(Math.ceil(-t)), 480, 300);
      else write(g, doc.headline, 660, 84);
    };
    draw();
    timer = window.setInterval(draw, 1000 / 30);
  };
  return recordScene(canvas, VIDEO_SECONDS, animate);
}
