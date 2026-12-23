"use client";
// Paper pieces that stand up over the fold when the card opens. Fetched only for cards that have them.
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { Pop } from "@/lib/card";
import type { PropId, StageId } from "@/lib/ask";
import { propSheet, stageSheet } from "../ask/paper";
import { noRaycast } from "../three/look";
import { popPieces, type PopPiece } from "./cardArt";
import { H, THICK, W } from "./leaf";

const shade = new THREE.MeshBasicMaterial({ color: "#4A2A50", transparent: true, opacity: 0.13, depthWrite: false });

function Piece({ piece, order, amount, moving }: { piece: PopPiece; order: number; amount: React.RefObject<number>; moving: boolean }) {
  const { geo, map } = useMemo(() => (piece.kind === "item" ? propSheet(piece.id as PropId) : stageSheet(piece.id as Exclude<StageId, "none">, piece.kind)), [piece]);
  const stand = useRef<THREE.Group>(null), under = useRef<THREE.Mesh>(null), spring = useRef({ s: 0, v: 0 });
  const y = -H / 2 + piece.y * W, size = piece.size * W;
  useFrame(({ clock }, dt) => {
    const from = 0.45 + order * 0.045, up = THREE.MathUtils.smoothstep(amount.current, from, Math.min(1, from + 0.36)), k = spring.current, step = Math.min(dt, 0.03);
    k.v += (-190 * k.s - 7 * k.v) * step;
    k.s += k.v * step;
    const g = stand.current, s = under.current;
    if (!g || !s) return;
    g.visible = s.visible = up > 0.01;
    g.position.z = THICK + up * piece.z * W;
    g.rotation.set((1 - up) * 1.35, 0, k.s * 0.5 + (moving && piece.kind === "item" ? Math.sin(clock.elapsedTime * 1.4 + order) * 0.012 : 0));
    g.scale.set(size, size * (0.4 + 0.6 * up), size);
    s.scale.copy(g.scale);
    s.position.set(piece.x * W + 0.03 * up, y - 0.045 * up, THICK + 0.004 + order * 0.0006 + Math.max(0, -piece.x) * 0.13);
  });
  const tap = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); spring.current.v += 6; };
  return (
    <>
      <mesh ref={under} geometry={geo} material={shade} raycast={noRaycast} renderOrder={1} />
      <group ref={stand} position={[piece.x * W, y, 0]} onClick={piece.kind === "item" ? tap : undefined}>
        <mesh geometry={geo}><meshBasicMaterial map={map} vertexColors toneMapped={false} /></mesh>
      </group>
    </>
  );
}

/** The fold is at x = 0, the pages lie at z = 0. */
export default function CardPop({ pop, amount, moving }: { pop: Pop; amount: React.RefObject<number>; moving: boolean }) {
  const pieces = useMemo(() => popPieces(pop), [pop]);
  return <>{pieces.map((piece, i) => <Piece key={`${piece.kind}${piece.id}${i}`} piece={piece} order={i} amount={amount} moving={moving} />)}</>;
}
