// Original pastel doodle stickers (100×100 SVG). Thick ink outline + white "die-cut" border.
import { MORE, MORE_PACKS, type MorePack } from "./stickerArt";

const INK = "#3B2F4A";
const wrap = (inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g stroke-linejoin="round" stroke-linecap="round">` +
  // white die-cut halo: same shapes drawn fat in white underneath
  inner.replace(/<(path|circle|ellipse|rect)([^>]*?)\/>/g, (_m, tag: string, attrs: string) =>
    `<${tag}${attrs.replace(/\s(fill|stroke|stroke-width)="[^"]*"/g, "")} fill="#fff" stroke="#fff" stroke-width="14"/>`) +
  // ink outline pass: add the ink stroke (and default width) only where the shape has none,
  // never a second stroke-width — a duplicate attribute makes the whole SVG invalid
  inner.replace(/<(path|circle|ellipse|rect)([^>]*?)\/>/g, (m) =>
    / stroke="/.test(m) ? m : m.replace("/>", ` stroke="${INK}"${/ stroke-width="/.test(m) ? "" : ` stroke-width="4"`}/>`)) +
  `</g></svg>`;

export type StickerPack = "cute" | "party" | "garden" | MorePack;
export const STICKERS: Record<string, { th: string; pack: StickerPack; svg: string }> = {
  heart: { th: "หัวใจ", pack: "cute", svg: wrap(`<path d="M50 84C20 64 12 46 18 32c6-14 24-16 32-2 8-14 26-12 32 2 6 14-2 32-32 52z" fill="#F48FB1"/><path d="M30 34c3-5 8-6 12-4" fill="none" stroke="#fff" stroke-width="5"/>`) },
  star: { th: "ดาว", pack: "cute", svg: wrap(`<path d="M50 12l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="#FFC93C"/><circle cx="42" cy="50" r="3" fill="${INK}"/><circle cx="58" cy="50" r="3" fill="${INK}"/>`) },
  bunny: { th: "กระต่าย", pack: "cute", svg: wrap(`<ellipse cx="36" cy="28" rx="9" ry="20" fill="#fff"/><ellipse cx="64" cy="28" rx="9" ry="20" fill="#fff"/><circle cx="50" cy="60" r="28" fill="#fff"/><circle cx="40" cy="58" r="3.5" fill="${INK}"/><circle cx="60" cy="58" r="3.5" fill="${INK}"/><circle cx="33" cy="68" r="5" fill="#FFD9E2" stroke="none"/><circle cx="67" cy="68" r="5" fill="#FFD9E2" stroke="none"/><path d="M46 68c2 3 6 3 8 0" fill="none"/>`) },
  bear: { th: "หมี", pack: "cute", svg: wrap(`<circle cx="28" cy="30" r="12" fill="#E9B98F"/><circle cx="72" cy="30" r="12" fill="#E9B98F"/><circle cx="50" cy="56" r="32" fill="#E9B98F"/><ellipse cx="50" cy="66" rx="13" ry="10" fill="#FFF2E0"/><circle cx="39" cy="52" r="3.5" fill="${INK}"/><circle cx="61" cy="52" r="3.5" fill="${INK}"/><ellipse cx="50" cy="62" rx="4" ry="3" fill="${INK}"/>`) },
  cherry: { th: "เชอร์รี่", pack: "cute", svg: wrap(`<path d="M50 14c-4 18-14 30-22 40M50 14c4 18 12 30 22 38" fill="none"/><path d="M50 14c10-6 22-4 28 2-8 6-20 6-28-2z" fill="#7FC8A9"/><circle cx="28" cy="66" r="16" fill="#E5566F"/><circle cx="72" cy="64" r="16" fill="#E5566F"/>`) },
  sparkle: { th: "ประกาย", pack: "cute", svg: wrap(`<path d="M50 8c4 24 16 36 40 42-24 4-36 16-40 42-4-26-16-38-40-42 24-6 36-18 40-42z" fill="#FFF2C6"/>`) },
  cake: { th: "เค้ก", pack: "party", svg: wrap(`<rect x="18" y="50" width="64" height="34" rx="6" fill="#FFE3EA"/><rect x="26" y="34" width="48" height="18" rx="5" fill="#FFF2C6"/><path d="M50 18v14" fill="none"/><path d="M50 8c4 4 4 9 0 10-4-1-4-6 0-10z" fill="#FFC93C"/>`) },
  balloon: { th: "ลูกโป่ง", pack: "party", svg: wrap(`<ellipse cx="50" cy="40" rx="24" ry="28" fill="#9F86E8"/><path d="M46 68h8l-4 6z" fill="#9F86E8"/><path d="M50 74c-6 8 6 12 0 20" fill="none"/>`) },
  gift: { th: "กล่องของขวัญ", pack: "party", svg: wrap(`<rect x="20" y="42" width="60" height="42" rx="5" fill="#DCEBFF"/><rect x="16" y="30" width="68" height="14" rx="4" fill="#6FA8F5"/><path d="M50 30v54" fill="none"/><path d="M50 30c-6-14-22-14-18-4 3 5 12 5 18 4zM50 30c6-14 22-14 18-4-3 5-12 5-18 4z" fill="#F48FB1"/>`) },
  crown: { th: "มงกุฎ", pack: "party", svg: wrap(`<path d="M16 72l6-38 16 18 12-26 12 26 16-18 6 38z" fill="#FFC93C"/><circle cx="50" cy="60" r="5" fill="#E5566F"/>`) },
  speech: { th: "ลูกโป่งคำพูด", pack: "party", svg: wrap(`<path d="M14 24h72v42H44l-16 16v-16H14z" fill="#fff"/><path d="M36 44c4-8 12 0 14 4 2-4 10-12 14-4 3 7-14 14-14 14s-17-7-14-14z" fill="#F48FB1"/>`) },
  camera: { th: "กล้อง", pack: "party", svg: wrap(`<rect x="12" y="30" width="76" height="50" rx="8" fill="#FFE4D1"/><rect x="32" y="20" width="22" height="12" rx="3" fill="#FFE4D1"/><circle cx="50" cy="55" r="16" fill="#DCEBFF"/><circle cx="50" cy="55" r="7" fill="${INK}"/><circle cx="76" cy="40" r="4" fill="#E5566F"/>`) },
  tulip: { th: "ทิวลิป", pack: "garden", svg: wrap(`<path d="M50 56v34" fill="none"/><path d="M50 74c-10-10-22-10-24-4 8 2 16 6 24 4zM50 80c10-12 22-12 24-6-8 2-16 6-24 6z" fill="#7FC8A9"/><path d="M30 22c0 20 8 34 20 34s20-14 20-34l-10 10-10-14-10 14z" fill="#FF9AB0"/>`) },
  daisy: { th: "เดซี่", pack: "garden", svg: wrap(`${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="50" cy="24" rx="9" ry="16" fill="#fff" transform="rotate(${a} 50 50)"/>`).join("")}<circle cx="50" cy="50" r="13" fill="#FFC93C"/>`) },
  leaf: { th: "ใบไม้", pack: "garden", svg: wrap(`<path d="M20 80C20 40 46 18 84 16 82 54 60 80 20 80z" fill="#9CC9B4"/><path d="M24 76C40 58 56 42 74 26" fill="none"/>`) },
  butterfly: { th: "ผีเสื้อ", pack: "garden", svg: wrap(`<path d="M50 50C38 22 12 24 16 42c3 12 20 14 34 8zM50 50c12-28 38-26 34-8-3 12-20 14-34 8zM50 52c-10 4-24 12-20 24 4 10 16 2 20-24zM50 52c10 4 24 12 20 24-4 10-16 2-20-24z" fill="#C9B5F5"/><path d="M50 30v44" fill="none" stroke-width="6"/>`) },
  mushroom: { th: "เห็ด", pack: "garden", svg: wrap(`<path d="M14 52C14 26 30 14 50 14s36 12 36 38z" fill="#E5566F"/><rect x="38" y="52" width="24" height="32" rx="10" fill="#FFF6EC"/><circle cx="34" cy="34" r="5" fill="#fff" stroke="none"/><circle cx="60" cy="28" r="6" fill="#fff" stroke="none"/><circle cx="70" cy="44" r="4" fill="#fff" stroke="none"/>`) },
  rainbow: { th: "สายรุ้ง", pack: "garden", svg: wrap(`<path d="M10 74a40 40 0 0 1 80 0" fill="none" stroke="#F48FB1" stroke-width="10"/><path d="M22 74a28 28 0 0 1 56 0" fill="none" stroke="#FFC93C" stroke-width="10"/><path d="M34 74a16 16 0 0 1 32 0" fill="none" stroke="#7FC8A9" stroke-width="10"/><circle cx="16" cy="78" r="10" fill="#fff"/><circle cx="84" cy="78" r="10" fill="#fff"/>`) },
  // keys are prefixed so the second set can reuse a name without changing a sticker already sent
  ...Object.fromEntries(Object.entries(MORE).map(([key, [th, pack, art]]) => [`2:${key}`, { th, pack, svg: wrap(art) }])),
};

export const STICKER_PACKS: { id: StickerPack; th: string }[] = [
  { id: "cute", th: "น่ารัก" }, { id: "pets", th: MORE_PACKS.pets }, { id: "love", th: MORE_PACKS.love }, { id: "face", th: MORE_PACKS.face },
  { id: "party", th: "ปาร์ตี้" }, { id: "food", th: MORE_PACKS.food }, { id: "garden", th: "สวนดอกไม้" }, { id: "sky", th: MORE_PACKS.sky },
  { id: "trip", th: MORE_PACKS.trip }, { id: "season", th: MORE_PACKS.season }, { id: "tape", th: MORE_PACKS.tape },
];

export const stickerDataUrl = (key: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(STICKERS[key]?.svg ?? "")}`;
