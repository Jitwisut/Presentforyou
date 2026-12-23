import { choice } from "./ornaments";

// What can stand around the jar and the plant pot. A gift stores positions in these lists: new choices go at the end.
export const pals = [
  "ไม่มี", "หมีน้อย", "กระต่าย", "แมวส้ม", "เพนกวิน", "จิ้งจอก", "หมาน้อย", "นกน้อย", "เทียนหอม", "แจกันทิวลิป", "กองหนังสือ",
  "โกโก้ร้อน", "กล่องของขวัญ", "ลูกโป่ง", "กระบองเพชร", "โคมไฟ", "รถไฟจิ๋ว", "เห็ดแดง", "ดอกเดซี่", "เปลือกหอย", "หัวใจคู่", "โดนัท",
];
/** Picker shelves: positions in `pals`. */
export const palShelves: Record<string, number[]> = { "สัตว์น่ารัก": [1, 2, 3, 4, 5, 6, 7], "อบอุ่น": [8, 10, 11, 15, 21], "ฉลอง": [12, 13, 16, 20], "ธรรมชาติ": [9, 14, 17, 18, 19] };
export const bases = ["ไม่มี", "โต๊ะไม้", "ผ้าปิกนิก", "พรมนุ่ม", "ก้อนเมฆ", "สนามหญ้า", "ชายหาด", "สวนดอกไม้", "แท่นหินอ่อน", "เวทีหัวใจ"];

/** The same three numbers in every product, always written, 0 for nothing. */
export const newNook = () => ({ left: 0, right: 0, base: 0 });
export type Nook = ReturnType<typeof newNook>;
export const normalizeNook = (raw: Partial<Nook> | null | undefined): Nook => ({ left: choice(raw?.left, pals.length), right: choice(raw?.right, pals.length), base: choice(raw?.base, bases.length) });
