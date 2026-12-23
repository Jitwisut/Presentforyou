"use client";
// The ground under a jar or a pot and the two things beside it, as one mesh with its shadows.
import { useEffect, useMemo } from "react";
import { glow } from "../christmas/glow";
import { Clay, DAY, clayMaterial } from "../three/clay";
import type { Nook as Choice } from "@/lib/nook";
import { ground, pal } from "./models";

/** How far from the middle a friend stands, how near the viewer, and how large it is. */
const OUT = 0.82, NEAR = 0.5, SIZE = 0.66;

export default function Nook({ left, right, base, accent, y, night, out = OUT, near = NEAR }: Choice & { accent: string; y: number; night: boolean; out?: number; near?: number }) {
  const shape = useMemo(() => {
    const c = new Clay(), under = ground(base);
    if (!left && !right && !under) return null;
    if (under) c.take(under, [0, -0.012, 0]);
    [left, right].forEach((kind, i) => { const one = pal(kind, accent), side = i ? 1 : -1; if (one) c.take(one, [side * out, 0, near], kind === 16 ? SIZE * 0.82 : SIZE, [0, -side * 0.3, 0]); });
    return c.build();
  }, [left, right, base, accent, out, near]);
  const clay = useMemo(() => clayMaterial(night ? { night } : DAY), [night]);
  useEffect(() => () => shape?.dispose(), [shape]);
  useEffect(() => () => clay.dispose(), [clay]);
  if (!shape) return null;
  return (
    <group position={[0, y, 0]}>
      <mesh geometry={shape} material={clay} />
      {[left, right].map((kind, i) => !!kind && (
        <mesh key={i} position={[(i ? 1 : -1) * out, 0.004, near + 0.02]} rotation-x={-Math.PI / 2} scale={[0.5, 0.36, 1]}>
          <planeGeometry />
          <meshBasicMaterial map={glow} color="#6d5290" transparent opacity={0.3} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
