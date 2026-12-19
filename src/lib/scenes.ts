/** Backdrops shared by the jar and the plant: time of day and weather behind the 3D object. */
export type Fx = "stars" | "rain" | "snow" | null;
export const scenes: { name: string; fx: Fx; top?: string; mid?: string; ground?: string }[] = [
  { name: "กลางวัน", fx: null },
  { name: "พระอาทิตย์ตก", fx: null, top: "#ffc3a0", mid: "#ffb0c8", ground: "#ffe0c2" },
  { name: "กลางคืน", fx: "stars", top: "#1d2a5c", mid: "#3a3a7c", ground: "#2e2c52" },
  { name: "ฝนโปรย", fx: "rain", top: "#b4c6d9", mid: "#cbd8e5", ground: "#dde5ea" },
  { name: "หิมะ", fx: "snow", top: "#cde2f6", mid: "#e7f0fb", ground: "#f5f8fc" },
  { name: "ตามเวลาของผู้รับ", fx: null },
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
