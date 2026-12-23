import type { GrowDoc } from "@/lib/grow";
import { resolveScene, scenes } from "@/lib/scenes";
import { drawMark, loadMark } from "@/lib/watermark";

function download(href: string, filename: string) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.click();
}

export async function saveCard(plant: HTMLCanvasElement, doc: GrowDoc, name: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d")!;
  const scene = scenes[resolveScene(doc.scene, new Date().getHours())];
  const sky = ctx.createLinearGradient(0, 0, 0, 780);
  sky.addColorStop(0, scene.top ?? "#e6f4ff");
  sky.addColorStop(1, scene.mid ?? "#f6efff");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1080, 780);
  ctx.fillStyle = scene.ground ?? "#fff3df";
  ctx.fillRect(0, 780, 1080, 570);
  ctx.drawImage(plant, 120, 170, 840, 1050);
  ctx.fillStyle = scene.fx === "stars" ? "#fff" : "#3b2f4a";
  ctx.textAlign = "center";
  ctx.font = "bold 58px sans-serif";
  ctx.fillText(name, 540, 138, 940);
  ctx.font = "bold 40px sans-serif";
  ctx.fillText([doc.from, doc.to].filter(Boolean).join("  ♥  ") || "ต้นไม้ของเรา", 540, 1230, 950);
  await loadMark();
  drawMark(ctx, 540, 1298, 260);
  download(canvas.toDataURL("image/png"), "our-tree.png");
}

// 13:00 UTC is 20:00 in Bangkok throughout the year.
export function saveReminder(days: number, watered: boolean) {
  const now = new Date();
  const next = new Date(now.getTime() + 7 * 3600000);
  next.setUTCHours(13, 0, 0, 0);
  if (next <= now || watered) next.setUTCDate(next.getUTCDate() + 1);
  const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const file = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//presentmellow//Grow//TH", "BEGIN:VEVENT",
    "UID:" + crypto.randomUUID() + "@presentmellow", "DTSTAMP:" + stamp(now),
    "DTSTART:" + stamp(next), "DURATION:PT5M", "RRULE:FREQ=DAILY;COUNT=" + days,
    "SUMMARY:รดน้ำต้นไม้ของเรา", "BEGIN:VALARM", "TRIGGER:PT0S", "ACTION:DISPLAY",
    "DESCRIPTION:รดน้ำต้นไม้", "END:VALARM", "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([file], { type: "text/calendar;charset=utf-8" }));
  download(url, "water-tree.ics");
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
