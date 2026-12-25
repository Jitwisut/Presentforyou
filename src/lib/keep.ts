/** "2 วัน 3 ชั่วโมง", "42 นาที": the two biggest parts are enough to decide by. */
export function timeLeft(ms: number) {
  const m = Math.max(0, Math.floor(ms / 60_000));
  const d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24;
  if (d) return `${d} วัน${h ? ` ${h} ชั่วโมง` : ""}`;
  if (h) return `${h} ชั่วโมง${m % 60 ? ` ${m % 60} นาที` : ""}`;
  return m ? `${m} นาที` : "ไม่ถึงนาที";
}

/** "41:07", or "3 วัน" while there is no hurry. */
export function clock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s >= 3600) return timeLeft(ms);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const keepLink = (slug: string) => `${location.origin}/my?keep=${slug}`;
