/** Important dates people save for a yearly LINE reminder (table important_dates). */
export interface ImportantDate { id: string; title: string; month: number; day: number; days_before: number }

export const DAYS_BEFORE = [1, 3, 7] as const;
export const MAX_DATES = 30;
export const MONTHS_TH = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];

/** Every day the month can have; February keeps its 29th (reminded on the 28th in other years). */
export const daysIn = (month: number) => new Date(Date.UTC(2024, month, 0)).getUTCDate();

/** Days from a Bangkok calendar day ("2026-12-30") to the next time the date comes round. Same rule as next_yearly(). */
export function daysUntil(month: number, day: number, today: string) {
  const from = Date.parse(today + "T00:00:00Z");
  const year = new Date(from).getUTCFullYear();
  const at = (y: number) => Date.UTC(y, month - 1, Math.min(day, new Date(Date.UTC(y, month, 0)).getUTCDate()));
  return Math.round(((at(year) >= from ? at(year) : at(year + 1)) - from) / 86_400_000);
}

export const bangkokToday = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
