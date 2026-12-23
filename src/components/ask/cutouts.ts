import type { PropId } from "@/lib/ask";
import { MORE } from "./moreCutouts";
import { TAU, bar, circle, hole, heart, oval, poly, rrect, shine, sparkle4, star, type G, type Pen } from "./pen";

const snowShape = (p: Pen) => {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + Math.PI / 2, ex = 0.5 + Math.cos(a) * 0.42, ey = 0.5 + Math.sin(a) * 0.42;
    bar(p, 0.5, 0.5, ex, ey, 0.06);
    const mx = 0.5 + Math.cos(a) * 0.26, my = 0.5 + Math.sin(a) * 0.26;
    bar(p, mx, my, mx + Math.cos(a + 0.7) * 0.12, my + Math.sin(a + 0.7) * 0.12, 0.045);
    bar(p, mx, my, mx + Math.cos(a - 0.7) * 0.12, my + Math.sin(a - 0.7) * 0.12, 0.045);
  }
  circle(p, 0.5, 0.5, 0.08);
};
const musicShape = (p: Pen) => { oval(p, 0.28, 0.2, 0.12, 0.09, 0.3); oval(p, 0.7, 0.3, 0.12, 0.09, 0.3); rrect(p, 0.35, 0.2, 0.05, 0.6, 0.02); rrect(p, 0.77, 0.3, 0.05, 0.56, 0.02); poly(p, [[0.35, 0.8], [0.82, 0.9], [0.82, 0.78], [0.35, 0.68]]); };
const crownShape = (p: Pen) => { poly(p, [[0.1, 0.16], [0.9, 0.16], [0.94, 0.72], [0.72, 0.5], [0.5, 0.82], [0.28, 0.5], [0.06, 0.72]]); circle(p, 0.06, 0.74, 0.05); circle(p, 0.5, 0.84, 0.05); circle(p, 0.94, 0.74, 0.05); };

/** Every pop-up, painted from the back to the front. The cut line is traced from the paint, so the two always match. */
export const CUTOUTS: Record<PropId, (g: G) => void> = {
  heart: (g) => { g.fill("#FF7FA3", (p) => heart(p, 0.5, 0.46, 0.84)); g.fill("#FFB3C7", (p) => heart(p, 0.5, 0.5, 0.56)); shine(g, 0.3, 0.68, 0.07, 0.035); },
  hearts: (g) => {
    g.fill("#FF7FA3", (p) => heart(p, 0.4, 0.4, 0.66)); shine(g, 0.24, 0.55, 0.05, 0.028);
    g.fill("#C3A6FF", (p) => heart(p, 0.72, 0.62, 0.44)); shine(g, 0.63, 0.72, 0.035, 0.02);
  },
  flower: (g) => {
    g.fill("#7FC8A9", (p) => { bar(p, 0.5, 0.02, 0.5, 0.64, 0.045); oval(p, 0.4, 0.22, 0.11, 0.045, 0.6); });
    g.fill("#FF9EB5", (p) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + Math.PI / 2; oval(p, 0.5 + Math.cos(a) * 0.14, 0.64 + Math.sin(a) * 0.14, 0.12, 0.108, a); } });
    g.fill("#FFD166", (p) => circle(p, 0.5, 0.64, 0.1));
    g.face(0.5, 0.65, 0.9);
  },
  tulip: (g) => {
    g.fill("#7FC8A9", (p) => { bar(p, 0.5, 0.02, 0.5, 0.6, 0.045); oval(p, 0.38, 0.24, 0.14, 0.05, 0.9); oval(p, 0.62, 0.3, 0.13, 0.045, -0.9); });
    g.fill("#F06B8B", (p) => { p.moveTo(0.3, 0.86); p.lineTo(0.4, 0.76); p.lineTo(0.5, 0.88); p.lineTo(0.6, 0.76); p.lineTo(0.7, 0.86); p.bezierCurveTo(0.74, 0.62, 0.64, 0.5, 0.5, 0.5); p.bezierCurveTo(0.36, 0.5, 0.26, 0.62, 0.3, 0.86); p.closePath(); });
    g.fill("#FF9EB5", (p) => { p.moveTo(0.4, 0.76); p.lineTo(0.5, 0.88); p.lineTo(0.6, 0.76); p.bezierCurveTo(0.6, 0.6, 0.4, 0.6, 0.4, 0.76); p.closePath(); });
    shine(g, 0.36, 0.7, 0.03, 0.07, 0.2);
  },
  daisy: (g) => {
    g.fill("#7FC8A9", (p) => { bar(p, 0.5, 0.02, 0.5, 0.62, 0.045); oval(p, 0.4, 0.22, 0.11, 0.045, 0.6); });
    g.fill("#FFFFFF", (p) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + Math.PI / 2; oval(p, 0.5 + Math.cos(a) * 0.17, 0.62 + Math.sin(a) * 0.17, 0.15, 0.063, a); } });
    g.stroke("rgba(59,47,74,0.12)", 0.006, (p) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + Math.PI / 2; oval(p, 0.5 + Math.cos(a) * 0.17, 0.62 + Math.sin(a) * 0.17, 0.15, 0.063, a); } });
    g.fill("#FFC93C", (p) => circle(p, 0.5, 0.62, 0.1));
    g.face(0.5, 0.63, 0.85);
  },
  star: (g) => { g.fill("#FFD166", (p) => star(p, 0.5, 0.48, 0.46, 0.22)); g.fill("#FFE7A3", (p) => star(p, 0.5, 0.5, 0.3, 0.15)); g.face(0.5, 0.47, 1.3); },
  moon: (g) => {
    g.fill("#FFE08A", (p) => { p.moveTo(0.62, 0.94); p.bezierCurveTo(0.18, 0.96, 0.02, 0.4, 0.4, 0.12); p.bezierCurveTo(0.58, 0.0, 0.84, 0.06, 0.92, 0.22); p.bezierCurveTo(0.6, 0.12, 0.34, 0.42, 0.46, 0.68); p.bezierCurveTo(0.52, 0.82, 0.6, 0.9, 0.62, 0.94); p.closePath(); });
    g.fill("#FFD166", (p) => star(p, 0.78, 0.74, 0.12, 0.05));
    g.face(0.27, 0.45, 0.9, { sleepy: true });
  },
  sun: (g) => {
    g.fill("#FFB38A", (p) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; oval(p, 0.5 + Math.cos(a) * 0.34, 0.52 + Math.sin(a) * 0.34, 0.09, 0.05, a); } });
    g.fill("#FFD166", (p) => circle(p, 0.5, 0.52, 0.28)); shine(g, 0.4, 0.64, 0.06, 0.03); g.face(0.5, 0.5, 1.4);
  },
  cloud: (g) => {
    g.fill("#FFFFFF", (p) => { circle(p, 0.28, 0.4, 0.17); circle(p, 0.5, 0.52, 0.23); circle(p, 0.73, 0.42, 0.17); rrect(p, 0.16, 0.22, 0.7, 0.2, 0.1); });
    g.fill("rgba(156,203,240,0.35)", (p) => rrect(p, 0.18, 0.22, 0.66, 0.06, 0.03));
    g.face(0.5, 0.42, 1.3);
  },
  rainbow: (g) => {
    const band = (r0: number, r1: number, c: string) => g.fill(c, (p) => { p.moveTo(0.5 - r1, 0.2); p.arc(0.5, 0.2, r1, Math.PI, 0, true); p.lineTo(0.5 + r0, 0.2); p.arc(0.5, 0.2, r0, 0, Math.PI); p.closePath(); });
    band(0.37, 0.44, "#FF9EB5"); band(0.3, 0.37, "#FFD166"); band(0.24, 0.3, "#9CCBF0");
    g.fill("#FFFFFF", (p) => { circle(p, 0.14, 0.16, 0.1); circle(p, 0.26, 0.14, 0.09); circle(p, 0.86, 0.16, 0.1); circle(p, 0.74, 0.14, 0.09); });
  },
  balloon: (g) => {
    g.fill("#B9A6E8", (p) => bar(p, 0.5, 0.33, 0.47, 0.02, 0.022));
    g.fill("#FF8FAB", (p) => { oval(p, 0.5, 0.64, 0.25, 0.3); poly(p, [[0.46, 0.32], [0.54, 0.32], [0.5, 0.36]]); });
    shine(g, 0.4, 0.76, 0.05, 0.09, 0.4); g.fill("rgba(255,255,255,0.6)", (p) => heart(p, 0.58, 0.56, 0.12));
  },
  gift: (g) => {
    g.fill("#C3A6FF", (p) => rrect(p, 0.18, 0.04, 0.64, 0.5, 0.04));
    g.fill("#D8C8FF", (p) => rrect(p, 0.12, 0.52, 0.76, 0.14, 0.04));
    g.fill("#FF8FAB", (p) => { rrect(p, 0.45, 0.04, 0.1, 0.62, 0.02); oval(p, 0.38, 0.74, 0.13, 0.08, 0.5); oval(p, 0.62, 0.74, 0.13, 0.08, -0.5); circle(p, 0.5, 0.7, 0.05); });
  },
  cake: (g) => {
    g.fill("#FFE4D1", (p) => rrect(p, 0.12, 0.04, 0.76, 0.3, 0.06));
    g.fill("#FFC8D6", (p) => rrect(p, 0.24, 0.32, 0.52, 0.24, 0.06));
    g.fill("#FFFFFF", (p) => { for (let i = 0; i < 6; i++) circle(p, 0.18 + i * 0.128, 0.32, 0.06); for (let i = 0; i < 4; i++) circle(p, 0.3 + i * 0.133, 0.55, 0.05); });
    g.fill("#9CCBF0", (p) => rrect(p, 0.475, 0.55, 0.05, 0.16, 0.02));
    g.fill("#FFB347", (p) => oval(p, 0.5, 0.79, 0.045, 0.08)); g.fill("#FFE08A", (p) => oval(p, 0.5, 0.77, 0.02, 0.04));
    g.fill("#FF7FA3", (p) => { for (let i = 0; i < 5; i++) circle(p, 0.2 + i * 0.15, 0.18, 0.025); });
  },
  cupcake: (g) => {
    g.fill("#9CCBF0", (p) => poly(p, [[0.24, 0.5], [0.76, 0.5], [0.68, 0.04], [0.32, 0.04]]));
    g.stroke("rgba(255,255,255,0.7)", 0.02, (p) => { for (let i = 1; i < 5; i++) { p.moveTo(0.24 + i * 0.104, 0.48); p.lineTo(0.32 + i * 0.072, 0.06); } });
    g.fill("#FFF3F6", (p) => { circle(p, 0.34, 0.56, 0.14); circle(p, 0.66, 0.56, 0.14); circle(p, 0.5, 0.66, 0.17); });
    g.fill("#F06B6B", (p) => circle(p, 0.5, 0.88, 0.07)); shine(g, 0.48, 0.9, 0.02, 0.012);
    const sp = ["#FFD166", "#7FC8A9", "#C3A6FF", "#FF8FAB"];
    for (let i = 0; i < 8; i++) g.fill(sp[i % 4], (p) => oval(p, 0.3 + ((i * 37) % 40) / 100, 0.55 + ((i * 23) % 22) / 100, 0.02, 0.008, i));
    g.face(0.5, 0.3, 1.1);
  },
  ring: (g) => {
    g.fill("#FFD166", (p) => { circle(p, 0.5, 0.36, 0.3); hole(p, 0.5, 0.36, 0.21); }); g.stroke("#FFE7A3", 0.025, (p) => { p.moveTo(0.5 + 0.255 * Math.cos(2.8), 0.36 + 0.255 * Math.sin(2.8)); p.arc(0.5, 0.36, 0.255, 2.8, 2.1, true); });
    g.fill("#BFE6FF", (p) => poly(p, [[0.36, 0.72], [0.42, 0.82], [0.58, 0.82], [0.64, 0.72], [0.5, 0.6]]));
    g.stroke("#FFFFFF", 0.012, (p) => { p.moveTo(0.36, 0.72); p.lineTo(0.64, 0.72); p.moveTo(0.46, 0.82); p.lineTo(0.5, 0.6); p.lineTo(0.54, 0.82); });
    g.fill("#FFFFFF", (p) => sparkle4(p, 0.74, 0.86, 0.07));
  },
  letter: (g) => {
    g.fill("#FFF3DC", (p) => rrect(p, 0.1, 0.14, 0.8, 0.56, 0.05));
    g.stroke("#E7C9A0", 0.018, (p) => { p.moveTo(0.12, 0.68); p.lineTo(0.5, 0.4); p.lineTo(0.88, 0.68); p.moveTo(0.12, 0.16); p.lineTo(0.4, 0.44); p.moveTo(0.88, 0.16); p.lineTo(0.6, 0.44); });
    g.fill("#F06B8B", (p) => heart(p, 0.5, 0.42, 0.2));
  },
  bear: (g) => {
    g.fill("#C9926A", (p) => { circle(p, 0.26, 0.72, 0.12); circle(p, 0.74, 0.72, 0.12); rrect(p, 0.24, 0.04, 0.52, 0.2, 0.08); });
    g.fill("#F2C6A0", (p) => { circle(p, 0.26, 0.72, 0.06); circle(p, 0.74, 0.72, 0.06); });
    g.fill("#D9A877", (p) => oval(p, 0.5, 0.46, 0.36, 0.32));
    g.fill("#FFF3E6", (p) => oval(p, 0.5, 0.38, 0.13, 0.1));
    g.fill("#3B2F4A", (p) => oval(p, 0.5, 0.42, 0.035, 0.025));
    g.face(0.5, 0.5, 1.6);
  },
  cat: (g) => {
    g.fill("#FFB38A", (p) => { poly(p, [[0.18, 0.5], [0.2, 0.9], [0.44, 0.7]]); poly(p, [[0.82, 0.5], [0.8, 0.9], [0.56, 0.7]]); rrect(p, 0.26, 0.04, 0.48, 0.2, 0.08); });
    g.fill("#FFD9C4", (p) => { poly(p, [[0.24, 0.6], [0.25, 0.8], [0.38, 0.68]]); poly(p, [[0.76, 0.6], [0.75, 0.8], [0.62, 0.68]]); });
    g.fill("#FFC29C", (p) => oval(p, 0.5, 0.44, 0.36, 0.3));
    g.fill("#FFA06E", (p) => { oval(p, 0.5, 0.7, 0.05, 0.04); oval(p, 0.4, 0.68, 0.03, 0.03); oval(p, 0.6, 0.68, 0.03, 0.03); });
    g.stroke("#3B2F4A", 0.008, (p) => { p.moveTo(0.18, 0.4); p.lineTo(0.32, 0.42); p.moveTo(0.18, 0.34); p.lineTo(0.32, 0.38); p.moveTo(0.82, 0.4); p.lineTo(0.68, 0.42); p.moveTo(0.82, 0.34); p.lineTo(0.68, 0.38); });
    g.face(0.5, 0.46, 1.6);
  },
  bunny: (g) => {
    g.fill("#FFFFFF", (p) => { oval(p, 0.38, 0.76, 0.08, 0.2, 0.15); oval(p, 0.62, 0.76, 0.08, 0.2, -0.15); oval(p, 0.5, 0.38, 0.32, 0.28); rrect(p, 0.28, 0.04, 0.44, 0.18, 0.08); });
    g.fill("#FFC8D6", (p) => { oval(p, 0.38, 0.76, 0.04, 0.14, 0.15); oval(p, 0.62, 0.76, 0.04, 0.14, -0.15); });
    g.stroke("rgba(59,47,74,0.15)", 0.008, (p) => oval(p, 0.5, 0.38, 0.32, 0.28));
    g.face(0.5, 0.4, 1.5);
  },
  house: (g) => {
    g.fill("#FFF3DC", (p) => rrect(p, 0.18, 0.04, 0.64, 0.46, 0.03));
    g.fill("#F06B8B", (p) => { poly(p, [[0.08, 0.48], [0.5, 0.9], [0.92, 0.48]]); });
    g.fill("#B9A6E8", (p) => rrect(p, 0.66, 0.66, 0.1, 0.18, 0.02));
    g.fill("#C9926A", (p) => rrect(p, 0.42, 0.04, 0.16, 0.26, 0.06));
    g.fill("#9CCBF0", (p) => { rrect(p, 0.24, 0.24, 0.12, 0.12, 0.02); rrect(p, 0.64, 0.24, 0.12, 0.12, 0.02); });
    g.fill("#FFFFFF", (p) => heart(p, 0.5, 0.66, 0.12));
  },
  tree: (g) => {
    g.fill("#C9926A", (p) => rrect(p, 0.44, 0.02, 0.12, 0.4, 0.03));
    g.fill("#9CCF7A", (p) => { circle(p, 0.36, 0.56, 0.18); circle(p, 0.64, 0.56, 0.18); circle(p, 0.5, 0.72, 0.22); });
    g.fill("#F06B6B", (p) => { circle(p, 0.36, 0.6, 0.035); circle(p, 0.6, 0.78, 0.035); circle(p, 0.68, 0.5, 0.035); });
    shine(g, 0.42, 0.84, 0.06, 0.03);
  },
  xmas: (g) => {
    g.fill("#C9926A", (p) => rrect(p, 0.44, 0.02, 0.12, 0.12, 0.02));
    g.fill("#7FC8A9", (p) => { poly(p, [[0.14, 0.12], [0.86, 0.12], [0.5, 0.5]]); poly(p, [[0.2, 0.36], [0.8, 0.36], [0.5, 0.7]]); poly(p, [[0.28, 0.58], [0.72, 0.58], [0.5, 0.86]]); });
    g.fill("#FFD166", (p) => star(p, 0.5, 0.88, 0.09, 0.04));
    const c = ["#FF8FAB", "#FFD166", "#9CCBF0", "#FFFFFF"];
    [[0.34, 0.2], [0.6, 0.26], [0.44, 0.46], [0.62, 0.5], [0.5, 0.66], [0.4, 0.34]].forEach(([x, y], i) => g.fill(c[i % 4], (p) => circle(p, x, y, 0.03)));
  },
  snow: (g) => {
    g.fill("#BFE6FF", (p) => snowShape(p));
    g.fill("#FFFFFF", (p) => circle(p, 0.5, 0.5, 0.05));
  },
  sparkle: (g) => { g.fill("#FFD166", (p) => sparkle4(p, 0.44, 0.44, 0.4)); g.fill("#FFE7A3", (p) => sparkle4(p, 0.44, 0.44, 0.2)); g.fill("#C3A6FF", (p) => sparkle4(p, 0.8, 0.82, 0.14)); },
  music: (g) => g.fill("#8E7CC3", (p) => musicShape(p)),
  rice: (g) => {
    g.fill("#E8607A", (p) => { bar(p, 0.62, 0.5, 0.9, 0.92, 0.035); bar(p, 0.68, 0.48, 0.96, 0.86, 0.035); });
    g.fill("#FFFFFF", (p) => oval(p, 0.5, 0.44, 0.36, 0.16));
    g.stroke("rgba(59,47,74,0.12)", 0.006, (p) => { for (let i = 0; i < 9; i++) oval(p, 0.24 + i * 0.065, 0.44 + ((i * 17) % 10) / 100, 0.022, 0.012, i); });
    g.fill("#9CCBF0", (p) => { p.moveTo(0.1, 0.42); p.lineTo(0.9, 0.42); p.bezierCurveTo(0.88, 0.16, 0.7, 0.06, 0.5, 0.06); p.bezierCurveTo(0.3, 0.06, 0.12, 0.16, 0.1, 0.42); p.closePath(); });
    g.fill("#FFFFFF", (p) => { circle(p, 0.3, 0.26, 0.03); circle(p, 0.5, 0.22, 0.03); circle(p, 0.7, 0.26, 0.03); });
    g.face(0.5, 0.34, 0.9);
  },
  boba: (g) => {
    g.fill("#FF8FAB", (p) => bar(p, 0.56, 0.7, 0.64, 0.98, 0.06));
    g.fill("#F2D2B0", (p) => poly(p, [[0.26, 0.66], [0.74, 0.66], [0.68, 0.04], [0.32, 0.04]]));
    g.fill("rgba(255,255,255,0.85)", (p) => { p.moveTo(0.22, 0.66); p.lineTo(0.78, 0.66); p.bezierCurveTo(0.78, 0.84, 0.22, 0.84, 0.22, 0.66); p.closePath(); });
    g.fill("#5A3A2E", (p) => { for (let i = 0; i < 7; i++) circle(p, 0.36 + (i % 4) * 0.09 + (i > 3 ? 0.045 : 0), 0.1 + (i > 3 ? 0.07 : 0), 0.032); });
    g.face(0.5, 0.42, 1.1);
  },
  coffee: (g) => {
    g.fill("#9CCBF0", (p) => { rrect(p, 0.16, 0.04, 0.54, 0.56, 0.08); circle(p, 0.72, 0.34, 0.15); hole(p, 0.755, 0.34, 0.07); });
    g.fill("#FFFFFF", (p) => rrect(p, 0.2, 0.5, 0.46, 0.06, 0.03));
    g.fill("#FF8FAB", (p) => { heart(p, 0.36, 0.78, 0.16); heart(p, 0.54, 0.86, 0.12); });
    g.face(0.43, 0.3, 1.2);
  },
  gradcap: (g) => {
    g.fill("#4A4458", (p) => { p.moveTo(0.24, 0.52); p.lineTo(0.24, 0.3); p.bezierCurveTo(0.34, 0.16, 0.66, 0.16, 0.76, 0.3); p.lineTo(0.76, 0.52); p.closePath(); });
    g.fill("#5E5670", (p) => poly(p, [[0.04, 0.6], [0.5, 0.82], [0.96, 0.6], [0.5, 0.4]]));
    g.fill("#FFD166", (p) => { bar(p, 0.5, 0.61, 0.86, 0.54, 0.025); bar(p, 0.86, 0.56, 0.86, 0.28, 0.025); oval(p, 0.86, 0.24, 0.04, 0.07); circle(p, 0.5, 0.61, 0.03); });
  },
  crown: (g) => {
    g.fill("#FFD166", (p) => crownShape(p));
    g.fill("#FFE7A3", (p) => rrect(p, 0.1, 0.16, 0.8, 0.12, 0.02));
    g.fill("#FF8FAB", (p) => circle(p, 0.5, 0.38, 0.06)); g.fill("#9CCBF0", (p) => { circle(p, 0.26, 0.32, 0.045); circle(p, 0.74, 0.32, 0.045); });
  },
  butterfly: (g) => {
    g.fill("#C3A6FF", (p) => { oval(p, 0.3, 0.62, 0.2, 0.22, 0.4); oval(p, 0.7, 0.62, 0.2, 0.22, -0.4); });
    g.fill("#FF9EB5", (p) => { oval(p, 0.34, 0.3, 0.14, 0.15, -0.3); oval(p, 0.66, 0.3, 0.14, 0.15, 0.3); });
    g.fill("rgba(255,255,255,0.7)", (p) => { circle(p, 0.28, 0.66, 0.06); circle(p, 0.72, 0.66, 0.06); circle(p, 0.34, 0.28, 0.04); circle(p, 0.66, 0.28, 0.04); });
    g.fill("#4A4458", (p) => oval(p, 0.5, 0.46, 0.05, 0.3));
    g.stroke("#4A4458", 0.014, (p) => { p.moveTo(0.48, 0.74); p.quadraticCurveTo(0.44, 0.86, 0.38, 0.9); p.moveTo(0.52, 0.74); p.quadraticCurveTo(0.56, 0.86, 0.62, 0.9); });
  },
  camera: (g) => {
    g.fill("#FFB38A", (p) => rrect(p, 0.2, 0.66, 0.2, 0.1, 0.03));
    g.fill("#FFC8D6", (p) => rrect(p, 0.08, 0.14, 0.84, 0.56, 0.08));
    g.fill("#FFFFFF", (p) => circle(p, 0.5, 0.42, 0.2));
    g.fill("#6E8FD8", (p) => circle(p, 0.5, 0.42, 0.14)); shine(g, 0.45, 0.48, 0.04, 0.025);
    g.fill("#FFE08A", (p) => rrect(p, 0.74, 0.58, 0.1, 0.06, 0.02));
    g.fill("#FFFFFF", (p) => heart(p, 0.2, 0.58, 0.1));
  },
  ...MORE,
};
