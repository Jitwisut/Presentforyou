export const globePlan = { name: "ลูกแก้วหิมะ 3D", price: 39, duration: "7 วัน" };
export const skies = [
  { name: "คืนดาวเหนือ", sky: "#16345e", glow: "#619fc5", scarf: "#dc324e", pine: "#167367" },
  { name: "ชมพูเบอร์รี", sky: "#722f58", glow: "#f39da7", scarf: "#c52255", pine: "#7e578d" },
  { name: "ป่าสน", sky: "#063f42", glow: "#6fbaac", scarf: "#dc632b", pine: "#12624e" },
];
export function newGlobe() {
  return {
    from: "",
    to: "",
    message: "สุขสันต์วันคริสต์มาส ขอให้ทุกครั้งที่หิมะโปรยลงมา ทำให้เธอยิ้มได้นะ",
    theme: 0,
    photo: "",
  };
}
export type GlobeDoc = ReturnType<typeof newGlobe>;
export function normalizeGlobe(raw: Partial<GlobeDoc> | null): GlobeDoc {
  const str = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : "");
  const photo = str(raw?.photo, 1500000);
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return {
    from: str(raw?.from, 60),
    to: str(raw?.to, 60),
    message: str(raw?.message, 400),
    theme: skies.some((_, i) => i === raw?.theme) ? raw!.theme! : 0,
    photo:
      photo.startsWith("data:image/jpeg;base64,") ||
      (base && photo.startsWith(base + "/storage/v1/object/public/gift-media/"))
        ? photo
        : "",
  };
}
