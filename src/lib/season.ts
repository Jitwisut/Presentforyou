import type { EffectId } from "./forever";

/** What falls when the app is opened, by the calendar in Bangkok. */
export function seasonOf(now: Date): EffectId {
  const [month, day] = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Bangkok", month: "numeric", day: "numeric" }).format(now).split("/").map(Number);
  if (month === 12 && day <= 26) return "snow";
  if (month === 12 || (month === 1 && day <= 3)) return "stars";
  if (month === 2 && day <= 15) return "hearts";
  return "petals";
}

/** The occasion a new card opens on: the next day people send cards for. */
export function cardOccasion(now: Date): "christmas" | "newyear" | "valentine" | "birthday" {
  const [month, day] = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Bangkok", month: "numeric", day: "numeric" }).format(now).split("/").map(Number);
  if (month === 12) return day <= 25 ? "christmas" : "newyear";
  if (month === 1 && day <= 3) return "newyear";
  if (month === 1 || (month === 2 && day <= 14)) return "valentine";
  return "birthday";
}

/** From New Year's Day until the morning itself: 14 February at 9:00 on the sender's clock, as a datetime-local value. */
export function valentineMorning(now: Date): string | null {
  const at = new Date(now.getFullYear(), 1, 14, 9);
  return now.getMonth() < 2 && now < at ? `${now.getFullYear()}-02-14T09:00` : null;
}
