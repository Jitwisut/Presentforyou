import { drawMark, loadMark } from "./watermark";

/** The brand mark at the bottom of a video frame. Await loadMark() before the first frame. */
export function drawVideoCredit(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas;
  const w = Math.min(width, height) * 0.3;
  drawMark(ctx, width / 2, height - w * 0.17, w);
}

/** Composite onto a separate, fixed-size canvas so the live WebGL view stays clean. */
export async function recordScene(source: HTMLCanvasElement | null, seconds: number, animate: (active: boolean) => void) {
  if (!source?.width || !source.height || typeof MediaRecorder === "undefined" || !source.captureStream) return null;
  const types = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
  const mime = types.find((type) => MediaRecorder.isTypeSupported(type));
  if (!mime) return null;
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  await loadMark();
  const stream = canvas.captureStream(30);
  let timer: number | undefined;
  try {
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise<void>((resolve, reject) => {
      rec.onstop = () => resolve();
      rec.onerror = () => reject(new Error("บันทึกวิดีโอไม่สำเร็จ"));
    });
    const frame = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      drawVideoCredit(ctx);
    };
    animate(true);
    frame();
    rec.start(250);
    timer = window.setInterval(frame, 1000 / 30);
    const stop = window.setTimeout(() => {
      if (rec.state !== "inactive") rec.stop();
    }, seconds * 1000);
    await stopped.finally(() => window.clearTimeout(stop));
    if (!chunks.length) return null;
    return { blob: new Blob(chunks, { type: mime.split(";")[0] }), ext: mime.startsWith("video/mp4") ? "mp4" : "webm" };
  } finally {
    window.clearInterval(timer);
    animate(false);
    stream.getTracks().forEach((track) => track.stop());
  }
}
