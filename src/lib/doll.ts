// The crochet doll document: one JSON payload drives the builder, the recipient's 3D doll and exports.
// A doll is assembled from parts (animal + yarn colours + face + clothes + accessories), so every
// combination stays cute; nothing is free-drawn.

export type AnimalId = "bear" | "bunny" | "cat" | "puppy" | "frog" | "chick" | "piggy" | "penguin" | "dino" | "sheep";
export type Stuffing = "slim" | "round" | "chubby";
export type EyeKind = "button" | "sparkle" | "bead" | "oval" | "happy" | "sleepy" | "wink" | "heart";
export type MouthKind = "none" | "smile" | "w" | "open" | "tongue";
export type TopKind = "none" | "tee" | "sweater" | "dress" | "overalls";
export type NeckKind = "none" | "scarf" | "bowtie" | "bib" | "bell" | "pearls";
export type HeadKind = "none" | "beanie" | "beret" | "crown" | "flowers" | "bow" | "party" | "sunhat" | "bucket";
export type GlassesKind = "none" | "round" | "heart" | "star";
export type HoldKind = "none" | "heart" | "flower" | "balloon" | "letter" | "boba" | "wand" | "carrot" | "fish" | "gift";
export type BackKind = "none" | "backpack" | "angel" | "butterfly" | "cape";

export interface DollDoc {
  v: 1;
  animal: AnimalId;
  stuffing: Stuffing;
  /** main yarn */
  color: string;
  /** muzzle, belly, inner ears, paws */
  accent: string;
  face: { eyes: EyeKind; mouth: MouthKind; cheeks: string | null; eyeColor: string };
  top: { kind: TopKind; color: string; color2: string; stripes: boolean };
  neck: { kind: NeckKind; color: string };
  head: { kind: HeadKind; color: string };
  glasses: { kind: GlassesKind; color: string };
  hold: { kind: HoldKind; color: string };
  back: { kind: BackKind; color: string };
  background: string;
  card: { to: string; text: string; from: string };
  /** voice = what the doll says when the recipient squeezes it */
  media: { photos: string[]; voice: string | null; music: string | null };
  floating: string;
}

/* ------------------------------------------------------------------ catalogs */

export const YARN = [
  "#FFFFFF", "#FFF8EE", "#F6D7B0", "#D9A877", "#A87452", "#6B4A3A",
  "#FFC8D6", "#FF8FAB", "#F06B6B", "#FFB38A", "#FFA552", "#FFE08A",
  "#C8E6A0", "#9CCF7A", "#7FC8A9", "#9CCBF0", "#6E8FD8", "#C3A6FF",
  "#8E7CC3", "#B8B8C8", "#4A4458",
];
export const EYE_COLORS = ["#2B2233", "#5A3A2E", "#2F4A7A", "#3E6B48"];
export const CHEEK_COLORS = ["#FF9FB8", "#FFB38A", "#E7A6FF", "#FF7F7F"];
export const DOLL_BGS = ["#FFF1E6", "#FDE8EF", "#EAF4FF", "#EEF8E8", "#F3EDFF", "#FFF8D9", "#FFFFFF", "#F2E6DA"];

export interface AnimalDef { id: AnimalId; th: string; emoji: string; color: string; accent: string }
export const ANIMALS: AnimalDef[] = [
  { id: "bear", th: "หมี", emoji: "🐻", color: "#D9A877", accent: "#FFF8EE" },
  { id: "bunny", th: "กระต่าย", emoji: "🐰", color: "#FFF8EE", accent: "#FFC8D6" },
  { id: "cat", th: "แมว", emoji: "🐱", color: "#FFA552", accent: "#FFF8EE" },
  { id: "puppy", th: "หมา", emoji: "🐶", color: "#F6D7B0", accent: "#A87452" },
  { id: "frog", th: "กบ", emoji: "🐸", color: "#9CCF7A", accent: "#FFF8EE" },
  { id: "chick", th: "ลูกเจี๊ยบ", emoji: "🐥", color: "#FFE08A", accent: "#FFA552" },
  { id: "piggy", th: "หมู", emoji: "🐷", color: "#FFC8D6", accent: "#FF8FAB" },
  { id: "penguin", th: "เพนกวิน", emoji: "🐧", color: "#4A4458", accent: "#FFFFFF" },
  { id: "dino", th: "ไดโน", emoji: "🦖", color: "#7FC8A9", accent: "#FFE08A" },
  { id: "sheep", th: "แกะ", emoji: "🐑", color: "#FFFFFF", accent: "#6B4A3A" },
];
export const ANIMAL_BY_ID = Object.fromEntries(ANIMALS.map((a) => [a.id, a])) as Record<AnimalId, AnimalDef>;

export const STUFFINGS: { id: Stuffing; th: string }[] = [
  { id: "slim", th: "ผอมนิด" },
  { id: "round", th: "กลม" },
  { id: "chubby", th: "อ้วนกลม" },
];

export const EYES: { id: EyeKind; th: string }[] = [
  { id: "button", th: "กระดุม" },
  { id: "sparkle", th: "ตาวิ้ง" },
  { id: "bead", th: "ตาจุด" },
  { id: "oval", th: "ตารี" },
  { id: "happy", th: "ยิ้มตาปิด" },
  { id: "sleepy", th: "ง่วง" },
  { id: "wink", th: "ขยิบตา" },
  { id: "heart", th: "ตาหัวใจ" },
];
export const MOUTHS: { id: MouthKind; th: string }[] = [
  { id: "none", th: "ไม่มี" },
  { id: "smile", th: "ยิ้ม" },
  { id: "w", th: "ปาก ω" },
  { id: "open", th: "อ้าปาก" },
  { id: "tongue", th: "แลบลิ้น" },
];

export interface ItemDef<K extends string> { id: K; th: string; emoji: string; color: string; color2?: string; noColor?: boolean }

export const TOPS: ItemDef<TopKind>[] = [
  { id: "none", th: "ไม่ใส่", emoji: "∅", color: "#FFFFFF" },
  { id: "tee", th: "เสื้อยืด", emoji: "👕", color: "#9CCBF0", color2: "#FF8FAB" },
  { id: "sweater", th: "สเวตเตอร์", emoji: "🧶", color: "#FFC8D6", color2: "#FFF8EE" },
  { id: "dress", th: "ชุดกระโปรง", emoji: "👗", color: "#C3A6FF", color2: "#FFFFFF" },
  { id: "overalls", th: "เอี๊ยม", emoji: "👖", color: "#6E8FD8", color2: "#FFE08A" },
];
export const NECKS: ItemDef<NeckKind>[] = [
  { id: "none", th: "ไม่มี", emoji: "∅", color: "#FFFFFF" },
  { id: "scarf", th: "ผ้าพันคอ", emoji: "🧣", color: "#F06B6B" },
  { id: "bowtie", th: "หูกระต่าย", emoji: "🎀", color: "#F06B6B" },
  { id: "bib", th: "ผ้ากันเปื้อน", emoji: "🍼", color: "#FFC8D6" },
  { id: "bell", th: "ปลอกคอกระดิ่ง", emoji: "🔔", color: "#F06B6B" },
  { id: "pearls", th: "สร้อยมุก", emoji: "📿", color: "#FFFFFF" },
];
export const HEADS: ItemDef<HeadKind>[] = [
  { id: "none", th: "ไม่มี", emoji: "∅", color: "#FFFFFF" },
  { id: "beanie", th: "หมวกไหมพรม", emoji: "🧢", color: "#FF8FAB" },
  { id: "beret", th: "เบเร่ต์", emoji: "🎨", color: "#F06B6B" },
  { id: "crown", th: "มงกุฎ", emoji: "👑", color: "#FFD166", noColor: true },
  { id: "flowers", th: "มงกุฎดอกไม้", emoji: "🌼", color: "#FFC8D6" },
  { id: "bow", th: "โบว์", emoji: "🎀", color: "#FF8FAB" },
  { id: "party", th: "หมวกปาร์ตี้", emoji: "🥳", color: "#9CCBF0" },
  { id: "sunhat", th: "หมวกสาน", emoji: "👒", color: "#F6D7B0" },
  { id: "bucket", th: "บักเก็ต", emoji: "🪣", color: "#FFE08A" },
];
export const GLASSES: ItemDef<GlassesKind>[] = [
  { id: "none", th: "ไม่ใส่", emoji: "∅", color: "#2B2233" },
  { id: "round", th: "แว่นกลม", emoji: "👓", color: "#2B2233" },
  { id: "heart", th: "แว่นหัวใจ", emoji: "💗", color: "#FF5C8A" },
  { id: "star", th: "แว่นดาว", emoji: "⭐", color: "#FFD166" },
];
export const HOLDS: ItemDef<HoldKind>[] = [
  { id: "none", th: "ไม่ถือ", emoji: "∅", color: "#FFFFFF" },
  { id: "heart", th: "หัวใจ", emoji: "❤️", color: "#F06B6B" },
  { id: "flower", th: "ดอกไม้", emoji: "🌷", color: "#FF8FAB" },
  { id: "balloon", th: "ลูกโป่ง", emoji: "🎈", color: "#FF8FAB" },
  { id: "letter", th: "จดหมาย", emoji: "💌", color: "#FFFFFF" },
  { id: "boba", th: "ชานมไข่มุก", emoji: "🧋", color: "#D9A877" },
  { id: "wand", th: "ไม้กายสิทธิ์", emoji: "🪄", color: "#FFE08A" },
  { id: "carrot", th: "แครอท", emoji: "🥕", color: "#FFA552", noColor: true },
  { id: "fish", th: "ปลา", emoji: "🐟", color: "#9CCBF0" },
  { id: "gift", th: "กล่องของขวัญ", emoji: "🎁", color: "#C3A6FF" },
];
export const BACKS: ItemDef<BackKind>[] = [
  { id: "none", th: "ไม่มี", emoji: "∅", color: "#FFFFFF" },
  { id: "backpack", th: "เป้", emoji: "🎒", color: "#FFE08A" },
  { id: "angel", th: "ปีกนางฟ้า", emoji: "🪽", color: "#FFFFFF" },
  { id: "butterfly", th: "ปีกผีเสื้อ", emoji: "🦋", color: "#C3A6FF" },
  { id: "cape", th: "ผ้าคลุม", emoji: "🦸", color: "#F06B6B" },
];

/** What a friend's mini doll may wear on its head (a small, cheap subset). */
export const MINI_HATS: HeadKind[] = ["none", "beanie", "bow", "party", "crown", "flowers"];

/* ------------------------------------------------------------------ factories */

export function newDoll(): DollDoc {
  return {
    v: 1,
    animal: "bear",
    stuffing: "round",
    color: "#D9A877",
    accent: "#FFF8EE",
    face: { eyes: "button", mouth: "smile", cheeks: "#FF9FB8", eyeColor: "#2B2233" },
    top: { kind: "none", color: "#9CCBF0", color2: "#FF8FAB", stripes: false },
    neck: { kind: "none", color: "#F06B6B" },
    head: { kind: "none", color: "#FF8FAB" },
    glasses: { kind: "none", color: "#2B2233" },
    hold: { kind: "none", color: "#F06B6B" },
    back: { kind: "none", color: "#FFE08A" },
    background: "#FFF1E6",
    card: { to: "", text: "", from: "" },
    media: { photos: [], voice: null, music: null },
    floating: "",
  };
}

const HEX = /^#[0-9a-f]{6}$/i;
const col = (v: unknown, d: string) => (typeof v === "string" && HEX.test(v) ? v : d);
const pick = <T extends string>(list: readonly { id: T }[] | readonly T[], v: unknown, d: T): T => {
  const ids = (list as readonly (T | { id: T })[]).map((x) => (typeof x === "string" ? x : x.id));
  return ids.includes(v as T) ? (v as T) : d;
};
const str = (v: unknown, max: number, d = "") => (typeof v === "string" ? v.slice(0, max) : d);
const url = (v: unknown) => (typeof v === "string" && /^https?:\/\//.test(v) ? v : null);

/**
 * Fill in missing keys and whitelist every id and colour: the payload (and friends' minis) can be
 * written by anyone with the right link, so nothing unchecked reaches the geometry or THREE.Color.
 */
export function normalizeDoll(p: Partial<DollDoc> | null | undefined): DollDoc {
  const b = newDoll();
  if (!p || typeof p !== "object") return b;
  type Obj = Record<string, unknown>;
  const o = p as unknown as Obj;
  const sub = (k: string): Obj => (o[k] && typeof o[k] === "object" ? (o[k] as Obj) : {});
  const f = sub("face"), t = sub("top"), n = sub("neck"), h = sub("head"), g = sub("glasses"), hd = sub("hold"), bk = sub("back");
  const card = sub("card"), media = sub("media");
  return {
    v: 1,
    animal: pick(ANIMALS, o.animal, b.animal),
    stuffing: pick(STUFFINGS, o.stuffing, b.stuffing),
    color: col(o.color, b.color),
    accent: col(o.accent, b.accent),
    face: {
      eyes: pick(EYES, f.eyes, b.face.eyes),
      mouth: pick(MOUTHS, f.mouth, b.face.mouth),
      cheeks: f.cheeks === null ? null : col(f.cheeks, b.face.cheeks!),
      eyeColor: col(f.eyeColor, b.face.eyeColor),
    },
    top: { kind: pick(TOPS, t.kind, "none"), color: col(t.color, b.top.color), color2: col(t.color2, b.top.color2), stripes: !!t.stripes },
    neck: { kind: pick(NECKS, n.kind, "none"), color: col(n.color, b.neck.color) },
    head: { kind: pick(HEADS, h.kind, "none"), color: col(h.color, b.head.color) },
    glasses: { kind: pick(GLASSES, g.kind, "none"), color: col(g.color, b.glasses.color) },
    hold: { kind: pick(HOLDS, hd.kind, "none"), color: col(hd.color, b.hold.color) },
    back: { kind: pick(BACKS, bk.kind, "none"), color: col(bk.color, b.back.color) },
    background: col(o.background, b.background),
    card: { to: str(card.to, 60), text: str(card.text, 500), from: str(card.from, 60) },
    media: {
      photos: Array.isArray(media.photos) ? (media.photos as unknown[]).map(url).filter((x): x is string => !!x).slice(0, 4) : [],
      voice: url(media.voice),
      music: typeof media.music === "string" ? media.music.slice(0, 200) : null,
    },
    floating: str(o.floating, 28),
  };
}

/** Switching animal brings its own default colours (the rest of the outfit stays). */
export function withAnimal(d: DollDoc, animal: AnimalId): DollDoc {
  const a = ANIMAL_BY_ID[animal];
  return { ...d, animal, color: a.color, accent: a.accent };
}

/** Starter designs (original). */
export const TEMPLATES: { id: string; th: string; make: () => DollDoc }[] = [
  {
    id: "birthday-bear",
    th: "หมีวันเกิด",
    make: () => ({
      ...newDoll(),
      head: { kind: "party", color: "#9CCBF0" },
      neck: { kind: "bowtie", color: "#F06B6B" },
      hold: { kind: "gift", color: "#C3A6FF" },
    }),
  },
  {
    id: "sweet-bunny",
    th: "กระต่ายสายหวาน",
    make: () => ({
      ...withAnimal(newDoll(), "bunny"),
      face: { eyes: "sparkle", mouth: "w", cheeks: "#FF9FB8", eyeColor: "#2B2233" },
      top: { kind: "dress", color: "#FFC8D6", color2: "#FFFFFF", stripes: false },
      head: { kind: "flowers", color: "#FFF8EE" },
      hold: { kind: "flower", color: "#FF8FAB" },
    }),
  },
  {
    id: "nerd-cat",
    th: "แมวส้มใส่แว่น",
    make: () => ({
      ...withAnimal(newDoll(), "cat"),
      face: { eyes: "bead", mouth: "w", cheeks: "#FFB38A", eyeColor: "#2B2233" },
      top: { kind: "sweater", color: "#7FC8A9", color2: "#FFF8EE", stripes: true },
      glasses: { kind: "round", color: "#2B2233" },
      hold: { kind: "fish", color: "#9CCBF0" },
    }),
  },
  {
    id: "hero-frog",
    th: "กบฮีโร่",
    make: () => ({
      ...withAnimal(newDoll(), "frog"),
      face: { eyes: "happy", mouth: "open", cheeks: "#FF9FB8", eyeColor: "#2B2233" },
      back: { kind: "cape", color: "#F06B6B" },
      head: { kind: "crown", color: "#FFD166" },
      hold: { kind: "wand", color: "#FFE08A" },
    }),
  },
  {
    id: "cozy-penguin",
    th: "เพนกวินหน้าหนาว",
    make: () => ({
      ...withAnimal(newDoll(), "penguin"),
      face: { eyes: "sparkle", mouth: "none", cheeks: "#FF9FB8", eyeColor: "#2B2233" },
      head: { kind: "beanie", color: "#F06B6B" },
      neck: { kind: "scarf", color: "#FFE08A" },
      hold: { kind: "boba", color: "#D9A877" },
    }),
  },
  {
    id: "picnic-sheep",
    th: "แกะไปปิกนิก",
    make: () => ({
      ...withAnimal(newDoll(), "sheep"),
      face: { eyes: "sleepy", mouth: "smile", cheeks: "#FF9FB8", eyeColor: "#2B2233" },
      top: { kind: "overalls", color: "#9CCBF0", color2: "#FFE08A", stripes: false },
      head: { kind: "sunhat", color: "#F6D7B0" },
      back: { kind: "backpack", color: "#FFE08A" },
      hold: { kind: "carrot", color: "#FFA552" },
    }),
  },
];

export function randomDoll(): DollDoc {
  const r = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
  const some = <T extends string>(items: ItemDef<T>[], p: number) => (Math.random() < p ? r(items.slice(1)) : items[0]);
  const d = withAnimal(newDoll(), r(ANIMALS).id);
  const top = some(TOPS, 0.6), neck = some(NECKS, 0.45), head = some(HEADS, 0.6), gl = some(GLASSES, 0.2), hold = some(HOLDS, 0.7), back = some(BACKS, 0.3);
  d.stuffing = r(STUFFINGS).id;
  d.face = { eyes: r(EYES).id, mouth: r(MOUTHS.slice(1)).id, cheeks: Math.random() < 0.8 ? r(CHEEK_COLORS) : null, eyeColor: "#2B2233" };
  d.top = { kind: top.id, color: r(YARN), color2: r(YARN), stripes: Math.random() < 0.4 };
  d.neck = { kind: neck.id, color: r(YARN) };
  d.head = { kind: head.id, color: head.noColor ? head.color : r(YARN) };
  d.glasses = { kind: gl.id, color: gl.color };
  d.hold = { kind: hold.id, color: hold.noColor ? hold.color : r(YARN) };
  d.back = { kind: back.id, color: r(YARN) };
  d.background = r(DOLL_BGS);
  return d;
}

/* ------------------------------------------------------------------ friends' minis */

/** What a friend adds (stored in contributions.flower, well under the 2 KB cap). */
export interface DollFriend {
  kind: "doll";
  animal: AnimalId;
  color: string;
  accent: string;
  hat: HeadKind;
}

export function normalizeFriend(f: unknown): DollFriend | null {
  if (!f || typeof f !== "object" || (f as { kind?: unknown }).kind !== "doll") return null;
  const o = f as Record<string, unknown>;
  const animal = pick(ANIMALS, o.animal, "bear");
  const a = ANIMAL_BY_ID[animal];
  return { kind: "doll", animal, color: col(o.color, a.color), accent: col(o.accent, a.accent), hat: pick(MINI_HATS, o.hat, "none") };
}

/** A full doc for rendering a friend's mini with the same builder. */
export function miniDoc(f: DollFriend): DollDoc {
  const d = newDoll();
  return {
    ...d,
    animal: f.animal,
    color: f.color,
    accent: f.accent,
    face: { ...d.face, eyes: "bead", mouth: "smile" },
    head: { kind: f.hat, color: HEADS.find((h) => h.id === f.hat)?.color ?? "#FF8FAB" },
  };
}
