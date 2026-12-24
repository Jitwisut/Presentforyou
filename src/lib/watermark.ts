"use client";

/** The brand mark (gift box, bear and name) with a white edge, so it reads on light, dark and photo backgrounds. */
export const MARK = { src: "/watermark.webp", w: 742, h: 170 };

let shown = true;
const watchers = new Set<() => void>();

/** Paid gifts carry no brand mark: the page that holds the gift turns it off, and back on when it leaves. */
export function showMark(on: boolean) {
  if (shown === on) return;
  shown = on;
  watchers.forEach((notify) => notify());
}
export const markShown = () => shown;
export function watchMark(notify: () => void) {
  watchers.add(notify);
  return () => void watchers.delete(notify);
}

let mark: HTMLImageElement | null = null;
let loading: Promise<void> | null = null;

/** Call before drawing. It never throws and never waits long: without the picture, drawMark writes the name instead. */
export function loadMark(): Promise<void> {
  if (mark) return Promise.resolve();
  loading ??= new Promise<void>((resolve) => {
    const img = new Image();
    const end = () => {
      clearTimeout(timer);
      if (!mark) loading = null; // try again on the next save
      resolve();
    };
    const timer = setTimeout(end, 3000);
    img.onload = () => {
      mark = img;
      end();
    };
    img.onerror = end;
    img.src = MARK.src;
  });
  return loading;
}

/** Stamp the mark on a finished picture or video frame. `x` is its left, middle or right edge, `y` its middle. */
export function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, align: "left" | "center" | "right" = "center") {
  if (!shown) return;
  const h = (width * MARK.h) / MARK.w;
  const left = align === "left" ? x : align === "right" ? x - width : x - width / 2;
  ctx.save();
  ctx.shadowColor = "transparent";
  if (mark) {
    ctx.globalAlpha = 0.95;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(mark, left, y - h / 2, width, h);
  } else {
    const size = h * 0.55;
    ctx.font = `bold ${size}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = size * 0.18;
    ctx.strokeStyle = "rgba(32,20,34,0.78)";
    ctx.fillStyle = "#fff";
    ctx.strokeText("presentmellow", left + width / 2, y, width);
    ctx.fillText("presentmellow", left + width / 2, y, width);
  }
  ctx.restore();
}
