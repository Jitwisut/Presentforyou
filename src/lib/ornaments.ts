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
  "#2f9e6e",
  "#c9d3e0",
  "#a8683f",
  "#ff6fa5",
  "#7ee0e6",
  "#5b3a72",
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
  "เขียวสน",
  "เงิน",
  "น้ำตาล",
  "ชมพูสด",
  "ฟ้าใส",
  "ม่วงเข้ม",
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
  "หมวกซานต้า",
  "มนุษย์หิมะ",
  "ต้นสน",
  "พวงมาลัย",
  "บ้านหิมะ",
  "เทียน",
  "ลูกอม",
  "ดาวประกาย",
  "ถุงมือ",
  "โกโก้",
  "ซองจดหมาย",
  "ฮอลลี่",
  "กวางน้อย",
  "หมี",
  "กระต่าย",
  "เพนกวิน",
  "แมว",
  "ลูกสน",
  // ของกิน
  "เค้กขอนไม้",
  "คัพเค้ก",
  "โดนัท",
  "แอปเปิล",
  "อมยิ้ม",
  "สตรอว์เบอร์รี",
  "มาการอง",
  "ไอศกรีม",
  "เชอร์รี",
  "ชานมไข่มุก",
  // ของเล่น
  "ทหารไม้",
  "รถไฟ",
  "ม้าโยก",
  "กลอง",
  "ลูกโป่ง",
  "จรวด",
  "หุ่นยนต์",
  "โน้ตเพลง",
  "ลูกแก้วหิมะ",
  "เลื่อน",
  // เพื่อนสัตว์
  "หมาน้อย",
  "จิ้งจอก",
  "นกฮูก",
  "แกะ",
  "ช้างน้อย",
  "ยูนิคอร์น",
  "หมีขาว",
  "นกน้อย",
  "ผีเสื้อ",
  "แพนด้า",
  // ความฝัน
  "นางฟ้า",
  "มงกุฎ",
  "แหวน",
  "กุญแจ",
  "กล้อง",
  "เครื่องบิน",
  "ก้อนเมฆ",
  "สายรุ้ง",
  "ดาวหาง",
  "กุหลาบ",
];
/** Ten ornaments to a shelf, in the order they were added. */
export const shelves = ["คลาสสิก", "เทศกาล", "น่ารัก", "ของกิน", "ของเล่น", "สัตว์", "ความฝัน"];
export const lights = [
  ["#ffdb73", "#fffadd"],
  ["#fb719e", "#ffe6fe"],
  ["#72eaff", "#ebfeff"],
  ["#ff687f", "#ffca58", "#8cf8ce", "#b2abff"],
  ["#c79bff", "#f3e4ff"],
  ["#7df0b0", "#eafff0"],
  ["#ff5a5a", "#fff2df"],
  ["#ffb3d1", "#ffe39e", "#a9e4ff", "#d3c4ff"],
];
export const lightNames = ["ทองอุ่น", "ชมพู", "น้ำแข็ง", "หลากสี", "ม่วง", "เขียวมิ้นต์", "แดงขาว", "พาสเทล"];
/** Makes of pine tree, for the big tree and the ones in the globe. */
export const pines = ["สนฟู", "คุกกี้ดาว", "ปอมปอม", "ริบบิ้นเกลียว", "กระดาษจีบ"];
export const limit = 36;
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

// Search only on insertion. Keep handmade layouts and previously saved gifts intact.
export function placePiece(
  kind: number,
  color: number,
  items: Piece[],
  round: boolean,
  wishes: number[][] = [],
): Piece {
  const size = round ? (items.length < 10 ? 14 : 10) : 12;
  const seed = { kind, color, size, turn: 0, x: round ? 35 : 32, y: round ? 17 : 35 };
  const reserved = round
    ? [{ x: 50, y: 49, size: 39 }]
    : [
        ...wishes.map(([x, y]) => ({ x: x / 3.6, y: y / 4.1, size: 14 })),
        { x: 50, y: 12, size: 18 },
        { x: 14, y: 12, size: 13 },
      ];
  const occupied = [...items, ...reserved];
  let best = seed,
    score = -Infinity;
  for (let x = 9; x <= 91; x += 3) {
    for (let y = 9; y <= (round ? 76 : 85); y += 3) {
      const candidate = fit({ ...seed, x, y }, round);
      if (candidate.x !== x || candidate.y !== y) continue;
      let clearance = Infinity;
      for (const o of occupied) {
        clearance = Math.min(clearance, Math.hypot(o.x - x, o.y - y) - (size + o.size) / 2);
      }
      const rank = Math.min(3, clearance) - 0.025 * Math.hypot(seed.x - x, seed.y - y);
      if (rank > score) {
        score = rank;
        best = candidate;
      }
    }
  }
  return best;
}
