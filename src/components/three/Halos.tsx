"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as T from "three";
import { glow } from "../christmas/glow";

export interface Halo { at: [number, number, number]; color: string }

/** Soft halos around the small lamps, breathing slowly; with `wander` (how far) they drift about like fireflies. */
export default function Halos({ spots, wander = 0, size, night, reduced }: { spots: Halo[]; wander?: number; size?: number; night: boolean; reduced: boolean }) {
  const ref = useRef<T.Points>(null);
  const [at, rgb] = useMemo(() => [new Float32Array(spots.flatMap((s) => s.at)), new Float32Array(spots.flatMap((s) => new T.Color(s.color).toArray()))], [spots]);
  useFrame(({ clock }) => {
    const p = ref.current;
    if (!p || reduced) return;
    const t = clock.elapsedTime;
    (p.material as T.PointsMaterial).opacity = (night ? 0.8 : 0.6) + Math.sin(t * 1.7) * 0.15;
    if (!wander) return;
    const pos = p.geometry.attributes.position as T.BufferAttribute;
    spots.forEach((s, i) => pos.setXYZ(i, s.at[0] + Math.sin(t * 0.5 + i * 2) * wander, s.at[1] + Math.sin(t * 0.7 + i) * wander * 0.9, s.at[2] + Math.cos(t * 0.4 + i * 3) * wander));
    pos.needsUpdate = true;
  });
  return (
    <points ref={ref} renderOrder={1} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[at, 3]} />
        <bufferAttribute attach="attributes-color" args={[rgb, 3]} />
      </bufferGeometry>
      <pointsMaterial map={glow} transparent opacity={0.9} depthWrite={false} size={size ?? (night && !wander ? 0.75 : 0.5)} vertexColors blending={night || wander ? T.AdditiveBlending : T.NormalBlending} toneMapped={false} />
    </points>
  );
}
