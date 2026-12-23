import * as THREE from "three";
import { FLOWER_BY_KIND, type Stem, type WrapStyle } from "@/lib/bouquet";

export const BOUQUET_RADIUS = { s: 0.5, m: 0.65, l: 0.82 } as const;

interface BaseLayout {
  width: number;
  centerY: number;
  tieY: number;
  bottomY: number;
  targetY: number;
}

interface DomeLayout extends BaseLayout {
  plane: "horizontal";
  depth: number;
  drop: number;
}

interface FrontLayout extends BaseLayout {
  plane: "front";
  height: number;
  depth: number;
  greenScale: number;
}

export type BouquetLayout = DomeLayout | FrontLayout;

export const LAYOUT: Record<WrapStyle, BouquetLayout> = {
  cone: { plane: "horizontal", width: 0.81, depth: 0.63, centerY: 0.88, drop: 0.17, tieY: -0.92, bottomY: -1.54, targetY: -0.14 },
  round: { plane: "horizontal", width: 0.95, depth: 0.73, centerY: 0.69, drop: 0.36, tieY: -0.70, bottomY: -1.09, targetY: -0.04 },
  bag: { plane: "horizontal", width: 1.04, depth: 0.49, centerY: 0.39, drop: 0.19, tieY: -0.74, bottomY: -1.08, targetY: -0.02 },
  open: { plane: "front", width: 1.28, height: 0.60, centerY: 0.96, depth: 0.26, tieY: -0.65, bottomY: -1.39, targetY: 0.04, greenScale: 0.82 },
  handTied: { plane: "front", width: 0.76, height: 0.64, centerY: 0.89, depth: 0.34, tieY: -0.46, bottomY: -1.43, targetY: -0.02, greenScale: 0.72 },
  heart: { plane: "front", width: 1.08, height: 0.82, centerY: 0.62, depth: 0.18, tieY: -0.61, bottomY: -1.02, targetY: 0.13, greenScale: 0.50 },
  crescent: { plane: "front", width: 1.17, height: 0.97, centerY: 0.57, depth: 0.26, tieY: -0.59, bottomY: -1.15, targetY: 0.13, greenScale: 0.56 },
  cascade: { plane: "front", width: 1.10, height: 1.21, centerY: 0.31, depth: 0.55, tieY: -0.56, bottomY: -1.20, targetY: 0.04, greenScale: 0.62 },
};

const UP = new THREE.Vector3(0, 1, 0);

export function flowerPose(stem: Stem, layout: BouquetLayout, size: number) {
  const green = !!FLOWER_BY_KIND[stem.kind]?.green;
  const r = THREE.MathUtils.clamp(stem.r, 0, 1);
  const x = Math.cos(stem.theta) * r * layout.width * size;
  const v = Math.sin(stem.theta) * r;
  const y = layout.plane === "front"
    ? layout.centerY + v * layout.height * size + stem.lift
    : layout.centerY - r * r * layout.drop - v * 0.22 + stem.lift - (green ? 0.18 : 0);
  // Front-facing shapes have depth too, with lower flowers set in front of the paper and tie.
  const z = layout.plane === "front" ? 0.12 - v * layout.depth + 0.18 * (1 - r * r) : v * layout.depth * size;
  const pos = new THREE.Vector3(x, y, z);
  const normal = new THREE.Vector3(x * (green ? 1 : 0.56), 1, layout.plane === "front" ? (green ? 0.5 : 1.42) : 0.64 + z * 1.25);
  const quat = new THREE.Quaternion().setFromUnitVectors(UP, normal.normalize());
  if (FLOWER_BY_KIND[stem.kind]?.group === "pick") {
    // decorations stay upright so the bear is not lying on its back
    const upright = new THREE.Vector3(x * 0.3, 1, layout.plane === "front" ? 0.16 : 0.08).normalize();
    return { pos, quat: quat.setFromUnitVectors(UP, upright), green, scale: 1.12 };
  }
  const scale = green && layout.plane === "front" ? layout.greenScale : (layout.plane === "front" ? 1.12 : 1.28);
  return { pos, quat, green, scale };
}
