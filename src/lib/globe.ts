import { choice, colors, lights, pieces, pines, type Piece } from "./ornaments";
export const globePlan = { name: "ลูกแก้วหิมะ 3D", price: 39, duration: "15 วัน" };
export const skies = [
  { name: "คืนดาวเหนือ", sky: "#16345e", glow: "#619fc5", scarf: "#dc324e", pine: "#167367" },
  { name: "ชมพูเบอร์รี", sky: "#722f58", glow: "#f39da7", scarf: "#c52255", pine: "#7e578d" },
  { name: "ป่าสน", sky: "#063f42", glow: "#6fbaac", scarf: "#dc632b", pine: "#12624e" },
  { name: "ลาเวนเดอร์", sky: "#403775", glow: "#c7adeb", scarf: "#ac4a91", pine: "#5969a6" },
  { name: "แสงเทียน", sky: "#663238", glow: "#ffd192", scarf: "#af2139", pine: "#28564c" },
  { name: "มิ้นต์หวาน", sky: "#2c7a78", glow: "#c9f7e4", scarf: "#f2708f", pine: "#3f9d83" },
  { name: "ฟ้าพาสเทล", sky: "#6f9fd8", glow: "#eaf6ff", scarf: "#f0839f", pine: "#7fb8c9" },
  { name: "ซากุระ", sky: "#d9799b", glow: "#ffeaf0", scarf: "#c94a78", pine: "#e79ab8" },
  { name: "กลางดึก", sky: "#0b1230", glow: "#3d4f8f", scarf: "#ffbf47", pine: "#24507a" },
  { name: "ทองช็อกโก", sky: "#3a2320", glow: "#d9a56b", scarf: "#a8323c", pine: "#7a5a3c" },
];
// Everything a gift stores is a position in one of these lists, so new choices go at the end and nothing is ever moved.
export const options = {
  friend: ["มนุษย์หิมะ", "หมีน้ำผึ้ง", "กระต่ายหิมะ", "แมวส้ม", "เพนกวิน", "กวางน้อย", "จิ้งจอก", "หมาน้อย", "ซานต้า", "ขนมปังขิง", "คู่มนุษย์หิมะ", "นางฟ้า"],
  layout: ["ซ้าย", "ขวา", "ตรงกลาง"],
  place: ["ต้นสนใหญ่", "กระท่อมไม้", "บ้านขนมปังขิง", "หมู่บ้าน", "ปราสาท", "ม้าหมุน", "บ้านน้ำแข็ง", "ตุ๊กตุ๊ก", "หัวใจยักษ์"],
  pine: pines,
  toy: ["กล่องของขวัญ", "รถไฟจิ๋ว", "เลื่อนหิมะ", "กองไฟ", "ลูกโป่ง", "เสาไฟ", "ลูกกวาด", "ไม่ใส่"],
  snow: ["หิมะพอดี", "หิมะบางเบา", "หิมะฟูฟ่อง", "ดาวทอง", "หัวใจ", "กลีบซากุระ", "กลิตเตอร์", "เกล็ดหิมะใหญ่", "ใบไม้ทอง"],
  stand: ["ไม้", "ทับทิม", "มรกต", "อเมทิสต์", "ทอง", "หินอ่อน", "ลูกกวาด", "ท้องฟ้าดาว", "โอปอล", "คุกกี้"],
};
export type Option = keyof typeof options;
export function newGlobe() {
  return {
    from: "",
    to: "",
    message: "สุขสันต์วันคริสต์มาส ขอให้ทุกครั้งที่หิมะโปรยลงมา ทำให้เธอยิ้มได้นะ",
    decor: [] as Piece[],
    layout: 0,
    lights: 0,
    friend: 0,
    snow: 0,
    stand: 0,
    accent: 0,
    theme: 0,
    place: 0,
    pine: 0,
    toy: 0,
    photo: "",
  };
}
export type GlobeDoc = ReturnType<typeof newGlobe>;
export function normalizeGlobe(raw: Partial<GlobeDoc> | null): GlobeDoc {
  const str = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : "");
  const photo = str(raw?.photo, 1500000);
  const pick = (key: Option) => choice(raw?.[key], options[key].length);
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return {
    from: str(raw?.from, 60),
    to: str(raw?.to, 60),
    message: str(raw?.message, 400),
    decor: pieces(raw?.decor, true),
    layout: pick("layout"),
    lights: choice(raw?.lights, lights.length),
    friend: pick("friend"),
    snow: pick("snow"),
    stand: pick("stand"),
    accent: choice(raw?.accent, colors.length + 1),
    theme: skies.some((_, i) => i === raw?.theme) ? raw!.theme! : 0,
    place: pick("place"),
    pine: pick("pine"),
    toy: pick("toy"),
    photo:
      photo.startsWith("data:image/jpeg;base64,") ||
      (base && photo.startsWith(base + "/storage/v1/object/public/gift-media/"))
        ? photo
        : "",
  };
}
