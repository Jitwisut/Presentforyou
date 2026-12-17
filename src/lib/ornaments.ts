export const colors = [
  "#e94c59",
  "#ffbf47",
  "#95dced",
  "#f698c8",
  "#ae96ee",
  "#62d8ac",
  "#fff6de",
  "#4274cf",
  "#b72f68",
  "#fa8947",
];
export const colorNames = [
  "แดง",
  "ทอง",
  "ฟ้า",
  "ชมพู",
  "ม่วง",
  "มิ้นต์",
  "ครีม",
  "น้ำเงิน",
  "ราสป์เบอร์รี",
  "ส้ม",
];
export const ornaments = [
  "ลูกแก้ว",
  "หัวใจ",
  "ดาว",
  "ของขวัญ",
  "โบ",
  "ระฆัง",
  "เกล็ดหิมะ",
  "ถุงเท้า",
  "ไม้เท้า",
  "ขนมปังขิง",
  "จันทร์เสี้ยว",
  "ดอกไม้",
];
export const lights = [
  ["#ffdb73", "#fffadd"],
  ["#fb719e", "#ffe6fe"],
  ["#72eaff", "#ebfeff"],
  ["#ff687f", "#ffca58", "#8cf8ce", "#b2abff"],
];
export const limit = 24;
export type Piece = { kind: number; color: number; x: number; y: number; size: number; turn: number };
export function choice(n: unknown, count: number) {
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n < count ? n : 0;
}
function bound(n: number, min: number, max: number, fallback: number) {
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}
// Centers and widths use percentages of the unscaled artwork.
export function fit(p: Piece, round: boolean): Piece {
  const size = bound(p.size, 7, 22, 13);
  const margin = Math.ceil(size * 0.58);
  let x = bound(p.x, margin, 100 - margin, 50),
    y = bound(p.y, margin, 100 - margin, 30);
  if (round) {
    const scale = Math.min(1, (49 - margin) / Math.hypot(x - 50, y - 50));
    // Round toward the center so reloading cannot move an edge piece again.
    x = 50 + Math.trunc((x - 50) * scale);
    y = Math.min(82 - margin, 50 + Math.trunc((y - 50) * scale));
  }
  return {
    kind: choice(p.kind, ornaments.length),
    color: choice(p.color, colors.length),
    x,
    y,
    size,
    turn: bound(p.turn, -180, 180, 0),
  };
}
export function pieces(raw: unknown, round: boolean): Piece[] {
  return Array.isArray(raw)
    ? raw
        .slice(0, limit)
        .filter((p) => p && typeof p === "object")
        .map((p) => fit(p, round))
    : [];
}
