// The outline of each folded letter in percent, for the buttons, the opening letter and the picture shown without WebGL.
import type { CSSProperties } from "react";
import { heartPoints } from "../three/shapes";
import { foldAt } from "@/lib/jar";

type Points = [number, number][];
const around = (n: number, r: (a: number) => number): Points => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, d = r(a); return [50 + Math.sin(a) * d, 50 - Math.cos(a) * d]; });
const OUTLINES: Points[] = [
  [[50, 0], [65, 32], [100, 38], [75, 63], [81, 100], [50, 82], [19, 100], [25, 63], [0, 38], [35, 32]],
  heartPoints(50, 28).map(([x, y]) => [50 + x, 47 - y]),
  [[4, 20], [38, 42], [50, 30], [92, 4], [70, 50], [84, 60], [100, 78], [72, 74], [56, 92], [40, 72], [0, 62], [30, 54]],
  [[12, 22], [40, 26], [44, 18], [56, 18], [60, 26], [88, 22], [98, 50], [88, 78], [60, 74], [56, 82], [44, 82], [40, 74], [12, 78], [2, 50]],
  [[0, 16], [50, 16], [100, 16], [100, 50], [100, 84], [50, 84], [0, 84], [0, 50]],
  around(40, (a) => 33 + 17 * Math.abs(Math.cos(a * 2.5))),
  [[50, 26], [66, 8], [92, 4], [100, 24], [88, 48], [74, 54], [86, 72], [74, 94], [58, 82], [50, 66], [42, 82], [26, 94], [14, 72], [26, 54], [12, 48], [0, 24], [8, 4], [34, 8]],
  [[0, 22], [24, 40], [34, 24], [50, 18], [66, 24], [76, 40], [100, 22], [94, 50], [100, 78], [76, 60], [66, 76], [50, 82], [34, 76], [24, 60], [0, 78], [6, 50]],
];
/** The same points pushed out to the sheet's edge, four of them into its corners, so the letter unfolds into paper. */
const SHEETS = OUTLINES.map((line) => {
  const sheet: Points = line.map(([x, y]) => { const dx = x - 50, dy = y - 50, k = 50 / Math.max(Math.abs(dx), Math.abs(dy), 1); return [50 + dx * k, 50 + dy * k]; });
  for (const corner of [[0, 0], [100, 0], [100, 100], [0, 100]] as Points) {
    const near = sheet.reduce((best, p, i) => (Math.hypot(p[0] - corner[0], p[1] - corner[1]) < Math.hypot(sheet[best][0] - corner[0], sheet[best][1] - corner[1]) ? i : best), 0);
    sheet[near] = corner;
  }
  return sheet;
});
const polygon = (points: Points) => `polygon(${points.map(([x, y]) => `${+x.toFixed(1)}% ${+y.toFixed(1)}%`).join(", ")})`;

/** Nothing for a star: the stylesheet already draws it. */
export function foldStyle(fold: number, letter: number): CSSProperties {
  const kind = foldAt(fold, letter);
  return kind ? ({ "--fold": polygon(OUTLINES[kind]), "--sheet": polygon(SHEETS[kind]) } as CSSProperties) : {};
}
export const foldPoints = (fold: number, letter: number, x: number, y: number, size: number) => OUTLINES[foldAt(fold, letter)].map(([a, b]) => `${(x + (a / 100 - 0.5) * size).toFixed(1)},${(y + (b / 100 - 0.5) * size).toFixed(1)}`).join(" ");
