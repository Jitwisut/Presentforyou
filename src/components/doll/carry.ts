// What a doll holds, wears on its back and sits on.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { DollDoc } from "@/lib/doll";
import { bowGeometry } from "../bouquet/ribbon";
import { heartPoints, starPoints } from "../three/shapes";
import { Bucket, E, M, V, ZERO, blob, bodySkin, cone, ellipsoid, faceQ, flower, holdAnchor, lathe, pompom, puffy, radiusAt, rib, ring, strap, tube, type Geos, type Rig } from "./kit";

const GOLD = "#FFD166", WHITE = "#FFFFFF", LEAF = "#8CC084";
/** a flat ribbon with a notched end */
const strip = (w: number, h: number) => puffy([[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [0, -h / 2 + w * 0.5], [-w / 2, -h / 2]], 0.003, 0.003);

/** small things are drawn at a size that reads on a phone */
const GROWN: Partial<Record<DollDoc["hold"]["kind"], number>> = { bouquet: 1.35, cupcake: 1.25, cake: 1.15, icecream: 1.15, coffee: 1.25, melon: 1.1, teddy: 1.4, ring: 1.3, trophy: 1.3, lantern: 1.35, gamepad: 1.2, guitar: 1.15, book: 1.05 };

export function holdItem(d: DollDoc, rig: Rig): Bucket | null {
  const { kind, color } = d.hold;
  if (kind === "none") return null;
  const b = new Bucket();
  const a = holdAnchor(rig);
  /** a frame at the paws, and a spot within one */
  const K = GROWN[kind] ?? 1, at = (x: number, y: number, z: number, q?: THREE.Euler) => M(a.clone().add(V(x * K, y * K, z * K)), q, K);
  const put = (m: THREE.Matrix4, x: number, y: number, z: number, q?: THREE.Euler, s?: number) => m.clone().multiply(M(V(x, y, z), q, s));
  switch (kind) {
    case "heart":
      b.add("yarn", puffy(heartPoints(0.2, 40), 0.07, 0.05, true), color, M(a.clone().add(V(0, 0.02, 0.04)), E(-0.15, 0, 0)));
      break;
    case "flower": {
      b.add("felt", tube([a.clone().add(V(0, -0.12, 0.02)), a.clone().add(V(0.02, 0.1, 0.06)), a.clone().add(V(0.03, 0.3, 0.06))], 0.016, { seg: 10, radial: 6, stitch: false }), "#6FB07A");
      const head = a.clone().add(V(0.03, 0.34, 0.06));
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2 + 0.4;
        b.add("yarn", ellipsoid(0.06, 0.1, 0.035, 12, 8), color, M(head.clone().add(V(Math.sin(ang) * 0.04, 0, Math.cos(ang) * 0.04)), E(Math.cos(ang) * 0.35, ang, 0, "YXZ")));
      }
      b.add("felt", blob(0.04, 0.09, 0.012, 10), LEAF, M(a.clone().add(V(-0.05, 0.08, 0.07)), E(0, 0, 0.7)));
      break;
    }
    case "balloon": {
      const hand = a.clone().add(V(0.12, 0.04, 0));
      const ball = V(0.62, rig.head.c.y + rig.head.r.y + 0.35, 0.08);
      b.add("felt", tube([hand, hand.clone().lerp(ball, 0.4).add(V(0.06, 0, 0.02)), hand.clone().lerp(ball, 0.75).add(V(-0.05, 0, 0)), ball.clone().add(V(0, -0.3, 0))], 0.006, { seg: 30, radial: 4, stitch: false }), WHITE);
      b.add("plastic", blob(0.25, 0.3, 0.25, 28), color, M(ball));
      b.add("plastic", cone(0.04, 0.05, 0.4), color, M(ball.clone().add(V(0, -0.33, 0))));
      break;
    }
    case "letter": {
      const m = M(a.clone().add(V(0, 0.02, 0.03)), E(-0.2, 0, 0.08));
      b.add("felt", new RoundedBoxGeometry(0.34, 0.23, 0.025, 2, 0.008), color, m);
      b.add("felt", puffy([[-0.165, 0.11], [0.165, 0.11], [0, -0.02]], 0.004, 0.004), "#F3E3EC", m.clone().multiply(M(V(0, 0, 0.016))));
      b.add("felt", puffy(heartPoints(0.045, 24), 0.008, 0.006), "#F06B6B", m.clone().multiply(M(V(0, -0.015, 0.024))));
      break;
    }
    case "boba": {
      const m = M(a.clone().add(V(0, -0.06, 0.02)));
      b.add("clear", lathe([[0, 0], [0.085, 0], [0.1, 0.25]], { seg: 24, rows: 6 }), WHITE, m);
      b.add("plastic", lathe([[0, 0.01], [0.078, 0.01], [0.09, 0.2], [0, 0.2]], { seg: 24, rows: 6 }), color, m);
      for (let i = 0; i < 9; i++) {
        const ang = i * 2.4;
        b.add("gloss", blob(0.02, 0.02, 0.02, 8), "#3A2A30", m.clone().multiply(M(V(Math.sin(ang) * 0.05, 0.03 + (i % 3) * 0.018, Math.cos(ang) * 0.05))));
      }
      b.add("clear", ellipsoid(0.1, 0.04, 0.1, 20, 6), WHITE, m.clone().multiply(M(V(0, 0.25, 0))));
      b.add("plastic", tube([V(0.02, 0.05, 0), V(0.03, 0.3, 0), V(0.06, 0.4, 0.02)], 0.012, { seg: 6, radial: 6, stitch: false }), "#FF8FAB", m);
      break;
    }
    case "wand": {
      const base = a.clone().add(V(0.08, -0.05, 0.03));
      const tip = base.clone().add(V(0.1, 0.4, 0.08));
      b.add("plastic", tube([base, tip], 0.014, { seg: 4, radial: 6, stitch: false }), WHITE);
      b.add("yarn", puffy(starPoints(0.12, 5, 0.5), 0.04, 0.025, true), color, M(tip.clone().add(V(0, 0.08, 0)), E(0, 0, -0.2)));
      for (const s of [-1, 1]) b.add("satin", tube([tip, tip.clone().add(V(s * 0.06, -0.08, 0.02)), tip.clone().add(V(s * 0.04, -0.16, 0.04))], 0.008, { seg: 8, radial: 4, stitch: false }), "#FF8FAB");
      break;
    }
    case "carrot": {
      const g = cone(0.065, 0.34, 0.1);
      b.add("yarn", g, "#FFA552", M(a.clone().add(V(0.05, 0.12, 0.05)), E(0, 0, Math.PI - 0.5)));
      for (let k = 0; k < 3; k++) b.add("felt", blob(0.022, 0.08, 0.01, 8), "#7DBE6E", M(a.clone().add(V(0.12, 0.2, 0.05)), E(0, 0, -0.5 + (k - 1) * 0.45)).multiply(M(V(0, 0.07, 0))));
      break;
    }
    case "fish": {
      const m = M(a.clone().add(V(0, 0.03, 0.04)), E(0, 0, 0.12));
      b.add("yarn", ellipsoid(0.1, 0.2, 0.07, 18, 12), color, m.clone().multiply(M(ZERO, E(0, 0, Math.PI / 2))));
      b.add("yarn", puffy([[0, 0], [0.12, 0.08], [0.12, -0.08]], 0.025, 0.012, true), color, m.clone().multiply(M(V(0.17, 0, 0))));
      b.add("gloss", blob(0.018, 0.018, 0.01, 8), "#2B2233", m.clone().multiply(M(V(-0.12, 0.025, 0.06))));
      break;
    }
    case "gift": {
      const m = M(a.clone().add(V(0, 0.02, 0.04)), E(-0.1, 0.2, 0));
      b.add("felt", new RoundedBoxGeometry(0.26, 0.24, 0.24, 2, 0.02), color, m);
      b.add("satin", new THREE.BoxGeometry(0.27, 0.245, 0.05), WHITE, m);
      b.add("satin", new THREE.BoxGeometry(0.05, 0.245, 0.27), WHITE, m);
      b.add("satin", bowGeometry(), WHITE, m.clone().multiply(M(V(0, 0.14, 0), E(-0.6, 0, 0), 0.7)));
      break;
    }
    case "bouquet": {
      const m = at(0, 0.02, 0.05, E(0.32, 0, 0));
      b.add("satin", lathe([[0.03, -0.2], [0.075, -0.06], [0.17, 0.1]], { seg: 24, rows: 6 }), WHITE, m);
      b.add("satin", bowGeometry(), color, put(m, 0, -0.07, 0.08, undefined, 0.5));
      [[0, 0.17, 0.02], [-0.1, 0.13, 0.05], [0.1, 0.13, 0.05], [0, 0.1, 0.13], [-0.075, 0.16, -0.07], [0.075, 0.16, -0.07]].forEach(([x, y, z], i) => {
        const p = put(m, x, y, z);
        b.add("yarn", ellipsoid(0.058, 0.05, 0.058, 14, 8), [color, "#FFF8EE", "#FFE08A"][i % 3], p);
        for (let k = 0; k < 5; k++) b.add("yarn", ellipsoid(0.034, 0.045, 0.024, 10, 6), [color, "#FFF8EE", "#FFE08A"][i % 3], p.clone().multiply(M(V(Math.sin(k * 1.257) * 0.044, 0.005, Math.cos(k * 1.257) * 0.044), E(0.35, k * 1.257, 0, "YXZ"))));
      });
      for (let k = 0; k < 7; k++) b.add("felt", blob(0.026, 0.07, 0.012, 8), LEAF, put(m, Math.sin(k * 0.9) * 0.155, 0.12, Math.cos(k * 0.9) * 0.155, E(0.7, k * 0.9, 0, "YXZ")));
      break;
    }
    case "sunflower": {
      b.add("felt", tube([a.clone().add(V(0, -0.16, 0.02)), a.clone().add(V(0.02, 0.08, 0.05)), a.clone().add(V(0.03, 0.26, 0.07))], 0.018, { seg: 10, radial: 7, stitch: false }), "#6FB07A");
      const m = at(0.03, 0.29, 0.09, E(-0.2, 0, 0));
      for (let r = 0; r < 2; r++) for (let k = 0; k < 13; k++) b.add("felt", blob(0.03, 0.075, 0.012, 10), r ? color : "#FFB84D", m.clone().multiply(M(ZERO, E(0, 0, (k + r * 0.5) * 0.4833))).multiply(M(V(0, 0.115 - r * 0.012, r * 0.014))));
      b.add("yarn", ellipsoid(0.085, 0.085, 0.035, 18, 10), "#6B4A3A", m);
      for (const s of [-1, 1]) b.add("felt", blob(0.035, 0.085, 0.012, 10), LEAF, at(s * 0.06, 0.02, 0.05, E(0, 0, -s * 0.95)));
      break;
    }
    case "cupcake": {
      const m = at(0, -0.07, 0.05);
      b.add("satin", rib(lathe([[0, 0], [0.085, 0], [0.125, 0.12]], { seg: 60, rows: 5 }), 20, 0.03), "#FFF1D6", m);
      for (const [r, y, h] of [[0.13, 0.135, 0.05], [0.1, 0.185, 0.045], [0.066, 0.228, 0.04], [0.03, 0.262, 0.034]] as const) b.add("yarn", ellipsoid(r, h, r, 22, 8), color, put(m, 0, y, 0));
      ["#FF8FAB", "#9CCBF0", "#FFE08A", "#7FC8A9", "#C3A6FF", "#FF8FAB", "#FFE08A", "#9CCBF0"].forEach((c, i) => b.add("gloss", blob(0.009, 0.02, 0.009, 7), c, put(m, Math.sin(i * 2.4) * 0.1, 0.17 + (i % 3) * 0.028, Math.cos(i * 2.4) * 0.09, E(1, i, 0.6))));
      b.add("gloss", blob(0.034, 0.034, 0.034, 14), "#E5484D", put(m, 0, 0.305, 0));
      b.add("felt", tube([V(0, 0.33, 0), V(0.012, 0.36, 0), V(0.035, 0.378, 0)], 0.005, { seg: 5, radial: 5, stitch: false }), "#6FB07A", m);
      break;
    }
    case "cake": {
      const m = at(0, -0.05, 0.06, E(0.05, 0.5, 0)), wedge: [number, number][] = [[-0.13, -0.11], [0.13, -0.11], [0, 0.17]];
      const slab = (y: number, h: number, c: string, grow = 0) => b.add("felt", puffy(wedge.map(([x, z]) => [x * (1 + grow), z * (1 + grow)]), h, 0.008).rotateX(-Math.PI / 2), c, put(m, 0, y, 0));
      slab(0.035, 0.05, "#F3C98B"); slab(0.075, 0.012, color, 0.03); slab(0.115, 0.05, "#F3C98B"); slab(0.16, 0.022, color, 0.06);
      b.add("yarn", cone(0.045, 0.075, 0.2).rotateX(Math.PI), "#E5484D", put(m, 0, 0.265, 0.02));
      for (let i = 0; i < 5; i++) b.add("felt", blob(0.012, 0.032, 0.008, 7), LEAF, put(m, Math.sin(i * 1.257) * 0.026, 0.262, 0.02 + Math.cos(i * 1.257) * 0.026, E(1.25, i * 1.257, 0, "YXZ")));
      for (const [x, z] of [[-0.08, 0.075], [0.08, 0.075]]) b.add("felt", blob(0.03, 0.03, 0.03, 12), color, put(m, x, 0.19, z));
      b.add("plastic", new THREE.CylinderGeometry(0.19, 0.16, 0.014, 32), WHITE, put(m, 0, -0.005, 0.01));
      break;
    }
    case "icecream": {
      const m = at(0.02, 0.02, 0.06, E(-0.1, 0, -0.12));
      b.add("yarn", cone(0.088, 0.26, 0.1).rotateX(Math.PI), "#E3AE6B", put(m, 0, 0.05, 0));
      b.add("yarn", ellipsoid(0.105, 0.095, 0.105, 24, 14), color, put(m, 0, 0.105, 0));
      b.add("yarn", ellipsoid(0.088, 0.082, 0.088, 22, 12), "#FFF8EE", put(m, 0.012, 0.225, 0));
      b.add("yarn", rib(ring(0.094, 0.024), 9, 0.09), color, put(m, 0, 0.06, 0));
      b.add("gloss", blob(0.03, 0.03, 0.03, 12), "#E5484D", put(m, 0.015, 0.32, 0));
      b.add("felt", tube([V(0.05, 0.24, -0.02), V(0.13, 0.4, -0.05)], 0.018, { seg: 3, radial: 8, stitch: false }), "#A87452", m);
      break;
    }
    case "lolly": {
      const m = at(0.05, 0.24, 0.08, E(0, 0, -0.14));
      b.add("plastic", tube([V(0, -0.42, 0), V(0, -0.1, 0)], 0.013, { seg: 3, radial: 7, stitch: false }), WHITE, m);
      b.add("gloss", new THREE.CylinderGeometry(0.128, 0.128, 0.035, 36).rotateX(Math.PI / 2), WHITE, m);
      b.add("gloss", new THREE.TorusGeometry(0.126, 0.019, 10, 40), color, m);
      for (const s of [-1, 1]) b.add("gloss", tube(Array.from({ length: 34 }, (_, i) => V(Math.cos(i * 0.4) * (0.012 + i * 0.0031), Math.sin(i * 0.4) * (0.012 + i * 0.0031), s * 0.018)), 0.0125, { seg: 80, radial: 6, stitch: false }), color, m);
      b.add("satin", bowGeometry(), color, put(m, 0, -0.15, 0.02, undefined, 0.45));
      break;
    }
    case "coffee": {
      const m = at(0, -0.09, 0.05);
      b.add("felt", lathe([[0, 0], [0.076, 0], [0.105, 0.25]], { seg: 28, rows: 5 }), color, m);
      b.add("yarn", lathe([[0.09, 0.06], [0.102, 0.16]], { seg: 28, rows: 3 }), "#A87452", m);
      b.add("plastic", lathe([[0.112, 0.245], [0.115, 0.265], [0.104, 0.27], [0.1, 0.295], [0, 0.3]], { seg: 28, rows: 5 }), "#4A4458", m);
      b.add("felt", puffy(heartPoints(0.034, 24), 0.004, 0.005), "#FFF8EE", put(m, 0, 0.11, 0.105, E(-0.1, 0, 0)));
      break;
    }
    case "melon": {
      const m = at(0, 0.09, 0.06, E(-0.12, 0, Math.PI));
      const half = (r: number, depth: number, c: string) => b.add("yarn", puffy(Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * Math.PI) * r, Math.sin((i / 24) * Math.PI) * r * 0.94]), depth, 0.012, true), c, m);
      half(0.215, 0.05, "#5B9B6B"); half(0.194, 0.056, "#EAF6D8"); half(0.176, 0.062, "#F06B6B");
      for (const [x, y] of [[-0.09, 0.04], [-0.03, 0.055], [0.04, 0.045], [0.1, 0.04], [-0.055, 0.105], [0.01, 0.115], [0.065, 0.1]]) b.add("gloss", blob(0.008, 0.015, 0.007, 7), "#2B2233", put(m, x, y, 0.045));
      break;
    }
    case "teddy": {
      const m = at(0, -0.07, 0.07), fur = (x: number, y: number, z: number, r: number, k = 1, c = color) => b.add("yarn", ellipsoid(r, r * k, r * 0.92, 18, 10), c, put(m, x, y, z));
      fur(0, 0.075, 0, 0.09, 0.98); fur(0, 0.215, 0.01, 0.098, 0.9);
      for (const s of [-1, 1]) {
        fur(s * 0.078, 0.29, 0, 0.036); fur(s * 0.085, 0.1, 0.04, 0.034, 1.4); fur(s * 0.06, 0.015, 0.075, 0.04);
        b.add("gloss", blob(0.0125, 0.0125, 0.008, 8), "#2B2233", put(m, s * 0.036, 0.228, 0.094));
        b.add("felt", blob(0.017, 0.012, 0.006, 8), "#FF9FB8", put(m, s * 0.064, 0.203, 0.08, E(0, s * 0.6, 0)));
      }
      fur(0, 0.196, 0.078, 0.036, 0.8, "#FFF1DE");
      b.add("gloss", blob(0.012, 0.009, 0.008, 8), "#3A2A30", put(m, 0, 0.207, 0.112));
      b.add("satin", bowGeometry(), "#E5484D", put(m, 0, 0.142, 0.085, undefined, 0.42));
      break;
    }
    case "book": {
      const m = at(0, 0.02, 0.07, E(-0.75, 0, 0));
      for (const s of [-1, 1]) {
        b.add("felt", new RoundedBoxGeometry(0.21, 0.27, 0.018, 2, 0.008), color, put(m, s * 0.104, 0, -0.012, E(0, -s * 0.2, 0)));
        b.add("felt", new RoundedBoxGeometry(0.19, 0.245, 0.03, 2, 0.01), "#FFFDF6", put(m, s * 0.099, 0, 0.012, E(0, -s * 0.2, 0)));
        for (let i = 0; i < 4; i++) b.add("felt", new THREE.BoxGeometry(0.12 - (i % 2) * 0.03, 0.007, 0.003), "#C9BFB4", put(m, s * 0.1 - (i % 2) * 0.012, 0.075 - i * 0.045, 0.031, E(0, -s * 0.2, 0)));
      }
      b.add("satin", strip(0.03, 0.31), "#E5484D", put(m, 0, -0.03, 0.026));
      break;
    }
    case "guitar": {
      const m = at(0.02, 0.03, 0.1, E(-0.12, 0, -0.95));
      const outline = Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2, y = Math.cos(t), w = 0.115 + 0.032 * -y - 0.036 * Math.exp(-((y - 0.12) ** 2) / 0.05); return [Math.sin(t) * w * 1.12, y * 0.17] as [number, number]; });
      b.add("gloss", puffy(outline, 0.05, 0.014), color, m);
      b.add("felt", new THREE.CylinderGeometry(0.036, 0.036, 0.006, 24).rotateX(Math.PI / 2), "#4A2F25", put(m, 0, 0.015, 0.04));
      b.add("plastic", new THREE.TorusGeometry(0.039, 0.006, 6, 28), "#FFF1D6", put(m, 0, 0.015, 0.04));
      b.add("felt", new RoundedBoxGeometry(0.042, 0.34, 0.026, 2, 0.008), "#6B4A3A", put(m, 0, 0.29, 0.034));
      b.add("felt", new RoundedBoxGeometry(0.072, 0.1, 0.026, 2, 0.012), color, put(m, 0, 0.5, 0.03));
      b.add("felt", new THREE.BoxGeometry(0.085, 0.016, 0.014), "#4A2F25", put(m, 0, -0.08, 0.042));
      for (const x of [-0.012, 0, 0.012]) b.add("metal", tube([V(x, -0.08, 0.052), V(x, 0.48, 0.052)], 0.0022, { seg: 2, radial: 4, stitch: false }), "#E8E8F0", m);
      for (const s of [-1, 1]) for (const y of [0.475, 0.52]) b.add("metal", blob(0.012, 0.009, 0.009, 8), "#E8E8F0", put(m, s * 0.045, y, 0.03));
      break;
    }
    case "trophy": {
      const m = at(0, -0.11, 0.06);
      b.add("gloss", new RoundedBoxGeometry(0.15, 0.06, 0.15, 2, 0.012), "#4A4458", put(m, 0, 0.03, 0));
      b.add("metal", lathe([[0.055, 0.06], [0.022, 0.085], [0.018, 0.13], [0.06, 0.165], [0.108, 0.23], [0.122, 0.33], [0.112, 0.33], [0.09, 0.23], [0, 0.18]], { seg: 32, rows: 18 }), GOLD, m);
      for (const s of [-1, 1]) b.add("metal", tube([V(s * 0.11, 0.3, 0), V(s * 0.18, 0.29, 0), V(s * 0.165, 0.215, 0), V(s * 0.09, 0.2, 0)], 0.011, { seg: 14, radial: 7, stitch: false }), GOLD, m);
      b.add("gloss", puffy(starPoints(0.05, 5, 0.5), 0.006, 0.006), WHITE, put(m, 0, 0.265, 0.122, E(-0.2, 0, 0)));
      break;
    }
    case "ring": {
      const m = at(0, -0.02, 0.07);
      b.add("felt", new RoundedBoxGeometry(0.21, 0.085, 0.17, 3, 0.025), color, m);
      b.add("felt", new RoundedBoxGeometry(0.21, 0.17, 0.06, 3, 0.022), color, put(m, 0, 0.11, -0.085, E(-0.25, 0, 0)));
      b.add("satin", new RoundedBoxGeometry(0.17, 0.012, 0.13, 2, 0.005), WHITE, put(m, 0, 0.042, 0.002));
      b.add("satin", new RoundedBoxGeometry(0.17, 0.13, 0.012, 2, 0.005), WHITE, put(m, 0, 0.115, -0.05, E(-0.25, 0, 0)));
      b.add("metal", new THREE.TorusGeometry(0.046, 0.0085, 10, 36), GOLD, put(m, 0, 0.075, 0.01));
      const gem = new THREE.CylinderGeometry(0.02, 0.033, 0.014, 8, 1).toNonIndexed(), base = new THREE.ConeGeometry(0.033, 0.034, 8, 1).rotateX(Math.PI).toNonIndexed();
      [gem, base].forEach((g) => g.computeVertexNormals());
      b.add("gloss", gem, "#E4F6FF", put(m, 0, 0.156, 0.01));
      b.add("gloss", base, "#CDEBFA", put(m, 0, 0.132, 0.01));
      break;
    }
    case "star":
      b.add("yarn", puffy(starPoints(0.2, 5, 0.56), 0.06, 0.045, true), color, at(0, 0.05, 0.05, E(-0.12, 0, 0.1)));
      for (const s of [-1, 1]) {
        b.add("gloss", blob(0.014, 0.018, 0.008, 8), "#2B2233", at(s * 0.045 - 0.004, 0.065, 0.132));
        b.add("felt", blob(0.018, 0.012, 0.006, 8), "#FF9FB8", at(s * 0.075 - 0.002, 0.036, 0.124));
      }
      b.add("felt", tube([V(-0.018, 0, 0), V(0, -0.01, 0.002), V(0.018, 0, 0)], 0.0045, { seg: 6, radial: 5, stitch: false }), "#3A2A30", at(-0.002, 0.044, 0.133));
      break;
    case "moon": {
      const R = 0.19, pts: [number, number][] = [...Array.from({ length: 22 }, (_, i) => [Math.cos(0.9 + (i / 21) * 4.48) * R, Math.sin(0.9 + (i / 21) * 4.48) * R] as [number, number]), ...Array.from({ length: 16 }, (_, i) => [0.085 + Math.cos(5.06 - (i / 15) * 3.84) * R * 0.78, Math.sin(5.06 - (i / 15) * 3.84) * R * 0.78] as [number, number])];
      const m = at(0.02, 0.06, 0.06, E(-0.1, 0, 0.12));
      b.add("yarn", puffy(pts, 0.05, 0.024, true), color, m);
      b.add("felt", tube([V(-0.02, 0, 0), V(0, -0.012, 0), V(0.02, 0, 0)], 0.006, { seg: 6, radial: 5, stitch: false }), "#3A2A30", put(m, -0.112, 0.03, 0.054));
      b.add("gloss", puffy(starPoints(0.04, 5, 0.5), 0.01, 0.01), WHITE, put(m, 0.085, 0.03, 0.02));
      b.add("satin", tube([V(0.09, 0.18, 0), V(0.085, 0.07, 0.02)], 0.004, { seg: 3, radial: 4, stitch: false }), WHITE, m);
      break;
    }
    case "umbrella": {
      const m = at(0.2, 0, 0, E(-0.36, 0, -0.27)), h = rig.head.c.y + rig.head.r.y * 1.62 - a.y;
      b.add("plastic", tube([V(0, -0.16, 0), V(0, h + 0.1, 0)], 0.014, { seg: 4, radial: 7, stitch: false }), WHITE, m);
      b.add("felt", tube([V(0, -0.15, 0), V(0.012, -0.205, 0), V(0.05, -0.215, 0), V(0.066, -0.17, 0)], 0.019, { seg: 12, radial: 7, stitch: false }), "#A87452", m);
      for (let i = 0; i < 8; i++) {
        const g = lathe(Array.from({ length: 10 }, (_, k) => { const t = k / 9; return [0.66 * Math.cos(t * Math.PI / 2), 0.36 * Math.sin(t * Math.PI / 2)] as [number, number]; }), { seg: 8, rows: 10, phi0: (i / 8) * Math.PI * 2, phiLen: Math.PI / 4 }), p = g.attributes.position;
        for (let v = 0; v < p.count; v++) { const k = ((Math.atan2(p.getX(v), p.getZ(v)) / (Math.PI / 4)) % 1 + 1) % 1, edge = 1 - p.getY(v) / 0.36; p.setY(v, p.getY(v) + 0.055 * Math.sin(k * Math.PI) * edge * edge); }
        g.computeVertexNormals();
        b.add("satin", g, i % 2 ? WHITE : color, put(m, 0, h - 0.22, 0));
      }
      b.add("gloss", blob(0.024, 0.036, 0.024, 10), GOLD, put(m, 0, h + 0.155, 0));
      break;
    }
    case "lantern": {
      const m = at(0.02, -0.08, 0.08);
      b.add("glow", ellipsoid(0.105, 0.115, 0.105, 24, 14), "#FFE3A0", put(m, 0, 0.12, 0));
      for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; b.add("felt", tube(Array.from({ length: 7 }, (_, k) => { const y = -0.115 + k * 0.0383, r = 0.109 * Math.sqrt(Math.max(0.05, 1 - (y / 0.12) ** 2)); return V(Math.sin(t) * r, 0.12 + y, Math.cos(t) * r); }), 0.006, { seg: 10, radial: 5, stitch: false }), color, m); }
      for (const y of [0.018, 0.222]) b.add("felt", new THREE.CylinderGeometry(0.05, 0.05, 0.022, 24), color, put(m, 0, y, 0));
      b.add("metal", tube([V(-0.045, 0.23, 0), V(-0.03, 0.31, 0), V(0.03, 0.31, 0), V(0.045, 0.23, 0)], 0.007, { seg: 14, radial: 5, stitch: false }), GOLD, m);
      b.add("satin", lathe([[0.022, -0.07], [0.018, -0.01], [0.006, 0.006]], { seg: 10, rows: 3 }), "#E5484D", m);
      break;
    }
    case "gamepad": {
      const m = at(0, 0.02, 0.07, E(-0.45, 0, 0));
      b.add("plastic", new RoundedBoxGeometry(0.28, 0.15, 0.07, 4, 0.034), color, m);
      for (const s of [-1, 1]) b.add("plastic", blob(0.062, 0.09, 0.042, 18), color, put(m, s * 0.125, -0.045, 0, E(0, 0, s * 0.35)));
      for (const r of [0, Math.PI / 2]) b.add("felt", new RoundedBoxGeometry(0.062, 0.021, 0.014, 2, 0.005), "#4A4458", put(m, -0.08, 0.022, 0.037, E(0, 0, r)));
      ([["#E5484D", 1, 0], ["#FFE08A", 0, -1], ["#7FC8A9", 0, 1], ["#6E8FD8", -1, 0]] as const).forEach(([c, x, y]) => b.add("gloss", blob(0.0135, 0.0135, 0.01, 10), c, put(m, 0.082 + x * 0.026, 0.022 + y * 0.026, 0.037)));
      for (const s of [-1, 1]) b.add("gloss", blob(0.021, 0.021, 0.018, 12), "#4A4458", put(m, s * 0.042, -0.035, 0.036));
      break;
    }
  }
  return b;
}

export function backItem(d: DollDoc, rig: Rig): Bucket | null {
  const { kind, color } = d.back;
  if (kind === "none") return null;
  const b = new Bucket();
  const y = rig.H * 0.58;
  const z = -radiusAt(rig.profile, y);
  /** a shoulder strap: over the top, down the chest and back under the arm */
  const carryStrap = (s: number, c: string, from: number) => {
    b.add("yarn", tube([V(s * 0.14, from, z - 0.05), V(s * 0.24, rig.neckY + 0.01, -0.06), V(s * 0.25, rig.neckY - 0.03, 0.14)], 0.022, { seg: 12 }), c);
    b.add("yarn", strap(bodySkin(rig, 0.045), [[s * 0.72, rig.neckY - 0.02], [s * 0.62, rig.H * 0.62], [s * 0.85, rig.H * 0.4], [s * 1.5, rig.H * 0.32]], 0.055, 0.004), c);
  };
  /** scale that brings a wing of the given reach out past the arms */
  const wing = (reach: number) => (rig.R + 0.42) / reach;
  if (kind === "backpack") {
    const at = V(0, y, z - 0.1);
    b.add("yarn", new RoundedBoxGeometry(0.42, 0.42, 0.18, 3, 0.07), color, M(at));
    b.add("yarn", new RoundedBoxGeometry(0.43, 0.16, 0.06, 2, 0.03), WHITE, M(at.clone().add(V(0, 0.12, -0.08)), E(0.3, 0, 0)));
    b.add("gloss", blob(0.025, 0.025, 0.012, 10), "#F06B6B", M(at.clone().add(V(0, 0.06, -0.12)), faceQ(V(0, 0, -1))));
    for (const s of [-1, 1]) {
      carryStrap(s, color, y + 0.18);
    }
  } else if (kind === "angel" || kind === "butterfly") {
    for (const s of [-1, 1]) {
      // wide enough to show from the front, behind the arms
      const m = M(V(s * 0.08, y + 0.1, z - 0.04), E(0, s * 0.3, 0), wing(kind === "angel" ? 0.46 : 0.42));
      if (kind === "angel") {
        // three rows of soft feathers, longest at the tip
        for (const [row, n, len] of [[0, 7, 0.27], [1, 6, 0.2], [2, 5, 0.14]] as const)
          for (let i = 0; i < n; i++) {
            const t = i / (n - 1), px = 0.05 + t * (0.34 - row * 0.05), py = 0.1 + Math.sin(t * 2.2) * 0.11 - row * 0.012, l = len * (0.72 + 0.42 * t);
            b.add("felt", blob(0.034, l / 2, 0.016, 12).translate(0, -l / 2, 0), color, m.clone().multiply(M(V(s * px, py, -row * 0.02), E(0, 0, s * (0.12 + t * 0.95)))));
          }
        b.add("felt", tube([V(0, 0.08, 0), V(s * 0.16, 0.2, -0.02), V(s * 0.4, 0.17, -0.01)], 0.036, { seg: 14, radial: 9, stitch: false }), color, m);
        b.add("felt", blob(0.037, 0.037, 0.037, 10), color, m.clone().multiply(M(V(s * 0.4, 0.17, -0.01))));
      } else {
        const lobe = (sx: number, sy: number, r: number): [number, number][] =>
          Array.from({ length: 20 }, (_, i) => {
            const a = (i / 20) * Math.PI * 2;
            return [s * (sx + Math.cos(a) * r * 1.1), sy + Math.sin(a) * r];
          });
        b.add("felt", puffy(lobe(0.2, 0.12, 0.16), 0.01, 0.01), color, m);
        b.add("felt", puffy(lobe(0.15, -0.1, 0.1), 0.01, 0.01), color, m);
        b.add("felt", puffy(lobe(0.2, 0.12, 0.105), 0.022, 0.008), WHITE, m);
        b.add("felt", puffy(lobe(0.2, 0.12, 0.066), 0.032, 0.008), color, m);
        b.add("felt", puffy(lobe(0.15, -0.1, 0.06), 0.022, 0.008), WHITE, m);
        b.add("felt", tube([V(0, 0.22, 0), V(0, 0, 0.01), V(0, -0.16, 0)], 0.03, { seg: 8, stitch: false }), "#4A4458", m);
      }
    }
  } else if (kind === "cape") {
    const top = rig.neckY - 0.01, R = rig.neckR + 0.01;
    const p: [number, number][] = [[R, top], [rig.R + 0.08, top - 0.3], [rig.R + 0.2, 0.06]];
    b.add("satin", lathe(p, { seg: 30, rows: 10, phi0: Math.PI * 0.42, phiLen: Math.PI * 1.16 }), color);
    b.add("satin", ring(R + 0.01, 0.026, false), color, M(V(0, top, 0)));
    b.add("gloss", blob(0.035, 0.035, 0.015, 10), GOLD, M(V(0, top - 0.02, R + 0.03)));
  } else if (kind === "bigbow") {
    b.add("satin", bowGeometry("double"), color, M(V(0, y + 0.02, z - 0.1), E(0, Math.PI, 0), 3));
    b.add("satin", ring(radiusAt(rig.profile, y) + 0.03, 0.022, false), color, M(V(0, y, 0)));
  } else if (kind === "fairy" || kind === "bat") {
    for (const s of [-1, 1]) {
      const m = M(V(s * 0.06, y + 0.12, z - 0.04), E(0, s * 0.28, 0), wing(kind === "fairy" ? 0.6 : 0.58));
      if (kind === "fairy") {
        for (const [tilt, len, w] of [[0.95, 0.66, 0.15], [1.95, 0.46, 0.115]] as const) {
          const g = blob(w, len / 2, 0.012, 24).translate(0, len / 2, 0), p = g.attributes.position;
          for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (0.55 + 0.75 * (p.getY(i) / len)));
          g.computeVertexNormals();
          const wing = m.clone().multiply(M(ZERO, E(0, 0, -s * tilt)));
          b.add("clear", g, color, wing);
          b.add("satin", tube(Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2, v = len / 2 + Math.cos(t) * len / 2; return V(Math.sin(t) * w * (0.55 + 0.75 * (v / len)), v, 0); }), 0.0075, { closed: true, seg: 56, radial: 5, stitch: false }), color, wing);
          for (const v of [-1, 0, 1]) b.add("satin", tube([V(0, 0.02, 0), V(v * w * 0.35, len * 0.45, 0.006), V(v * w * 0.72, len * 0.8, 0)], 0.0045, { seg: 10, radial: 4, stitch: false }), WHITE, wing);
          b.add("gloss", blob(0.022, 0.022, 0.01, 10), WHITE, wing.clone().multiply(M(V(0, len * 0.84, 0.01))));
        }
      } else {
        const pts: [number, number][] = [[0, 0.1], [0.12, 0.2], [0.24, 0.24], [0.34, 0.34], [0.42, 0.24], [0.52, 0.16], [0.56, 0.02], [0.52, -0.12], [0.42, -0.02], [0.32, -0.02], [0.25, -0.14], [0.17, -0.05], [0.09, -0.05], [0.02, -0.12]];
        b.add("felt", puffy(pts.map(([px, py]) => [px * s, py]), 0.012, 0.014), color, m);
        for (const [px, py] of [[0.52, -0.09], [0.25, -0.11], [0.02, -0.1]]) b.add("yarn", tube([V(s * 0.34, 0.32, -0.022), V(s * (0.34 + px) / 2, (0.3 + py) / 2 + 0.03, -0.03), V(s * px, py, -0.022)], 0.012, { seg: 10 }), color, m);
      }
    }
  } else if (kind === "rocket") {
    for (const s of [-1, 1]) {
      const m = M(V(s * 0.15, y - 0.02, z - 0.12));
      b.add("gloss", lathe([[0, -0.22], [0.085, -0.22], [0.1, -0.1], [0.1, 0.12], [0.075, 0.22], [0.03, 0.29], [0, 0.3]], { seg: 28, rows: 14 }), WHITE, m);
      b.add("gloss", lathe([[0.084, 0.19], [0.05, 0.265], [0, 0.312]], { seg: 28, rows: 6 }), color, m);
      b.add("metal", ring(0.102, 0.013, false), "#D8D8E2", m);
      b.add("metal", lathe([[0.09, -0.28], [0.06, -0.21]], { seg: 20, rows: 2 }), "#D8D8E2", m);
      for (const [k, c] of [[1, "#FF9B3D"], [0.62, "#FFE27A"]] as const) b.add("glow", cone(0.066 * k, 0.2 * k, 0.1).rotateX(Math.PI), c, m.clone().multiply(M(V(0, -0.26, 0))));
      b.add("gloss", puffy([[0, 0.09], [s * 0.11, -0.03], [s * 0.11, -0.1], [0, -0.05]], 0.014, 0.01), color, m.clone().multiply(M(V(s * 0.09, -0.12, 0))));
      carryStrap(s, "#4A4458", y + 0.16);
    }
    b.add("plastic", new RoundedBoxGeometry(0.2, 0.3, 0.1, 3, 0.03), color, M(V(0, y - 0.02, z - 0.07)));
  } else if (kind === "balloons") {
    const knot = V(0, y + 0.02, z - 0.06), high = rig.head.c.y + rig.head.r.y;
    ([[-0.46, 0.22, -0.3, color], [0, 0.44, -0.38, WHITE], [0.46, 0.24, -0.3, "#FFE08A"], [-0.24, 0.02, -0.55, "#9CCBF0"], [0.26, 0.04, -0.55, "#C3A6FF"]] as const).forEach(([px, py, pz, c]) => {
      const p = V(px, high + py, pz - 0.1);
      b.add("plastic", blob(0.2, 0.24, 0.2, 20), c, M(p));
      b.add("plastic", cone(0.03, 0.04, 0.4), c, M(p.clone().add(V(0, -0.27, 0))));
      b.add("satin", tube([knot, knot.clone().lerp(p, 0.5).add(V(px * 0.3, 0, -0.1)), p.clone().add(V(0, -0.25, 0))], 0.005, { seg: 20, radial: 4, stitch: false }), WHITE);
    });
    b.add("satin", bowGeometry(), color, M(knot, E(0, Math.PI, 0), 0.8));
  } else if (kind === "basket") {
    const m = M(V(0, y - 0.06, z - 0.16));
    b.add("yarn", lathe([[0, -0.17], [0.15, -0.17], [0.2, 0.08]], { seg: 28, rows: 8 }), color, m);
    b.add("yarn", rib(ring(0.2, 0.026), 22, 0.05), color, m.clone().multiply(M(V(0, 0.08, 0))));
    ["#FF8FAB", WHITE, "#FFE08A", "#C3A6FF", "#FFB38A", WHITE, "#FF8FAB"].forEach((c, i) => {
      const t = i * 0.9, r = i ? 0.12 : 0;
      b.add("felt", tube([V(Math.sin(t) * r * 0.6, 0, Math.cos(t) * r * 0.6), V(Math.sin(t) * r, 0.17 + (i % 3) * 0.05, Math.cos(t) * r)], 0.011, { seg: 4, radial: 5, stitch: false }), "#6FB07A", m);
      flower(b, m.clone().multiply(M(V(Math.sin(t) * r * 1.05, 0.2 + (i % 3) * 0.05, Math.cos(t) * r * 1.05), E(-0.5, t, 0, "YXZ"))), c, 1.2);
    });
    for (const s of [-1, 1]) carryStrap(s, color, y + 0.08);
  }
  return b;
}

export interface Base { geos: Geos; /** how far the ground drops below the doll */ depth: number; radius: number }

/** What the doll sits on. The doll never moves: the top of every base is at y = 0. `wide` makes room for two. */
export function baseItem(kind: NonNullable<DollDoc["base"]>["kind"], color: string, R: number, wide: number): Base {
  const b = new Bucket(), r = R + 0.42, stretch = V(wide, 1, 1), at = (x: number, y: number, z: number, q?: THREE.Euler, s?: number) => M(V(x * wide, y, z), q, s);
  const paler = "#" + new THREE.Color(color).lerp(new THREE.Color(WHITE), 0.55).getHexString();
  const flat = M(ZERO, undefined, stretch);
  /** points around the edge */
  const edge = (n: number, k: number, put: (x: number, z: number, i: number, a: number) => void) => Array.from({ length: n }, (_, i) => put(Math.sin((i / n) * Math.PI * 2) * r * k, Math.cos((i / n) * Math.PI * 2) * r * k, i, (i / n) * Math.PI * 2));
  let depth = 0.035;
  switch (kind) {
    case "rug": {
      const n = 6;
      for (let i = 0; i < n; i++) b.add("yarn", lathe([[r * 1.12 * (i / n), -0.004 - i * 0.001], [r * 1.12 * ((i + 1) / n), -0.004 - (i + 1) * 0.001]].reverse() as [number, number][], { seg: 48, rows: 3 }), i % 2 ? paler : color, flat);
      edge(40, 1.14, (x, z) => b.add("yarn", blob(0.055, 0.02, 0.055, 9), paler, at(x, -0.016, z)));
      break;
    }
    case "heart": {
      const h = (s: number, d: number, y: number, c: string) => b.add("yarn", puffy(heartPoints(s, 48), d, 0.016, true).rotateX(-Math.PI / 2), c, M(V(0, y, -0.03), undefined, stretch));
      h(r * 1.32, 0.02, -0.032, paler);
      h(r * 1.2, 0.02, -0.022, color);
      break;
    }
    case "cushion": {
      depth = 0.22;
      const R1 = r * 1.02;
      b.add("yarn", lathe([[0, -0.22], [R1 * 0.8, -0.215], [R1 * 0.96, -0.17], [R1, -0.11], [R1 * 0.95, -0.045], [R1 * 0.8, -0.006], [0, 0]], { seg: 56, rows: 26 }), color, flat);
      b.add("satin", ring(R1, 0.02, false), paler, M(V(0, -0.11, 0), undefined, stretch));
      edge(4, 1.06, (x, z, _, a) => { const p = at(x * 0.95, -0.12, z * 0.95, E(0, a, 0)); b.add("yarn", pompom(0.07, 3), paler, p); });
      break;
    }
    case "cloud":
      depth = 0.26;
      b.add("felt", blob(r * 0.96, 0.15, r * 0.96, 36), color, M(V(0, -0.15, 0), undefined, stretch));
      edge(11, 0.86, (x, z, i) => b.add("felt", blob(0.27 + (i % 3) * 0.045, 0.19 + (i % 2) * 0.03, 0.27, 22), color, at(x, -0.13 + (i % 2) * 0.02, z)));
      edge(5, 1.18, (x, z, i) => b.add("felt", blob(0.15, 0.115, 0.15, 18), color, at(x, -0.18, z + (i % 2) * 0.05)));
      break;
    case "grass": {
      depth = 0.07;
      b.add("yarn", lathe([[r * 1.12, -0.07], [r * 1.16, -0.045], [r * 1.08, -0.012], [0, 0]], { seg: 52, rows: 14 }), color, flat);
      edge(26, 0.98, (x, z, i, a) => { for (const k of [-1, 0, 1]) b.add("felt", blob(0.013, 0.06 + (i % 3) * 0.012, 0.008, 7), i % 2 ? "#5B9B6B" : color, at(x * (1 + (i % 2) * 0.08) + k * 0.02, 0.035, z * (1 + (i % 2) * 0.08), E(0, a, k * 0.4))); });
      edge(9, 1.02, (x, z, i, a) => {
        b.add("felt", tube([V(0, -0.02, 0), V(0.008, 0.11, 0)], 0.008, { seg: 3, radial: 5, stitch: false }), "#5B9B6B", at(x, 0, z));
        flower(b, at(x + 0.008, 0.125, z, E(-0.7, a * 0.5, 0, "YXZ")), ["#FFFFFF", "#FF8FAB", "#FFE08A"][i % 3], 0.85, i % 3 === 2 ? "#E9A23B" : GOLD);
      });
      break;
    }
    case "snow": {
      depth = 0.1;
      b.add("felt", lathe([[r * 1.2, -0.1], [r * 1.18, -0.07], [r * 1.02, -0.018], [0, 0]], { seg: 52, rows: 12 }), color, flat);
      edge(8, 1.02, (x, z, i) => b.add("felt", blob(0.16 + (i % 3) * 0.05, 0.08 + (i % 2) * 0.03, 0.15, 18), color, at(x, -0.045, z)));
      // a small snowman keeps it company
      const m = at(r * 0.98, 0, -0.18);
      for (const [y, s] of [[0.1, 0.14], [0.29, 0.1]]) b.add("felt", blob(s, s * 0.95, s, 20), color, m.clone().multiply(M(V(0, y, 0))));
      for (const s of [-1, 1]) b.add("gloss", blob(0.013, 0.013, 0.009, 8), "#2B2233", m.clone().multiply(M(V(s * 0.034, 0.315, 0.09))));
      b.add("felt", cone(0.02, 0.075, 0.1).rotateX(Math.PI / 2), "#FF9B3D", m.clone().multiply(M(V(0, 0.29, 0.092))));
      b.add("yarn", ring(0.09, 0.026), "#E5484D", m.clone().multiply(M(V(0, 0.2, 0))));
      break;
    }
    case "stump": {
      depth = 0.24;
      b.add("yarn", rib(lathe([[r * 1.06, -0.24], [r * 0.98, -0.16], [r * 0.95, -0.02], [r * 0.9, -0.001]], { seg: 72, rows: 8 }), 17, 0.018), color, flat);
      for (let i = 5; i > 0; i--) b.add("felt", lathe([[r * 0.92 * (i / 5), -0.0012 * i], [r * 0.92 * ((i - 1) / 5), -0.0012 * i]], { seg: 48, rows: 2 }), i % 2 ? "#E9C79A" : "#D9A877", flat);
      for (const [x, z, s] of [[0.9, 0.42, 1], [1.02, 0.2, 0.7], [-1.02, 0.3, 0.85]]) {
        const m = at(r * x, -0.24, r * z, undefined, s);
        b.add("felt", lathe([[0.03, 0], [0.036, 0.1]], { seg: 14, rows: 2 }), "#FFF3DF", m);
        b.add("yarn", lathe([[0.03, 0.09], [0.1, 0.085], [0.1, 0.12], [0.06, 0.17], [0, 0.185]], { seg: 22, rows: 8 }), "#E5484D", m);
        for (const t of [0.2, 1.7, 3.4, 4.9]) b.add("felt", blob(0.016, 0.009, 0.016, 8), WHITE, m.clone().multiply(M(V(Math.sin(t) * 0.066, 0.165, Math.cos(t) * 0.066))));
      }
      for (const [t, s] of [[2.2, 1], [4.1, 0.8]]) b.add("felt", blob(0.12 * s, 0.05, 0.09, 12), LEAF, at(Math.sin(t) * r, -0.22, Math.cos(t) * r));
      break;
    }
    case "gifts": {
      depth = 0;
      const box = (x: number, z: number, w: number, h: number, turn: number, c: string, ribbon: string, y = 0) => {
        const m = at(x, y + h / 2, z, E(0, turn, 0));
        b.add("felt", new RoundedBoxGeometry(w, h, w, 2, 0.018), c, m);
        b.add("satin", new THREE.BoxGeometry(w + 0.008, h + 0.006, w * 0.18), ribbon, m);
        b.add("satin", new THREE.BoxGeometry(w * 0.18, h + 0.006, w + 0.008), ribbon, m);
        b.add("satin", bowGeometry(), ribbon, m.clone().multiply(M(V(0, h / 2 + 0.03, 0), E(-0.75, 0, 0), w * 2.3)));
      };
      const x = R + 0.24;
      box(-x, -0.12, 0.34, 0.3, 0.25, color, WHITE);
      box(-x - 0.02, -0.14, 0.24, 0.2, -0.3, "#FFE08A", color, 0.3);
      box(x + 0.02, -0.18, 0.38, 0.42, -0.2, "#9CCBF0", WHITE);
      box(x + 0.1, 0.24, 0.22, 0.18, 0.5, paler, color);
      box(-x - 0.06, 0.24, 0.19, 0.15, -0.5, "#C3A6FF", WHITE);
      break;
    }
  }
  return { geos: b.build(), depth, radius: r * 1.1 };
}
