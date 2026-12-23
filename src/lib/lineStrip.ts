"use client";
import { LAYOUT_BY_ID, type StripDoc } from "./strip";
import { readyDoc, renderSlotPhoto, renderStrip } from "./stripRender";
import { ensureUser, supabase } from "./supabase";

/**
 * Photobooth → LINE: the finished strip as a picture in the chat, or each photo as a swipeable card.
 * Only when the sender asks for it, the strip and the photos are rendered and stored as
 * gift-media/<owner uid>/booth-<slug>-<time>-{strip|prev|p<i>-<w>x<h>}.jpg; /api/line/card?as=strip|photos picks
 * the newest set from the owner's folder and builds the messages.
 */

const jpeg = (c: HTMLCanvasElement, q = 0.88) => new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));

/** Draw onto white first: the strip's torn/scalloped edges are transparent, which JPEG would turn black. */
function flatten(src: HTMLCanvasElement, w = src.width, h = src.height) {
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

const jobs = new Map<string, Promise<void>>();

/** Everything that changes the rendered pictures: an edit after a send makes a fresh upload, a re-send reuses it. */
const fingerprint = (doc: StripDoc) =>
  JSON.stringify([doc.layout, doc.filter, doc.paper, doc.slots, doc.items, doc.caption, doc.frame, doc.trim, doc.light]);

/** Render and upload the strip assets for `slug` (reused while the strip is unchanged). */
export function prepareStripForLine(slug: string, doc: StripDoc): Promise<void> {
  const key = `${slug}|${fingerprint(doc)}`;
  const running = jobs.get(key);
  if (running) return running;
  const job = (async () => {
    await readyDoc(doc);
    const L = LAYOUT_BY_ID[doc.layout];
    const strip = document.createElement("canvas");
    renderStrip(strip, doc, { scale: Math.min(1.5, 900 / L.W) });

    const files: [string, Blob | null][] = [
      ["strip", await jpeg(flatten(strip))],
      ["prev", await jpeg(flatten(strip, 240, (240 * strip.height) / strip.width), 0.8)],
    ];
    L.slots.forEach((_, i) => files.push([`p${i}`, null]));
    for (let i = 0; i < L.slots.length; i++) {
      const photo = renderSlotPhoto(doc, i, 1000);
      files[2 + i] = [`p${i}-${photo?.width ?? 0}x${photo?.height ?? 0}`, photo && (await jpeg(photo, 0.86))];
    }

    const user = await ensureUser();
    const stamp = `${user.id}/booth-${slug}-${Date.now()}-`;
    const bucket = supabase().storage.from("gift-media");
    // the strip goes last: the server only counts a set whose strip is there, so a half-finished upload is never used
    const ordered = [...files.filter(([n]) => n !== "strip"), ...files.filter(([n]) => n === "strip")];
    for (const [name, blob] of ordered) {
      if (!blob) continue;
      const { error } = await bucket.upload(`${stamp}${name}.jpg`, blob, { contentType: "image/jpeg", upsert: false });
      if (error) throw new Error("อัปโหลดแถบรูปไม่สำเร็จ ลองอีกครั้งนะ");
    }
  })();
  jobs.set(key, job);
  job.catch(() => jobs.delete(key)); // let a retry start over
  return job;
}
