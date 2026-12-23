import type { PropId, StageId } from "@/lib/ask";
import type { DoodleId } from "@/lib/doodles";
import { CUTOUTS } from "./cutouts";
import { TAU, bar, blob, circle, heart, leaf, oval, painter, poly, ring, rrect, sparkle4, star, type G, type Pen } from "./pen";

/** A strip of scenery: x runs from -0.7 to 0.7 across the page, y up from the fold. */
interface Strip { h: number; paint: (g: G, put: Put) => void }
type Put = (id: PropId, x: number, y: number, size: number) => void;
export interface Stage {
  /** the lying page: its colour and the small things printed on it */
  ground: string; bits: [DoodleId, string][];
  /** a hint of sky at the foot of the standing page */
  wash: string;
  back: Strip; front: Strip;
}
export const STRIP_W = 1.44;
/** How far from the fold each strip stands. Everything folds forward, so depth and height together stay inside the page. */
export const STRIP_AT = { back: 0.14, front: 1.06 };

/** A soft skyline through evenly spaced heights. */
const ridge = (p: Pen, ys: number[], x0 = -0.7, x1 = 0.7) => {
  const step = (x1 - x0) / (ys.length - 1);
  p.moveTo(x0, 0); p.lineTo(x0, ys[0]);
  for (let i = 1; i < ys.length; i++) { const x = x0 + (i - 0.5) * step; p.bezierCurveTo(x, ys[i - 1], x, ys[i], x0 + i * step, ys[i]); }
  p.lineTo(x1, 0); p.closePath();
};
const tufts = (g: G, color: string, xs: number[], h = 0.09) => g.fill(color, (p) => xs.forEach((x, i) => { const k = h * (0.8 + (i % 3) * 0.2); leaf(p, x, 0, x - 0.045, k * 0.85, 0.16); leaf(p, x, 0, x, k * 1.15, 0.13); leaf(p, x, 0, x + 0.045, k * 0.85, 0.16); }));
const puffs = (p: Pen, list: [number, number, number][]) => { list.forEach(([x, y, r]) => circle(p, x, y, r)); };
const waves = (g: G, color: string, y: number, r: number, off = 0) => g.fill(color, (p) => { p.moveTo(-0.7, 0); p.lineTo(-0.7, y); const n = 10, w = 1.4 / n; for (let i = 0; i < n; i++) p.quadraticCurveTo(-0.7 + (i + 0.5) * w, y + ((i + off) % 2 ? -r : r) * 2, -0.7 + (i + 1) * w, y); p.lineTo(0.7, 0); p.closePath(); });
const windows = (g: G, color: string, x: number, y: number, cols: number, rows: number, sx = 0.045, sy = 0.055, s = 0.022) => g.fill(color, (p) => { for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if ((i * 3 + j * 5) % 7) rrect(p, x + i * sx, y + j * sy, s, s * 1.35, 0.004); });
const bulbs = (g: G, y: number, dip: number, spans = 3) => {
  const w = 1.4 / spans, c = ["#FFD45E", "#FF8FAB", "#8AD6A8", "#8CC4FF"];
  g.stroke("#6B5876", 0.007, (p) => { p.moveTo(-0.7, y); for (let i = 0; i < spans; i++) p.quadraticCurveTo(-0.7 + (i + 0.5) * w, y - dip * 2, -0.7 + (i + 1) * w, y); });
  for (let i = 0; i < spans * 5; i++) { const t = ((i % 5) + 0.5) / 5; g.fill(c[i % 4], (p) => circle(p, -0.7 + (Math.floor(i / 5) + t) * w, y - dip * 4 * t * (1 - t) - 0.014, 0.017)); }
};
const pine = (g: G, x: number, h: number, a: string, b: string) => {
  g.fill("#9A6B52", (p) => rrect(p, x - 0.012, 0, 0.024, h * 0.3, 0.004));
  [0.16, 0.4, 0.62].forEach((y, i) => g.fill(i % 2 ? b : a, (p) => poly(p, [[x - h * (0.3 - i * 0.065), y * h], [x + h * (0.3 - i * 0.065), y * h], [x, (y + 0.4) * h]])));
};
const flags = (g: G, y: number) => ["#FF8FAB", "#FFD45E", "#8AD6A8", "#8CC4FF", "#C6AEF2", "#FFB98F", "#FF8FAB", "#FFD45E", "#8AD6A8", "#8CC4FF"].forEach((c, i) => { const x = -0.63 + i * 0.14, d = Math.abs(((i + 0.5) % 5) - 2.5) * 0.012; g.fill(c, (p) => poly(p, [[x - 0.05, y + d], [x + 0.05, y + d], [x, y - 0.1 + d]])); });

export const STAGE_ART: Record<Exclude<StageId, "none">, Stage> = {
  meadow: {
    ground: "#DDF0C8", bits: [["daisy", "#FFFFFF"], ["flower", "#FFB3C7"], ["leaf", "#A9D39A"]], wash: "#CFEAF8",
    back: { h: 0.4, paint: (g, put) => {
      put("sun", 0.45, 0.14, 0.24); g.fill("#A9DBA0", (p) => ridge(p, [0.16, 0.24, 0.17, 0.12, 0.2, 0.15])); g.fill("#86C98D", (p) => ridge(p, [0.2, 0.1, 0.08, 0.15, 0.1, 0.17]));
      put("tree", -0.52, 0.06, 0.32); put("house", 0.06, 0.08, 0.15); put("daisy", 0.32, 0, 0.17); put("daisy", 0.62, 0.02, 0.2);
    } },
    front: { h: 0.2, paint: (g, put) => { put("tulip", -0.6, 0, 0.2); put("flower", -0.46, 0, 0.15); put("daisy", 0.47, 0, 0.16); put("tulip", 0.61, 0, 0.2); tufts(g, "#6DB97E", [-0.66, -0.53, -0.38, -0.26, 0.28, 0.4, 0.54, 0.66], 0.075); g.fill("#8FCF90", (p) => ridge(p, [0.05, 0.035, 0.02, 0.018, 0.02, 0.035, 0.05])); } },
  },
  camp: {
    ground: "#D8E8C4", bits: [["leaf", "#A8C98F"], ["star", "#FFF3C4"]], wash: "#FAD9C4",
    back: { h: 0.42, paint: (g, put) => {
      g.fill("#A7B9DD", (p) => poly(p, [[-0.7, 0], [-0.7, 0.18], [-0.44, 0.42], [-0.2, 0.2], [0.06, 0.4], [0.3, 0.18], [0.5, 0.32], [0.7, 0.16], [0.7, 0]])); g.fill("#FFFFFF", (p) => { poly(p, [[-0.44, 0.42], [-0.53, 0.335], [-0.46, 0.35], [-0.42, 0.325], [-0.36, 0.35]]); poly(p, [[0.06, 0.4], [-0.02, 0.33], [0.04, 0.34], [0.08, 0.315], [0.14, 0.325]]); });
      g.fill("#9CCB91", (p) => ridge(p, [0.14, 0.1, 0.12, 0.08, 0.12, 0.13])); [[-0.62, 0.28], [-0.5, 0.2], [0.42, 0.22], [0.55, 0.3], [0.65, 0.22]].forEach(([x, h], i) => pine(g, x, h, i % 2 ? "#5FA57F" : "#6FB58C", "#83C79B")); put("tent", -0.12, 0, 0.26);
    } },
    front: { h: 0.17, paint: (g) => {
      g.fill("#A06A3E", (p) => { bar(p, 0.42, 0.015, 0.56, 0.05, 0.026); bar(p, 0.42, 0.05, 0.56, 0.015, 0.026); }); g.fill("#FF8A4D", (p) => blob(p, [[0.49, 0.17], [0.54, 0.09], [0.52, 0.035], [0.46, 0.035], [0.44, 0.09]])); g.fill("#FFD45E", (p) => blob(p, [[0.49, 0.11], [0.515, 0.07], [0.505, 0.038], [0.475, 0.038], [0.465, 0.07]]));
      pine(g, -0.6, 0.17, "#5FA57F", "#83C79B"); tufts(g, "#7DB97A", [-0.5, -0.38, -0.25, 0.3, 0.64], 0.06); g.fill("#A9CF97", (p) => ridge(p, [0.045, 0.03, 0.018, 0.018, 0.025, 0.045]));
    } },
  },
  sea: {
    ground: "#FBE9C4", bits: [["shell", "#FFC1B0"], ["star", "#FFB98F"]], wash: "#BFE6F5",
    back: { h: 0.4, paint: (g, put) => { put("cloud", 0.4, 0.2, 0.2); waves(g, "#7CC8E6", 0.17, 0.018); put("boat", -0.14, 0.1, 0.26); waves(g, "#5DB3DC", 0.11, 0.016, 1); put("palm", -0.54, 0, 0.4); waves(g, "#A5E0EE", 0.05, 0.014); put("whale", 0.46, 0.03, 0.22); } },
    front: { h: 0.16, paint: (g) => {
      g.fill("#FF9D6E", (p) => star(p, -0.52, 0.06, 0.07, 0.034, 5, 1.8)); g.fill("#FF8F8F", (p) => blob(p, [[0.44, 0.075], [0.52, 0.12], [0.6, 0.075], [0.58, 0.025], [0.46, 0.025]])); g.stroke("#FF8F8F", 0.02, (p) => { for (const s of [-1, 1]) { p.moveTo(0.52 + s * 0.07, 0.07); p.quadraticCurveTo(0.52 + s * 0.13, 0.08, 0.52 + s * 0.12, 0.13); } }); g.fill("#FF8F8F", (p) => { circle(p, 0.4, 0.135, 0.022); circle(p, 0.64, 0.135, 0.022); }); g.face(0.52, 0.085, 0.4);
      g.fill("#FFC1D2", (p) => { ring(5, 0.035, -0.38, 0.03, 0, (x, y) => circle(p, x, y, 0.02)); }); g.fill("#F6D9A0", (p) => ridge(p, [0.05, 0.03, 0.045, 0.018, 0.018, 0.045, 0.03, 0.05]));
    } },
  },
  clouds: {
    ground: "#E4EEFF", bits: [["cloud", "#FFFFFF"], ["sparkle", "#FFE9A8"]], wash: "#D3E2FF",
    back: { h: 0.42, paint: (g, put) => { put("rainbow", 0.02, 0.06, 0.4); g.fill("#D9E4FF", (p) => { puffs(p, [[-0.6, 0.14, 0.1], [-0.46, 0.18, 0.12], [-0.32, 0.12, 0.09], [0.36, 0.13, 0.1], [0.5, 0.17, 0.12], [0.62, 0.12, 0.08]]); rrect(p, -0.7, 0, 1.4, 0.12, 0.02); }); put("star", -0.46, 0.2, 0.16); put("moon", 0.54, 0.18, 0.2); g.fill("#FFFFFF", (p) => { puffs(p, [[-0.62, 0.05, 0.08], [-0.5, 0.08, 0.09], [-0.36, 0.05, 0.08], [-0.2, 0.05, 0.07], [0.2, 0.05, 0.07], [0.34, 0.07, 0.09], [0.5, 0.06, 0.08], [0.62, 0.06, 0.08]]); rrect(p, -0.7, 0, 1.4, 0.06, 0.01); }); } },
    front: { h: 0.15, paint: (g) => { g.fill("#FFDCE8", (p) => { puffs(p, [[-0.6, 0.07, 0.07], [-0.47, 0.05, 0.06], [0.48, 0.05, 0.06], [0.6, 0.075, 0.07]]); rrect(p, -0.7, 0, 1.4, 0.03, 0.01); }); g.fill("#FFFFFF", (p) => { puffs(p, [[-0.65, 0.035, 0.05], [-0.52, 0.03, 0.045], [-0.38, 0.02, 0.035], [0.38, 0.02, 0.035], [0.54, 0.03, 0.045], [0.65, 0.035, 0.05]]); rrect(p, -0.7, 0, 1.4, 0.022, 0.01); }); } },
  },
  city: {
    ground: "#D9D3EC", bits: [["sparkle", "#FFF3C4"], ["star", "#FFFFFF"]], wash: "#C9BFE8",
    back: { h: 0.42, paint: (g, put) => {
      put("moon", 0.5, 0.2, 0.2); g.fill("#A99CD6", (p) => { for (const [x, w, h] of [[-0.7, 0.16, 0.26], [-0.42, 0.13, 0.33], [-0.1, 0.15, 0.24], [0.14, 0.12, 0.3], [0.5, 0.2, 0.2]]) rrect(p, x, 0, w, h, 0.01); bar(p, -0.355, 0.32, -0.355, 0.4, 0.01); }); g.fill("#7D6DB8", (p) => { for (const [x, w, h] of [[-0.58, 0.18, 0.2], [-0.27, 0.15, 0.28], [0.02, 0.14, 0.19], [0.25, 0.17, 0.25], [0.44, 0.13, 0.15], [0.59, 0.11, 0.21]]) rrect(p, x, 0, w, h, 0.012); });
      windows(g, "#FFE08A", -0.555, 0.05, 3, 3); windows(g, "#FFE08A", -0.245, 0.05, 3, 4); windows(g, "#FFE9B0", 0.045, 0.05, 2, 2); windows(g, "#FFE08A", 0.275, 0.05, 3, 4); windows(g, "#FFE08A", 0.61, 0.05, 2, 3); g.fill("#FFFFFF", (p) => { sparkle4(p, -0.56, 0.36, 0.028); sparkle4(p, 0.02, 0.36, 0.03); sparkle4(p, 0.32, 0.39, 0.02); });
    } },
    front: { h: 0.18, paint: (g, put) => { g.fill("#5E4F8F", (p) => { bar(p, -0.6, 0, -0.6, 0.15, 0.014); bar(p, 0.42, 0, 0.42, 0.15, 0.014); }); g.fill("#FFE08A", (p) => { circle(p, -0.6, 0.155, 0.025); circle(p, 0.42, 0.155, 0.025); }); put("tuktuk", 0.58, 0.01, 0.18); put("tree", -0.48, 0, 0.17); g.fill("#8E82BE", (p) => rrect(p, -0.7, 0, 1.4, 0.022, 0.006)); } },
  },
  temple: {
    ground: "#F6E3C6", bits: [["flower", "#FFC27A"], ["sparkle", "#FFD98A"]], wash: "#FFD9B0",
    back: { h: 0.44, paint: (g, put) => {
      put("lantern", -0.58, 0.24, 0.15); put("lantern", -0.4, 0.31, 0.12); put("lantern", 0.6, 0.27, 0.15); put("lantern", 0.4, 0.34, 0.1); g.fill("#8EC79A", (p) => { puffs(p, [[-0.62, 0.08, 0.1], [-0.46, 0.06, 0.09], [0.46, 0.06, 0.09], [0.62, 0.09, 0.1]]); });
      g.fill("#FFF3DC", (p) => rrect(p, -0.24, 0, 0.48, 0.15, 0.006)); g.fill("#E9AE3A", (p) => { for (const x of [-0.22, -0.08, 0.06, 0.2]) rrect(p, x - 0.012, 0, 0.026, 0.15, 0.004); }); [[0.33, 0.12, 0.1], [0.26, 0.19, 0.1], [0.18, 0.26, 0.11]].forEach(([w, y, h], i) => { g.fill(i % 2 ? "#E0633F" : "#D9503F", (p) => { p.moveTo(-w, y); p.quadraticCurveTo(-w * 0.45, y + h * 0.3, 0, y + h); p.quadraticCurveTo(w * 0.45, y + h * 0.3, w, y); p.quadraticCurveTo(0, y + 0.03, -w, y); p.closePath(); }); g.stroke("#FFC94D", 0.012, (p) => { p.moveTo(-w, y + 0.004); p.quadraticCurveTo(-w * 0.45, y + h * 0.3, 0, y + h); p.quadraticCurveTo(w * 0.45, y + h * 0.3, w, y + 0.004); }); });
      g.fill("#FFC94D", (p) => { poly(p, [[-0.012, 0.35], [0.012, 0.35], [0, 0.44]]); }); g.fill("#8A4B3A", (p) => { rrect(p, -0.035, 0, 0.07, 0.11, 0.01); });
    } },
    front: { h: 0.16, paint: (g) => { g.fill("#8EC79A", (p) => { oval(p, -0.55, 0.035, 0.13, 0.032); oval(p, 0.55, 0.035, 0.13, 0.032); }); for (const x of [-0.55, 0.55]) { g.fill("#FFB3C7", (p) => { for (let i = -2; i < 3; i++) leaf(p, x, 0.03, x + i * 0.04, 0.13 - Math.abs(i) * 0.018, 0.22); }); g.fill("#FFD98A", (p) => circle(p, x, 0.05, 0.014)); } g.fill("#D8B98A", (p) => rrect(p, -0.7, 0, 1.4, 0.02, 0.005)); } },
  },
  cafe: {
    ground: "#F3E3D2", bits: [["heart", "#E9B9A8"], ["flower", "#F6CDBB"]], wash: "#FBE3D0",
    back: { h: 0.38, paint: (g, put) => {
      g.fill("#F7D9C0", (p) => rrect(p, -0.6, 0, 0.56, 0.32, 0.01)); g.fill("#C9E3D3", (p) => rrect(p, 0.04, 0, 0.56, 0.35, 0.01)); g.fill("#8A5A3A", (p) => { rrect(p, -0.24, 0, 0.12, 0.17, 0.01); rrect(p, 0.42, 0, 0.12, 0.17, 0.01); }); g.fill("#FFF3C4", (p) => { rrect(p, -0.55, 0.06, 0.25, 0.12, 0.01); rrect(p, 0.1, 0.06, 0.25, 0.12, 0.01); circle(p, -0.18, 0.12, 0.022); circle(p, 0.48, 0.12, 0.022); });
      for (const [x, a] of [[-0.63, "#EE6C74"], [0.01, "#5FAE8E"]] as [number, string][]) for (let i = 0; i < 8; i++) g.fill(i % 2 ? "#FFFFFF" : a, (p) => { p.moveTo(x + i * 0.0775, 0.28); p.lineTo(x + (i + 1) * 0.0775, 0.28); p.lineTo(x + (i + 1) * 0.0775, 0.21); p.quadraticCurveTo(x + (i + 0.5) * 0.0775, 0.165, x + i * 0.0775, 0.21); p.closePath(); });
      put("coffee", -0.32, 0.24, 0.13); put("cupcake", 0.32, 0.27, 0.11); put("plant", -0.03, 0, 0.19); put("plant", 0.64, 0, 0.17);
    } },
    front: { h: 0.17, paint: (g, put) => { for (const x of [-0.54, 0.54]) { g.fill("#8A5A3A", (p) => { bar(p, x, 0, x, 0.09, 0.014); oval(p, x, 0.008, 0.05, 0.01); }); g.fill("#C98A5B", (p) => oval(p, x, 0.095, 0.1, 0.018)); } put("coffee", -0.56, 0.1, 0.085); put("cake", 0.54, 0.1, 0.085); g.fill("#D9B99C", (p) => rrect(p, -0.7, 0, 1.4, 0.018, 0.005)); } },
  },
  fair: {
    ground: "#FBE3EF", bits: [["star", "#FFD98A"], ["heart", "#FFB3C7"]], wash: "#E3D3FA",
    back: { h: 0.44, paint: (g, put) => {
      g.stroke("#9B7FDD", 0.014, (p) => { p.moveTo(-0.36, 0); p.lineTo(-0.3, 0.25); p.lineTo(-0.24, 0); circle(p, -0.3, 0.25, 0.15); circle(p, -0.3, 0.25, 0.1); }); g.stroke("#C6AEF2", 0.007, (p) => ring(8, 0.15, -0.3, 0.25, 0.2, (x, y) => { p.moveTo(-0.3, 0.25); p.lineTo(x, y); })); ring(8, 0.15, -0.3, 0.25, 0.2, (x, y, _a, i) => g.fill(["#FF8FAB", "#FFD45E", "#8AD6A8", "#8CC4FF"][i % 4], (p) => rrect(p, x - 0.026, y - 0.045, 0.052, 0.045, 0.014))); g.fill("#FFD45E", (p) => circle(p, -0.3, 0.25, 0.022));
      for (let i = 0; i < 6; i++) g.fill(i % 2 ? "#FFFFFF" : "#F27C93", (p) => { const x = 0.12 + i * 0.075, t = (i / 6 - 0.5), u = ((i + 1) / 6 - 0.5); poly(p, [[x, 0], [x + 0.075, 0], [x + 0.075, 0.16], [0.345 + u * 0.03, 0.35], [0.345 + t * 0.03, 0.35], [x, 0.16]]); }); g.fill("#8E6BC9", (p) => { p.moveTo(0.28, 0); p.lineTo(0.41, 0); p.lineTo(0.41, 0.06); p.quadraticCurveTo(0.345, 0.16, 0.28, 0.06); p.closePath(); poly(p, [[0.345, 0.43], [0.345, 0.36], [0.43, 0.4]]); });
      put("balloon", 0.63, 0.1, 0.26); put("balloon", -0.62, 0.06, 0.24); g.fill("#A9DBA0", (p) => ridge(p, [0.05, 0.03, 0.04, 0.03, 0.03, 0.05]));
    } },
    front: { h: 0.18, paint: (g, put) => { put("popcorn", -0.58, 0.01, 0.16); put("lollipop", 0.6, 0.01, 0.17); put("balloon", 0.46, 0.01, 0.16); for (let i = 0; i < 14; i++) g.fill(i % 2 ? "#FFFFFF" : "#FF9DB5", (p) => rrect(p, -0.7 + i * 0.1, 0, 0.1, 0.035, 0.008)); } },
  },
  castle: {
    ground: "#E3EFD3", bits: [["flower", "#FFC1D2"], ["sparkle", "#FFE9A8"]], wash: "#E9D9FA",
    back: { h: 0.44, paint: (g, put) => {
      g.fill("#D9C9F5", (p) => { for (const [x, w, h] of [[-0.3, 0.12, 0.26], [0.18, 0.12, 0.26], [-0.08, 0.16, 0.32]]) rrect(p, x, 0, w, h, 0.004); }); g.fill("#F3EBFF", (p) => { rrect(p, -0.24, 0, 0.48, 0.18, 0.004); for (let i = 0; i < 6; i++) rrect(p, -0.24 + i * 0.086, 0.17, 0.05, 0.035, 0.004); }); g.fill("#FF8FAB", (p) => { poly(p, [[-0.32, 0.26], [-0.16, 0.26], [-0.24, 0.39]]); poly(p, [[0.16, 0.26], [0.32, 0.26], [0.24, 0.39]]); poly(p, [[-0.1, 0.32], [0.1, 0.32], [0, 0.44]]); });
      g.fill("#8E6BC9", (p) => { p.moveTo(-0.05, 0); p.lineTo(-0.05, 0.08); p.quadraticCurveTo(0, 0.15, 0.05, 0.08); p.lineTo(0.05, 0); p.closePath(); for (const [x, y] of [[-0.24, 0.215], [0.24, 0.215], [0, 0.265]]) oval(p, x, y, 0.016, 0.024); });
      g.fill("#9CD3A0", (p) => { puffs(p, [[-0.6, 0.07, 0.1], [-0.44, 0.05, 0.08], [0.44, 0.05, 0.08], [0.6, 0.07, 0.1]]); }); put("tree", -0.58, 0.05, 0.27); put("tree", 0.58, 0.05, 0.27);
    } },
    front: { h: 0.16, paint: (g, put) => { put("crown", -0.55, 0.02, 0.13); g.fill("#86C98D", (p) => { puffs(p, [[-0.62, 0.02, 0.05], [-0.5, 0.015, 0.045], [0.5, 0.02, 0.05], [0.62, 0.025, 0.055]]); }); for (const x of [-0.64, -0.46, 0.48, 0.58, 0.66]) put("flower", x, 0.0, 0.12); g.fill("#A9DBA0", (p) => ridge(p, [0.04, 0.025, 0.018, 0.018, 0.025, 0.04])); } },
  },
  woods: {
    ground: "#D6E6C9", bits: [["leaf", "#9CC394"], ["mushroom", "#EFA79B"]], wash: "#D3EBD0",
    back: { h: 0.42, paint: (g, put) => {
      [[-0.66, 0.36], [-0.34, 0.3], [0.2, 0.32], [0.5, 0.38]].forEach(([x, h]) => pine(g, x, h, "#A5D1AE", "#BADFBD")); [[-0.5, 0.42], [-0.18, 0.26], [0.36, 0.28], [0.64, 0.34]].forEach(([x, h]) => pine(g, x, h, "#5FA57F", "#79BD93")); put("fox", 0.04, 0.01, 0.18); put("mushroom", -0.34, 0, 0.16); put("bunny", 0.52, 0, 0.15); g.fill("#8CC08A", (p) => ridge(p, [0.05, 0.025, 0.03, 0.02, 0.03, 0.045]));
    } },
    front: { h: 0.17, paint: (g, put) => { put("mushroom", -0.6, 0.0, 0.17); put("mushroom", -0.47, 0.0, 0.1); put("mushroom", 0.62, 0.0, 0.14); tufts(g, "#5FA57F", [-0.66, -0.53, -0.38, 0.34, 0.48, 0.55, 0.68], 0.09); g.fill("#8CC08A", (p) => ridge(p, [0.045, 0.03, 0.018, 0.018, 0.03, 0.045])); } },
  },
  hearts: {
    ground: "#FFE3EA", bits: [["heart", "#FFB3C7"], ["flower", "#FF9DB5"]], wash: "#FFD3DF",
    back: { h: 0.44, paint: (g) => {
      g.stroke("#7FC08F", 0.03, (p) => { p.moveTo(-0.5, 0); p.lineTo(-0.5, 0.14); p.bezierCurveTo(-0.5, 0.5, 0.5, 0.5, 0.5, 0.14); p.lineTo(0.5, 0); }); const c = ["#FF7FA3", "#FFB3C7", "#E5476B", "#FFFFFF", "#FF9DB5"];
      for (let i = 0; i <= 22; i++) { const t = i / 22, a = Math.PI * (1 - t), x = Math.cos(a) * 0.5, y = 0.12 + Math.sin(a) * 0.255, d = i % 2 ? 0.022 : -0.012; g.fill(c[i % 5], (p) => heart(p, x + Math.cos(a) * d, y + Math.sin(a) * d, 0.075 + (i % 3) * 0.018)); }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.fill(c[(i * 2 + 1) % 5], (p) => heart(p, s * (0.5 + (i % 2 ? 0.02 : -0.02)), 0.03 + i * 0.045, 0.075)); g.fill("#FFC1D2", (p) => { puffs(p, [[-0.62, 0.03, 0.055], [-0.4, 0.025, 0.045], [0.4, 0.025, 0.045], [0.62, 0.03, 0.055]]); });
    } },
    front: { h: 0.17, paint: (g) => { const c = ["#FF7FA3", "#FFB3C7", "#E5476B", "#FF9DB5"]; [[-0.64, 0.06, 0.13], [-0.52, 0.045, 0.1], [-0.42, 0.035, 0.075], [0.42, 0.035, 0.075], [0.52, 0.045, 0.1], [0.63, 0.065, 0.14], [-0.57, 0.11, 0.08], [0.56, 0.115, 0.08]].forEach(([x, y, s], i) => g.fill(c[i % 4], (p) => heart(p, x, y, s))); g.fill("#FFD3DF", (p) => { for (let i = 0; i < 14; i++) circle(p, -0.65 + i * 0.1, 0.008, 0.028); }); } },
  },
  snow: {
    ground: "#EAF2FC", bits: [["snowflake", "#C6DAF2"], ["snowflake", "#FFFFFF"]], wash: "#CFE0F6",
    back: { h: 0.4, paint: (g, put) => {
      [[-0.64, 0.34], [-0.36, 0.26], [0.42, 0.28], [0.62, 0.38]].forEach(([x, h]) => { pine(g, x, h, "#7FB3A5", "#A3CDBF"); g.fill("#FFFFFF", (p) => poly(p, [[x, h * 1.02], [x - h * 0.07, h * 0.86], [x, h * 0.9], [x + h * 0.07, h * 0.86]])); });
      for (const [x, c] of [[-0.18, "#F2A48C"], [0.16, "#E9B4C8"]] as [number, string][]) { g.fill(c, (p) => rrect(p, x - 0.1, 0, 0.2, 0.16, 0.004)); g.fill("#FFFFFF", (p) => { p.moveTo(x - 0.135, 0.145); p.lineTo(x, 0.27); p.lineTo(x + 0.135, 0.145); p.quadraticCurveTo(x, 0.175, x - 0.135, 0.145); p.closePath(); }); g.fill("#FFE08A", (p) => { rrect(p, x - 0.065, 0.075, 0.045, 0.05, 0.005); rrect(p, x + 0.02, 0.075, 0.045, 0.05, 0.005); }); g.fill("#8A5A3A", (p) => rrect(p, x - 0.018, 0, 0.036, 0.065, 0.006)); }
      g.fill("#FFFFFF", (p) => ridge(p, [0.07, 0.03, 0.04, 0.025, 0.035, 0.07])); put("snow", 0.0, 0.3, 0.09); put("snow", -0.5, 0.31, 0.07);
    } },
    front: { h: 0.18, paint: (g) => { g.fill("#FFFFFF", (p) => { circle(p, -0.56, 0.045, 0.05); circle(p, -0.56, 0.118, 0.036); }); g.fill("#EE5C6E", (p) => { rrect(p, -0.592, 0.082, 0.064, 0.016, 0.006); rrect(p, -0.545, 0.05, 0.016, 0.04, 0.005); }); g.fill("#4A4458", (p) => { rrect(p, -0.6, 0.147, 0.08, 0.01, 0.003); rrect(p, -0.585, 0.15, 0.05, 0.03, 0.004); circle(p, -0.572, 0.124, 0.005); circle(p, -0.548, 0.124, 0.005); }); g.fill("#FF9A4D", (p) => poly(p, [[-0.56, 0.118], [-0.56, 0.11], [-0.53, 0.112]])); pine(g, 0.58, 0.18, "#7FB3A5", "#A3CDBF"); g.fill("#FFFFFF", (p) => ridge(p, [0.05, 0.035, 0.018, 0.018, 0.035, 0.055])); } },
  },
  space: {
    ground: "#D9D6F2", bits: [["star", "#FFF3C4"], ["sparkle", "#FFFFFF"], ["moon", "#FFE9A8"]], wash: "#C3BDEB",
    back: { h: 0.42, paint: (g) => {
      g.fill("#FFB98F", (p) => circle(p, 0.44, 0.26, 0.1)); g.fill("#FFD3B0", (p) => { oval(p, 0.41, 0.3, 0.05, 0.02, -0.2); oval(p, 0.47, 0.23, 0.045, 0.015, -0.2); }); g.stroke("#8E6BC9", 0.016, (p) => { p.moveTo(0.3, 0.215); p.bezierCurveTo(0.2, 0.15, 0.64, 0.28, 0.58, 0.315); }); g.fill("#9CCBF0", (p) => circle(p, -0.56, 0.3, 0.062)); g.fill("#A9DBA0", (p) => { oval(p, -0.58, 0.32, 0.03, 0.017, 0.3); oval(p, -0.54, 0.285, 0.024, 0.013, 0.2); });
      g.fill("#FFD45E", (p) => { star(p, -0.38, 0.37, 0.035, 0.016); star(p, 0.24, 0.38, 0.026, 0.012); star(p, 0.62, 0.38, 0.03, 0.014); }); g.fill("#FFFFFF", (p) => blob(p, [[-0.06, 0.4], [0.0, 0.3], [-0.01, 0.16], [-0.11, 0.16], [-0.12, 0.3]])); g.fill("#EE5C6E", (p) => { poly(p, [[-0.115, 0.22], [-0.17, 0.13], [-0.11, 0.15]]); poly(p, [[-0.005, 0.22], [0.05, 0.13], [-0.01, 0.15]]); blob(p, [[-0.06, 0.405], [-0.028, 0.35], [-0.092, 0.35]]); }); g.fill("#8FC6F2", (p) => circle(p, -0.06, 0.285, 0.026)); g.fill("#FFB347", (p) => poly(p, [[-0.095, 0.155], [-0.025, 0.155], [-0.06, 0.07]]));
      g.fill("#A99CD6", (p) => ridge(p, [0.12, 0.07, 0.05, 0.06, 0.08, 0.13])); g.fill("#8E82C6", (p) => { oval(p, -0.55, 0.05, 0.06, 0.016); oval(p, 0.5, 0.045, 0.07, 0.018); oval(p, 0.1, 0.03, 0.04, 0.01); });
    } },
    front: { h: 0.16, paint: (g) => { g.fill("#A5E0B8", (p) => blob(p, [[0.55, 0.15], [0.62, 0.09], [0.58, 0.02], [0.5, 0.02], [0.47, 0.09]])); g.fill("#FFFFFF", (p) => circle(p, 0.545, 0.09, 0.028)); g.fill("#3B2F4A", (p) => circle(p, 0.55, 0.09, 0.014)); g.stroke("#A5E0B8", 0.01, (p) => { p.moveTo(0.53, 0.14); p.lineTo(0.515, 0.158); p.moveTo(0.565, 0.14); p.lineTo(0.58, 0.158); }); g.fill("#C6BDEB", (p) => ridge(p, [0.09, 0.06, 0.02, 0.018, 0.03, 0.055])); g.fill("#A99CD6", (p) => { oval(p, -0.6, 0.035, 0.05, 0.013); oval(p, 0.42, 0.018, 0.04, 0.009); }); g.fill("#FFD45E", (p) => star(p, -0.48, 0.09, 0.04, 0.018)); } },
  },
  party: {
    ground: "#FFF0D3", bits: [["star", "#FFD98A"], ["heart", "#FFC1D2"], ["sparkle", "#A9DBC3"]], wash: "#FFE1EC",
    back: { h: 0.44, paint: (g, put) => { g.stroke("#6B5876", 0.006, (p) => { p.moveTo(-0.69, 0.42); p.lineTo(0.69, 0.42); p.moveTo(-0.69, 0.43); p.lineTo(-0.69, 0); p.moveTo(0.69, 0.43); p.lineTo(0.69, 0); }); flags(g, 0.42); put("balloon", -0.56, 0.02, 0.3); put("balloon", -0.42, 0, 0.24); put("balloon", 0.56, 0.02, 0.3); put("cake", 0, 0.03, 0.26); put("gift", -0.24, 0, 0.17); put("gift", 0.26, 0, 0.14); put("gift", 0.42, 0, 0.18); g.fill("#FFC9A3", (p) => rrect(p, -0.7, 0, 1.4, 0.03, 0.004)); } },
    front: { h: 0.17, paint: (g, put) => { put("partyhat", -0.6, 0.0, 0.16); put("cupcake", -0.45, 0.0, 0.12); put("gift", 0.6, 0.0, 0.15); put("cupcake", 0.46, 0.0, 0.11); for (let i = 0; i < 14; i++) g.fill(["#FF8FAB", "#FFD45E", "#8AD6A8", "#8CC4FF"][i % 4], (p) => circle(p, -0.65 + i * 0.1, 0.004, 0.034)); } },
  },
  lights: {
    ground: "#E3DCF0", bits: [["sparkle", "#FFE9A8"], ["heart", "#F3C1D6"]], wash: "#D3C6EE",
    back: { h: 0.44, paint: (g, put) => { g.fill("#8E82BE", (p) => { rrect(p, -0.7, 0, 0.03, 0.43, 0.006); rrect(p, 0.67, 0, 0.03, 0.43, 0.006); }); bulbs(g, 0.42, 0.045, 2); bulbs(g, 0.33, 0.035, 3); put("tree", -0.52, 0, 0.28); put("tree", 0.52, 0, 0.28); g.fill("#C98A5B", (p) => { rrect(p, -0.17, 0.05, 0.34, 0.022, 0.006); rrect(p, -0.17, 0.09, 0.34, 0.016, 0.006); rrect(p, -0.17, 0.115, 0.34, 0.016, 0.006); rrect(p, -0.14, 0, 0.018, 0.13, 0.004); rrect(p, 0.122, 0, 0.018, 0.13, 0.004); }); put("cat", -0.06, 0.066, 0.12); put("bear", 0.065, 0.066, 0.12); g.fill("#9CC79F", (p) => ridge(p, [0.05, 0.025, 0.015, 0.015, 0.025, 0.05])); } },
    front: { h: 0.16, paint: (g) => { for (const x of [-0.6, -0.48, 0.5, 0.62]) { const h = 0.08 + (Math.abs(x * 10) % 1) * 0.04; g.fill("#FFE9C4", (p) => rrect(p, x - 0.03, 0, 0.06, h, 0.012)); g.fill("#FFD45E", (p) => blob(p, [[x, h + 0.055], [x + 0.016, h + 0.022], [x, h + 0.006], [x - 0.016, h + 0.022]])); } g.fill("#FF9DB5", (p) => { for (let i = 0; i < 9; i++) { const x = -0.66 + i * 0.165; oval(p, x, 0.006, 0.03, 0.014, (i * TAU) / 5); } }); g.fill("#B9AEDB", (p) => rrect(p, -0.7, 0, 1.4, 0.014, 0.004)); } },
  },
};

/** Small finished pop-ups can stand inside the scenery. */
export function paintStrip(ctx: CanvasRenderingContext2D, strip: Strip, px: number) {
  strip.paint(painter(ctx, px * 0.35), (id, x, y, size) => {
    ctx.save();
    ctx.translate(x - size / 2, y);
    ctx.scale(size, size);
    CUTOUTS[id](painter(ctx, px * size));
    ctx.restore();
  });
}
