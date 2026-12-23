// The pen behind every drawing in the pop-up book: shapes in a unit square with y pointing up, printed on a canvas as
// layers of cut paper. No three.js here, so pages that only need the drawings stay small. All drawings are our own.

export interface Pen {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void;
  bezierCurveTo(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): void;
  arc(x: number, y: number, r: number, a0: number, a1: number, ccw?: boolean): void;
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw?: boolean): void;
  closePath(): void;
}

export class CanvasPen implements Pen {
  solid = new Path2D();
  moveTo(x: number, y: number) { this.solid.moveTo(x, y); }
  lineTo(x: number, y: number) { this.solid.lineTo(x, y); }
  quadraticCurveTo(cx: number, cy: number, x: number, y: number) { this.solid.quadraticCurveTo(cx, cy, x, y); }
  bezierCurveTo(a: number, b: number, c: number, d: number, x: number, y: number) { this.solid.bezierCurveTo(a, b, c, d, x, y); }
  arc(x: number, y: number, r: number, a0: number, a1: number, ccw = false) { this.solid.arc(x, y, r, a0, a1, ccw); }
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw = false) { this.solid.ellipse(x, y, rx, ry, rot, a0, a1, ccw); }
  closePath() { this.solid.closePath(); }
}

export const TAU = Math.PI * 2;
export const circle = (p: Pen, x: number, y: number, r: number) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); p.closePath(); };
/** A round hole in whatever is filled with it. */
export const hole = (p: Pen, x: number, y: number, r: number) => { p.moveTo(x + r, y); p.arc(x, y, r, TAU, 0, true); p.closePath(); };
export const oval = (p: Pen, x: number, y: number, rx: number, ry: number, rot = 0) => {
  p.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  p.ellipse(x, y, rx, ry, rot, 0, TAU);
  p.closePath();
};
export const poly = (p: Pen, pts: [number, number][]) => { p.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) p.lineTo(x, y); p.closePath(); };
export const rrect = (p: Pen, x: number, y: number, w: number, h: number, r: number) => {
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
export const heart = (p: Pen, cx: number, cy: number, s: number) => {
  const k = s / 0.84, X = (u: number) => cx + (u - 0.5) * k, Y = (v: number) => cy + (v - 0.5) * k;
  p.moveTo(X(0.5), Y(0.08));
  p.bezierCurveTo(X(0.12), Y(0.36), X(0.02), Y(0.62), X(0.2), Y(0.82));
  p.bezierCurveTo(X(0.34), Y(0.96), X(0.48), Y(0.88), X(0.5), Y(0.74));
  p.bezierCurveTo(X(0.52), Y(0.88), X(0.66), Y(0.96), X(0.8), Y(0.82));
  p.bezierCurveTo(X(0.98), Y(0.62), X(0.88), Y(0.36), X(0.5), Y(0.08));
  p.closePath();
};
export const star = (p: Pen, cx: number, cy: number, R: number, r: number, n = 5, rot = Math.PI / 2) => {
  const pts: [number, number][] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n, rr = i % 2 ? r : R;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  poly(p, pts);
};
export const bar = (p: Pen, x0: number, y0: number, x1: number, y1: number, w: number) => {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * w / 2, ny = (dx / l) * w / 2;
  poly(p, [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]);
};
export const sparkle4 = (p: Pen, cx: number, cy: number, R: number) => {
  const k = R * 0.18;
  p.moveTo(cx, cy + R);
  p.quadraticCurveTo(cx + k, cy + k, cx + R, cy);
  p.quadraticCurveTo(cx + k, cy - k, cx, cy - R);
  p.quadraticCurveTo(cx - k, cy - k, cx - R, cy);
  p.quadraticCurveTo(cx - k, cy + k, cx, cy + R);
  p.closePath();
};
/** A soft closed shape through the given points. */
export const blob = (p: Pen, pts: [number, number][], k = 0.17) => {
  const n = pts.length, at = (i: number) => pts[(i + n) % n];
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const [ax, ay] = at(i - 1), [bx, by] = at(i), [cx, cy] = at(i + 1), [dx, dy] = at(i + 2);
    p.bezierCurveTo(bx + (cx - ax) * k, by + (cy - ay) * k, cx - (dx - bx) * k, cy - (dy - by) * k, cx, cy);
  }
  p.closePath();
};
export const ring = (n: number, r: number, cx: number, cy: number, turn: number, each: (x: number, y: number, a: number, i: number) => void) => {
  for (let i = 0; i < n; i++) { const a = turn + (i / n) * TAU; each(cx + Math.cos(a) * r, cy + Math.sin(a) * r, a, i); }
};
/** A leaf from its foot to its tip. */
export const leaf = (p: Pen, x0: number, y0: number, x1: number, y1: number, fat = 0.3) => {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, nx = -(y1 - y0) * fat, ny = (x1 - x0) * fat;
  p.moveTo(x0, y0); p.quadraticCurveTo(mx + nx * 2, my + ny * 2, x1, y1); p.quadraticCurveTo(mx - nx * 2, my - ny * 2, x0, y0); p.closePath();
};

export const EYE = "#3B2F4A";

export interface G {
  ctx: CanvasRenderingContext2D;
  fill: (color: string, f: (p: Pen) => void) => void;
  stroke: (color: string, w: number, f: (p: Pen) => void) => void;
  face: (cx: number, cy: number, s: number, opts?: { sleepy?: boolean }) => void;
}

/** `px` is how many pixels one unit covers: every solid piece drops a small shadow on the paper under it. */
export function painter(ctx: CanvasRenderingContext2D, px = 0): G {
  const lift = (on: boolean) => {
    ctx.shadowColor = on && px ? "rgba(72,38,66,0.3)" : "transparent";
    ctx.shadowBlur = px * 0.022;
    ctx.shadowOffsetY = px * 0.008;
  };
  const path = (f: (p: Pen) => void) => {
    const pen = new CanvasPen();
    f(pen);
    return pen;
  };
  const fill = (color: string, f: (p: Pen) => void) => {
    lift(color[0] === "#" && color !== EYE);
    ctx.fillStyle = color;
    ctx.fill(path(f).solid);
  };
  const stroke = (color: string, w: number, f: (p: Pen) => void) => {
    lift(false);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(path(f).solid);
  };
  const face = (cx: number, cy: number, s: number, opts: { sleepy?: boolean } = {}) => {
    const ink = EYE;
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

export const shine = (g: G, x: number, y: number, rx: number, ry: number, rot = -0.6) => g.fill("rgba(255,255,255,0.6)", (p) => oval(p, x, y, rx, ry, rot));
