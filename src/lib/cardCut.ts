// The outline of a card's paper, shared by the editor, the saved picture and the 3D card. Units: the page is 1 wide.
import { FACE_ASPECT, type CutId } from "./card";

export type Point = [x: number, y: number];
const PI = Math.PI, H = FACE_ASPECT;

/** Along one side: how far out the paper reaches (0 = the inner line, 1 = the very edge) while `t` runs over one tooth. */
const TEETH: Partial<Record<CutId, { depth: number; size: number; steps: number; out: (t: number, i: number) => number }>> = {
  scallop: { depth: 0.032, size: 0.088, steps: 10, out: (t) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) },
  wave: { depth: 0.03, size: 0.15, steps: 12, out: (t) => 0.5 - Math.cos(t * PI * 2) / 2 },
  zigzag: { depth: 0.028, size: 0.055, steps: 2, out: (t) => 1 - Math.abs(2 * t - 1) },
  stamp: { depth: 0.017, size: 0.052, steps: 10, out: (t) => (t < 0.18 || t > 0.82 ? 1 : 1 - Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.32) ** 2))) },
  cloud: { depth: 0.05, size: 0.2, steps: 14, out: (t, i) => (i % 2 ? 0.78 : 1) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) },
  deckle: { depth: 0.014, size: 0.034, steps: 1, out: (_, i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 },
};

const arc = (x: number, y: number, r: number, from: number, to: number, n = 10): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = (from + ((to - from) * i) / n) * PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });

function make(cut: CutId | undefined): Point[] {
  const teeth = cut && TEETH[cut];
  if (teeth) {
    const d = teeth.depth, pts: Point[] = [[0, d]];
    let k = 0;
    const side = (ax: number, ay: number, bx: number, by: number) => {
      const l = Math.hypot(bx - ax, by - ay), n = Math.round(l / teeth.size), ux = (bx - ax) / l, uy = (by - ay) / l;
      for (let i = 0; i < n; i++, k++) for (let j = 1; j <= teeth.steps; j++) {
        const t = (i + j / teeth.steps) * (l / n), far = d * teeth.out(j / teeth.steps, k);
        pts.push([ax + ux * t + uy * far, ay + uy * t - ux * far]);
      }
    };
    side(0, d, 1 - d, d);
    side(1 - d, d, 1 - d, H - d);
    side(1 - d, H - d, 0, H - d);
    pts[pts.length - 1][0] = 0;
    return pts;
  }
  switch (cut) {
    case "round": return [[0, 0], ...arc(0.9, 0.1, 0.1, -0.5, 0), ...arc(0.9, H - 0.1, 0.1, 0, 0.5), [0, H]];
    case "notch": return [[0, 0], ...arc(1, 0, 0.1, 1, 0.5), ...arc(1, H, 0.1, -0.5, -1), [0, H]];
    case "arch": return [...Array.from({ length: 33 }, (_, i): Point => { const x = i / 32; return [x, 0.2 - 0.2 * Math.sqrt(Math.max(0, 1 - (2 * x - 1) ** 2))]; }), [1, H], [0, H]];
    case "ticket": return [[0, 0], ...arc(0.96, 0.04, 0.04, -0.5, 0, 5), ...arc(1, H / 2, 0.075, -0.5, -1.5, 16), ...arc(0.96, H - 0.04, 0.04, 0, 0.5, 5), [0, H]];
    default: return [[0, 0], ...arc(0.986, 0.014, 0.014, -0.5, 0, 4), ...arc(0.986, H - 0.014, 0.014, 0, 0.5, 4), [0, H]];
  }
}

const made = new Map<string, Point[]>();
/** From the top of the fold round to its foot. `mirror`: the fold is on the right (inside left, and the back). */
export function cardOutline(cut: CutId | undefined, mirror: boolean): Point[] {
  const key = `${cut}${mirror}`;
  let pts = made.get(key);
  if (!pts) made.set(key, (pts = mirror ? make(cut).map(([x, y]) => [1 - x, y]) : make(cut)));
  return pts;
}

/** Trim a finished face to the card's edge. */
export function trimFace(ctx: CanvasRenderingContext2D, W: number, cut: CutId | undefined, mirror: boolean) {
  if (!cut) return;
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  ctx.beginPath();
  cardOutline(cut, mirror).forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x * W, y * W));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
