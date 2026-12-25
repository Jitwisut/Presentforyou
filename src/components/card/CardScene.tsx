"use client";
/* eslint-disable react-hooks/immutability -- update Three.js objects inside the frame loop */
// The folded card in 3D: a hinged cover that swings open over the inside-right page, curling a little as paper does.
// Each page is a canvas (see cardRender.ts) used as a texture, so text and stickers stay crisp.
import Special from "../forever/Special";
import { useForeverItem } from "@/lib/forever";
import { Canvas, useFrame } from "@react-three/fiber";
import { Component, Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as T from "three";
import { FACE_ASPECT, type CardDoc } from "@/lib/card";
import { cardOutline } from "@/lib/cardCut";
import { useReducedMotion } from "@/lib/useReducedMotion";
import Air from "../three/Air";
import { canvasGl, noRaycast, useSceneQuality } from "../three/look";
import { softShadow } from "../three/softShadow";
import FlatCard from "./FlatCard";
import { useFaces, type Printed, type Side } from "./faces";
import { H, THICK, W, leaf, paper, paperMaterial, type Paper } from "./leaf";

const CardPop = lazy(() => import("./CardPop"));
const CardTie = lazy(() => import("./CardTie"));
const OPEN = Math.PI - 0.085;

interface Props { doc: CardDoc; open: boolean; onToggle: () => void; className?: string }

/** One printed side; plain paper in the page's own colour until its picture is ready. */
function Print({ geo, page, color, look }: { geo: T.BufferGeometry; page?: Printed; color: string; look: Paper }) {
  const canvas = page?.canvas;
  const material = useMemo(() => {
    if (!canvas) return paperMaterial(look, null, color);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    return paperMaterial(look, map);
  }, [canvas, color, look]);
  useEffect(() => () => { material.map?.dispose(); material.dispose(); }, [material]);
  return <mesh geometry={geo} material={material} />;
}

function Edge({ geo, look }: { geo: T.BufferGeometry; look: Paper }) {
  const material = useMemo(() => paperMaterial(look, null, "#EFE6DA"), [look]);
  useEffect(() => () => material.dispose(), [material]);
  return <mesh geometry={geo} material={material} raycast={noRaycast} />;
}

function Card({ doc, faces, open, onToggle, moving }: { doc: CardDoc; faces: Partial<Record<Side, Printed>>; open: boolean; onToggle: () => void; moving: boolean }) {
  const { cover, left, right } = doc.faces, { front, back, edge } = leaf(doc.cut), solid = !!doc.tie && doc.tie !== "washi";
  const group = useRef<T.Group>(null), hinge = useRef<T.Group>(null), shadow = useRef<T.Mesh>(null);
  const cranes = useForeverItem("card"); // they fly above and below the open card
  const amount = useRef(0), curl = useRef(0);
  const turning = useMemo(() => paper(), []), lying = useMemo(() => paper(), []);
  // one soft shadow per half, in the shape the paper is cut to
  const [under, beside] = useMemo(() => [false, true].map((mirror) => new T.MeshBasicMaterial({
    map: softShadow([[5.5, 63, 0.28], [2.5, 64, 0.16]], undefined, cardOutline(doc.cut, mirror).map(([x, y]) => [x, y / FACE_ASPECT])), transparent: true, depthWrite: false,
  })), [doc.cut]);
  useEffect(() => () => { for (const m of [under, beside]) { m.map?.dispose(); m.dispose(); } }, [under, beside]);

  useFrame(({ camera, size, clock }, dt) => {
    const to = open ? 1 : 0;
    amount.current += (to - amount.current) * (moving ? Math.min(1, dt * 4.5) : 1);
    if (Math.abs(to - amount.current) < 0.001) amount.current = to;
    const a = amount.current, ease = a * a * (3 - 2 * a), turn = ease * OPEN, t = moving ? clock.elapsedTime : 0;
    if (hinge.current) hinge.current.rotation.y = -turn;
    // the free edge trails behind while the cover turns; a cover with something tied round it stays flat
    curl.current += ((solid ? 0 : 4 * ease * (1 - ease) * (open ? 0.6 : -0.6)) - curl.current) * (moving ? Math.min(1, dt * 12) : 1);
    turning.bend.value = curl.current;
    turning.turn.value = turn;
    lying.cast.value = Math.sin(turn) * 0.2 + (1 - ease) * 0.12;
    if (group.current) {
      group.current.position.x = ease * (W / 2);
      group.current.rotation.y = (1 - ease) * (-0.32 + Math.sin(t * 0.8) * 0.06) - ease * 0.0425 + (doc.pop ? ease * Math.sin(t * 0.7) * 0.07 : 0);
      group.current.rotation.x = Math.sin(t * 0.6) * 0.02 - ease * 0.05;
      group.current.position.y = Math.sin(t * 1.1) * 0.015;
    }
    if (shadow.current) {
      // the second shadow comes out from under the first as the cover lies down
      shadow.current.position.x = -ease * W;
      shadow.current.visible = ease > 0.02;
    }
    const cam = camera as T.PerspectiveCamera;
    const tan = Math.tan((cam.fov * Math.PI) / 360), aspect = size.width / size.height;
    const needW = W * (1.35 + ease * 0.85), needH = H * 1.12 + (cranes ? ease * 0.7 : 0);
    cam.position.z = Math.max(needH / 2 / tan, needW / 2 / (tan * aspect)) + 0.05;
  });

  return (
    <group ref={group} onClick={(e) => { e.stopPropagation(); onToggle(); }} onPointerOver={() => (document.body.style.cursor = "pointer")} onPointerOut={() => (document.body.style.cursor = "")}>
      <mesh position={[0, -0.05, -0.05]} scale={[W * 2, H * 2, 1]} material={under} raycast={noRaycast}><planeGeometry /></mesh>
      <mesh ref={shadow} position={[0, -0.05, -0.06]} scale={[W * 2, H * 2, 1]} material={beside} raycast={noRaycast}><planeGeometry /></mesh>
      <group position={[-W / 2, 0, 0]}>
        <Print geo={front} page={faces.right} color={right.c1} look={lying} />
        <Print geo={back} page={faces.back} color={cover.c1} look={lying} />
        <Edge geo={edge} look={lying} />
        <group ref={hinge} position={[0, 0, THICK + 0.002]}>
          <Print geo={front} page={faces.cover} color={cover.c1} look={turning} />
          <Print geo={back} page={faces.left} color={left.c1} look={turning} />
          <Edge geo={edge} look={turning} />
          {solid && <Suspense fallback={null}><CardTie tie={doc.tie!} color={cover.c1} /></Suspense>}
        </group>
        {doc.pop && <Suspense fallback={null}><CardPop pop={doc.pop} amount={amount} moving={moving} /></Suspense>}
      </group>
    </group>
  );
}

function Stage({ doc, open, onToggle, className = "", onLost }: Props & { onLost: () => void }) {
  const { ref, dpr, low } = useSceneQuality(), moving = !useReducedMotion();
  const faces = useFaces(doc, low ? 768 : 1024);
  const shown = !!faces.cover;
  useLayoutEffect(() => {
    const canvas = ref.current;
    canvas?.addEventListener("webglcontextlost", onLost);
    return () => canvas?.removeEventListener("webglcontextlost", onLost);
  }, [ref, onLost, shown]);
  return (
    <div className={`${className} touch-manipulation`}>
      {shown ? (
        <Canvas ref={ref} dpr={dpr} flat camera={{ fov: 35, position: [0, 0, 6] }} gl={canvasGl({ fx: false, alpha: true })}>
          {doc.scene && <Air scene={doc.scene} background="#FFFFFF" moving={moving} behind clear />}
          <Card doc={doc} faces={faces} open={open} onToggle={onToggle} moving={moving} />
          <Special type="card" open={open} />
        </Canvas>
      ) : (
        <p className="grid h-full place-items-center text-sm text-ink-soft">กำลังเตรียมการ์ด…</p>
      )}
    </div>
  );
}

export default class CardScene extends Component<Props> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  lose = () => this.setState({ failed: true });
  render() { return this.state.failed ? <FlatCard {...this.props} /> : <Stage {...this.props} onLost={this.lose} />; }
}
