import { colors, ornaments, choice, pieces, type Piece } from "./ornaments";
export const themes = [
  { name: "คืนคริสต์มาส", sky: "#102844", tree: "#197562", shade: "#0a4845" },
  { name: "แสงเหนือ", sky: "#193e52", tree: "#378c99", shade: "#154969" },
  { name: "สนสีชมพู", sky: "#442949", tree: "#be627e", shade: "#813e63" },
  { name: "สนหิมะ", sky: "#35476f", tree: "#92caca", shade: "#41618a" },
  { name: "พลบค่ำ", sky: "#542733", tree: "#34866c", shade: "#154940" },
];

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
    finale: "สุขสันต์วันคริสต์มาส ขอบคุณที่อยู่ในปีนี้ด้วยกันนะ",
    wishes: [
      "ขอให้ทุกเช้ามีเรื่องดี ๆ รออยู่",
      "ขอให้ได้กินของอร่อยกับคนที่รัก",
      "ขอให้มีเวลาพักแบบไม่ต้องตั้งนาฬิกาปลุก",
      "ขอให้เพลงโปรดพาไปเจอความทรงจำดี ๆ",
      "ขอให้สิ่งที่ตั้งใจไว้ค่อย ๆ เป็นจริง",
      "วันที่เหนื่อย ขอให้รู้ว่ายังมีเราอยู่ตรงนี้",
    ].map((text, i) => ({ text, kind: [1, 0, 2, 3, 0, 1][i], color: [0, 1, 2, 3, 0, 1][i] })),
  };
}

const line = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
export function normalizeTree(input: Partial<TreeDoc> | null): TreeDoc {
  const base = newTree();
  return {
    from: line(input?.from, 60),
    to: line(input?.to, 60),
    decor: pieces(input?.decor, false),
    frost: choice(input?.frost, 3),
    lights: choice(input?.lights, 4),
    topper: choice(input?.topper, 4),
    theme: choice(input?.theme, themes.length),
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
