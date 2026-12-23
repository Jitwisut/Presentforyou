import { FACE_ASPECT } from "@/lib/card";

/** How far down the band sits, in page widths: the same in 3D and in the flat drawing. */
export const TIE_Y = FACE_ASPECT * 0.885;

/** Ribbon and wax that show up on this cover: pink and red, or cream and gold on a red card. */
export function tieColors(cover: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(cover.slice(i, i + 2), 16)), red = r > 120 && r > g * 1.5 && r > b * 1.3;
  return red ? { ribbon: "#FFF3EE", ribbonLow: "#E3D2CE", wax: "#E9B65A", waxLow: "#C98F33", waxMark: "#FFE9B0" } : { ribbon: "#F27C97", ribbonLow: "#D95F7C", wax: "#C2445A", waxLow: "#A92C41", waxMark: "#F0A3AE" };
}
