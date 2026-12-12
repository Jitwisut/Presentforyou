export const DOLL_PLANS = {
  single: { name: "ตุ๊กตาพิเศษเดี่ยว", price: 39, duration: "7 วัน" },
  duo: { name: "ตุ๊กตาคู่", price: 59, duration: "15 วัน" },
} as const;
export type DollPlan = keyof typeof DOLL_PLANS;
export function isDollPlan(value: unknown): value is DollPlan {
  return value === "single" || value === "duo";
}
