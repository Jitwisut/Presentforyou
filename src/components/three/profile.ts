import { Vector2 } from "three";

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
