import * as THREE from "three";
import type { RibbonStyle } from "@/lib/bouquet";
import { GOLDEN, ball, merge, stalk, v3 } from "../three/shapes";

/** A ribbon strip along a curve, slightly cupped across its width so satin catches the light. */
function strip(path: (t: number) => THREE.Vector3, across: (t: number) => THREE.Vector3, width: (t: number) => number, seg: number, vNotch = 0, cup = 0.12) {
  const pos: number[] = [], uv: number[] = [], C = 4;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, c = path(t), a = across(t).normalize(), w = width(t);
    const along = path(Math.min(1, t + 0.01)).sub(path(Math.max(0, t - 0.01))).normalize();
    const out = along.clone().cross(a).normalize();
    for (let k = 0; k <= C; k++) {
      const f = k / C - 0.5;
      const p = c.clone().addScaledVector(a, f * w).addScaledVector(out, cup * w * (1 - 4 * f * f));
      // fishtail cut at the end of a tail
      if (vNotch && i === seg) p.addScaledVector(along, -vNotch * (1 - Math.abs(f) * 2));
      pos.push(p.x, p.y, p.z);
      uv.push(k / C, t);
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < seg; i++)
    for (let k = 0; k < C; k++) {
      const a = i * (C + 1) + k, b = a + 1, c = a + C + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function loop(length: number, width: number, puff = 0.05, seg = 32) {
  return strip(
    (t) => {
      const a = t * Math.PI * 2;
      return v3(length * (1 - Math.cos(a)) * 0.5, 0.05 * (1 - Math.cos(a)) * 0.5, puff * Math.sin(a));
    },
    () => v3(0, 1, 0),
    (t) => width * (0.42 + 0.58 * Math.max(0, Math.sin(t * Math.PI)) ** 0.6),
    seg,
  );
}
const tail = (side: number, length: number, width = 0.06, wave = 0) => strip(
  (t) => v3(side * (0.02 + t * length * 0.3 + Math.sin(t * Math.PI) * 0.02) + wave * Math.sin(t * 9 + side) * t, -t * length, 0.02 + Math.sin(t * Math.PI * 1.2) * 0.025 + wave * 0.8 * Math.cos(t * 9) * t),
  (t) => v3(Math.cos(0.4 * t * side), 0, Math.sin(0.4 * t * side) * 0.4 + wave * 8 * Math.sin(t * 7)),
  () => width,
  wave ? 34 : 16,
  width * 0.58,
);
const knot = () => new THREE.SphereGeometry(1, 16, 12).scale(0.043, 0.048, 0.036).translate(0, 0.01, 0.01);

const BUILD: Record<RibbonStyle, () => THREE.BufferGeometry[]> = {
  bow: () => [-1, 1].flatMap((s) => [loop(0.2, 0.078).rotateY(s < 0 ? Math.PI : 0).rotateZ(s * 0.32), tail(s, 0.3)]).concat(knot()),
  double: () => [
    ...[-1, 1].flatMap((s) => [
      loop(0.22, 0.08).rotateY(s < 0 ? Math.PI : 0).rotateZ(s * 0.12),
      loop(0.17, 0.072).rotateY(s < 0 ? Math.PI : 0).rotateZ(s * 0.72).translate(0, 0.012, 0.022),
      tail(s, 0.34, 0.064),
    ]), knot().scale(1.1, 1.1, 1.1).translate(0, 0, 0.012)],
  long: () => [
    ...[-1, 1].flatMap((s) => [loop(0.2, 0.078).rotateY(s < 0 ? Math.PI : 0).rotateZ(s * 0.3), tail(s, 0.62, 0.052, 0.022), tail(s * 0.45, 0.5, 0.04, 0.026).translate(0, 0, -0.012)]), knot()],
  rosette: () => [
    ...Array.from({ length: 17 }, (_, i) => {
      const t = i / 17;
      return loop(0.15 - 0.055 * t, 0.056, 0.034, 16).rotateY(-0.25 - 0.95 * t).rotateZ(i * GOLDEN).translate(0, 0, 0.012 + 0.03 * t);
    }), tail(-1, 0.3, 0.056), tail(1, 0.3, 0.056), ball(0.024, 0, 0, 0.075, 10)],
  twine: () => [
    ...[-1, 1].flatMap((s) => [
      stalk([v3(0, 0, 0), v3(s * 0.08, 0.05, 0.02), v3(s * 0.155, 0.03, 0.012), v3(s * 0.1, -0.02, 0.006), v3(0, 0, 0.006)], 0.0085, 24, 6, 1),
      stalk([v3(0, 0, 0.004), v3(s * 0.035, -0.09, 0.022), v3(s * 0.05, -0.2, 0.01)], 0.0085, 12, 6, 1),
      ball(0.0125, s * 0.05, -0.2, 0.01, 7),
    ]), ball(0.02, 0, 0, 0.004, 10)],
};

const cache = new Map<RibbonStyle, THREE.BufferGeometry>();
/** Bow centred on its knot, facing +Z. */
export function bowGeometry(style: RibbonStyle = "bow") {
  let g = cache.get(style);
  if (!g) cache.set(style, (g = merge(BUILD[style]())));
  return g;
}

/** What goes around the wrap: a satin band, or three turns of cord. */
export function bandGeometry(style: RibbonStyle, top: number, bottom: number, height: number) {
  if (style !== "twine") return new THREE.CylinderGeometry(top, bottom, height, 64, 1, true);
  return merge([-1, 0, 1].map((k) => new THREE.TorusGeometry((top + bottom) / 2 - 0.004, 0.0095, 6, 48).rotateX(Math.PI / 2 + 0.05 * k).translate(0, k * 0.017, 0)));
}
