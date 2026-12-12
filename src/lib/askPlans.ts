import type { AskDoc } from "./ask";

export const ASK_PLANS = {
  free:     { name: "Free",     price: 0,   duration: "24 ชม.", details: "หนังสือ 3D พร้อมควิซ รูป เพลง และเสียง" },
  sweet:    { name: "Sweet",    price: 39,  duration: "7 วัน", details: "ให้คนรับเลือกเดตแล้วรับตั๋วนัดเฉพาะกิจกรรม" },
  forever:  { name: "Forever",  price: 79,  duration: "15 วัน", details: "รวม Sweet และอัลบั้มรูปกับข้อความที่เปิดฟังเสียงคุณได้" },
  ultimate: { name: "Ultimate", price: 129, duration: "30 วัน", details: "รวม Forever พร้อมช่อดอกไม้ ตุ๊กตา และตู้พิมพ์รูป 3D" },
} as const;
export type AskPlan = keyof typeof ASK_PLANS;
export type PaidPlan = Exclude<AskPlan, "free">;
export function isPaidPlan(value: unknown): value is PaidPlan {
  return value === "sweet" || value === "forever" || value === "ultimate";
}
export const DATE_OPTIONS = [
  { title: "กินของอร่อย", note: "มื้อนี้ให้เราเลี้ยงนะ", icon: "🍝" },
  { title: "ดูหนัง", note: "เธอเลือกเรื่อง เราเตรียมป๊อปคอร์น", icon: "🍿" },
  { title: "เดินเล่น", note: "ไปดูพระอาทิตย์ตกด้วยกัน", icon: "🌅" },
];

export function hasDatePreference(doc: AskDoc, plan?: AskPlan) {
  const page = doc.pages[1];
  return isPaidPlan(plan) && doc.template === "date" && page?.kind === "quiz" &&
    page.title === "ถ้าไปด้วยกัน อยากทำอะไรก่อน" &&
    DATE_OPTIONS.every((o,i) => o.title === page.quiz?.choices[i]);
}
