import type { GrowDoc } from "@/lib/grow";
import { resolveScene, scenes, type Fx } from "@/lib/scenes";
import { drawMark, loadMark } from "@/lib/watermark";
import { heartPoints } from "../three/shapes";

function download(href: string, filename: string) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.click();
}

/** The scene's weather, standing still behind the plant. */
function paintWeather(ctx: CanvasRenderingContext2D, fx: Fx) {
  if (!fx) return;
  const [count, hues] = ({
    stars: [46, ["#fff6cf"]], rain: [60, ["#7fb5e6"]], snow: [46, ["#fff"]], dust: [34, ["#fff", "#ffe79f"]], petals: [30, ["#ff9dbb", "#ffbdd0", "#fff"]], hearts: [26, ["#ff6f96", "#ffa1bb", "#fff"]],
    bubbles: [22, ["#fff"]], leaves: [26, ["#e8743b", "#f0a63c", "#c9533a", "#b98a3c"]], confetti: [48, ["#ff7fa3", "#ffd34d", "#7fb6ff", "#7fd4be", "#b99cf2"]], clouds: [5, ["#fff"]],
  } as Record<NonNullable<Fx>, [number, string[]]>)[fx];
  for (let i = 0; i < count; i++) {
    const size = 8 + ((i * 7) % 10) * 1.6;
    ctx.save();
    ctx.fillStyle = ctx.strokeStyle = hues[i % hues.length];
    if (fx === "clouds") {
      const w = 230 + ((i * 7) % 10) * 17;
      ctx.translate((i * 397 + 60) % 1080, 90 + ((i * 131) % 380));
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.roundRect(-w / 2, 0, w, w * 0.32, w * 0.16);
      ctx.arc(-w * 0.14, w * 0.06, w * 0.18, 0, 7);
      ctx.arc(w * 0.13, 0, w * 0.25, 0, 7);
      ctx.fill();
      ctx.restore();
      continue;
    }
    // stars belong to the sky, everything else falls over the whole picture
    ctx.translate((i * 397 + 119) % 1080, (i * 311 + 47) % (fx === "stars" ? 700 : 1330));
    ctx.rotate(fx === "rain" || fx === "hearts" ? 0 : i * 1.3);
    ctx.beginPath();
    if (fx === "rain") { ctx.globalAlpha = 0.5; ctx.rect(-2, -20, 4, 40); }
    else if (fx === "hearts") heartPoints(size, 24).forEach(([x, y]) => ctx.lineTo(x, -y));
    else if (fx === "confetti") ctx.rect(-size / 3, -size * 0.7, size / 1.5, size * 1.4);
    else if (fx === "petals" || fx === "leaves") { ctx.moveTo(0, -size * 1.3); ctx.quadraticCurveTo(size * 1.1, 0, 0, size * 1.3); ctx.quadraticCurveTo(-size * 1.1, 0, 0, -size * 1.3); }
    else if (fx === "bubbles") { ctx.lineWidth = 4; ctx.globalAlpha = 0.85; ctx.arc(0, 0, size * 1.6, 0, 7); ctx.stroke(); ctx.globalAlpha = 0.22; }
    else { ctx.globalAlpha = fx === "dust" ? 0.6 : 0.92; ctx.arc(0, 0, fx === "stars" ? 2 + (i % 3) * 1.6 : size * 0.6, 0, 7); }
    ctx.fill();
    ctx.restore();
  }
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
  paintWeather(ctx, scene.fx);
  ctx.drawImage(plant, 120, doc.base ? 122 : 170, 840, 1050); // a ground is wide and low: lift it off the names
  ctx.fillStyle = scene.dark ? "#fff" : "#3b2f4a";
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
