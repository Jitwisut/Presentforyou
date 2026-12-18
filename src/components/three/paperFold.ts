// Bake the crease into the existing print so small text stays sharp at every angle.
export function shadeFold(ctx: CanvasRenderingContext2D, width: number, height: number,
  edge: "left" | "right" | "top" | "bottom", inside: boolean) {
  const x = edge === "right" ? width : 0;
  const y = edge === "bottom" ? height : 0;
  const dx = edge === "left" ? 1 : edge === "right" ? -1 : 0;
  const dy = edge === "top" ? 1 : edge === "bottom" ? -1 : 0;
  const depth = Math.min(width, height) * (inside ? 0.14 : 0.075);
  const gradient = ctx.createLinearGradient(x, y, x + dx * depth, y + dy * depth);
  gradient.addColorStop(0, "rgba(56,31,47,0.28)");
  gradient.addColorStop(0.22, inside ? "rgba(56,31,47,0.12)" : "rgba(255,255,255,0.22)");
  if (!inside) gradient.addColorStop(0.51, "rgba(56,31,47,0.12)");
  gradient.addColorStop(1, "rgba(56,31,47,0)");
  ctx.save();
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
