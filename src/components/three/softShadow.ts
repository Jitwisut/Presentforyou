import * as THREE from "three";

/** A blurred dark shape on a 256 px picture, a rounded square unless `outline` (0…1 across the shape) says otherwise: [blur, distance from the border, strength] per layer. Drawn as the shadow of a shape
 *  outside the picture, because Safari only learned `ctx.filter` recently. */
export function softShadow(layers: [number, number, number][], color = "66,36,70", outline?: [number, number][]) {
  const S = 256, c = document.createElement("canvas"), far = S * 3;
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  for (const [blur, inset, alpha] of layers) {
    x.shadowColor = `rgba(${color},${alpha})`;
    x.shadowBlur = blur * 2;
    x.shadowOffsetX = far;
    x.beginPath();
    const wide = S - inset * 2;
    if (outline) outline.forEach(([a, b]) => x.lineTo(inset - far + a * wide, inset + b * wide));
    else x.roundRect(inset - far, inset, wide, wide, 12);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
