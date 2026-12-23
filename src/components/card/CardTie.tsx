"use client";
import { useEffect, useMemo } from "react";
import * as T from "three";
import type { TieId } from "@/lib/ask";
import { addTie } from "../ask/coverModel";
import { Clay, clayMaterial } from "../three/clay";
import { noRaycast } from "../three/look";
import { H, THICK, W } from "./leaf";
import { TIE_Y, tieColors } from "./tie";

/** Ribbon, wax or lace, fixed to the cover so it opens with it. */
export default function CardTie({ tie, color }: { tie: TieId; color: string }) {
  const geo = useMemo(() => {
    const clay = new Clay(), c = new T.Color(color), { ribbon, wax } = tieColors(color);
    addTie(clay, tie, { w: W, y: THICK / 2, z: TIE_Y * W - H / 2, board: THICK, ribbon, wax, holes: `#${c.multiplyScalar(0.9).getHexString()}` });
    return clay.build();
  }, [tie, color]);
  const material = useMemo(() => clayMaterial(), []);
  useEffect(() => () => geo.dispose(), [geo]);
  useEffect(() => () => material.dispose(), [material]);
  return <mesh geometry={geo} material={material} position={[W / 2, 0, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast} />;
}
