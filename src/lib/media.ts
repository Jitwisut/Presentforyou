"use client";
import { drawMark, loadMark } from "./watermark";

/** Downscale a photo to max `max` px on the long edge, JPEG — keeps uploads small for LINE users on mobile data. */
export async function resizeImage(file: File, max = 1280, matte?: string): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext("2d")!;
  if (matte) {
    ctx.fillStyle = matte;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("resize failed"))), "image/jpeg", 0.85));
}

/** Share a file through the OS share sheet when possible (IG Story on phones), else download it. */
export async function shareOrDownload(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * 1080×1920 story card: background, the bouquet render, a short line and the brand mark.
 * `scene.sky` is for renders that bring their own sky (colour stops from top to bottom): the card continues it.
 */
export async function composeStory(render: Blob, bg: string, line: string, scene: { sky?: [number, string][]; dark?: boolean } = {}): Promise<Blob> {
  const img = await createImageBitmap(render);
  const W = 1080, H = 1920;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const scale = Math.min((W * 0.95) / img.width, (H * 0.7) / img.height);
  const w = img.width * scale, h = img.height * scale;
  if (scene.sky?.length) {
    // the same fade as the render's sky, at the same height, then soft edges so no frame shows
    const sky = ctx.createLinearGradient(0, 260, 0, 260 + h);
    for (const [at, color] of scene.sky) sky.addColorStop(at, color);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    const soft = document.createElement("canvas");
    soft.width = Math.round(w);
    soft.height = Math.round(h);
    const s = soft.getContext("2d")!;
    s.drawImage(img, 0, 0, soft.width, soft.height);
    s.globalCompositeOperation = "destination-in";
    for (const [x, y] of [[soft.width, 0], [0, soft.height]]) {
      const fade = s.createLinearGradient(0, 0, x, y);
      fade.addColorStop(0, "transparent");
      fade.addColorStop(0.06, "#000");
      fade.addColorStop(0.94, "#000");
      fade.addColorStop(1, "transparent");
      s.fillStyle = fade;
      s.fillRect(0, 0, soft.width, soft.height);
    }
    ctx.drawImage(soft, (W - w) / 2, 260);
  } else {
    // dotted paper
    ctx.fillStyle = "rgba(59,47,74,0.06)";
    for (let y = 0; y < H; y += 36) for (let x = 0; x < W; x += 36) ctx.fillRect(x, y, 3, 3);
    ctx.drawImage(img, (W - w) / 2, 260, w, h);
  }
  await document.fonts?.ready;
  ctx.fillStyle = "#3B2F4A";
  ctx.textAlign = "center";
  const display = getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "sans-serif";
  if (line) {
    ctx.font = `700 64px ${display}`;
    if (scene.dark) ctx.fillStyle = "#FFFFFF";
    ctx.fillText(line.slice(0, 28), W / 2, 200);
    ctx.fillStyle = "#3B2F4A";
  }
  await loadMark();
  drawMark(ctx, W / 2, H - 120, 340);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("compose failed"))), "image/png"));
}

export function formatThaiDate(iso: string) {
  return new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
}
