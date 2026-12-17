// The orthographic scene and the accessible hit targets share a 360 × 410 frame.
export function project(x: number, y: number, angle: number) {
  const radius = 30 + y * 0.36;
  const dx = x - 180;
  if (y < 62 || y > 355 || Math.abs(dx) > radius) return { x, visible: true };
  const depth = Math.sqrt(radius * radius - dx * dx);
  return {
    x: 180 + dx * Math.cos(angle) + depth * Math.sin(angle),
    visible: depth * Math.cos(angle) - dx * Math.sin(angle) > 0,
  };
}
