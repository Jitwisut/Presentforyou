// Flat pictures of pop-ups and scenery, without any 3D code.
import type { PropId, StageId } from "@/lib/ask";
import { CUTOUTS } from "./cutouts";
import { painter } from "./pen";
import { STAGE_ART, STRIP_W, paintStrip } from "./stages";

const urls = new Map<string, string>();
function drawn(key: string, w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  let url = urls.get(key);
  if (!url) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d")!);
    urls.set(key, (url = c.toDataURL()));
  }
  return url;
}

export const cutThumb = (id: PropId, size = 96) => drawn(`${id}${size}`, size, size, (ctx) => {
  ctx.setTransform(size, 0, 0, -size, 0, size);
  CUTOUTS[id](painter(ctx, size));
});

/** A whole scene: a little sky, both strips and the ground between them. */
export const stageThumb = (id: Exclude<StageId, "none">, width = 220) => drawn(`${id}@${width}`, width, Math.round(width * 0.6), (ctx) => {
  const { wash, ground, back, front } = STAGE_ART[id], px = width / STRIP_W, h = Math.round(width * 0.6);
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.7);
  sky.addColorStop(0, "#FFFFFF");
  sky.addColorStop(1, wash);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, h);
  ctx.fillStyle = ground;
  ctx.fillRect(0, h * 0.7, width, h * 0.3);
  for (const [strip, foot] of [[back, h * 0.72], [front, h]] as const) {
    ctx.setTransform(px, 0, 0, -px, width / 2, foot);
    paintStrip(ctx, strip, px);
  }
});
