import { colors, lights, ornaments, pines, choice, pieces, type Piece } from "./ornaments";
export const themes = [
  { name: "คืนคริสต์มาส", sky: "#102844", tree: "#197562", shade: "#0a4845" },
  { name: "แสงเหนือ", sky: "#193e52", tree: "#378c99", shade: "#154969" },
  { name: "สนสีชมพู", sky: "#442949", tree: "#be627e", shade: "#813e63" },
  { name: "สนหิมะ", sky: "#35476f", tree: "#92caca", shade: "#41618a" },
  { name: "พลบค่ำ", sky: "#542733", tree: "#34866c", shade: "#154940" },
  { name: "ลาเวนเดอร์", sky: "#2f2a5c", tree: "#8b80c9", shade: "#5a4d99" },
  { name: "สนทอง", sky: "#3b2a24", tree: "#cf9f45", shade: "#7a5230" },
  { name: "ฟ้าใส", sky: "#5c9fd0", tree: "#2f8f6b", shade: "#a9d8f0" },
  { name: "รุ่งเช้าสีพีช", sky: "#e08a7d", tree: "#4b9a7c", shade: "#ffd2a8" },
  { name: "ช็อกโกแลต", sky: "#2b1c1d", tree: "#8c5a44", shade: "#5c3830" },
];
// Everything a gift stores is a position in one of these lists, so new choices go at the end and nothing is ever moved.
export const toppers = [
  { name: "ดาวทอง", kind: 2, color: "#ffcf57" },
  { name: "โบแดง", kind: 4, color: "#ea4660" },
  { name: "หัวใจ", kind: 1, color: "#ff88ad" },
  { name: "เกล็ดหิมะ", kind: 6, color: "#d6faff" },
  { name: "นางฟ้า", kind: 60, color: "#ffe6a8" },
  { name: "มงกุฎ", kind: 61, color: "#ffcf57" },
  { name: "ดาวหาง", kind: 68, color: "#ffd86b" },
  { name: "ดาวประกาย", kind: 19, color: "#fff0b8" },
  { name: "หมวกซานต้า", kind: 12, color: "#e94c59" },
  { name: "กวางน้อย", kind: 24, color: "#c88a5a" },
  { name: "พระจันทร์", kind: 10, color: "#ffe08a" },
  { name: "กุหลาบ", kind: 69, color: "#f2607f" },
];
export const options = {
  style: pines,
  frost: ["โรยบาง ๆ", "หิมะหนา", "ไม่มีหิมะ", "ไอซิ่งชมพู", "หิมะโรยทอง"],
  garland: ["สายไฟ", "ลูกปัดมุก", "ริบบิ้น", "ป๊อปคอร์น", "ธงราว", "หลอดไฟสี", "ไม่ใส่"],
  balls: ["ลูกแก้ว", "ลูกแก้วลายจุด", "หัวใจ", "ดาว", "ลูกสน", "กระดิ่ง", "ไม่ใส่"],
  pot: ["กระถางแดง", "ตะกร้าสาน", "ผ้าคลุมโคน", "ถังไม้", "กล่องของขวัญ", "แก้วโกโก้"],
  floor: ["โล่ง ๆ", "กองของขวัญ", "รถไฟจิ๋ว", "หมีกับกระต่าย", "คู่มนุษย์หิมะ", "แมวกับหมา", "สวนลูกกวาด", "วงเทียน"],
  view: ["คืนเดือนหงาย", "หมู่บ้าน", "แสงเหนือ", "ป่าสน", "เมืองกลางคืน", "ห้องเตาผิง", "ทะเลไทย", "เมืองลูกกวาด"],
  weather: ["นิ่ง ๆ", "หิมะโปรย", "ละอองทอง", "หัวใจลอย", "คอนเฟตตี", "ฝนดาว"],
};
export type Option = keyof typeof options;

export { colors, ornaments };
export const spots = [
  [180, 125],
  [136, 203],
  [224, 203],
  [94, 290],
  [180, 303],
  [266, 290],
];
export type TreeDoc = {
  from: string;
  to: string;
  decor: Piece[];
  frost: number;
  lights: number;
  topper: number;
  theme: number;
  style: number;
  garland: number;
  balls: number;
  pot: number;
  floor: number;
  view: number;
  weather: number;
  finale: string;
  wishes: { kind: number; color: number; text: string }[];
};

export function newTree(): TreeDoc {
  return {
    from: "",
    to: "",
    decor: [] as Piece[],
    frost: 0,
    lights: 0,
    topper: 0,
    theme: 0,
    style: 0,
    garland: 0,
    balls: 0,
    pot: 0,
    floor: 0,
    view: 0,
    weather: 0,
    finale: "สุขสันต์วันคริสต์มาส ขอบคุณที่อยู่ในปีนี้ด้วยกันนะ",
    wishes: [
      "ขอให้ทุกเช้ามีเรื่องดี ๆ รออยู่",
      "ขอให้ได้กินของอร่อยกับคนที่รัก",
      "ขอให้มีเวลาพักแบบไม่ต้องตั้งนาฬิกาปลุก",
      "ขอให้เพลงโปรดพาไปเจอความทรงจำดี ๆ",
      "ขอให้สิ่งที่ตั้งใจไว้ค่อย ๆ เป็นจริง",
      "วันที่เหนื่อย ขอให้รู้ว่ายังมีเราอยู่ตรงนี้",
    ].map((text, i) => ({ kind: [1, 0, 2, 3, 0, 1][i], color: [0, 1, 2, 3, 0, 1][i], text })),
  };
}

const line = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
export function normalizeTree(input: Partial<TreeDoc> | null): TreeDoc {
  const base = newTree();
  const pick = (key: Option) => choice(input?.[key], options[key].length);
  return {
    from: line(input?.from, 60),
    to: line(input?.to, 60),
    decor: pieces(input?.decor, false),
    frost: pick("frost"),
    lights: choice(input?.lights, lights.length),
    topper: choice(input?.topper, toppers.length),
    theme: choice(input?.theme, themes.length),
    style: pick("style"),
    garland: pick("garland"),
    balls: pick("balls"),
    pot: pick("pot"),
    floor: pick("floor"),
    view: pick("view"),
    weather: pick("weather"),
    finale: line(input?.finale, 300),
    wishes: base.wishes.map((_, i) => {
      const w = Array.isArray(input?.wishes) ? input.wishes[i] : null;
      return {
        kind: choice(w?.kind, ornaments.length),
        color: choice(w?.color, colors.length),
        text: line(w?.text, 160),
      };
    }),
  };
}
