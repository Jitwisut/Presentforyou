// The crochet doll document: one JSON payload drives the builder, the recipient's 3D doll and exports.
// A doll is assembled from parts (animal + yarn colours + face + clothes + accessories), so every
// combination stays cute; nothing is free-drawn.

import { isDollPlan } from "./dollPlans";
import { ownMedia, ownPhotos } from "./ownMedia";
import { isScene, type SceneKey } from "./skies";

export type AnimalId = "bear" | "bunny" | "cat" | "puppy" | "frog" | "chick" | "piggy" | "penguin" | "dino" | "sheep"
  | "panda" | "hamster" | "cow" | "duck" | "seal" | "fox" | "otter" | "lion" | "elephant" | "giraffe" | "deer" | "koala" | "hedgehog" | "squirrel" | "sloth" | "turtle" | "octopus" | "whale" | "unicorn" | "capybara";
export type Stuffing = "slim" | "round" | "chubby";
export type EyeKind = "button" | "sparkle" | "bead" | "oval" | "happy" | "sleepy" | "wink" | "heart"
  | "lash" | "iris" | "star" | "squint" | "teary" | "smug";
export type MouthKind = "none" | "smile" | "w" | "open" | "tongue"
  | "grin" | "kiss" | "pout" | "oh" | "fang";
export type TopKind = "none" | "tee" | "sweater" | "dress" | "overalls"
  | "hoodie" | "shirt" | "sailor" | "vest" | "jersey" | "tutu" | "gown" | "tux" | "yukata" | "thai" | "raincoat" | "apron"
  | "santa";
export type NeckKind = "none" | "scarf" | "bowtie" | "bib" | "bell" | "pearls"
  | "tie" | "lei" | "locket" | "medal" | "bandana" | "headphones" | "camera" | "ruff";
export type HeadKind = "none" | "beanie" | "beret" | "crown" | "flowers" | "bow" | "party" | "sunhat" | "bucket"
  | "cap" | "catears" | "bunnyears" | "halo" | "horns" | "antlers" | "tiara" | "veil" | "chef" | "grad" | "santa" | "witch"
  | "cowboy" | "nightcap" | "headset" | "clips" | "sprout" | "mushroom" | "berry" | "propeller";
export type GlassesKind = "none" | "round" | "heart" | "star"
  | "sun" | "cateye" | "square" | "flower" | "monocle" | "goggles";
export type HoldKind = "none" | "heart" | "flower" | "balloon" | "letter" | "boba" | "wand" | "carrot" | "fish" | "gift"
  | "bouquet" | "sunflower" | "cupcake" | "cake" | "icecream" | "lolly" | "coffee" | "melon" | "teddy" | "book" | "guitar" | "trophy"
  | "ring" | "star" | "moon" | "umbrella" | "lantern" | "gamepad";
export type BackKind = "none" | "backpack" | "angel" | "butterfly" | "cape"
  | "bigbow" | "fairy" | "bat" | "rocket" | "balloons" | "basket";

export type PatternKind = "dots" | "hearts" | "stars" | "flowers" | "diamonds";
export type ShoeKind = "sneakers" | "boots" | "socks" | "slippers" | "maryjane";
export type BaseKind = "rug" | "heart" | "cushion" | "cloud" | "grass" | "snow" | "stump" | "gifts";
export type MarkKind = "freckles" | "hearts" | "stars" | "plaster" | "daisy" | "gems";

export const POSES = [
  { id: "sit", th: "นั่ง" }, { id: "stand", th: "ยืน" },
  { id: "nap", th: "นอน" }, { id: "hug", th: "กอดหัวใจ" },
  { id: "wave", th: "โบกมือ" }, { id: "cheer", th: "ชูมือดีใจ" },
] as const;

export interface DollDoc {
  name: string;
  pose: typeof POSES[number]["id"];
  partner: AnimalId | null;
  partnerName: string;
  v: 1;
  animal: AnimalId;
  stuffing: Stuffing;
  /** main yarn */
  color: string;
  /** muzzle, belly, inner ears, paws */
  accent: string;
  face: { eyes: EyeKind; mouth: MouthKind; cheeks: string | null; eyeColor: string };
  top: { kind: TopKind; color: string; color2: string; stripes: boolean; pattern?: PatternKind };
  neck: { kind: NeckKind; color: string };
  head: { kind: HeadKind; color: string };
  glasses: { kind: GlassesKind; color: string };
  hold: { kind: HoldKind; color: string };
  back: { kind: BackKind; color: string };
  /** The fields below came later: gifts without them look as they always did. */
  shoes?: { kind: ShoeKind; color: string };
  /** what the doll sits on */
  base?: { kind: BaseKind; color: string };
  mark?: MarkKind;
  scene?: SceneKey;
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
  "#E5484D", "#B23A55", "#E9A23B", "#FFF1B8", "#5B9B6B", "#2F6B5B", "#BFE8E4", "#4FB3BF", "#2F4A7A", "#E3D4FF", "#D66BA0", "#26222E",
];
export const EYE_COLORS = ["#2B2233", "#5A3A2E", "#2F4A7A", "#3E6B48", "#7A4FA3", "#B0503A", "#2E7F8C", "#C98A2B"];
export const CHEEK_COLORS = ["#FF9FB8", "#FFB38A", "#E7A6FF", "#FF7F7F", "#FFC36B", "#F26D9B"];
export const DOLL_BGS = ["#FFF1E6", "#FDE8EF", "#EAF4FF", "#EEF8E8", "#F3EDFF", "#FFF8D9", "#FFFFFF", "#F2E6DA", "#FFD9C7", "#F9C6D3", "#CFE6D8", "#CBDCF5", "#D9CDF2", "#E8E2D8", "#F6DFA6", "#3B3A5A"];

export interface AnimalDef { feature?: string; id: AnimalId; th: string; color: string; accent: string }
export const ANIMALS: AnimalDef[] = [
  { id: "bear", th: "หมี", color: "#D9A877", accent: "#FFF8EE" },
  { id: "bunny", th: "กระต่าย", color: "#FFF8EE", accent: "#FFC8D6" },
  { id: "cat", th: "แมว", color: "#FFA552", accent: "#FFF8EE" },
  { id: "puppy", th: "หมา", color: "#F6D7B0", accent: "#A87452" },
  { id: "frog", th: "กบ", color: "#9CCF7A", accent: "#FFF8EE" },
  { id: "chick", th: "ลูกเจี๊ยบ", color: "#FFE08A", accent: "#FFA552" },
  { id: "piggy", th: "หมู", color: "#FFC8D6", accent: "#FF8FAB" },
  { id: "penguin", th: "เพนกวิน", color: "#4A4458", accent: "#FFFFFF" },
  { id: "dino", th: "ไดโน", color: "#7FC8A9", accent: "#FFE08A" },
  { id: "sheep", th: "แกะ", color: "#FFFFFF", accent: "#6B4A3A" },
  { id: "panda", th: "แพนด้า", color: "#FFF8EE", accent: "#413747" },
  { id: "hamster", th: "แฮมสเตอร์", color: "#F4B879", accent: "#FFF8EE" },
  { id: "cow", th: "วัว", color: "#FFF8EE", accent: "#624454" },
  { id: "duck", th: "เป็ด", color: "#FFF4C7", accent: "#FFA552" },
  { id: "seal", th: "แมวน้ำ", color: "#E0E6F1", accent: "#FFF8EE" },
  { id: "fox", th: "จิ้งจอก", color: "#EF8654", accent: "#FFF3D9", feature: "หางฟูปลายครีม" },
  { id: "otter", th: "นาก", color: "#B17B59", accent: "#FFE3BF", feature: "เปลือกหอยมุก" },
  { id: "lion", th: "สิงโต", color: "#FFD383", accent: "#C36A3B", feature: "แผงคอทานตะวัน" },
  { id: "elephant", th: "ช้าง", color: "#A2B6E1", accent: "#FFCBD8", feature: "งวงโค้งกับงาจิ๋ว" },
  { id: "giraffe", th: "ยีราฟ", color: "#FFD580", accent: "#B86E48", feature: "คอยาวลายคาราเมล" },
  { id: "deer", th: "กวาง", color: "#D9946B", accent: "#FFE3C8", feature: "เขาแตกกิ่งติดดอกไม้" },
  { id: "koala", th: "โคอาลา", color: "#ABB6C8", accent: "#FFF8EE", feature: "หูปุยกับใบยูคา" },
  { id: "hedgehog", th: "เม่น", color: "#C18A69", accent: "#FFE3C8", feature: "หนามนุ่มปลายมน" },
  { id: "squirrel", th: "กระรอก", color: "#D88153", accent: "#FFE4BD", feature: "หางม้วนกับลูกโอ๊ก" },
  { id: "sloth", th: "สลอธ", color: "#B68B70", accent: "#FFE7C8", feature: "แขนยาวกับใบไม้" },
  { id: "turtle", th: "เต่า", color: "#86C7A2", accent: "#FFE3A2", feature: "กระดองลายดอกไม้" },
  { id: "octopus", th: "หมึก", color: "#EDA3C2", accent: "#FFE2DE", feature: "หนวดแปดเส้นกับไข่มุก" },
  { id: "whale", th: "วาฬ", color: "#80BDE2", accent: "#E3FAFF", feature: "ครีบหางกับน้ำพุ" },
  { id: "unicorn", th: "ยูนิคอร์น", color: "#FFF5F1", accent: "#D9AEF6", feature: "เขาทองกับแผงคอรุ้ง" },
  { id: "capybara", th: "คาปิบารา", color: "#C68A57", accent: "#865438", feature: "ส้มแมนดารินบนหัว" },
];
export const FREE_ANIMALS = ANIMALS.filter(a => !a.feature);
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
  { id: "lash", th: "ขนตางอน" },
  { id: "iris", th: "ตาสี" },
  { id: "star", th: "ตาดาว" },
  { id: "squint", th: "หลับตาปี๋" },
  { id: "teary", th: "น้ำตาคลอ" },
  { id: "smug", th: "ตากวน" },
];
export const MOUTHS: { id: MouthKind; th: string }[] = [
  { id: "none", th: "ไม่มี" },
  { id: "smile", th: "ยิ้ม" },
  { id: "w", th: "ปาก ω" },
  { id: "open", th: "อ้าปาก" },
  { id: "tongue", th: "แลบลิ้น" },
  { id: "grin", th: "ยิ้มโชว์ฟัน" },
  { id: "kiss", th: "จุ๊บ" },
  { id: "pout", th: "ปากคว่ำ" },
  { id: "oh", th: "ตกใจ" },
  { id: "fang", th: "เขี้ยวน้อย" },
];

export type ItemGroups<K extends string> = Record<string, { th: string; ids: readonly K[] }>;
export interface ItemDef<K extends string> { id: K; th: string; color: string; color2?: string; noColor?: boolean;
  /** hats: how much of the crown is hidden. "all" also lifts short ears so they poke out; "top" only hides curls. */
  cover?: "top" | "all" }

export const TOPS: ItemDef<TopKind>[] = [
  { id: "none", th: "ไม่ใส่", color: "#FFFFFF" },
  { id: "tee", th: "เสื้อยืด", color: "#9CCBF0", color2: "#FF8FAB" },
  { id: "sweater", th: "สเวตเตอร์", color: "#FFC8D6", color2: "#FFF8EE" },
  { id: "dress", th: "ชุดกระโปรง", color: "#C3A6FF", color2: "#FFFFFF" },
  { id: "overalls", th: "เอี๊ยม", color: "#6E8FD8", color2: "#FFE08A" },
  { id: "hoodie", th: "ฮู้ด", color: "#FFB38A", color2: "#FFFFFF" },
  { id: "shirt", th: "เชิ้ต", color: "#FFFFFF", color2: "#6E8FD8" },
  { id: "sailor", th: "กะลาสี", color: "#FFFFFF", color2: "#6E8FD8" },
  { id: "vest", th: "เสื้อกั๊ก", color: "#7FC8A9", color2: "#FFF8EE" },
  { id: "jersey", th: "เสื้อบอล", color: "#E5484D", color2: "#FFFFFF" },
  { id: "tutu", th: "ทูทู่", color: "#FFC8D6", color2: "#FFFFFF" },
  { id: "gown", th: "ชุดเจ้าสาว", color: "#FFFFFF", color2: "#FFC8D6" },
  { id: "tux", th: "สูท", color: "#4A4458", color2: "#FFFFFF" },
  { id: "yukata", th: "ยูกาตะ", color: "#9CCBF0", color2: "#E5484D" },
  { id: "thai", th: "ชุดไทย", color: "#D66BA0", color2: "#E9A23B" },
  { id: "raincoat", th: "เสื้อกันฝน", color: "#FFE08A", color2: "#FFFFFF" },
  { id: "apron", th: "ชุดเชฟ", color: "#FFC8D6", color2: "#FFFFFF" },
  { id: "santa", th: "ชุดซานต้า", color: "#E5484D", color2: "#FFFFFF" },
];
export const NECKS: ItemDef<NeckKind>[] = [
  { id: "none", th: "ไม่มี", color: "#FFFFFF" },
  { id: "scarf", th: "ผ้าพันคอ", color: "#F06B6B" },
  { id: "bowtie", th: "หูกระต่าย", color: "#F06B6B" },
  { id: "bib", th: "ผ้ากันเปื้อน", color: "#FFC8D6" },
  { id: "bell", th: "ปลอกคอกระดิ่ง", color: "#F06B6B" },
  { id: "pearls", th: "สร้อยมุก", color: "#FFFFFF" },
  { id: "tie", th: "เนกไท", color: "#2F4A7A" },
  { id: "lei", th: "มาลัยดอกไม้", color: "#FF8FAB" },
  { id: "locket", th: "ล็อกเกต", color: "#FFD166" },
  { id: "medal", th: "เหรียญ", color: "#E5484D" },
  { id: "bandana", th: "ผ้าผูกคอ", color: "#E5484D" },
  { id: "headphones", th: "หูฟังคล้องคอ", color: "#C3A6FF" },
  { id: "camera", th: "กล้อง", color: "#A87452" },
  { id: "ruff", th: "คอระบาย", color: "#FFFFFF" },
];
export const HEADS: ItemDef<HeadKind>[] = [
  { id: "none", th: "ไม่มี", color: "#FFFFFF" },
  { id: "beanie", th: "หมวกไหม\u2060พรม", color: "#FF8FAB", cover: "all" },
  { id: "beret", th: "เบเร่ต์", color: "#F06B6B", cover: "top" },
  { id: "crown", th: "มงกุฎ", color: "#FFD166", noColor: true },
  { id: "flowers", th: "มงกุฎดอกไม้", color: "#FFC8D6" },
  { id: "bow", th: "โบว์", color: "#FF8FAB" },
  { id: "party", th: "หมวกปาร์ตี้", color: "#9CCBF0" },
  { id: "sunhat", th: "หมวกสาน", color: "#F6D7B0", cover: "all" },
  { id: "bucket", th: "บักเก็ต", color: "#FFE08A", cover: "all" },
  { id: "cap", th: "หมวกแก๊ป", color: "#6E8FD8" },
  { id: "catears", th: "คาดผมหูแมว", color: "#FF8FAB" },
  { id: "bunnyears", th: "คาดผมกระต่าย", color: "#FFFFFF" },
  { id: "halo", th: "วงแหวน", color: "#FFD166", noColor: true },
  { id: "horns", th: "เขาเดวิล", color: "#E5484D" },
  { id: "antlers", th: "เขากวาง", color: "#A87452" },
  { id: "tiara", th: "เทียร่า", color: "#FF8FAB" },
  { id: "veil", th: "เวลเจ้าสาว", color: "#FFFFFF" },
  { id: "chef", th: "เชฟ", color: "#FFFFFF" },
  { id: "grad", th: "รับปริญญา", color: "#4A4458" },
  { id: "santa", th: "ซานต้า", color: "#E5484D", cover: "all" },
  { id: "witch", th: "แม่มด", color: "#8E7CC3" },
  { id: "cowboy", th: "คาวบอย", color: "#A87452" },
  { id: "nightcap", th: "หมวกนอน", color: "#9CCBF0", cover: "all" },
  { id: "headset", th: "หูฟัง", color: "#C3A6FF" },
  { id: "clips", th: "กิ๊บติดผม", color: "#FF8FAB" },
  { id: "sprout", th: "ต้นอ่อน", color: "#9CCF7A" },
  { id: "mushroom", th: "เห็ด", color: "#E5484D" },
  { id: "berry", th: "สตรอว์เบอร์รี", color: "#E5484D", cover: "all" },
  { id: "propeller", th: "ใบพัด", color: "#FFE08A" },
];
export const GLASSES: ItemDef<GlassesKind>[] = [
  { id: "none", th: "ไม่ใส่", color: "#2B2233" },
  { id: "round", th: "แว่นกลม", color: "#2B2233" },
  { id: "heart", th: "แว่นหัวใจ", color: "#FF5C8A" },
  { id: "star", th: "แว่นดาว", color: "#FFD166" },
  { id: "sun", th: "แว่นดำ", color: "#2B2233" },
  { id: "cateye", th: "แคตอาย", color: "#E5484D" },
  { id: "square", th: "แว่นเหลี่ยม", color: "#2B2233" },
  { id: "flower", th: "แว่นดอกไม้", color: "#FF8FAB" },
  { id: "monocle", th: "แว่นข้างเดียว", color: "#FFD166" },
  { id: "goggles", th: "แว่นนักบิน", color: "#A87452" },
];
export const HOLDS: ItemDef<HoldKind>[] = [
  { id: "none", th: "ไม่ถือ", color: "#FFFFFF" },
  { id: "heart", th: "หัวใจ", color: "#F06B6B" },
  { id: "flower", th: "ดอกไม้", color: "#FF8FAB" },
  { id: "balloon", th: "ลูกโป่ง", color: "#FF8FAB" },
  { id: "letter", th: "จดหมาย", color: "#FFFFFF" },
  { id: "boba", th: "ชานมไข่มุก", color: "#D9A877" },
  { id: "wand", th: "ไม้กายสิทธิ์", color: "#FFE08A" },
  { id: "carrot", th: "แครอท", color: "#FFA552", noColor: true },
  { id: "fish", th: "ปลา", color: "#9CCBF0" },
  { id: "gift", th: "กล่องของ\u2060ขวัญ", color: "#C3A6FF" },
  { id: "bouquet", th: "ช่อดอกไม้", color: "#FF8FAB" },
  { id: "sunflower", th: "ทานตะวัน", color: "#FFD166" },
  { id: "cupcake", th: "คัปเค้ก", color: "#FFC8D6" },
  { id: "cake", th: "เค้กชิ้น", color: "#FFF8EE" },
  { id: "icecream", th: "ไอศกรีม", color: "#FFC8D6" },
  { id: "lolly", th: "อมยิ้ม", color: "#FF8FAB" },
  { id: "coffee", th: "แก้วกาแฟ", color: "#FFFFFF" },
  { id: "melon", th: "แตงโม", color: "#F06B6B", noColor: true },
  { id: "teddy", th: "น้องหมีจิ๋ว", color: "#D9A877" },
  { id: "book", th: "หนังสือ", color: "#6E8FD8" },
  { id: "guitar", th: "กีตาร์", color: "#D9A877" },
  { id: "trophy", th: "ถ้วยรางวัล", color: "#FFD166", noColor: true },
  { id: "ring", th: "แหวนเพชร", color: "#B23A55" },
  { id: "star", th: "ดาว", color: "#FFE08A" },
  { id: "moon", th: "พระจันทร์", color: "#FFE08A" },
  { id: "umbrella", th: "ร่ม", color: "#9CCBF0" },
  { id: "lantern", th: "โคมไฟ", color: "#E9A23B" },
  { id: "gamepad", th: "จอยเกม", color: "#C3A6FF" },
];
export const BACKS: ItemDef<BackKind>[] = [
  { id: "none", th: "ไม่มี", color: "#FFFFFF" },
  { id: "backpack", th: "เป้", color: "#FFE08A" },
  { id: "angel", th: "ปีกนางฟ้า", color: "#FFFFFF" },
  { id: "butterfly", th: "ปีกผีเสื้อ", color: "#C3A6FF" },
  { id: "cape", th: "ผ้าคลุม", color: "#F06B6B" },
  { id: "bigbow", th: "โบว์ยักษ์", color: "#FF8FAB" },
  { id: "fairy", th: "ปีกแฟรี", color: "#BFE8E4" },
  { id: "bat", th: "ปีกค้างคาว", color: "#4A4458" },
  { id: "rocket", th: "จรวด", color: "#E5484D" },
  { id: "balloons", th: "ลูกโป่งพวง", color: "#FF8FAB" },
  { id: "basket", th: "ตะกร้าดอกไม้", color: "#D9A877" },
];

export const PATTERNS: { id: PatternKind; th: string }[] = [
  { id: "dots", th: "ลายจุด" }, { id: "hearts", th: "หัวใจ" }, { id: "stars", th: "ดาว" }, { id: "flowers", th: "ดอกไม้" }, { id: "diamonds", th: "ข้าวหลามตัด" },
];
export const SHOES: ItemDef<ShoeKind | "none">[] = [
  { id: "none", th: "ไม่ใส่", color: "#FFFFFF" },
  { id: "sneakers", th: "ผ้าใบ", color: "#E5484D" },
  { id: "boots", th: "บูต", color: "#E9A23B" },
  { id: "socks", th: "ถุงเท้า", color: "#FF8FAB" },
  { id: "slippers", th: "สลิปเปอร์", color: "#FFC8D6" },
  { id: "maryjane", th: "รองเท้าคาด", color: "#B23A55" },
];
export const BASES: ItemDef<BaseKind | "none">[] = [
  { id: "none", th: "ไม่มี", color: "#FFFFFF" },
  { id: "rug", th: "พรมถัก", color: "#FF8FAB" },
  { id: "heart", th: "พรมหัวใจ", color: "#F06B6B" },
  { id: "cushion", th: "เบาะนุ่ม", color: "#C3A6FF" },
  { id: "cloud", th: "ก้อนเมฆ", color: "#EEF5FC" },
  { id: "grass", th: "สนามหญ้า", color: "#9CCF7A" },
  { id: "snow", th: "กองหิมะ", color: "#E9F2FB" },
  { id: "stump", th: "ตอไม้", color: "#A87452" },
  { id: "gifts", th: "กองของขวัญ", color: "#FF8FAB" },
];
export const MARKS: { id: MarkKind | "none"; th: string }[] = [
  { id: "none", th: "ไม่มี" }, { id: "freckles", th: "กระ" }, { id: "hearts", th: "หัวใจ" }, { id: "stars", th: "ดาว" },
  { id: "plaster", th: "พลาสเตอร์" }, { id: "daisy", th: "ดอกไม้" }, { id: "gems", th: "คริสตัล" },
];
/** Tops whose cloth can take a pattern. */
/** Tabs inside the big lists. Every item but "none" is in exactly one (checked by scripts/doll-catalog-test.mjs). */
export const TOP_GROUPS: ItemGroups<TopKind> = {
  daily: { th: "ใส่ทุกวัน", ids: ["tee", "sweater", "overalls", "hoodie", "shirt", "vest", "jersey", "raincoat"] },
  special: { th: "ชุดพิเศษ", ids: ["dress", "sailor", "tutu", "gown", "tux", "yukata", "thai", "apron", "santa"] },
};
export const HEAD_GROUPS: ItemGroups<HeadKind> = {
  hat: { th: "หมวก", ids: ["beanie", "beret", "sunhat", "bucket", "party", "cap", "chef", "grad", "santa", "witch", "cowboy", "nightcap", "mushroom", "berry", "propeller"] },
  hair: { th: "ที่คาดและมงกุฎ", ids: ["crown", "flowers", "bow", "catears", "bunnyears", "halo", "horns", "antlers", "tiara", "veil", "headset", "clips", "sprout"] },
};
export const HOLD_GROUPS: ItemGroups<HoldKind> = {
  love: { th: "แทนใจ", ids: ["heart", "flower", "balloon", "letter", "gift", "bouquet", "sunflower", "teddy", "ring"] },
  food: { th: "ของกิน", ids: ["boba", "carrot", "fish", "cupcake", "cake", "icecream", "lolly", "coffee", "melon"] },
  play: { th: "ของเล่น", ids: ["wand", "book", "guitar", "trophy", "star", "moon", "umbrella", "lantern", "gamepad"] },
};

export const PATTERNED: readonly TopKind[] = ["tee", "sweater", "dress", "overalls", "hoodie", "vest", "tutu", "gown", "yukata", "raincoat"];

/** What a friend's mini doll may wear on its head (a small, cheap subset). */
export const MINI_HATS: HeadKind[] = ["none", "beanie", "bow", "party", "crown", "flowers", "cap", "catears", "halo", "horns", "santa", "sprout", "mushroom", "berry"];

/* ------------------------------------------------------------------ factories */

export function newDoll(): DollDoc {
  return {
    v: 1,
    name: "", pose: "sit", partner: null, partnerName: "",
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
  const card = sub("card"), media = sub("media"), sh = sub("shoes"), bs = sub("base");
  const pattern = PATTERNS.find((x) => x.id === t.pattern)?.id, shoe = SHOES.find((x) => x.id === sh.kind), base = BASES.find((x) => x.id === bs.kind), mark = MARKS.find((x) => x.id === o.mark)?.id;
  return {
    v: 1,
    name: str(o.name, 20), partnerName: str(o.partnerName, 20),
    pose: pick<DollDoc["pose"]>(POSES, o.pose, "sit"),
    partner: ANIMALS.find(a => a.id === o.partner)?.id ?? null,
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
    top: { kind: pick(TOPS, t.kind, "none"), color: col(t.color, b.top.color), color2: col(t.color2, b.top.color2), stripes: !!t.stripes, ...(pattern && { pattern }) },
    neck: { kind: pick(NECKS, n.kind, "none"), color: col(n.color, b.neck.color) },
    head: { kind: pick(HEADS, h.kind, "none"), color: col(h.color, b.head.color) },
    glasses: { kind: pick(GLASSES, g.kind, "none"), color: col(g.color, b.glasses.color) },
    hold: { kind: pick(HOLDS, hd.kind, "none"), color: col(hd.color, b.hold.color) },
    back: { kind: pick(BACKS, bk.kind, "none"), color: col(bk.color, b.back.color) },
    ...(shoe && shoe.id !== "none" && { shoes: { kind: shoe.id, color: col(sh.color, shoe.color) } }),
    ...(base && base.id !== "none" && { base: { kind: base.id, color: col(bs.color, base.color) } }),
    ...(mark && mark !== "none" && { mark }),
    ...(isScene(o.scene) && { scene: o.scene }),
    background: col(o.background, b.background),
    card: { to: str(card.to, 60), text: str(card.text, 500), from: str(card.from, 60) },
    media: {
      photos: ownPhotos(media.photos, 4),
      voice: ownMedia(media.voice),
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

/** The doll this package may send (the database refuses anything else): without one, a free animal and no partner. */
export function allowedDoll(payload: Partial<DollDoc> | null | undefined, plan: unknown): DollDoc {
  const doc = normalizeDoll(payload);
  if (plan !== "duo") doc.partner = null;
  return !isDollPlan(plan) && ANIMAL_BY_ID[doc.animal].feature ? withAnimal(doc, "bear") : doc;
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
  {
    id: "bride-bunny",
    th: "กระต่ายเจ้าสาว",
    make: () => ({
      ...withAnimal(newDoll(), "bunny"),
      scene: "petals",
      pose: "stand",
      face: { eyes: "lash", mouth: "smile", cheeks: "#FF9FB8", eyeColor: "#2B2233" },
      top: { kind: "gown", color: "#FFFFFF", color2: "#FFC8D6", stripes: false },
      head: { kind: "veil", color: "#FFFFFF" },
      hold: { kind: "bouquet", color: "#FF8FAB" },
      base: { kind: "grass", color: "#A9D18E" },
    }),
  },
  {
    id: "santa-bear",
    th: "หมีซานต้า",
    make: () => ({
      ...newDoll(),
      scene: "snow",
      pose: "wave",
      face: { eyes: "happy", mouth: "grin", cheeks: "#FF9FB8", eyeColor: "#2B2233" },
      top: { kind: "santa", color: "#D94B4B", color2: "#FFFFFF", stripes: false },
      head: { kind: "santa", color: "#D94B4B" },
      shoes: { kind: "boots", color: "#4A4458" },
      base: { kind: "gifts", color: "#D94B4B" },
    }),
  },
  {
    id: "thai-cat",
    th: "แมวชุดไทย",
    make: () => ({
      ...withAnimal(newDoll(), "cat"),
      scene: "sunset",
      pose: "stand",
      face: { eyes: "lash", mouth: "smile", cheeks: "#FF9FB8", eyeColor: "#2B2233" },
      top: { kind: "thai", color: "#EF6B89", color2: "#E9B44C", stripes: false },
      head: { kind: "tiara", color: "#FF5C8A" },
      neck: { kind: "lei", color: "#FFC8D6" },
    }),
  },
  {
    id: "rain-frog",
    th: "กบหน้าฝน",
    make: () => ({
      ...withAnimal(newDoll(), "frog"),
      scene: "bubbles",
      pose: "stand",
      face: { eyes: "sparkle", mouth: "open", cheeks: "#FF9FB8", eyeColor: "#2B2233" },
      top: { kind: "raincoat", color: "#FFD95E", color2: "#FFF8EE", stripes: false },
      hold: { kind: "umbrella", color: "#9CCBF0" },
      shoes: { kind: "boots", color: "#F06B6B" },
    }),
  },
  {
    id: "star-puppy",
    th: "หมานักดนตรี",
    make: () => ({
      ...withAnimal(newDoll(), "puppy"),
      scene: "morning",
      face: { eyes: "wink", mouth: "grin", cheeks: "#FFB38A", eyeColor: "#2B2233" },
      top: { kind: "hoodie", color: "#7FC8A9", color2: "#FFF8EE", stripes: false },
      head: { kind: "headset", color: "#C3A6FF" },
      hold: { kind: "guitar", color: "#E3AE6B" },
      shoes: { kind: "sneakers", color: "#F06B6B" },
      base: { kind: "rug", color: "#C3A6FF" },
    }),
  },
  {
    id: "grad-penguin",
    th: "เพนกวินรับปริญญา",
    make: () => ({
      ...withAnimal(newDoll(), "penguin"),
      scene: "confetti",
      face: { eyes: "star", mouth: "none", cheeks: "#FF9FB8", eyeColor: "#2B2233" },
      head: { kind: "grad", color: "#4A4458" },
      neck: { kind: "medal", color: "#F06B6B" },
      hold: { kind: "bouquet", color: "#FF8FAB" },
    }),
  },
  {
    id: "ballet-piggy",
    th: "หมูนักบัลเลต์",
    make: () => ({
      ...withAnimal(newDoll(), "piggy"),
      scene: "hearts",
      pose: "cheer",
      face: { eyes: "lash", mouth: "smile", cheeks: "#FF9FB8", eyeColor: "#2B2233" },
      top: { kind: "tutu", color: "#FFC8D6", color2: "#FFFFFF", stripes: false },
      head: { kind: "tiara", color: "#FF5C8A" },
      shoes: { kind: "maryjane", color: "#FF8FAB" },
      back: { kind: "fairy", color: "#C9B8FF" },
    }),
  },
  {
    id: "dream-sheep",
    th: "แกะฝันดี",
    make: () => ({
      ...withAnimal(newDoll(), "sheep"),
      scene: "night",
      face: { eyes: "sleepy", mouth: "smile", cheeks: "#FF9FB8", eyeColor: "#2B2233" },
      head: { kind: "nightcap", color: "#9CCBF0" },
      hold: { kind: "moon", color: "#FFE08A" },
      shoes: { kind: "slippers", color: "#FFC8D6" },
      base: { kind: "cloud", color: "#EEF5FC" },
    }),
  },
];

export function randomDoll(allowSpecial = false): DollDoc {
  const r = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
  const some = <T extends string>(items: ItemDef<T>[], p: number) => (Math.random() < p ? r(items.slice(1)) : items[0]);
  const d = withAnimal(newDoll(), r(allowSpecial ? ANIMALS : FREE_ANIMALS).id);
  const palette = r([
    ["#EF6B89", "#FFC8D6", "#FFF8EE", "#B84960"],
    ["#709ED8", "#FFF8EE", "#FFDA88", "#6083C0"],
    ["#7FC8A9", "#FFF8EE", "#F6D7B0", "#4C9476"],
    ["#9C80D7", "#F5BBDC", "#FFF8EE", "#C3A6FF"],
  ]);
  const top = some(TOPS, 0.6), neck = some(NECKS, 0.45), head = some(HEADS, 0.6), gl = some(GLASSES, 0.2), hold = some(HOLDS, 0.7), back = some(BACKS, 0.3);
  d.stuffing = r(STUFFINGS).id;
  d.face = { eyes: r(EYES).id, mouth: r(MOUTHS.slice(1)).id, cheeks: Math.random() < 0.8 ? r(CHEEK_COLORS) : null, eyeColor: "#2B2233" };
  d.top = { kind: top.id, color: r(palette), color2: r(palette), stripes: Math.random() < 0.4 };
  d.neck = { kind: neck.id, color: r(palette) };
  d.head = { kind: head.id, color: head.noColor ? head.color : r(palette) };
  d.glasses = { kind: gl.id, color: gl.color };
  d.hold = { kind: hold.id, color: hold.noColor ? hold.color : r(palette) };
  d.back = { kind: back.id, color: r(palette) };
  if (PATTERNED.includes(top.id) && Math.random() < 0.4) d.top.pattern = r(PATTERNS).id;
  if (Math.random() < 0.35) d.shoes = { kind: r(SHOES.slice(1)).id as ShoeKind, color: r(palette) };
  if (Math.random() < 0.3) {
    const base = r(BASES.slice(1));
    d.base = { kind: base.id as BaseKind, color: base.color };
  }
  if (Math.random() < 0.25) d.mark = r(MARKS.slice(1)).id as MarkKind;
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
  const animal = pick(FREE_ANIMALS, o.animal, "bear");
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
