"use client";
// Paper for the pop-up book: every pop-up is a flat cut-out drawn once as a path. The same path becomes
// the 3D outline (a thin extrusion with white paper edges) and the printed face (a canvas texture whose
// UVs line up with the outline), so the illustration always matches the cut. Page prints, the cover,
// labels, polaroids and the ticket are canvas textures too. All drawings are our own.

import { shadeFold } from "../three/paperFold";
import * as THREE from "three";
import { COVER_BY_ID, FONTS, daysSince, type AskDoc, type AskPage, type FontId, type PatternId, type PropId, type Ticket } from "@/lib/ask";

/* ------------------------------------------------------------------ pen: one path API for THREE.Shape and canvas */

export interface Pen {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void;
  bezierCurveTo(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): void;
  arc(x: number, y: number, r: number, a0: number, a1: number, ccw?: boolean): void;
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw?: boolean): void;
  closePath(): void;
}

/** Records a path as THREE shapes. Every moveTo starts a new solid; `hole()` makes the next sub-path a hole. */
class ShapePen implements Pen {
  shapes: THREE.Shape[] = [];
  private cur: THREE.Path | null = null;
  private holeNext = false;
  moveTo(x: number, y: number) {
    if (this.holeNext && this.shapes.length) {
      const h = new THREE.Path();
      this.shapes[this.shapes.length - 1].holes.push(h);
      this.cur = h;
      this.holeNext = false;
    } else {
      const s = new THREE.Shape();
      this.shapes.push(s);
      this.cur = s;
    }
    this.cur.moveTo(x, y);
  }
  hole() { this.holeNext = true; }
  private c() { if (!this.cur) this.moveTo(0, 0); return this.cur!; }
  lineTo(x: number, y: number) { this.c().lineTo(x, y); }
  quadraticCurveTo(cx: number, cy: number, x: number, y: number) { this.c().quadraticCurveTo(cx, cy, x, y); }
  bezierCurveTo(a: number, b: number, c: number, d: number, x: number, y: number) { this.c().bezierCurveTo(a, b, c, d, x, y); }
  arc(x: number, y: number, r: number, a0: number, a1: number, ccw = false) { this.c().absarc(x, y, r, a0, a1, ccw); }
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw = false) { this.c().absellipse(x, y, rx, ry, a0, a1, ccw, rot); }
  closePath() { this.cur?.closePath(); }
}

/** Canvas counterpart: solids and holes kept apart so overlapping solids stay filled. */
class CanvasPen implements Pen {
  solid = new Path2D();
  holes = new Path2D();
  private t: Path2D = this.solid;
  hole() { this.t = this.holes; }
  moveTo(x: number, y: number) { this.t.moveTo(x, y); }
  lineTo(x: number, y: number) { this.t.lineTo(x, y); }
  quadraticCurveTo(cx: number, cy: number, x: number, y: number) { this.t.quadraticCurveTo(cx, cy, x, y); }
  bezierCurveTo(a: number, b: number, c: number, d: number, x: number, y: number) { this.t.bezierCurveTo(a, b, c, d, x, y); }
  arc(x: number, y: number, r: number, a0: number, a1: number, ccw = false) { this.t.arc(x, y, r, a0, a1, ccw); }
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw = false) { this.t.ellipse(x, y, rx, ry, rot, a0, a1, ccw); }
  closePath() { this.t.closePath(); if (this.t === this.holes) this.t = this.solid; }
}

type HolePen = Pen & { hole(): void };
type Outline = (p: HolePen) => void;

/* ------------------------------------------------------------------ shape helpers (unit square, y up) */

const TAU = Math.PI * 2;
const circle = (p: Pen, x: number, y: number, r: number) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); p.closePath(); };
const oval = (p: Pen, x: number, y: number, rx: number, ry: number, rot = 0) => {
  p.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  p.ellipse(x, y, rx, ry, rot, 0, TAU);
  p.closePath();
};
const poly = (p: Pen, pts: [number, number][]) => { p.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) p.lineTo(x, y); p.closePath(); };
const rrect = (p: Pen, x: number, y: number, w: number, h: number, r: number) => {
  r = Math.min(r, w / 2, h / 2);
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  p.closePath();
};
/** heart with its bottom tip at (cx, cy - s/2), s = overall size */
const heart = (p: Pen, cx: number, cy: number, s: number) => {
  const k = s / 0.84, X = (u: number) => cx + (u - 0.5) * k, Y = (v: number) => cy + (v - 0.5) * k;
  p.moveTo(X(0.5), Y(0.08));
  p.bezierCurveTo(X(0.12), Y(0.36), X(0.02), Y(0.62), X(0.2), Y(0.82));
  p.bezierCurveTo(X(0.34), Y(0.96), X(0.48), Y(0.88), X(0.5), Y(0.74));
  p.bezierCurveTo(X(0.52), Y(0.88), X(0.66), Y(0.96), X(0.8), Y(0.82));
  p.bezierCurveTo(X(0.98), Y(0.62), X(0.88), Y(0.36), X(0.5), Y(0.08));
  p.closePath();
};
const star = (p: Pen, cx: number, cy: number, R: number, r: number, n = 5, rot = Math.PI / 2) => {
  const pts: [number, number][] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n, rr = i % 2 ? r : R;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  poly(p, pts);
};
const bar = (p: Pen, x0: number, y0: number, x1: number, y1: number, w: number) => {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * w / 2, ny = (dx / l) * w / 2;
  poly(p, [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]);
};
const sparkle4 = (p: Pen, cx: number, cy: number, R: number) => {
  const k = R * 0.18;
  p.moveTo(cx, cy + R);
  p.quadraticCurveTo(cx + k, cy + k, cx + R, cy);
  p.quadraticCurveTo(cx + k, cy - k, cx, cy - R);
  p.quadraticCurveTo(cx - k, cy - k, cx - R, cy);
  p.quadraticCurveTo(cx - k, cy + k, cx, cy + R);
  p.closePath();
};

/* ------------------------------------------------------------------ painter */

interface G {
  ctx: CanvasRenderingContext2D;
  fill: (color: string, f: (p: Pen) => void) => void;
  stroke: (color: string, w: number, f: (p: Pen) => void) => void;
  face: (cx: number, cy: number, s: number, opts?: { sleepy?: boolean }) => void;
}

function painter(ctx: CanvasRenderingContext2D): G {
  const path = (f: (p: Pen) => void) => {
    const pen = new CanvasPen();
    f(pen as unknown as Pen);
    return pen;
  };
  const fill = (color: string, f: (p: Pen) => void) => {
    const pen = path(f);
    ctx.fillStyle = color;
    ctx.fill(pen.solid);
  };
  const stroke = (color: string, w: number, f: (p: Pen) => void) => {
    const pen = path(f);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(pen.solid);
  };
  const face = (cx: number, cy: number, s: number, opts: { sleepy?: boolean } = {}) => {
    const ink = "#3B2F4A";
    if (opts.sleepy) {
      stroke(ink, 0.016 * s, (p) => {
        p.moveTo(cx - 0.1 * s, cy + 0.005 * s); p.quadraticCurveTo(cx - 0.07 * s, cy - 0.03 * s, cx - 0.04 * s, cy + 0.005 * s);
        p.moveTo(cx + 0.04 * s, cy + 0.005 * s); p.quadraticCurveTo(cx + 0.07 * s, cy - 0.03 * s, cx + 0.1 * s, cy + 0.005 * s);
      });
    } else {
      fill(ink, (p) => { circle(p, cx - 0.07 * s, cy, 0.022 * s); circle(p, cx + 0.07 * s, cy, 0.022 * s); });
    }
    fill("rgba(255,120,150,0.55)", (p) => { oval(p, cx - 0.12 * s, cy - 0.045 * s, 0.035 * s, 0.022 * s); oval(p, cx + 0.12 * s, cy - 0.045 * s, 0.035 * s, 0.022 * s); });
    stroke(ink, 0.014 * s, (p) => { p.moveTo(cx - 0.03 * s, cy - 0.05 * s); p.quadraticCurveTo(cx, cy - 0.085 * s, cx + 0.03 * s, cy - 0.05 * s); });
  };
  return { ctx, fill, stroke, face };
}

const shine = (g: G, x: number, y: number, rx: number, ry: number, rot = -0.6) => g.fill("rgba(255,255,255,0.6)", (p) => oval(p, x, y, rx, ry, rot));

/* ------------------------------------------------------------------ the pop-ups */

interface PropArt { outline: Outline; paint: (g: G) => void }

const flowerOutline = (p: HolePen, petals: number, cx: number, cy: number, pr: number, pd: number, cr: number) => {
  bar(p, 0.5, 0.02, 0.5, cy, 0.045);
  oval(p, 0.4, 0.22, 0.11, 0.045, 0.6);
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU + Math.PI / 2;
    oval(p, cx + Math.cos(a) * pd, cy + Math.sin(a) * pd, pr, pr * (petals > 6 ? 0.42 : 0.9), a);
  }
  circle(p, cx, cy, cr);
};

const ART: Record<PropId, PropArt> = {
  heart: {
    outline: (p) => heart(p, 0.5, 0.46, 0.84),
    paint: (g) => { g.fill("#FF7FA3", (p) => heart(p, 0.5, 0.46, 0.84)); g.fill("#FFB3C7", (p) => heart(p, 0.5, 0.5, 0.56)); shine(g, 0.3, 0.68, 0.07, 0.035); },
  },
  hearts: {
    outline: (p) => { heart(p, 0.4, 0.4, 0.66); heart(p, 0.72, 0.62, 0.44); },
    paint: (g) => {
      g.fill("#FF7FA3", (p) => heart(p, 0.4, 0.4, 0.66)); shine(g, 0.24, 0.55, 0.05, 0.028);
      g.fill("#C3A6FF", (p) => heart(p, 0.72, 0.62, 0.44)); shine(g, 0.63, 0.72, 0.035, 0.02);
    },
  },
  flower: {
    outline: (p) => flowerOutline(p, 5, 0.5, 0.64, 0.12, 0.14, 0.1),
    paint: (g) => {
      g.fill("#7FC8A9", (p) => { bar(p, 0.5, 0.02, 0.5, 0.64, 0.045); oval(p, 0.4, 0.22, 0.11, 0.045, 0.6); });
      g.fill("#FF9EB5", (p) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + Math.PI / 2; oval(p, 0.5 + Math.cos(a) * 0.14, 0.64 + Math.sin(a) * 0.14, 0.12, 0.108, a); } });
      g.fill("#FFD166", (p) => circle(p, 0.5, 0.64, 0.1));
      g.face(0.5, 0.65, 0.9);
    },
  },
  tulip: {
    outline: (p) => {
      bar(p, 0.5, 0.02, 0.5, 0.6, 0.045);
      oval(p, 0.38, 0.24, 0.14, 0.05, 0.9); oval(p, 0.62, 0.3, 0.13, 0.045, -0.9);
      p.moveTo(0.3, 0.86); p.lineTo(0.4, 0.76); p.lineTo(0.5, 0.88); p.lineTo(0.6, 0.76); p.lineTo(0.7, 0.86);
      p.bezierCurveTo(0.74, 0.62, 0.64, 0.5, 0.5, 0.5); p.bezierCurveTo(0.36, 0.5, 0.26, 0.62, 0.3, 0.86); p.closePath();
    },
    paint: (g) => {
      g.fill("#7FC8A9", (p) => { bar(p, 0.5, 0.02, 0.5, 0.6, 0.045); oval(p, 0.38, 0.24, 0.14, 0.05, 0.9); oval(p, 0.62, 0.3, 0.13, 0.045, -0.9); });
      g.fill("#F06B8B", (p) => { p.moveTo(0.3, 0.86); p.lineTo(0.4, 0.76); p.lineTo(0.5, 0.88); p.lineTo(0.6, 0.76); p.lineTo(0.7, 0.86); p.bezierCurveTo(0.74, 0.62, 0.64, 0.5, 0.5, 0.5); p.bezierCurveTo(0.36, 0.5, 0.26, 0.62, 0.3, 0.86); p.closePath(); });
      g.fill("#FF9EB5", (p) => { p.moveTo(0.4, 0.76); p.lineTo(0.5, 0.88); p.lineTo(0.6, 0.76); p.bezierCurveTo(0.6, 0.6, 0.4, 0.6, 0.4, 0.76); p.closePath(); });
      shine(g, 0.36, 0.7, 0.03, 0.07, 0.2);
    },
  },
  daisy: {
    outline: (p) => flowerOutline(p, 12, 0.5, 0.62, 0.15, 0.17, 0.1),
    paint: (g) => {
      g.fill("#7FC8A9", (p) => { bar(p, 0.5, 0.02, 0.5, 0.62, 0.045); oval(p, 0.4, 0.22, 0.11, 0.045, 0.6); });
      g.fill("#FFFFFF", (p) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + Math.PI / 2; oval(p, 0.5 + Math.cos(a) * 0.17, 0.62 + Math.sin(a) * 0.17, 0.15, 0.063, a); } });
      g.stroke("rgba(59,47,74,0.12)", 0.006, (p) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + Math.PI / 2; oval(p, 0.5 + Math.cos(a) * 0.17, 0.62 + Math.sin(a) * 0.17, 0.15, 0.063, a); } });
      g.fill("#FFC93C", (p) => circle(p, 0.5, 0.62, 0.1));
      g.face(0.5, 0.63, 0.85);
    },
  },
  star: {
    outline: (p) => star(p, 0.5, 0.48, 0.46, 0.22),
    paint: (g) => { g.fill("#FFD166", (p) => star(p, 0.5, 0.48, 0.46, 0.22)); g.fill("#FFE7A3", (p) => star(p, 0.5, 0.5, 0.3, 0.15)); g.face(0.5, 0.47, 1.3); },
  },
  moon: {
    outline: (p) => {
      p.moveTo(0.62, 0.94);
      p.bezierCurveTo(0.18, 0.96, 0.02, 0.4, 0.4, 0.12);
      p.bezierCurveTo(0.58, 0.0, 0.84, 0.06, 0.92, 0.22);
      p.bezierCurveTo(0.6, 0.12, 0.34, 0.42, 0.46, 0.68);
      p.bezierCurveTo(0.52, 0.82, 0.6, 0.9, 0.62, 0.94);
      p.closePath();
      star(p, 0.78, 0.74, 0.12, 0.05);
    },
    paint: (g) => {
      g.fill("#FFE08A", (p) => { p.moveTo(0.62, 0.94); p.bezierCurveTo(0.18, 0.96, 0.02, 0.4, 0.4, 0.12); p.bezierCurveTo(0.58, 0.0, 0.84, 0.06, 0.92, 0.22); p.bezierCurveTo(0.6, 0.12, 0.34, 0.42, 0.46, 0.68); p.bezierCurveTo(0.52, 0.82, 0.6, 0.9, 0.62, 0.94); p.closePath(); });
      g.fill("#FFD166", (p) => star(p, 0.78, 0.74, 0.12, 0.05));
      g.face(0.27, 0.45, 0.9, { sleepy: true });
    },
  },
  sun: {
    outline: (p) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; oval(p, 0.5 + Math.cos(a) * 0.34, 0.52 + Math.sin(a) * 0.34, 0.09, 0.05, a); } circle(p, 0.5, 0.52, 0.28); },
    paint: (g) => {
      g.fill("#FFB38A", (p) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; oval(p, 0.5 + Math.cos(a) * 0.34, 0.52 + Math.sin(a) * 0.34, 0.09, 0.05, a); } });
      g.fill("#FFD166", (p) => circle(p, 0.5, 0.52, 0.28)); shine(g, 0.4, 0.64, 0.06, 0.03); g.face(0.5, 0.5, 1.4);
    },
  },
  cloud: {
    outline: (p) => { circle(p, 0.28, 0.4, 0.17); circle(p, 0.5, 0.52, 0.23); circle(p, 0.73, 0.42, 0.17); rrect(p, 0.16, 0.22, 0.7, 0.2, 0.1); },
    paint: (g) => {
      g.fill("#FFFFFF", (p) => { circle(p, 0.28, 0.4, 0.17); circle(p, 0.5, 0.52, 0.23); circle(p, 0.73, 0.42, 0.17); rrect(p, 0.16, 0.22, 0.7, 0.2, 0.1); });
      g.fill("rgba(156,203,240,0.35)", (p) => rrect(p, 0.18, 0.22, 0.66, 0.06, 0.03));
      g.face(0.5, 0.42, 1.3);
    },
  },
  rainbow: {
    outline: (p) => {
      p.moveTo(0.06, 0.2); p.arc(0.5, 0.2, 0.44, Math.PI, 0, true); p.lineTo(0.74, 0.2); p.arc(0.5, 0.2, 0.24, 0, Math.PI); p.closePath();
      circle(p, 0.14, 0.16, 0.1); circle(p, 0.26, 0.14, 0.09); circle(p, 0.86, 0.16, 0.1); circle(p, 0.74, 0.14, 0.09);
    },
    paint: (g) => {
      const band = (r0: number, r1: number, c: string) => g.fill(c, (p) => { p.moveTo(0.5 - r1, 0.2); p.arc(0.5, 0.2, r1, Math.PI, 0, true); p.lineTo(0.5 + r0, 0.2); p.arc(0.5, 0.2, r0, 0, Math.PI); p.closePath(); });
      band(0.37, 0.44, "#FF9EB5"); band(0.3, 0.37, "#FFD166"); band(0.24, 0.3, "#9CCBF0");
      g.fill("#FFFFFF", (p) => { circle(p, 0.14, 0.16, 0.1); circle(p, 0.26, 0.14, 0.09); circle(p, 0.86, 0.16, 0.1); circle(p, 0.74, 0.14, 0.09); });
    },
  },
  balloon: {
    outline: (p) => { oval(p, 0.5, 0.64, 0.25, 0.3); poly(p, [[0.46, 0.32], [0.54, 0.32], [0.5, 0.36]]); bar(p, 0.5, 0.33, 0.47, 0.02, 0.022); },
    paint: (g) => {
      g.fill("#B9A6E8", (p) => bar(p, 0.5, 0.33, 0.47, 0.02, 0.022));
      g.fill("#FF8FAB", (p) => { oval(p, 0.5, 0.64, 0.25, 0.3); poly(p, [[0.46, 0.32], [0.54, 0.32], [0.5, 0.36]]); });
      shine(g, 0.4, 0.76, 0.05, 0.09, 0.4); g.fill("rgba(255,255,255,0.6)", (p) => heart(p, 0.58, 0.56, 0.12));
    },
  },
  gift: {
    outline: (p) => { rrect(p, 0.18, 0.04, 0.64, 0.5, 0.04); rrect(p, 0.12, 0.52, 0.76, 0.14, 0.04); oval(p, 0.38, 0.74, 0.13, 0.08, 0.5); oval(p, 0.62, 0.74, 0.13, 0.08, -0.5); },
    paint: (g) => {
      g.fill("#C3A6FF", (p) => rrect(p, 0.18, 0.04, 0.64, 0.5, 0.04));
      g.fill("#D8C8FF", (p) => rrect(p, 0.12, 0.52, 0.76, 0.14, 0.04));
      g.fill("#FF8FAB", (p) => { rrect(p, 0.45, 0.04, 0.1, 0.62, 0.02); oval(p, 0.38, 0.74, 0.13, 0.08, 0.5); oval(p, 0.62, 0.74, 0.13, 0.08, -0.5); circle(p, 0.5, 0.7, 0.05); });
    },
  },
  cake: {
    outline: (p) => { rrect(p, 0.12, 0.04, 0.76, 0.3, 0.06); rrect(p, 0.24, 0.32, 0.52, 0.24, 0.06); rrect(p, 0.475, 0.55, 0.05, 0.16, 0.02); oval(p, 0.5, 0.79, 0.045, 0.08); },
    paint: (g) => {
      g.fill("#FFE4D1", (p) => rrect(p, 0.12, 0.04, 0.76, 0.3, 0.06));
      g.fill("#FFC8D6", (p) => rrect(p, 0.24, 0.32, 0.52, 0.24, 0.06));
      g.fill("#FFFFFF", (p) => { for (let i = 0; i < 6; i++) circle(p, 0.18 + i * 0.128, 0.32, 0.06); for (let i = 0; i < 4; i++) circle(p, 0.3 + i * 0.133, 0.55, 0.05); });
      g.fill("#9CCBF0", (p) => rrect(p, 0.475, 0.55, 0.05, 0.16, 0.02));
      g.fill("#FFB347", (p) => oval(p, 0.5, 0.79, 0.045, 0.08)); g.fill("#FFE08A", (p) => oval(p, 0.5, 0.77, 0.02, 0.04));
      g.fill("#FF7FA3", (p) => { for (let i = 0; i < 5; i++) circle(p, 0.2 + i * 0.15, 0.18, 0.025); });
    },
  },
  cupcake: {
    outline: (p) => { poly(p, [[0.24, 0.5], [0.76, 0.5], [0.68, 0.04], [0.32, 0.04]]); circle(p, 0.34, 0.56, 0.14); circle(p, 0.66, 0.56, 0.14); circle(p, 0.5, 0.66, 0.17); circle(p, 0.5, 0.88, 0.07); },
    paint: (g) => {
      g.fill("#9CCBF0", (p) => poly(p, [[0.24, 0.5], [0.76, 0.5], [0.68, 0.04], [0.32, 0.04]]));
      g.stroke("rgba(255,255,255,0.7)", 0.02, (p) => { for (let i = 1; i < 5; i++) { p.moveTo(0.24 + i * 0.104, 0.48); p.lineTo(0.32 + i * 0.072, 0.06); } });
      g.fill("#FFF3F6", (p) => { circle(p, 0.34, 0.56, 0.14); circle(p, 0.66, 0.56, 0.14); circle(p, 0.5, 0.66, 0.17); });
      g.fill("#F06B6B", (p) => circle(p, 0.5, 0.88, 0.07)); shine(g, 0.48, 0.9, 0.02, 0.012);
      const sp = ["#FFD166", "#7FC8A9", "#C3A6FF", "#FF8FAB"];
      for (let i = 0; i < 8; i++) g.fill(sp[i % 4], (p) => oval(p, 0.3 + ((i * 37) % 40) / 100, 0.55 + ((i * 23) % 22) / 100, 0.02, 0.008, i));
      g.face(0.5, 0.3, 1.1);
    },
  },
  ring: {
    outline: (p) => {
      circle(p, 0.5, 0.36, 0.3); p.hole(); circle(p, 0.5, 0.36, 0.22);
      poly(p, [[0.36, 0.72], [0.42, 0.82], [0.58, 0.82], [0.64, 0.72], [0.5, 0.6]]);
    },
    paint: (g) => {
      g.fill("#FFD166", (p) => circle(p, 0.5, 0.36, 0.3)); g.fill("#FFE7A3", (p) => { p.moveTo(0.27, 0.42); p.arc(0.5, 0.36, 0.24, Math.PI * 0.85, Math.PI * 0.55, true); });
      g.fill("#BFE6FF", (p) => poly(p, [[0.36, 0.72], [0.42, 0.82], [0.58, 0.82], [0.64, 0.72], [0.5, 0.6]]));
      g.stroke("#FFFFFF", 0.012, (p) => { p.moveTo(0.36, 0.72); p.lineTo(0.64, 0.72); p.moveTo(0.46, 0.82); p.lineTo(0.5, 0.6); p.lineTo(0.54, 0.82); });
      g.fill("#FFFFFF", (p) => sparkle4(p, 0.74, 0.86, 0.07));
    },
  },
  letter: {
    outline: (p) => rrect(p, 0.1, 0.14, 0.8, 0.56, 0.05),
    paint: (g) => {
      g.fill("#FFF3DC", (p) => rrect(p, 0.1, 0.14, 0.8, 0.56, 0.05));
      g.stroke("#E7C9A0", 0.018, (p) => { p.moveTo(0.12, 0.68); p.lineTo(0.5, 0.4); p.lineTo(0.88, 0.68); p.moveTo(0.12, 0.16); p.lineTo(0.4, 0.44); p.moveTo(0.88, 0.16); p.lineTo(0.6, 0.44); });
      g.fill("#F06B8B", (p) => heart(p, 0.5, 0.42, 0.2));
    },
  },
  bear: {
    outline: (p) => { circle(p, 0.26, 0.72, 0.12); circle(p, 0.74, 0.72, 0.12); oval(p, 0.5, 0.46, 0.36, 0.32); rrect(p, 0.24, 0.04, 0.52, 0.2, 0.08); },
    paint: (g) => {
      g.fill("#C9926A", (p) => { circle(p, 0.26, 0.72, 0.12); circle(p, 0.74, 0.72, 0.12); rrect(p, 0.24, 0.04, 0.52, 0.2, 0.08); });
      g.fill("#F2C6A0", (p) => { circle(p, 0.26, 0.72, 0.06); circle(p, 0.74, 0.72, 0.06); });
      g.fill("#D9A877", (p) => oval(p, 0.5, 0.46, 0.36, 0.32));
      g.fill("#FFF3E6", (p) => oval(p, 0.5, 0.38, 0.13, 0.1));
      g.fill("#3B2F4A", (p) => oval(p, 0.5, 0.42, 0.035, 0.025));
      g.face(0.5, 0.5, 1.6);
    },
  },
  cat: {
    outline: (p) => { poly(p, [[0.18, 0.5], [0.2, 0.9], [0.44, 0.7]]); poly(p, [[0.82, 0.5], [0.8, 0.9], [0.56, 0.7]]); oval(p, 0.5, 0.44, 0.36, 0.3); rrect(p, 0.26, 0.04, 0.48, 0.2, 0.08); },
    paint: (g) => {
      g.fill("#FFB38A", (p) => { poly(p, [[0.18, 0.5], [0.2, 0.9], [0.44, 0.7]]); poly(p, [[0.82, 0.5], [0.8, 0.9], [0.56, 0.7]]); rrect(p, 0.26, 0.04, 0.48, 0.2, 0.08); });
      g.fill("#FFD9C4", (p) => { poly(p, [[0.24, 0.6], [0.25, 0.8], [0.38, 0.68]]); poly(p, [[0.76, 0.6], [0.75, 0.8], [0.62, 0.68]]); });
      g.fill("#FFC29C", (p) => oval(p, 0.5, 0.44, 0.36, 0.3));
      g.fill("#FFA06E", (p) => { oval(p, 0.5, 0.7, 0.05, 0.04); oval(p, 0.4, 0.68, 0.03, 0.03); oval(p, 0.6, 0.68, 0.03, 0.03); });
      g.stroke("#3B2F4A", 0.008, (p) => { p.moveTo(0.18, 0.4); p.lineTo(0.32, 0.42); p.moveTo(0.18, 0.34); p.lineTo(0.32, 0.38); p.moveTo(0.82, 0.4); p.lineTo(0.68, 0.42); p.moveTo(0.82, 0.34); p.lineTo(0.68, 0.38); });
      g.face(0.5, 0.46, 1.6);
    },
  },
  bunny: {
    outline: (p) => { oval(p, 0.38, 0.76, 0.08, 0.2, 0.15); oval(p, 0.62, 0.76, 0.08, 0.2, -0.15); oval(p, 0.5, 0.38, 0.32, 0.28); rrect(p, 0.28, 0.04, 0.44, 0.18, 0.08); },
    paint: (g) => {
      g.fill("#FFFFFF", (p) => { oval(p, 0.38, 0.76, 0.08, 0.2, 0.15); oval(p, 0.62, 0.76, 0.08, 0.2, -0.15); oval(p, 0.5, 0.38, 0.32, 0.28); rrect(p, 0.28, 0.04, 0.44, 0.18, 0.08); });
      g.fill("#FFC8D6", (p) => { oval(p, 0.38, 0.76, 0.04, 0.14, 0.15); oval(p, 0.62, 0.76, 0.04, 0.14, -0.15); });
      g.stroke("rgba(59,47,74,0.15)", 0.008, (p) => oval(p, 0.5, 0.38, 0.32, 0.28));
      g.face(0.5, 0.4, 1.5);
    },
  },
  house: {
    outline: (p) => { rrect(p, 0.18, 0.04, 0.64, 0.46, 0.03); poly(p, [[0.08, 0.48], [0.5, 0.9], [0.92, 0.48]]); rrect(p, 0.66, 0.66, 0.1, 0.18, 0.02); },
    paint: (g) => {
      g.fill("#FFF3DC", (p) => rrect(p, 0.18, 0.04, 0.64, 0.46, 0.03));
      g.fill("#F06B8B", (p) => { poly(p, [[0.08, 0.48], [0.5, 0.9], [0.92, 0.48]]); });
      g.fill("#B9A6E8", (p) => rrect(p, 0.66, 0.66, 0.1, 0.18, 0.02));
      g.fill("#C9926A", (p) => rrect(p, 0.42, 0.04, 0.16, 0.26, 0.06));
      g.fill("#9CCBF0", (p) => { rrect(p, 0.24, 0.24, 0.12, 0.12, 0.02); rrect(p, 0.64, 0.24, 0.12, 0.12, 0.02); });
      g.fill("#FFFFFF", (p) => heart(p, 0.5, 0.66, 0.12));
    },
  },
  tree: {
    outline: (p) => { rrect(p, 0.44, 0.02, 0.12, 0.4, 0.03); circle(p, 0.36, 0.56, 0.18); circle(p, 0.64, 0.56, 0.18); circle(p, 0.5, 0.72, 0.22); },
    paint: (g) => {
      g.fill("#C9926A", (p) => rrect(p, 0.44, 0.02, 0.12, 0.4, 0.03));
      g.fill("#9CCF7A", (p) => { circle(p, 0.36, 0.56, 0.18); circle(p, 0.64, 0.56, 0.18); circle(p, 0.5, 0.72, 0.22); });
      g.fill("#F06B6B", (p) => { circle(p, 0.36, 0.6, 0.035); circle(p, 0.6, 0.78, 0.035); circle(p, 0.68, 0.5, 0.035); });
      shine(g, 0.42, 0.84, 0.06, 0.03);
    },
  },
  xmas: {
    outline: (p) => { rrect(p, 0.44, 0.02, 0.12, 0.12, 0.02); poly(p, [[0.14, 0.12], [0.86, 0.12], [0.5, 0.5]]); poly(p, [[0.2, 0.36], [0.8, 0.36], [0.5, 0.7]]); poly(p, [[0.28, 0.58], [0.72, 0.58], [0.5, 0.86]]); star(p, 0.5, 0.88, 0.09, 0.04); },
    paint: (g) => {
      g.fill("#C9926A", (p) => rrect(p, 0.44, 0.02, 0.12, 0.12, 0.02));
      g.fill("#7FC8A9", (p) => { poly(p, [[0.14, 0.12], [0.86, 0.12], [0.5, 0.5]]); poly(p, [[0.2, 0.36], [0.8, 0.36], [0.5, 0.7]]); poly(p, [[0.28, 0.58], [0.72, 0.58], [0.5, 0.86]]); });
      g.fill("#FFD166", (p) => star(p, 0.5, 0.88, 0.09, 0.04));
      const c = ["#FF8FAB", "#FFD166", "#9CCBF0", "#FFFFFF"];
      [[0.34, 0.2], [0.6, 0.26], [0.44, 0.46], [0.62, 0.5], [0.5, 0.66], [0.4, 0.34]].forEach(([x, y], i) => g.fill(c[i % 4], (p) => circle(p, x, y, 0.03)));
    },
  },
  snow: {
    outline: (p) => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + Math.PI / 2, ex = 0.5 + Math.cos(a) * 0.42, ey = 0.5 + Math.sin(a) * 0.42;
        bar(p, 0.5, 0.5, ex, ey, 0.06);
        const mx = 0.5 + Math.cos(a) * 0.26, my = 0.5 + Math.sin(a) * 0.26;
        bar(p, mx, my, mx + Math.cos(a + 0.7) * 0.12, my + Math.sin(a + 0.7) * 0.12, 0.045);
        bar(p, mx, my, mx + Math.cos(a - 0.7) * 0.12, my + Math.sin(a - 0.7) * 0.12, 0.045);
      }
      circle(p, 0.5, 0.5, 0.08);
    },
    paint: (g) => {
      g.fill("#BFE6FF", (p) => ART.snow.outline(p as HolePen));
      g.fill("#FFFFFF", (p) => circle(p, 0.5, 0.5, 0.05));
    },
  },
  sparkle: {
    outline: (p) => { sparkle4(p, 0.44, 0.44, 0.4); sparkle4(p, 0.8, 0.82, 0.14); },
    paint: (g) => { g.fill("#FFD166", (p) => sparkle4(p, 0.44, 0.44, 0.4)); g.fill("#FFE7A3", (p) => sparkle4(p, 0.44, 0.44, 0.2)); g.fill("#C3A6FF", (p) => sparkle4(p, 0.8, 0.82, 0.14)); },
  },
  music: {
    outline: (p) => { oval(p, 0.28, 0.2, 0.12, 0.09, 0.3); oval(p, 0.7, 0.3, 0.12, 0.09, 0.3); rrect(p, 0.35, 0.2, 0.05, 0.6, 0.02); rrect(p, 0.77, 0.3, 0.05, 0.56, 0.02); poly(p, [[0.35, 0.8], [0.82, 0.9], [0.82, 0.78], [0.35, 0.68]]); },
    paint: (g) => g.fill("#8E7CC3", (p) => ART.music.outline(p as HolePen)),
  },
  rice: {
    outline: (p) => {
      p.moveTo(0.1, 0.42); p.lineTo(0.9, 0.42); p.bezierCurveTo(0.88, 0.16, 0.7, 0.06, 0.5, 0.06); p.bezierCurveTo(0.3, 0.06, 0.12, 0.16, 0.1, 0.42); p.closePath();
      oval(p, 0.5, 0.44, 0.36, 0.16);
      bar(p, 0.62, 0.5, 0.9, 0.92, 0.035); bar(p, 0.68, 0.48, 0.96, 0.86, 0.035);
    },
    paint: (g) => {
      g.fill("#E8607A", (p) => { bar(p, 0.62, 0.5, 0.9, 0.92, 0.035); bar(p, 0.68, 0.48, 0.96, 0.86, 0.035); });
      g.fill("#FFFFFF", (p) => oval(p, 0.5, 0.44, 0.36, 0.16));
      g.stroke("rgba(59,47,74,0.12)", 0.006, (p) => { for (let i = 0; i < 9; i++) oval(p, 0.24 + i * 0.065, 0.44 + ((i * 17) % 10) / 100, 0.022, 0.012, i); });
      g.fill("#9CCBF0", (p) => { p.moveTo(0.1, 0.42); p.lineTo(0.9, 0.42); p.bezierCurveTo(0.88, 0.16, 0.7, 0.06, 0.5, 0.06); p.bezierCurveTo(0.3, 0.06, 0.12, 0.16, 0.1, 0.42); p.closePath(); });
      g.fill("#FFFFFF", (p) => { circle(p, 0.3, 0.26, 0.03); circle(p, 0.5, 0.22, 0.03); circle(p, 0.7, 0.26, 0.03); });
      g.face(0.5, 0.34, 0.9);
    },
  },
  boba: {
    outline: (p) => { poly(p, [[0.26, 0.66], [0.74, 0.66], [0.68, 0.04], [0.32, 0.04]]); p.moveTo(0.22, 0.66); p.lineTo(0.78, 0.66); p.bezierCurveTo(0.78, 0.84, 0.22, 0.84, 0.22, 0.66); p.closePath(); bar(p, 0.56, 0.7, 0.64, 0.98, 0.06); },
    paint: (g) => {
      g.fill("#FF8FAB", (p) => bar(p, 0.56, 0.7, 0.64, 0.98, 0.06));
      g.fill("#F2D2B0", (p) => poly(p, [[0.26, 0.66], [0.74, 0.66], [0.68, 0.04], [0.32, 0.04]]));
      g.fill("rgba(255,255,255,0.85)", (p) => { p.moveTo(0.22, 0.66); p.lineTo(0.78, 0.66); p.bezierCurveTo(0.78, 0.84, 0.22, 0.84, 0.22, 0.66); p.closePath(); });
      g.fill("#5A3A2E", (p) => { for (let i = 0; i < 7; i++) circle(p, 0.36 + (i % 4) * 0.09 + (i > 3 ? 0.045 : 0), 0.1 + (i > 3 ? 0.07 : 0), 0.032); });
      g.face(0.5, 0.42, 1.1);
    },
  },
  coffee: {
    outline: (p) => { rrect(p, 0.16, 0.04, 0.54, 0.56, 0.08); circle(p, 0.72, 0.34, 0.15); p.hole(); circle(p, 0.72, 0.34, 0.08); heart(p, 0.36, 0.78, 0.16); heart(p, 0.54, 0.86, 0.12); },
    paint: (g) => {
      g.fill("#9CCBF0", (p) => { rrect(p, 0.16, 0.04, 0.54, 0.56, 0.08); circle(p, 0.72, 0.34, 0.15); });
      g.fill("#FFFFFF", (p) => rrect(p, 0.2, 0.5, 0.46, 0.06, 0.03));
      g.fill("#FF8FAB", (p) => { heart(p, 0.36, 0.78, 0.16); heart(p, 0.54, 0.86, 0.12); });
      g.face(0.43, 0.3, 1.2);
    },
  },
  gradcap: {
    outline: (p) => { poly(p, [[0.04, 0.6], [0.5, 0.82], [0.96, 0.6], [0.5, 0.4]]); p.moveTo(0.24, 0.52); p.lineTo(0.24, 0.3); p.bezierCurveTo(0.34, 0.16, 0.66, 0.16, 0.76, 0.3); p.lineTo(0.76, 0.52); p.closePath(); bar(p, 0.5, 0.61, 0.86, 0.54, 0.025); bar(p, 0.86, 0.56, 0.86, 0.28, 0.025); oval(p, 0.86, 0.24, 0.04, 0.07); },
    paint: (g) => {
      g.fill("#4A4458", (p) => { p.moveTo(0.24, 0.52); p.lineTo(0.24, 0.3); p.bezierCurveTo(0.34, 0.16, 0.66, 0.16, 0.76, 0.3); p.lineTo(0.76, 0.52); p.closePath(); });
      g.fill("#5E5670", (p) => poly(p, [[0.04, 0.6], [0.5, 0.82], [0.96, 0.6], [0.5, 0.4]]));
      g.fill("#FFD166", (p) => { bar(p, 0.5, 0.61, 0.86, 0.54, 0.025); bar(p, 0.86, 0.56, 0.86, 0.28, 0.025); oval(p, 0.86, 0.24, 0.04, 0.07); circle(p, 0.5, 0.61, 0.03); });
    },
  },
  crown: {
    outline: (p) => { poly(p, [[0.1, 0.16], [0.9, 0.16], [0.94, 0.72], [0.72, 0.5], [0.5, 0.82], [0.28, 0.5], [0.06, 0.72]]); circle(p, 0.06, 0.74, 0.05); circle(p, 0.5, 0.84, 0.05); circle(p, 0.94, 0.74, 0.05); },
    paint: (g) => {
      g.fill("#FFD166", (p) => ART.crown.outline(p as HolePen));
      g.fill("#FFE7A3", (p) => rrect(p, 0.1, 0.16, 0.8, 0.12, 0.02));
      g.fill("#FF8FAB", (p) => circle(p, 0.5, 0.38, 0.06)); g.fill("#9CCBF0", (p) => { circle(p, 0.26, 0.32, 0.045); circle(p, 0.74, 0.32, 0.045); });
    },
  },
  butterfly: {
    outline: (p) => { oval(p, 0.3, 0.62, 0.2, 0.22, 0.4); oval(p, 0.7, 0.62, 0.2, 0.22, -0.4); oval(p, 0.34, 0.3, 0.14, 0.15, -0.3); oval(p, 0.66, 0.3, 0.14, 0.15, 0.3); oval(p, 0.5, 0.46, 0.05, 0.3); },
    paint: (g) => {
      g.fill("#C3A6FF", (p) => { oval(p, 0.3, 0.62, 0.2, 0.22, 0.4); oval(p, 0.7, 0.62, 0.2, 0.22, -0.4); });
      g.fill("#FF9EB5", (p) => { oval(p, 0.34, 0.3, 0.14, 0.15, -0.3); oval(p, 0.66, 0.3, 0.14, 0.15, 0.3); });
      g.fill("rgba(255,255,255,0.7)", (p) => { circle(p, 0.28, 0.66, 0.06); circle(p, 0.72, 0.66, 0.06); circle(p, 0.34, 0.28, 0.04); circle(p, 0.66, 0.28, 0.04); });
      g.fill("#4A4458", (p) => oval(p, 0.5, 0.46, 0.05, 0.3));
      g.stroke("#4A4458", 0.014, (p) => { p.moveTo(0.48, 0.74); p.quadraticCurveTo(0.44, 0.86, 0.38, 0.9); p.moveTo(0.52, 0.74); p.quadraticCurveTo(0.56, 0.86, 0.62, 0.9); });
    },
  },
  camera: {
    outline: (p) => { rrect(p, 0.08, 0.14, 0.84, 0.56, 0.08); rrect(p, 0.2, 0.66, 0.2, 0.1, 0.03); },
    paint: (g) => {
      g.fill("#FFB38A", (p) => rrect(p, 0.2, 0.66, 0.2, 0.1, 0.03));
      g.fill("#FFC8D6", (p) => rrect(p, 0.08, 0.14, 0.84, 0.56, 0.08));
      g.fill("#FFFFFF", (p) => circle(p, 0.5, 0.42, 0.2));
      g.fill("#6E8FD8", (p) => circle(p, 0.5, 0.42, 0.14)); shine(g, 0.45, 0.48, 0.04, 0.025);
      g.fill("#FFE08A", (p) => rrect(p, 0.74, 0.58, 0.1, 0.06, 0.02));
      g.fill("#FFFFFF", (p) => heart(p, 0.2, 0.58, 0.1));
    },
  },
};

/* ------------------------------------------------------------------ prop geometry + texture (cached) */

const DEPTH = 0.012;
const geoCache = new Map<string, THREE.ExtrudeGeometry>();
const texCache = new Map<string, THREE.CanvasTexture>();

/** Extruded outline in a unit box (x centred on 0, base at y = 0, face at z = DEPTH). UVs = unit coords. */
export function outlineGeometry(key: string, outline: Outline) {
  let g = geoCache.get(key);
  if (!g) {
    const pen = new ShapePen();
    outline(pen as HolePen);
    g = new THREE.ExtrudeGeometry(pen.shapes, { depth: DEPTH, bevelEnabled: false, curveSegments: 14 });
    g.translate(-0.5, 0, 0);
    geoCache.set(key, g);
  }
  return g;
}

export function propGeometry(id: PropId) {
  return outlineGeometry(`prop:${id}`, ART[id].outline);
}

function unitCanvas(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.setTransform(size, 0, 0, -size, 0, size);
  return { c, ctx };
}

function finish(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function propTexture(id: PropId) {
  const key = `prop:${id}`;
  let t = texCache.get(key);
  if (!t) {
    const { c, ctx } = unitCanvas(384);
    ART[id].paint(painter(ctx));
    t = finish(c);
    texCache.set(key, t);
  }
  return t;
}

/** Small flat preview for the builder's picker. */
export function propThumb(id: PropId, size = 96) {
  const { c, ctx } = unitCanvas(size);
  ART[id].paint(painter(ctx));
  return c.toDataURL();
}

/* ------------------------------------------------------------------ text */

export function fontFamily(id: FontId) {
  const f = FONTS.find((x) => x.id === id) ?? FONTS[0];
  const fam = getComputedStyle(document.documentElement).getPropertyValue(f.cssVar).trim() || "sans-serif";
  return { fam, weight: f.weight };
}

/** Make sure the page font is loaded before anything is baked into a texture. */
export async function loadFont(id: FontId) {
  const { fam, weight } = fontFamily(id);
  const body = getComputedStyle(document.documentElement).getPropertyValue("--font-body").trim();
  await Promise.all([
    document.fonts?.load(`${weight} 64px ${fam}`, "กA1"),
    ...[500, 600, 700].map(w => body && document.fonts?.load(`${w} 64px ${body}`, "กA1")),
  ]).catch(() => {});
}

const seg = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("th", { granularity: "word" }) : null;

/** Thai has no spaces between words: break on word boundaries (Intl.Segmenter), then by character. */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    const words = seg ? Array.from(seg.segment(para), (s) => s.segment) : para.split(/(\s+)/);
    let cur = "";
    for (const w of words) {
      const next = cur + w;
      if (ctx.measureText(next).width <= maxW || !cur) {
        if (ctx.measureText(next).width > maxW && !cur) {
          // a single word wider than the line: split it
          let part = "";
          for (const ch of Array.from(w)) {
            if (ctx.measureText(part + ch).width > maxW && part) { lines.push(part); part = ch; } else part += ch;
          }
          cur = part;
        } else cur = next;
      } else {
        lines.push(cur.trimEnd());
        cur = w.trimStart();
      }
    }
    lines.push(cur.trimEnd());
  }
  return lines;
}

/** Draw wrapped, centred text that shrinks to fit `maxLines`; returns the bottom y. `dry` only measures. */
function textBlock(ctx: CanvasRenderingContext2D, text: string, opt: {
  x: number; y: number; w: number; size: number; min: number; maxLines: number; font: string; weight: number | string; color: string; lh?: number; dry?: boolean;
}) {
  if (!text.trim()) return opt.y;
  let size = opt.size, lines: string[] = [];
  for (;; size = Math.max(opt.min, size - 4)) {
    ctx.font = `${opt.weight} ${size}px ${opt.font}`;
    lines = wrapText(ctx, text, opt.w);
    // Keep the question mark with the last word when the title almost fits.
    const orphan = lines.length > 1 && /^[?!]+$/.test(lines[lines.length - 1]);
    if (size <= opt.min || (lines.length <= opt.maxLines && !orphan)) break;
  }
  if (lines.length > opt.maxLines) {
    lines = lines.slice(0, opt.maxLines);
    lines[lines.length - 1] = lines[lines.length - 1].replace(/.{0,2}$/, "…");
  }
  const lh = size * (opt.lh ?? 1.55);
  if (opt.dry) return opt.y + lh * lines.length;
  ctx.fillStyle = opt.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((l, i) => ctx.fillText(l, opt.x, opt.y + lh * (i + 0.5)));
  return opt.y + lh * lines.length;
}

/* ------------------------------------------------------------------ page prints */

function paperBase(ctx: CanvasRenderingContext2D, W: number, H: number, paper: string, accent: string) {
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  // paper fibre speckle
  ctx.fillStyle = "rgba(59,47,74,0.035)";
  for (let i = 0; i < 900; i++) ctx.fillRect((i * 997) % W, (i * 613) % H, 2, 2);
  // hand-drawn dashed frame
  ctx.setLineDash([18, 14]);
  ctx.lineWidth = 6;
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.roundRect(34, 34, W - 68, H - 68, 40);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

const INK = "#3B2F4A";

export type WallContent =
  | { kind: "page"; page: AskPage; num: number; total: number }
  | { kind: "question" }
  | { kind: "done" };

/** The standing page: the words of one spread (kept in the top ~60%, pop-ups stand in front of the rest). */
export function wallTexture(doc: AskDoc, content: WallContent) {
  const W = 1024, H = 1024;
  const c = document.createElement("canvas");
  const size = window.matchMedia("(pointer: coarse)").matches ? 768 : W;
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.scale(size / W, size / H);
  const cover = COVER_BY_ID[doc.cover.color];
  const accent = cover.color === "#FFF3DC" ? cover.accent : cover.color;
  paperBase(ctx, W, H, doc.paper, accent);
  shadeFold(ctx, W, H, "bottom", true);
  const { fam, weight } = fontFamily(doc.font);
  const body = getComputedStyle(document.documentElement).getPropertyValue("--font-body").trim() || "sans-serif";
  const x = W / 2, w = W - 200;

  if (content.kind === "page") {
    const p = content.page;
    let y = 110;
    if (p.kind === "quiz") {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(x - 90, 78, 180, 56, 28);
      ctx.fill();
      ctx.font = `700 38px ${body}`;
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ควิซ ♡", x, 107);
      y = 160;
      const bottom = textBlock(ctx, p.title || "คำถาม?", { x, y, w, size: 84, min: 48, maxLines: 3, font: fam, weight, color: INK });
      ctx.font = `600 44px ${body}`;
      ctx.fillStyle = "rgba(59,47,74,0.85)";
      ctx.fillText("แตะคำตอบที่ป๊อปขึ้นมาข้างล่าง", x, Math.max(520, bottom + 50), w);
    } else if (p.kind === "count") {
      y = textBlock(ctx, p.title, { x, y, w, size: 64, min: 40, maxLines: 2, font: fam, weight, color: INK });
      const n = daysSince(p.since);
      ctx.font = `${weight} ${n === null ? 120 : 190}px ${fam}`;
      ctx.fillStyle = accent;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const num = n === null ? "? วัน" : n.toLocaleString("th-TH");
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineJoin = "round";
      ctx.strokeText(num, x, y + 120);
      ctx.fillText(num, x, y + 120);
      if (n !== null) {
        ctx.font = `${weight} 56px ${fam}`;
        ctx.fillStyle = INK;
        ctx.fillText("วัน", x, y + 250);
      }
      textBlock(ctx, p.body, { x, y: y + 300, w, size: 42, min: 30, maxLines: 2, font: body, weight: 500, color: "rgba(59,47,74,0.8)" });
    } else {
      y = textBlock(ctx, p.title, { x, y, w, size: 88, min: 50, maxLines: 3, font: fam, weight, color: INK });
      textBlock(ctx, p.body, { x, y: y + 24, w: w - 40, size: 54, min: 32, maxLines: 4, font: body, weight: 500, color: INK });
    }
    ctx.font = `600 36px ${body}`;
    ctx.fillStyle = "rgba(59,47,74,0.7)";
    ctx.textAlign = "center";
    ctx.fillText(`${content.num} / ${content.total}`, x, H - 70);
  } else if (content.kind === "question") {
    // hearts sprinkle
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < 10; i++) {
      const hx = 120 + ((i * 271) % 780), hy = 90 + ((i * 157) % 300), s = 16 + (i % 3) * 8;
      ctx.beginPath();
      ctx.arc(hx - s / 2, hy, s / 2, Math.PI, 0);
      ctx.arc(hx + s / 2, hy, s / 2, Math.PI, 0);
      ctx.lineTo(hx, hy + s * 1.1);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    textBlock(ctx, doc.question.text || "คำถามของคุณ?", { x, y: 170, w, size: 120, min: 64, maxLines: 3, font: fam, weight, color: INK, lh: 1.45 });
  } else {
    const y = textBlock(ctx, doc.done.title || "เย้!", { x, y: 120, w, size: 96, min: 56, maxLines: 2, font: fam, weight, color: INK });
    textBlock(ctx, doc.done.body, { x, y: y + 20, w: w - 40, size: 46, min: 32, maxLines: 3, font: body, weight: 500, color: "rgba(59,47,74,0.8)" });
  }
  return finish(c);
}

const floorCache = new Map<string, THREE.CanvasTexture>();
/** The lying page: plain paper with a soft frame (same for every spread of a book). */
export function floorTexture(doc: AskDoc) {
  const cover = COVER_BY_ID[doc.cover.color];
  const accent = cover.color === "#FFF3DC" ? cover.accent : cover.color;
  const key = `${doc.paper}|${accent}`;
  let t = floorCache.get(key);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d")!;
    ctx.scale(0.5, 0.5);
    paperBase(ctx, 1024, 1024, doc.paper, accent);
    shadeFold(ctx, 1024, 1024, "top", true);
    t = finish(c);
    floorCache.set(key, t);
  }
  return t;
}

/* ------------------------------------------------------------------ cover */

function pattern(ctx: CanvasRenderingContext2D, id: PatternId, W: number, H: number, color: string) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (id === "dots") for (let y = 30; y < H; y += 72) for (let x = (y / 72) % 2 ? 66 : 30; x < W; x += 72) { ctx.beginPath(); ctx.arc(x, y, 11, 0, TAU); ctx.fill(); }
  if (id === "stripes") for (let x = -H; x < W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 40, 0); ctx.lineTo(x + 40 + H, H); ctx.lineTo(x + H, H); ctx.fill(); }
  if (id === "gingham") { ctx.globalAlpha *= 0.6; for (let x = 0; x < W; x += 96) ctx.fillRect(x, 0, 48, H); for (let y = 0; y < H; y += 96) ctx.fillRect(0, y, W, 48); }
  if (id === "hearts" || id === "stars") {
    for (let y = 40; y < H; y += 110) for (let x = (y / 110) % 2 ? 95 : 40; x < W; x += 110) {
      const pen = new CanvasPen();
      if (id === "hearts") heart(pen, x, y, 44); else star(pen, x, y, 24, 10);
      ctx.fill(pen.solid);
    }
  }
}

export function coverTexture(doc: AskDoc) {
  const W = 1024, H = 1024;
  const c = document.createElement("canvas");
  const size = window.matchMedia("(pointer: coarse)").matches ? 768 : W;
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.scale(size / W, size / H);
  const cv = COVER_BY_ID[doc.cover.color];
  ctx.fillStyle = cv.color;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.28;
  pattern(ctx, doc.cover.pattern, W, H, cv.accent);
  ctx.globalAlpha = 1;
  shadeFold(ctx, W, H, "top", false);
  // label
  ctx.fillStyle = "#FFFFFF";
  ctx.shadowColor = "rgba(59,47,74,0.18)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.beginPath();
  ctx.roundRect(150, 290, W - 300, 440, 60);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.setLineDash([16, 12]);
  ctx.lineWidth = 6;
  ctx.strokeStyle = cv.color === "#FFF3DC" ? cv.accent : cv.color;
  ctx.beginPath();
  ctx.roundRect(176, 316, W - 352, 388, 44);
  ctx.stroke();
  ctx.setLineDash([]);
  const { fam, weight } = fontFamily(doc.font);
  const body = getComputedStyle(document.documentElement).getPropertyValue("--font-body").trim() || "sans-serif";
  // title (+ "ถึง …") as one block, centred in the label (290..730) whatever the number of lines
  const title = doc.cover.title || "ถึงเธอ";
  const to = doc.card.to.trim() ? `ถึง ${doc.card.to.trim()}` : "";
  const tOpt = { x: W / 2, y: 0, w: W - 420, size: 104, min: 56, maxLines: 2, font: fam, weight, color: INK, lh: 1.35 };
  const sOpt = { x: W / 2, y: 0, w: W - 420, size: 52, min: 34, maxLines: 1, font: body, weight: 600, color: "rgba(59,47,74,0.75)" };
  const gap = 14;
  const th = textBlock(ctx, title, { ...tOpt, dry: true });
  const sh = to ? gap + textBlock(ctx, to, { ...sOpt, dry: true }) : 0;
  const y = textBlock(ctx, title, { ...tOpt, y: 510 - (th + sh) / 2 });
  if (to) textBlock(ctx, to, { ...sOpt, y: y + gap });
  ctx.font = `600 34px ${body}`;
  ctx.fillStyle = cv.ink;
  ctx.globalAlpha = 0.75;
  ctx.textAlign = "center";
  ctx.fillText("presentmellow", W / 2, H - 80);
  ctx.globalAlpha = 1;
  return finish(c);
}

/* ------------------------------------------------------------------ tags (quiz choices, yes/no) */

export const tagOutline = (w: number, h: number, round = 0.32): Outline => (p) => rrect(p, 0.5 - w / 2, 0, w, h, Math.min(w, h) * round);

/** Stretch a canvas texture over an outline drawn in a w×h box centred at x = 0.5 (extrusion UVs = unit coords). */
export function fitBox<T extends THREE.Texture>(t: T, w: number, h: number): T {
  t.repeat.set(1 / w, 1 / h);
  t.offset.set(-(0.5 - w / 2) / w, 0);
  return t;
}

/** Label text centred in its box (textBlock draws from the top; this wraps it to sit in the middle). */
export function centeredLabel(text: string, opts: { bg: string; color: string; font: FontId; w: number; h: number; border?: string }) {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = Math.round((S * opts.h) / opts.w);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = opts.bg;
  ctx.fillRect(0, 0, c.width, c.height);
  if (opts.border) {
    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(16, 16, c.width - 32, c.height - 32, Math.min(c.width, c.height) * 0.26);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const { fam, weight } = fontFamily(opts.font);
  const max = Math.min(110, c.height * 0.4);
  let size = max, lines: string[] = [];
  // Prefer one line at a reasonable size; fall back to two smaller lines.
  for (; size >= max * 0.62; size -= 4) {
    ctx.font = `${weight} ${size}px ${fam}`;
    lines = wrapText(ctx, text, c.width - 80);
    if (lines.length === 1) break;
  }
  if (lines.length !== 1) {
    for (size = max; size >= 28; size -= 4) {
      ctx.font = `${weight} ${size}px ${fam}`;
      lines = wrapText(ctx, text, c.width - 80);
      if (lines.length <= 2 && lines.length * size * 1.3 <= c.height - 50) break;
    }
  }
  const lh = size * 1.3;
  ctx.fillStyle = opts.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, c.width / 2, c.height / 2 + (i - (Math.min(2, lines.length) - 1) / 2) * lh));
  return fitBox(finish(c), opts.w, opts.h);
}

/* ------------------------------------------------------------------ polaroids */

const imgCache = new Map<string, Promise<HTMLImageElement | null>>();
export function loadImage(url: string) {
  let p = imgCache.get(url);
  if (!p) {
    p = new Promise((res) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => res(img);
      img.onerror = () => res(null);
      img.src = url;
    });
    // Share concurrent loads without retaining full-size decoded photos after drawing.
    imgCache.set(url, p);
    void p.finally(() => imgCache.delete(url));
  }
  return p;
}

/** White-framed photo; the picture is drawn in once it loads (texture updates in place). */
export const POLAROID_W = 0.853;
export function polaroidTexture(url: string | null, caption: string, font: FontId, tint: string, hint: boolean) {
  const W = 512, H = 600;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const t = fitBox(finish(c), POLAROID_W, 1);
  const paint = (img: HTMLImageElement | null) => {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);
    const px = 34, py = 34, pw = W - 68, ph = 432;
    if (img) {
      const s = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
      const sw = pw / s, sh = ph / s;
      ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, px, py, pw, ph);
    } else {
      ctx.fillStyle = tint;
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      const pen = new CanvasPen();
      heart(pen, W / 2, py + ph / 2, 120);
      ctx.fill(pen.solid);
      if (!url && hint) {
        ctx.font = `600 30px sans-serif`;
        ctx.fillStyle = "rgba(59,47,74,0.6)";
        ctx.textAlign = "center";
        ctx.fillText("ใส่รูปของคุณ", W / 2, py + ph / 2 + 110);
      }
    }
    if (caption) {
      const { fam, weight } = fontFamily(font);
      textBlock(ctx, caption, { x: W / 2, y: 476, w: W - 60, size: 44, min: 26, maxLines: 2, font: fam, weight, color: INK, lh: 1.25 });
    }
    t.needsUpdate = true;
  };
  paint(null);
  if (url) void loadImage(url).then(paint);
  return t;
}

/* ------------------------------------------------------------------ ticket */

export const TICKET_W = 1.0, TICKET_H = 0.48;
export const ticketOutline: Outline = (p) => {
  const w = TICKET_W, h = TICKET_H, x0 = 0.5 - w / 2, r = 0.05, n = 0.055;
  p.moveTo(x0 + r, 0);
  p.lineTo(x0 + w - r, 0);
  p.quadraticCurveTo(x0 + w, 0, x0 + w, r);
  p.lineTo(x0 + w, h / 2 - n);
  p.arc(x0 + w, h / 2, n, -Math.PI / 2, Math.PI / 2, true);
  p.lineTo(x0 + w, h - r);
  p.quadraticCurveTo(x0 + w, h, x0 + w - r, h);
  p.lineTo(x0 + r, h);
  p.quadraticCurveTo(x0, h, x0, h - r);
  p.lineTo(x0, h / 2 + n);
  p.arc(x0, h / 2, n, Math.PI / 2, -Math.PI / 2, true);
  p.lineTo(x0, r);
  p.quadraticCurveTo(x0, 0, x0 + r, 0);
  p.closePath();
};

export function ticketWhen(t: Ticket) {
  if (!t.at) return { day: "วันไหนดี?", time: "" };
  const d = new Date(t.at);
  return {
    day: d.toLocaleDateString("th-TH", { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
    time: t.time ? d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) + " น." : "ทั้งวัน",
  };
}

/** Drawn into a canvas of any size (the 3D ticket face and the PNG the recipient saves share this). */
export function drawTicket(ctx: CanvasRenderingContext2D, W: number, H: number, doc: AskDoc, names: { to: string; from: string }) {
  const cv = COVER_BY_ID[doc.cover.color];
  const main = cv.color === "#FFF3DC" ? "#FF9EB5" : cv.color;
  ctx.fillStyle = "#FFFDF8";
  ctx.fillRect(0, 0, W, H);
  // stub
  const stub = W * 0.26;
  ctx.fillStyle = main;
  ctx.fillRect(W - stub, 0, stub, H);
  ctx.setLineDash([H * 0.04, H * 0.035]);
  ctx.strokeStyle = "rgba(59,47,74,0.35)";
  ctx.lineWidth = W * 0.004;
  ctx.beginPath();
  ctx.moveTo(W - stub, H * 0.06);
  ctx.lineTo(W - stub, H * 0.94);
  ctx.stroke();
  ctx.setLineDash([]);
  const { fam, weight } = fontFamily(doc.font);
  const body = getComputedStyle(document.documentElement).getPropertyValue("--font-body").trim() || "sans-serif";
  const t = doc.ticket;
  const when = ticketWhen(t);
  const L = W * 0.06, mw = W - stub - L * 2;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = main;
  ctx.font = `700 ${H * 0.075}px ${body}`;
  ctx.fillText("ADMIT TWO ♡", L, H * 0.17);
  ctx.fillStyle = INK;
  let size = H * 0.16;
  ctx.font = `${weight} ${size}px ${fam}`;
  while (ctx.measureText(t.title || "ตั๋วนัด").width > mw && size > H * 0.08) { size -= 2; ctx.font = `${weight} ${size}px ${fam}`; }
  ctx.fillText(t.title || "ตั๋วนัด", L, H * 0.37);
  ctx.font = `600 ${H * 0.085}px ${body}`;
  ctx.fillText(`${when.day}`, L, H * 0.56);
  if (when.time) ctx.fillText(`${when.time}`, L, H * 0.69);
  if (t.place) {
    let place = `${t.place}`;
    while (ctx.measureText(place).width > mw && place.length > 4) place = place.slice(0, -2) + "…";
    ctx.fillText(place, L, H * 0.82);
  }
  if (t.note) {
    ctx.font = `500 ${H * 0.06}px ${body}`;
    ctx.fillStyle = "rgba(59,47,74,0.7)";
    let note = t.note;
    while (ctx.measureText(note).width > mw && note.length > 4) note = note.slice(0, -2) + "…";
    ctx.fillText(note, L, H * 0.93);
  }
  // stub text: who it's for, stacked and upright (sideways Thai is hard to read)
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = cv.ink;
  const cx = W - stub / 2, maxW = stub * 0.8;
  const fit = (text: string, weight: number, size: number) => {
    for (; size > H * 0.04; size -= 2) {
      ctx.font = `${weight} ${size}px ${body}`;
      if (ctx.measureText(text).width <= maxW) break;
    }
    let s = text;
    while (ctx.measureText(s).width > maxW && s.length > 2) s = s.slice(0, -2) + "…";
    return s;
  };
  ctx.fillText(fit(names.to || "คุณ", 700, H * 0.1), cx, H * 0.36);
  ctx.font = `700 ${H * 0.08}px ${body}`;
  ctx.fillText("♡", cx, H * 0.5);
  ctx.fillText(fit(names.from || "ฉัน", 700, H * 0.1), cx, H * 0.64);
  ctx.restore();
}

export function ticketTexture(doc: AskDoc) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = Math.round((1024 * TICKET_H) / TICKET_W);
  drawTicket(c.getContext("2d")!, c.width, c.height, doc, { to: doc.card.to.trim(), from: doc.card.from.trim() });
  // the extruded face maps unit coords (x 0..1, y 0..TICKET_H) → stretch the canvas over that box
  return fitBox(finish(c), TICKET_W, TICKET_H);
}

export { DEPTH as PAPER_DEPTH };
