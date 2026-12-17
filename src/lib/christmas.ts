export const themes = [
  { name: "คืนคริสต์มาส", sky: "#102844", tree: "#197562", shade: "#0a4845" },
  { name: "แสงเหนือ", sky: "#193e52", tree: "#378c99", shade: "#154969" },
  { name: "สนสีชมพู", sky: "#442949", tree: "#be627e", shade: "#813e63" },
];
export const ornaments = ["ลูกแก้ว", "หัวใจ", "ดาว", "กล่องของขวัญ"];
export const colors = ["#e94c59", "#ffbf47", "#95dced", "#f698c8", "#ae96ee"];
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
  theme: number;
  finale: string;
  wishes: { kind: number; color: number; text: string }[];
};

export function newTree(): TreeDoc {
  return {
    from: "",
    to: "",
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

const index = (n: unknown, limit: number) =>
  typeof n === "number" && Number.isInteger(n) && n >= 0 && n < limit ? n : 0;
const line = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
export function normalizeTree(input: Partial<TreeDoc> | null): TreeDoc {
  const base = newTree();
  return {
    from: line(input?.from, 60),
    to: line(input?.to, 60),
    theme: index(input?.theme, themes.length),
    finale: line(input?.finale, 300),
    wishes: base.wishes.map((_, i) => {
      const w = Array.isArray(input?.wishes) ? input.wishes[i] : null;
      return {
        kind: index(w?.kind, ornaments.length),
        color: index(w?.color, colors.length),
        text: line(w?.text, 160),
      };
    }),
  };
}
