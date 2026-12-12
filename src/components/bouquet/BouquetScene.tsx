"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { memo, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import * as THREE from "three";
import type { BouquetPayload, Stem } from "@/lib/bouquet";
import { Mat, PostFX, SELECT_GLOW, SoftShadow, StudioLights, canvasGl, noRaycast, useSceneQuality } from "../three/look";
import {
  basketGeometry, bowGeometry, exposedStemGeometry, flowerParts, frontWrapGeometry, paperTexture, wrapGeometry,
} from "./geometry";
import { BOUQUET_RADIUS, LAYOUT, flowerPose, type BouquetLayout } from "./layout";

export interface SceneHandle {
  /** PNG snapshot of the current frame */
  snapshot: () => Promise<Blob | null>;
  /** spins the bouquet once while recording; resolves with a video blob */
  recordSpin: (seconds?: number) => Promise<{ blob: Blob; ext: string } | null>;
  canvas: () => HTMLCanvasElement | null;
}

interface Props {
  bouquet: BouquetPayload;
  editable?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onMove?: (id: string, theta: number, r: number) => void;
  autoRotate?: boolean;
  /** play the "bloom in" entrance */
  bloomIn?: boolean;
  className?: string;
  /** imperative handle (a prop rather than `ref` so it survives next/dynamic) */
  handle?: React.RefObject<SceneHandle | null>;
}

const Flower = memo(function Flower({
  stem, size, layout, selected, editable, onDown, onDrag, onEnd, appearDelay,
}: {
  stem: Stem; size: number; layout: BouquetLayout; selected: boolean; editable: boolean;
  onDown: (e: ThreeEvent<PointerEvent>, stem: Stem, position: THREE.Vector3) => void;
  onDrag: (e: ThreeEvent<PointerEvent>) => void;
  onEnd: (e: ThreeEvent<PointerEvent>) => void;
  appearDelay: number;
}) {
  const group = useRef<THREE.Group>(null);
  const t0 = useRef<number | null>(null);
  const { pos, quat, green, scale } = useMemo(() => flowerPose(stem, layout, size), [stem, layout, size]);
  const parts = flowerParts(stem.kind);
  const exposed = layout.plane === "front";

  const stemGeo = useMemo(() => {
    if (exposed) return exposedStemGeometry(stem, pos, green, layout.tieY, layout.bottomY);
    const curve = new THREE.LineCurve3(pos, new THREE.Vector3(0, layout.tieY, 0));
    return new THREE.TubeGeometry(curve, 20, 0.014, 7, false);
  }, [stem, pos, layout, exposed, green]);
  useEffect(() => () => stemGeo.dispose(), [stemGeo]);

  useFrame((state) => {
    if (!group.current) return;
    if (t0.current === null) t0.current = state.clock.elapsedTime;
    const t = Math.min(1, Math.max(0, (state.clock.elapsedTime - t0.current - appearDelay) / 0.6));
    const ease = 1 - Math.pow(1 - t, 3);
    const pop = selected ? 1.12 + Math.sin(state.clock.elapsedTime * 6) * 0.02 : 1;
    group.current.scale.setScalar(stem.scale * scale * ease * pop);
  });

  return (
    <>
      <mesh key={exposed ? "exposed" : "covered"} geometry={stemGeo} raycast={noRaycast}>
        <Mat color={green ? "#76AE83" : "#7DB98A"} vertexColors={exposed && !green} finish="leaf" />
      </mesh>
      <group
        ref={group}
        position={pos}
        quaternion={quat}
        scale={0}
        onPointerDown={editable ? (e) => onDown(e, stem, pos) : undefined}
        onPointerMove={editable ? onDrag : undefined}
        onPointerUp={editable ? onEnd : undefined}
        onLostPointerCapture={editable ? onEnd : undefined}
      >
        {parts.map((p, i) => (
          <mesh key={i} geometry={p.geo}>
            <Mat
              color={p.role === "petal" ? stem.color : p.color ?? stem.color}
              vertexColors
              finish={p.finish ?? (green ? "leaf" : "petal")}
              emissive={selected && p.role === "petal" ? SELECT_GLOW : undefined}
              emissiveIntensity={0.3}
            />
          </mesh>
        ))}
      </group>
    </>
  );
});

const BAND_HEIGHT = 0.075;

function Ribbon({ color, y, top, bottom }: { color: string; y: number; top: number; bottom: number }) {
  return (
    <>
      <mesh position={[0, y, 0]}>
        <cylinderGeometry args={[top, bottom, BAND_HEIGHT, 72, 1, true]} />
        <Mat color={color} finish="satin" side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={bowGeometry()} position={[0, y + 0.01, (top + bottom) / 2 + 0.02]}>
        <Mat color={color} finish="satin" side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}

function Wrap({ wrap }: { wrap: BouquetPayload["wrap"] }) {
  const { style, paper, pattern, ribbon, size } = wrap;
  const radius = BOUQUET_RADIUS[size];
  const { tieY } = LAYOUT[style];
  if (style === "handTied") return <Ribbon color={ribbon} y={tieY} top={0.115} bottom={0.105} />;

  if (style === "bag") {
    const { body, liner, rim, handle, bowY, bowZ } = basketGeometry(radius);
    const fiber = "#" + new THREE.Color(paper).lerp(new THREE.Color("#B68A66"), 0.29).getHexString();
    return (
      <>
        <mesh geometry={body} raycast={noRaycast}>
          <Mat color={fiber} vertexColors finish="paper" />
        </mesh>
        <mesh geometry={liner} raycast={noRaycast}>
          <Mat color={paper} finish="paper" />
        </mesh>
        <mesh geometry={rim} raycast={noRaycast}>
          <Mat color={fiber} finish="matte" />
        </mesh>
        <mesh geometry={handle} raycast={noRaycast}>
          <Mat color={fiber} vertexColors finish="matte" />
        </mesh>
        <mesh geometry={bowGeometry()} position={[0, bowY, bowZ]} scale={1.3} raycast={noRaycast}>
          <Mat color={ribbon} finish="satin" side={THREE.DoubleSide} />
        </mesh>
      </>
    );
  }

  const tex = paperTexture(paper, pattern);
  if (style === "cone" || style === "round") {
    const { outer, liner, bed, bandY, bandR } = wrapGeometry(style, radius);
    const linerColor = "#" + new THREE.Color(paper).lerp(new THREE.Color("#FFFFFF"), 0.56).getHexString();
    return (
      <>
        <mesh geometry={outer} raycast={noRaycast}>
          <Mat map={tex} finish="paper" />
        </mesh>
        <mesh geometry={liner} raycast={noRaycast}>
          <Mat color={linerColor} finish="paper" />
        </mesh>
        <mesh geometry={bed} raycast={noRaycast}>
          <Mat color={paper} vertexColors finish="paper" />
        </mesh>
        <Ribbon color={ribbon} y={bandY} top={bandR(bandY + BAND_HEIGHT / 2) + 0.024} bottom={bandR(bandY - BAND_HEIGHT / 2) + 0.024} />
      </>
    );
  }

  const { outer, liner, folds } = frontWrapGeometry(style, radius);
  return (
    <>
      <mesh geometry={outer} raycast={noRaycast}>
        <Mat color="#E9CCD9" map={tex} vertexColors finish="paper" />
      </mesh>
      <mesh geometry={liner} raycast={noRaycast}>
        <Mat color={paper} vertexColors finish="paper" />
      </mesh>
      {folds && <mesh geometry={folds} raycast={noRaycast}><Mat map={tex} vertexColors finish="paper" /></mesh>}
      <Ribbon color={ribbon} y={tieY} top={0.128} bottom={0.116} />
    </>
  );
}

/** Pull the camera back on tall/narrow screens so the whole bouquet fits. */
function FitCamera({ layout, radius }: { layout: BouquetLayout; radius: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const front = layout.plane === "front";
    const base = (front ? 5.46 : 5.08) + (radius / 0.65 - 1) * 1.3;
    const minAspect = front ? 1.18 : 1.1;
    const aspect = size.width / Math.max(1, size.height);
    const z = Math.min(9.6, base * Math.max(1, minAspect / aspect));
    camera.position.set(0, (front ? 0.77 : 2.12) * (z / base), z);
    camera.lookAt(0, layout.targetY, 0);
  }, [camera, size.width, size.height, layout, radius]);
  return null;
}

interface FlowerDrag {
  stem: Stem;
  pointer: number;
  plane: THREE.Plane;
  offset: THREE.Vector3;
}

function Bouquet({ bouquet, editable, selectedId, onSelect, onMove, spin, autoRotate, bloomIn, low }: Props & {
  spin: React.RefObject<{ active: boolean; angle: number }>;
  low: boolean;
}) {
  const { style, size } = bouquet.wrap;
  const layout = LAYOUT[style];
  const scale = BOUQUET_RADIUS[size] / 0.65;
  const group = useRef<THREE.Group>(null);
  const drag = useRef<FlowerDrag | null>(null);

  const startDrag = (e: ThreeEvent<PointerEvent>, stem: Stem, pos: THREE.Vector3) => {
    if (e.button !== 0 || !group.current || drag.current) return;
    e.stopPropagation();
    const parent = group.current;
    const normal = new THREE.Vector3(0, layout.plane === "front" ? 0 : 1, layout.plane === "front" ? 1 : 0);
    normal.transformDirection(parent.matrixWorld);
    drag.current = {
      stem, pointer: e.pointerId,
      plane: new THREE.Plane().setFromNormalAndCoplanarPoint(normal, e.point),
      offset: pos.clone().sub(parent.worldToLocal(e.point.clone())),
    };
    (e.target as Element).setPointerCapture(e.pointerId);
    onSelect?.(stem.id);
  };

  const moveDrag = (e: ThreeEvent<PointerEvent>) => {
    const current = drag.current;
    if (!current || current.pointer !== e.pointerId || !group.current) return;
    e.stopPropagation();
    const point = e.ray.intersectPlane(current.plane, new THREE.Vector3());
    if (!point) return;
    const { x, y, z } = group.current.worldToLocal(point).add(current.offset);
    const u = x / (layout.width * scale);
    const v = layout.plane === "front"
      ? (y - layout.centerY - current.stem.lift) / (layout.height * scale)
      : z / (layout.depth * scale);
    onMove?.(current.stem.id, Math.atan2(v, u), Math.min(1, Math.hypot(u, v)));
  };

  const endDrag = (e: ThreeEvent<PointerEvent>) => {
    if (drag.current?.pointer !== e.pointerId) return;
    drag.current = null;
    const target = e.target as Element;
    if (target.hasPointerCapture(e.pointerId)) target.releasePointerCapture(e.pointerId);
  };

  /* eslint-disable react-hooks/immutability -- spin is a mutable ref shared with recordSpin */
  useFrame((_, dt) => {
    if (!group.current) return;
    if (spin.current.active) {
      spin.current.angle += dt * ((Math.PI * 2) / 4);
      group.current.rotation.y = spin.current.angle;
    } else if (autoRotate && !drag.current) {
      group.current.rotation.y += dt * 0.3;
    }
  });
  /* eslint-enable react-hooks/immutability */

  return (
    <group onPointerMissed={() => editable && onSelect?.(null)}>
      <group ref={group} position={[0, 0.05, 0]}>
        <Wrap key={style} wrap={bouquet.wrap} />
        {bouquet.stems.map((s, i) => (
          <Flower
            key={s.id}
            stem={s}
            size={scale}
            layout={layout}
            selected={s.id === selectedId}
            editable={!!editable && !s.by}
            appearDelay={bloomIn ? 0.4 + i * 0.07 : 0}
            onDown={startDrag}
            onDrag={moveDrag}
            onEnd={endDrag}
          />
        ))}
      </group>
      {/* the bouquet floats: a wide, very soft shadow rather than a sharp contact one */}
      <SoftShadow y={layout.bottomY - 0.08} scale={3.7} far={1.2} blur={8} opacity={0.5} low={low} />
    </group>
  );
}

export default function BouquetScene(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spin = useRef({ active: false, angle: 0 });
  const { low, ref, dpr } = useSceneQuality();
  const { style, size } = props.bouquet.wrap;
  const layout = LAYOUT[style];

  useImperativeHandle(props.handle, () => ({
    canvas: () => canvasRef.current,
    snapshot: () =>
      new Promise((resolve) => {
        const c = canvasRef.current;
        if (!c) return resolve(null);
        requestAnimationFrame(() => c.toBlob((b) => resolve(b), "image/png"));
      }),
    recordSpin: async (seconds = 4) => {
      const c = canvasRef.current;
      if (!c || typeof MediaRecorder === "undefined" || !c.captureStream) return null;
      const types = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
      const mime = types.find((t) => MediaRecorder.isTypeSupported(t));
      if (!mime) return null;
      const stream = c.captureStream(30);
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const done = new Promise<void>((res) => (rec.onstop = () => res()));
      spin.current = { active: true, angle: 0 };
      rec.start(250);
      await new Promise((r) => setTimeout(r, seconds * 1000));
      rec.stop();
      await done;
      spin.current.active = false;
      stream.getTracks().forEach((t) => t.stop());
      return { blob: new Blob(chunks, { type: mime.split(";")[0] }), ext: mime.startsWith("video/mp4") ? "mp4" : "webm" };
    },
  }));

  return (
    <Canvas
      className={props.className}
      ref={ref}
      dpr={dpr}
      flat
      camera={{ position: [0, 0.9, 5.2], fov: 38 }}
      gl={canvasGl({ fx: !low })}
      onCreated={({ gl }) => {
        canvasRef.current = gl.domElement;
      }}
    >
      <color attach="background" args={[props.bouquet.background]} />
      <FitCamera layout={layout} radius={BOUQUET_RADIUS[size]} />
      <StudioLights />
      <Bouquet {...props} spin={spin} low={low} />
      <OrbitControls
        enabled={!props.selectedId}
        enablePan={false}
        minDistance={2.5}
        maxDistance={10}
        minPolarAngle={0.35}
        maxPolarAngle={1.75}
        target={[0, layout.targetY, 0]}
      />
      {!low && <PostFX />}
    </Canvas>
  );
}
