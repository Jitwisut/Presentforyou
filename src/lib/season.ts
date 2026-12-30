import type { EffectId } from "./forever";

/** What falls when the app is opened, by the calendar in Bangkok. */
export function seasonOf(now: Date): EffectId {
  const [month, day] = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Bangkok", month: "numeric", day: "numeric" }).format(now).split("/").map(Number);
  if (month === 12 && day <= 26) return "snow";
  if (month === 12 || (month === 1 && day <= 3)) return "stars";
  if (month === 2 && day <= 15) return "hearts";
  return "petals";
}
