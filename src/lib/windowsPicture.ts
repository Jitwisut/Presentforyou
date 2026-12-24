"use client";
// The picture to keep from the end of "ห้องสองฝั่ง": the last scene as it is on screen, with words written on the canvas
// (an svg drawn as an image cannot use the page's fonts, so the scene itself holds no text).
import { TEXT } from "./windows";
import { drawMark, loadMark } from "./watermark";

const W = 1080, H = 1920, INK = "#3b2f4a", PAPER = "#fff9f4";
/** the scene's place: between the heading and the numbers */
const BOX = { x: 60, y: 450, w: 960, h: 880 };

function loadScene(svg: SVGSVGElement) {
  const view = svg.viewBox.baseVal;
  const scale = Math.min(BOX.w / view.width, BOX.h / view.height), w = Math.round(view.width * scale), h = Math.round(view.height * scale);
  const copy = svg.cloneNode(true) as SVGSVGElement;
  // the page's classes mean nothing inside an image, and WebKit draws nothing without a size of its own
  copy.removeAttribute("class");
  copy.removeAttribute("style");
  copy.setAttribute("width", String(w));
  copy.setAttribute("height", String(h));
  return new Promise<{ img: HTMLImageElement; w: number; h: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ img, w, h });
    img.onerror = () => reject(new Error("scene failed"));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  });
}

/** 1080x1920 PNG. `cities` are in seat order and either may be empty. */
export async function bridgePicture(svg: SVGSVGElement, { cities, lines }: { cities: [string, string]; lines: string[] }): Promise<Blob> {
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "sans-serif";
  const places = cities.some(Boolean) ? cities.map((c) => c || "อีกเมือง").join("  –  ") : "";
  // ask for each weight with these very letters: a canvas does not wait for a font, and digits come in a file of their own
  const all = `${TEXT.name}${TEXT.met}${places}${lines.join("")}`;
  await Promise.all([600, 700].map((weight) => document.fonts?.load(`${weight} 40px ${family}`, all))).catch(() => {});
  await document.fonts?.ready;
  const [scene] = await Promise.all([loadScene(svg), loadMark()]);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d")!;
  g.fillStyle = PAPER;
  g.fillRect(0, 0, W, H);
  const write = (text: string, y: number, size: number, weight = 700) => {
    g.fillStyle = INK;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `${weight} ${size}px ${family}`;
    // the last argument squeezes a line that is too long
    g.fillText(text, W / 2, y, W - 120);
  };
  write(TEXT.name, 170, 44, 600);
  write(TEXT.met, 270, 96);
  if (places) write(places, 370, 48, 600);
  const x = (W - scene.w) / 2, y = BOX.y + (BOX.h - scene.h) / 2;
  g.drawImage(scene.img, x, y, scene.w, scene.h);
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.strokeRect(x, y, scene.w, scene.h);
  const step = Math.min(78, 290 / Math.max(1, lines.length));
  lines.forEach((line, i) => write(line, 1440 + i * step, Math.min(46, step * 0.7), 600));
  drawMark(g, W / 2, 1820, 340);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("compose failed"))), "image/png"));
}
