import { Vector2 } from "three";

/** Radius of a turned surface at a height, taken from the wall that rises there. */
export function radiusAt(line: Vector2[], y: number, none = 0.5) {
  for (let i = 1; i < line.length; i++) if (line[i].y >= y && line[i].x > 0.2 && line[i].y > line[i - 1].y) return line[i - 1].x + ((line[i].x - line[i - 1].x) * (y - line[i - 1].y)) / (line[i].y - line[i - 1].y);
  return none;
}
/** Radius and height along a turned surface, with optional rounded corners. */
export function profile(points: [number, number, number?][]) {
  const path = points.map(([r, y]) => new Vector2(r, y));
  return path.flatMap((p, i) => {
    const radius = points[i][2];
    if (!radius || !i || i === path.length - 1) return [p];
    const toward = (q: Vector2) => p.clone().lerp(q, Math.min(0.5, radius / p.distanceTo(q)));
    const a = toward(path[i - 1]),
      b = toward(path[i + 1]);
    return Array.from({ length: 7 }, (_, j) => {
      const t = j / 6;
      return a.clone().lerp(p, t).lerp(p.clone().lerp(b, t), t);
    });
  });
}
