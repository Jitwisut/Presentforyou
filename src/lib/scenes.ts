/** Backdrops shared by the jar and the plant: time of day and weather behind the 3D object. */
export type Fx = "stars" | "rain" | "snow" | "dust" | "petals" | "hearts" | "bubbles" | "leaves" | "confetti" | "clouds" | null;
/** A gift stores a position in this list: new scenes go at the end. `dark` ones turn the light down and the words white. */
export const scenes: { name: string; fx: Fx; top?: string; mid?: string; ground?: string; dark?: boolean }[] = [
  { name: "กลางวัน", fx: null },
  { name: "พระอาทิตย์ตก", fx: null, top: "#ffc3a0", mid: "#ffb0c8", ground: "#ffe0c2" },
  { name: "กลางคืน", fx: "stars", top: "#1d2a5c", mid: "#3a3a7c", ground: "#2e2c52", dark: true },
  { name: "ฝนโปรย", fx: "rain", top: "#b4c6d9", mid: "#cbd8e5", ground: "#dde5ea" },
  { name: "หิมะ", fx: "snow", top: "#cde2f6", mid: "#e7f0fb", ground: "#f5f8fc" },
  { name: "ตามเวลาของผู้รับ", fx: null },
  { name: "แดดเช้า", fx: "dust", top: "#ffe0a3", mid: "#fff0d6", ground: "#ffe6bd" },
  { name: "ซากุระปลิว", fx: "petals", top: "#ffcfe0", mid: "#ffe8f0", ground: "#ffdbe5" },
  { name: "หัวใจลอย", fx: "hearts", top: "#ffb9cd", mid: "#ffdbe5", ground: "#ffccd9" },
  { name: "ฟองสบู่", fx: "bubbles", top: "#bfe4fa", mid: "#e3f2fd", ground: "#dde7fa" },
  { name: "ใบไม้ร่วง", fx: "leaves", top: "#ffd196", mid: "#ffe8c9", ground: "#eccb98" },
  { name: "ปาร์ตี้", fx: "confetti", top: "#dccfff", mid: "#f1eaff", ground: "#ffe3ec" },
  { name: "แสงเหนือ", fx: "stars", top: "#10284a", mid: "#22736f", ground: "#1c3147", dark: true },
  { name: "ริมทะเล", fx: "clouds", top: "#98d6f3", mid: "#dcf3fb", ground: "#ffe7ba" },
  { name: "อวกาศ", fx: "stars", top: "#1a1038", mid: "#533080", ground: "#2b1d4c", dark: true },
  { name: "ทุ่งหญ้า", fx: "clouds", top: "#b5deff", mid: "#e6f5ff", ground: "#bde2a2" },
];
export const AUTO_SCENE = 5;

/** "ตามเวลาของผู้รับ" picks day, sunset or night from the viewer's own clock (null until it is known). */
export function resolveScene(i: number, hour: number | null) {
  if (i !== AUTO_SCENE) return i;
  if (hour === null) return 0;
  return hour >= 6 && hour < 17 ? 0 : hour >= 17 && hour < 20 ? 1 : 2;
}

/** CSS background for a resolved scene; scene 0 keeps the product's own colours (`fallback`). */
export function sceneBackground(resolved: number, fallback: string) {
  const s = scenes[resolved];
  return resolved === 0 || !s.top ? fallback : `linear-gradient(180deg, ${s.top} 0%, ${s.mid} 58%, ${s.ground} 58%)`;
}
