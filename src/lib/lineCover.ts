"use client";
import { portrait } from "./portrait";
import { ensureUser, supabase } from "./supabase";

/**
 * "Real picture" for the LINE card: right after a gift is sent, photograph the 3D scene on the page and store it as
 * gift-media/<owner uid>/cover-<slug>-<time>.jpg. /api/line/card picks the newest one from the owner's folder,
 * so nothing in the database changes and a re-capture never fights a CDN-cached copy.
 */

export const COVER_W = 1000;
export const COVER_H = 650;

/** Pastel backdrop per gift type (same palette as public/line/*.jpg). */
const BACKDROP: Record<string, string> = {
  bouquet: "#ffd9e2", cake: "#fff2c6", crochet: "#ffe4d1", photobooth: "#dcebff", ask: "#e7deff",
  card: "#ffd9e2", snowglobe: "#dcebff", christmas: "#ddf3e8", jar: "#fff2c6", grow: "#ddf3e8", countdown: "#2b2a63",
};

const pending = new Map<string, Promise<boolean>>();

/**
 * The biggest three.js canvas on screen: the gift's 3D scene. three.js tags its renderer canvas with data-engine,
 * so camera previews, photo-strip and drawing canvases (which may hold someone's face) are never picked up.
 */
function sceneCanvas(): HTMLCanvasElement | null {
  let best: HTMLCanvasElement | null = null;
  let area = 0;
  for (const c of Array.from(document.querySelectorAll<HTMLCanvasElement>("canvas[data-engine^='three']"))) {
    const r = c.getBoundingClientRect();
    const a = r.width * r.height;
    if (a > area && c.width > 64 && c.height > 64) {
      best = c;
      area = a;
    }
  }
  return area >= 160 * 160 ? best : null;
}

/** True when the canvas gave back nothing (lost context, or a renderer that does not keep its last frame). */
function looksBlank(c: HTMLCanvasElement) {
  const probe = document.createElement("canvas");
  probe.width = probe.height = 12;
  const ctx = probe.getContext("2d", { willReadFrequently: true });
  if (!ctx) return true;
  ctx.drawImage(c, 0, 0, 12, 12);
  const px = ctx.getImageData(0, 0, 12, 12).data;
  let lit = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 8 && px[i] + px[i + 1] + px[i + 2] > 24) lit++;
  return lit < 8;
}

/**
 * Copy the scene's current frame. Several scenes do not keep their drawing buffer, so the copy is taken inside an
 * animation frame, right after the 3D loop has drawn (its callback was queued first); a few frames are tried.
 */
async function grabFrame(scene: HTMLCanvasElement): Promise<HTMLCanvasElement | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const copy = await new Promise<HTMLCanvasElement | null>((resolve) =>
      requestAnimationFrame(() => {
        const c = document.createElement("canvas");
        c.width = scene.width;
        c.height = scene.height;
        const ctx = c.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.drawImage(scene, 0, 0);
        resolve(c);
      }),
    );
    if (copy && !looksBlank(copy)) return copy;
  }
  return null;
}

/** Fit the scene inside a 20:13 frame on its type's pastel backdrop, as a JPEG. */
export async function composeCover(source: HTMLCanvasElement, type: string): Promise<Blob | null> {
  portrait.on = true;
  const scene = await grabFrame(source).finally(() => {
    portrait.on = false;
  });
  if (!scene) return null;
  const out = document.createElement("canvas");
  out.width = COVER_W;
  out.height = COVER_H;
  const ctx = out.getContext("2d");
  if (!ctx) return null;
  // scenes with their own background colour: continue it to the edges instead of leaving pastel bars
  const corner = scene.getContext("2d")?.getImageData(2, 2, 1, 1).data;
  const rgb = (c: Uint8ClampedArray) => `rgb(${c[0]},${c[1]},${c[2]})`;
  // contain, so a tall bouquet or cake is never cut off
  const scale = Math.min(COVER_W / scene.width, COVER_H / scene.height);
  const w = scene.width * scale;
  const h = scene.height * scale;
  const opaque = corner && corner[3] > 250;
  ctx.fillStyle = opaque ? rgb(corner) : (BACKDROP[type] ?? "#fff9f4");
  if (opaque && ["bouquet", "cake", "crochet"].includes(type)) {
    // these scenes have a sky that fades downwards (see three/Air): read it off the left edge
    const sky = ctx.createLinearGradient(0, (COVER_H - h) / 2, 0, (COVER_H + h) / 2);
    for (let i = 0; i <= 50; i++) {
      const row = scene.getContext("2d")!.getImageData(0, Math.round((scene.height - 1) * (i / 50)), 24, 1).data;
      // the middle value, so a petal drifting past the edge does not colour the whole band
      const middle = [0, 1, 2].map((k) => Array.from({ length: 24 }, (_, x) => row[x * 4 + k]).sort((a, b) => a - b)[12]);
      sky.addColorStop(i / 50, `rgb(${middle})`);
    }
    ctx.fillStyle = sky;
  }
  ctx.fillRect(0, 0, COVER_W, COVER_H);
  ctx.drawImage(scene, (COVER_W - w) / 2, (COVER_H - h) / 2, w, h);
  return new Promise((resolve) => out.toBlob((b) => resolve(b), "image/jpeg", 0.86));
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Photograph the scene for `slug` once per page (the sender's send screen) and upload it.
 * Resolves to true when a picture was stored; never throws (the card then keeps the stock picture).
 */
export function captureCover(slug: string, type: string): Promise<boolean> {
  const running = pending.get(slug);
  if (running) return running;
  const job = (async () => {
    try {
      // let the send-screen layout settle; scenes load lazily, so look again a few times before giving up
      let blob: Blob | null = null;
      for (let attempt = 0; attempt < 12 && !blob; attempt++) {
        await wait(attempt ? 1500 : 900);
        const scene = sceneCanvas();
        blob = scene && (await composeCover(scene, type));
      }
      if (!blob) return false;
      const user = await ensureUser();
      const path = `${user.id}/cover-${slug}-${Date.now()}.jpg`;
      const { error } = await supabase().storage.from("gift-media").upload(path, blob, { contentType: "image/jpeg", upsert: false });
      return !error;
    } catch (e) {
      console.warn("LINE cover skipped", e);
      return false;
    }
  })();
  pending.set(slug, job);
  return job;
}

/** Wait (briefly) for a capture that is still uploading, so a card sent right away can use it. */
export async function coverReady(slug: string, timeoutMs = 6000) {
  const job = pending.get(slug);
  if (!job) return;
  await Promise.race([job, wait(timeoutMs)]);
}
