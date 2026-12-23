// Decorations on a stick: hearts, stars, butterflies, a small bear... Each stands upright and faces +Z,
// with the end of its stick at the origin.
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FLOWER_BY_KIND, type FlowerKind, type PickKind } from "@/lib/bouquet";
import type { FlowerPart } from "./flowers";
import { GOLDEN, ball, lerp, merge, petal, seeded, shade, smooth, stalk, v3 } from "../three/shapes";
import { bowGeometry } from "./ribbon";

export const isPick = (kind: FlowerKind): kind is PickKind => FLOWER_BY_KIND[kind]?.group === "pick";

/** A flat outline puffed up like a foil balloon. */
function puffy(shape: THREE.Shape, depth: number, bevel: number, curveSegments = 14) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.85, bevelSegments: 5, curveSegments, steps: 1 });
  g.translate(0, 0, -depth / 2);
  return toCreasedNormals(g, 1.05);
}
function heartShape(s: number) {
  const h = new THREE.Shape();
  h.moveTo(0, -0.95 * s);
  h.bezierCurveTo(-0.5 * s, -0.5 * s, -1.02 * s, -0.12 * s, -1.0 * s, 0.34 * s);
  h.bezierCurveTo(-0.98 * s, 0.86 * s, -0.28 * s, 0.98 * s, 0, 0.44 * s);
  h.bezierCurveTo(0.28 * s, 0.98 * s, 0.98 * s, 0.86 * s, 1.0 * s, 0.34 * s);
  h.bezierCurveTo(1.02 * s, -0.12 * s, 0.5 * s, -0.5 * s, 0, -0.95 * s);
  return h;
}
function starShape(r: number, inner = 0.52, points = 5) {
  const pts = Array.from({ length: points * 2 }, (_, i) => {
    const a = (i / (points * 2)) * Math.PI * 2, k = i % 2 ? r * inner : r;
    return new THREE.Vector2(Math.sin(a) * k, Math.cos(a) * k);
  });
  return new THREE.Shape(pts);
}
const stick = (y: number, r = 0.0075) => new THREE.CylinderGeometry(r, r, y, 7).translate(0, y / 2, 0);
const wood = (y: number): FlowerPart => ({ geo: merge([stick(y)]), role: "white", color: "#EBD9BD", finish: "matte" });

export function buildPick(kind: PickKind): FlowerPart[] {
  switch (kind) {
    case "heart":
      return [{ geo: merge([puffy(heartShape(0.115), 0.022, 0.026).translate(0, 0.3, 0)]), role: "petal", finish: "glaze" }, wood(0.22)];
    case "star":
      return [{ geo: merge([puffy(starShape(0.125), 0.016, 0.024, 4).translate(0, 0.3, 0)]), role: "petal", finish: "metal" }, wood(0.22)];
    case "moon": {
      const s = new THREE.Shape();
      s.absarc(0, 0, 0.13, 0.75, Math.PI * 2 - 0.75, false);
      s.absarc(0.062, 0, 0.0975, Math.PI * 2 - 1.14, 1.14, true);
      const drops = [[-0.02, 0.06], [0.055, 0.0]].map(([x, y]) => puffy(starShape(0.026), 0.004, 0.006, 3).translate(x + 0.05, y - 0.01, 0));
      return [{ geo: merge([puffy(s, 0.014, 0.02, 22).rotateZ(0.35).translate(0, 0.31, 0)]), role: "petal", finish: "pearl" },
        { geo: merge(drops.map((g) => g.translate(0, 0.31, 0))), role: "center", color: "#FFD66B", finish: "metal" }, wood(0.21)];
    }
    case "butterfly": {
      const spot = (u: number, v: number): [number, number, number] => {
        const edge = smooth(Math.max(v, Math.abs(u) * 0.96), 0.8, 0.96), eye = Math.exp(-((v - 0.62) ** 2) * 90 - u * u * 8) * 0.34;
        const k = lerp(1, 0.32, edge) + eye * (1 - edge);
        return [k, k * (1 - 0.1 * v), k];
      };
      const wings = [-1, 1].flatMap((s) => [
        petal({ w: 0.085, len: 0.19, cup: 0.12, widest: 0.7, base: 0.18, segU: 10, segV: 10, shadeBase: 0.82, paint: spot }).rotateZ(-s * 0.95).rotateY(-s * 0.42),
        petal({ w: 0.068, len: 0.135, cup: 0.12, widest: 0.62, base: 0.2, ruffle: 0.05, segU: 9, segV: 8, shadeBase: 0.82, paint: spot }).rotateZ(-s * 2.1).rotateY(-s * 0.42),
      ]).map((g) => g.translate(0, 0.31, 0));
      const body = [new THREE.CapsuleGeometry(0.012, 0.085, 4, 8).translate(0, 0.3, 0.008), ball(0.016, 0, 0.362, 0.01, 8),
        ...[-1, 1].map((s) => stalk([v3(0, 0.37, 0.012), v3(s * 0.022, 0.41, 0.02), v3(s * 0.045, 0.43, 0.02)], 0.0026, 5, 4, 1))];
      return [{ geo: merge(wings), role: "petal" }, { geo: merge(body), role: "dark", color: "#4A3A52", finish: "matte" },
        { geo: stalk([v3(0, 0, 0), v3(0.012, 0.13, -0.01), v3(0, 0.27, 0)], 0.0035, 8, 5, 1), role: "white", color: "#D9C8A8", finish: "metal" }];
    }
    case "bear": {
      const fur = [
        new THREE.SphereGeometry(0.098, 22, 16).scale(1.06, 0.96, 0.95).translate(0, 0.345, 0),
        new THREE.SphereGeometry(0.075, 18, 13).scale(1, 1.08, 0.88).translate(0, 0.2, 0),
        ...[-1, 1].flatMap((s) => [ball(0.035, s * 0.076, 0.42, 0, 12), new THREE.CapsuleGeometry(0.025, 0.045, 5, 10).rotateZ(s * 0.75).translate(s * 0.082, 0.215, 0.026),
          new THREE.CapsuleGeometry(0.03, 0.02, 5, 10).rotateX(1.2).translate(s * 0.044, 0.137, 0.045)]),
      ];
      const pale = [ball(0.04, 0, 0.322, 0.075, 12), ...[-1, 1].map((s) => ball(0.02, s * 0.076, 0.42, 0.021, 9)), new THREE.SphereGeometry(0.047, 14, 10).scale(1, 1.05, 0.45).translate(0, 0.2, 0.05)];
      const face = [...[-1, 1].map((s) => ball(0.0115, s * 0.041, 0.362, 0.0865, 9)), new THREE.SphereGeometry(0.0135, 10, 7).scale(1.25, 0.85, 0.8).translate(0, 0.338, 0.113)];
      return [{ geo: merge(fur), role: "petal", finish: "frosting" }, { geo: merge(pale), role: "white", color: "#FFF1DE", finish: "frosting" },
        { geo: merge(face), role: "dark", color: "#33262B", finish: "glaze" }, { geo: bowGeometry().clone().scale(0.36, 0.36, 0.36).translate(0, 0.266, 0.082), role: "center", color: "#F2668B", finish: "satin" }];
    }
    case "balloon": {
      const g = new THREE.SphereGeometry(0.125, 24, 18), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const k = 1 - 0.34 * smooth(-p.getY(i), 0, 0.125); p.setXYZ(i, p.getX(i) * k, p.getY(i) * 1.22, p.getZ(i) * k); }
      g.computeVertexNormals();
      return [{ geo: merge([g.translate(0, 0.46, 0), new THREE.ConeGeometry(0.018, 0.026, 10).translate(0, 0.3, 0)]), role: "petal", finish: "glaze" },
        { geo: stalk([v3(0, 0, 0), v3(0.02, 0.1, 0.01), v3(-0.015, 0.2, 0), v3(0, 0.29, 0)], 0.003, 14, 4, 1), role: "white", color: "#FFFFFF", finish: "matte" }];
    }
    case "bow":
      return [{ geo: merge([bowGeometry().clone().scale(0.86, 0.86, 0.86).translate(0, 0.27, 0.02)]), role: "petal", finish: "satin" }, wood(0.25)];
    case "pearls": {
      const rnd = seeded(77), beads: THREE.BufferGeometry[] = [], wires: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 13; i++) {
        const a = i * GOLDEN, r = 0.03 + 0.13 * Math.sqrt(i / 13), c = v3(Math.cos(a) * r, 0.2 + rnd() * 0.17 + (0.16 - r) * 0.5, Math.sin(a) * r);
        beads.push(ball(0.016 + (i % 3) * 0.005, c.x, c.y, c.z, 12));
        wires.push(stalk([v3(0, 0, 0), v3(c.x * 0.4, c.y * 0.55, c.z * 0.4), c], 0.0026, 5, 4, 1));
      }
      return [{ geo: merge(beads), role: "petal", finish: "pearl" }, { geo: merge(wires), role: "white", color: "#E8D9B8", finish: "metal" }];
    }
    case "lollipop": {
      const g = new THREE.SphereGeometry(0.115, 40, 20).rotateX(Math.PI / 2).scale(1, 1, 0.3);
      shade(g, (x, y) => { const k = 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * 2 + Math.hypot(x, y) * 62), w = smooth(k, 0.42, 0.58); return [1 + w * 0.25, 1 + w * 0.9, 1 + w * 0.7]; });
      return [{ geo: merge([g.translate(0, 0.33, 0)]), role: "petal", finish: "glaze" }, { geo: merge([stick(0.24, 0.0095), bowGeometry().clone().scale(0.34, 0.34, 0.34).translate(0, 0.2, 0.014)]), role: "white", color: "#FFFFFF", finish: "satin" }];
    }
    case "gradcap": {
      const cap = [new THREE.BoxGeometry(0.27, 0.014, 0.27).rotateY(Math.PI / 4).translate(0, 0.35, 0), new THREE.CylinderGeometry(0.086, 0.094, 0.075, 24).translate(0, 0.31, 0)].map((g) => g.translate(0, -0.34, 0).rotateX(0.42).rotateZ(-0.1).translate(0, 0.33, 0));
      const tassel = [ball(0.012, 0, 0.012, 0, 8), stalk([v3(0, 0.012, 0), v3(0.07, 0.014, 0.07), v3(0.098, -0.02, 0.1), v3(0.1, -0.07, 0.102)], 0.0045, 12, 5, 1), new THREE.CylinderGeometry(0.009, 0.017, 0.055, 8).translate(0.1, -0.095, 0.102)].map((g) => g.rotateX(0.42).rotateZ(-0.1).translate(0, 0.345, 0));
      return [{ geo: merge(cap), role: "petal", finish: "matte" }, { geo: merge(tassel), role: "center", color: "#F4B63F", finish: "satin" }, wood(0.28)];
    }
    case "crown": {
      const n = 60, wall = new THREE.CylinderGeometry(0.125, 0.105, 0.12, n, 5, true), p = wall.attributes.position;
      for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 0.12 + 0.5, a = Math.atan2(p.getX(i), p.getZ(i)); if (t > 0.2) p.setY(i, p.getY(i) + ((t - 0.2) / 0.8) * 0.055 * (Math.abs(((a / (Math.PI * 2)) * 6 + 6) % 1 - 0.5) * -2 + 0.9)); }
      wall.computeVertexNormals();
      const inside = wall.clone().scale(0.96, 1, 0.96), idx = inside.index!;
      for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i); idx.setX(i, idx.getX(i + 2)); idx.setX(i + 2, a); }
      inside.computeVertexNormals();
      const gold: THREE.BufferGeometry[] = [wall, inside, new THREE.TorusGeometry(0.108, 0.011, 7, 40).rotateX(Math.PI / 2).translate(0, -0.056, 0)];
      const gems: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * Math.PI * 2; gold.push(ball(0.013, Math.sin(a) * 0.129, 0.111, Math.cos(a) * 0.129, 9)); gems.push(ball(0.0135, Math.sin(a) * 0.117, -0.01, Math.cos(a) * 0.117, 9)); }
      return [{ geo: merge(gold.map((g) => g.translate(0, 0.27, 0))), role: "petal", finish: "metal" }, { geo: merge(gems.map((g) => g.translate(0, 0.27, 0))), role: "center", color: "#E94F7C", finish: "glaze" }, wood(0.24)];
    }
    case "giftbox": {
      const box = merge([new THREE.BoxGeometry(0.17, 0.125, 0.17).translate(0, 0.24, 0), new THREE.BoxGeometry(0.187, 0.04, 0.187).translate(0, 0.315, 0)]);
      const band = merge([new THREE.BoxGeometry(0.036, 0.17, 0.19).translate(0, 0.2565, 0), new THREE.BoxGeometry(0.19, 0.17, 0.036).translate(0, 0.2565, 0), bowGeometry().clone().scale(0.52, 0.52, 0.52).rotateX(-0.25).translate(0, 0.37, 0.02)]);
      return [{ geo: box, role: "petal", finish: "gloss" }, { geo: band, role: "white", color: "#FFF6EC", finish: "satin" }, wood(0.18)];
    }
  }
}
