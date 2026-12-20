"use client";
import { useReducedMotion } from "@/lib/useReducedMotion";

import { recordScene } from "@/lib/video";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { memo, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import * as THREE from "three";
import type { BouquetPayload, Stem } from "@/lib/bouquet";
import { Mat, PostFX, SELECT_GLOW, StudioLights, canvasGl, noRaycast, useSceneQuality } from "../three/look";
import {
  basketGeometry, bowGeometry, exposedStemGeometry, wrappedStemGeometry, flowerParts, frontWrapGeometry, paperTexture, wrapGeometry,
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
  appearDelay: number | null;
}) {
  const group = useRef<THREE.Group>(null);
  const t0 = useRef<number | null>(null);
  const { pos, quat, green, scale } = useMemo(() => flowerPose(stem, layout, size), [stem, layout, size]);
  const parts = flowerParts(stem.kind);
  const exposed = layout.plane === "front";

  const stemGeo = useMemo(() => {
    if (exposed) return exposedStemGeometry(stem, pos, green, layout.tieY, layout.bottomY);
    return wrappedStemGeometry(stem, pos, green, layout.tieY);
  }, [stem, pos, layout, exposed, green]);
  useEffect(() => () => stemGeo.dispose(), [stemGeo]);

  useFrame((state) => {
    if (!group.current) return;
    if (t0.current === null) t0.current = state.clock.elapsedTime;
    const t = appearDelay === null ? 1 : Math.min(1, Math.max(0, (state.clock.elapsedTime - t0.current - appearDelay) / 0.6));
    if (t < 1 || selected) state.invalidate();
    const ease = 1 - Math.pow(1 - t, 3);
    const pop = selected ? 1.12 + Math.sin(state.clock.elapsedTime * 6) * 0.02 : 1;
    group.current.scale.setScalar(stem.scale * scale * ease * pop);
  });

  return (
    <>
      <mesh castShadow receiveShadow key={exposed ? "exposed" : "covered"} geometry={stemGeo} raycast={noRaycast}>
        <Mat color={green ? "#76AE83" : "#7DB98A"} vertexColors={!exposed || !green} finish="leaf" />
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
        {editable && (
          <mesh visible={false} position={[0, 0.08, 0]}>
            <sphereGeometry args={[0.21, 12, 8]} />
          </mesh>
        )}
        {parts.map((p, i) => (
          <mesh castShadow receiveShadow key={i} geometry={p.geo}>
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
      <mesh castShadow receiveShadow position={[0, y, 0]}>
        <cylinderGeometry args={[top, bottom, BAND_HEIGHT, 72, 1, true]} />
        <Mat color={color} finish="satin" side={THREE.DoubleSide} />
      </mesh>
      <mesh castShadow receiveShadow geometry={bowGeometry()} scale={1.5} position={[0, y + 0.01, (top + bottom) / 2 + 0.065]}>
        <Mat color={color} finish="satin" side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}

function Wrap({ wrap, filled }: { wrap: BouquetPayload["wrap"]; filled: boolean }) {
  const { style, paper, pattern, ribbon, size } = wrap;
  const radius = BOUQUET_RADIUS[size];
  const { tieY } = LAYOUT[style];
  if (style === "handTied") return <Ribbon color={ribbon} y={tieY} top={0.115} bottom={0.105} />;

  if (style === "bag") {
    const { body, liner, rim, handle, bowY, bowZ, foliage } = basketGeometry(radius);
    const fiber = "#" + new THREE.Color(paper).lerp(new THREE.Color("#B68A66"), 0.29).getHexString();
    return (
      <>
        <mesh castShadow receiveShadow geometry={body} raycast={noRaycast}>
          <Mat color={fiber} vertexColors finish="paper" />
        </mesh>
        <mesh castShadow receiveShadow geometry={liner} raycast={noRaycast}>
          <Mat color={paper} finish="paper" />
        </mesh>
        {filled && (
          <mesh castShadow receiveShadow geometry={foliage} raycast={noRaycast}>
            <Mat color="#76A574" vertexColors finish="leaf" />
          </mesh>
        )}
        <mesh castShadow receiveShadow geometry={rim} raycast={noRaycast}>
          <Mat color={fiber} finish="matte" />
        </mesh>
        <mesh castShadow receiveShadow geometry={handle} raycast={noRaycast}>
          <Mat color={fiber} vertexColors finish="matte" />
        </mesh>
        <mesh castShadow receiveShadow geometry={bowGeometry()} position={[0, bowY, bowZ]} scale={1.3} raycast={noRaycast}>
          <Mat color={ribbon} finish="satin" side={THREE.DoubleSide} />
        </mesh>
      </>
    );
  }

  const tex = paperTexture(paper, pattern);
  if (style === "cone" || style === "round") {
    const { outer, liner, bed, foliage, bandY, bandR } = wrapGeometry(style, radius);
    const linerColor = "#" + new THREE.Color(paper).lerp(new THREE.Color("#FFFFFF"), 0.56).getHexString();
    return (
      <>
        <mesh castShadow receiveShadow geometry={outer} raycast={noRaycast}>
          <Mat map={tex} vertexColors finish="paper" />
        </mesh>
        <mesh castShadow receiveShadow geometry={liner} raycast={noRaycast}>
          <Mat color={linerColor} finish="paper" />
        </mesh>
        <mesh receiveShadow geometry={bed} raycast={noRaycast}>
          <Mat color={paper} vertexColors finish="paper" />
        </mesh>
        {filled && (
          <mesh castShadow receiveShadow geometry={foliage} raycast={noRaycast}>
            <Mat color="#76A574" vertexColors finish="leaf" />
          </mesh>
        )}
        <Ribbon color={ribbon} y={bandY} top={bandR(bandY + BAND_HEIGHT / 2) + 0.024} bottom={bandR(bandY - BAND_HEIGHT / 2) + 0.024} />
      </>
    );
  }

  const { outer, liner, folds } = frontWrapGeometry(style, radius);
  return (
    <>
      <mesh castShadow receiveShadow geometry={outer} raycast={noRaycast}>
        <Mat color="#E9CCD9" map={tex} vertexColors finish="paper" />
      </mesh>
      <mesh castShadow receiveShadow geometry={liner} raycast={noRaycast}>
        <Mat color={paper} vertexColors finish="paper" />
      </mesh>
      {folds && <mesh castShadow receiveShadow geometry={folds} raycast={noRaycast}><Mat map={tex} vertexColors finish="paper" /></mesh>}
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
  origin: THREE.Vector3;
  start: THREE.Vector2;
  rotation: THREE.Quaternion;
  position: THREE.Vector3;
}

// The floating bouquet needs only a diffuse footprint. Keep the depth pass for
// the much more visible shadows between petals and on the wrapping paper.
function GroundShadow({ y, size, wide }: { y: number; size: number; wide: boolean }) {
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(1, 1, 32, 32);
    const points = plane.attributes.position;
    const colors = new Float32Array(points.count * 4);
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), z = points.getY(i);
      const r2 = x * x + z * z;
      const offset = (x - 0.09) ** 2 + (z - 0.06) ** 2;
      colors.set([1, 1, 1, 0.19 * Math.exp(-72 * r2) + 0.13 * Math.exp(-23 * offset)], i * 4);
    }
    plane.setAttribute("color", new THREE.BufferAttribute(colors, 4));
    return plane;
  }, []);
  const width = (wide ? 3.6 : 2.2) * size;
  return (
    <mesh geometry={geometry} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}
      scale={[width, width * 0.72, 1]} raycast={noRaycast}>
      <meshBasicMaterial vertexColors color="#543348" transparent depthWrite={false} />
    </mesh>
  );
}

function Bouquet({ bouquet, editable, selectedId, onSelect, onMove, spin, autoRotate, bloomIn }: Props & {
  spin: React.RefObject<{ active: boolean; started: number }>;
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
    // Drag on the screen plane, then rotate that displacement onto the arrangement.
    // A horizontal ray/plane intersection otherwise jumps at eye level.
    const view = e.camera.getWorldDirection(new THREE.Vector3()).negate();
    if (layout.plane === "front" && view.dot(normal) < 0) normal.negate();
    drag.current = {
      stem, pointer: e.pointerId,
      plane: new THREE.Plane().setFromNormalAndCoplanarPoint(view, e.point),
      origin: e.point.clone(),
      start: new THREE.Vector2(e.clientX, e.clientY),
      rotation: new THREE.Quaternion().setFromUnitVectors(view, normal),
      position: parent.localToWorld(pos.clone()),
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
    if (Math.hypot(e.clientX - current.start.x, e.clientY - current.start.y) < 5) return;
    point.sub(current.origin).applyQuaternion(current.rotation).add(current.position);
    const { x, y, z } = group.current.worldToLocal(point);
    const u = x / (layout.width * scale);
    const v = layout.plane === "front"
      ? (y - layout.centerY - current.stem.lift) / (layout.height * scale)
      : z / (layout.depth * scale);
    onMove?.(current.stem.id, Math.atan2(v, u), Math.min(1, Math.hypot(u, v)));
  };

  const reduced = useReducedMotion();
  const endDrag = (e: ThreeEvent<PointerEvent>) => {
    if (drag.current?.pointer !== e.pointerId) return;
    drag.current = null;
    const target = e.target as Element;
    if (target.hasPointerCapture(e.pointerId)) target.releasePointerCapture(e.pointerId);
  };

  useFrame((state, dt) => {
    if (!group.current) return;
    if (spin.current.active) {
      state.invalidate();
      group.current.rotation.y = (performance.now() - spin.current.started) * (Math.PI * 2 / 4000);
    } else if (!reduced && autoRotate && !drag.current) {
      state.invalidate();
      group.current.rotation.y += dt * 0.3;
    }
  });

  return (
    <group onPointerMissed={() => editable && onSelect?.(null)}>
      <group ref={group} position={[0, 0.05, 0]}>
        <Wrap key={style} wrap={bouquet.wrap} filled={bouquet.stems.length > 0} />
        {bouquet.stems.map((s, i) => (
          <Flower
            key={s.id}
            stem={s}
            size={scale}
            layout={layout}
            selected={s.id === selectedId}
            editable={!!editable && !s.by}
            appearDelay={bloomIn ? 0.4 + i * 0.07 : editable ? 0 : null}
            onDown={startDrag}
            onDrag={moveDrag}
            onEnd={endDrag}
          />
        ))}
      </group>
      <GroundShadow y={layout.bottomY - 0.08} size={scale} wide={style === "bag"} />
    </group>
  );
}

export default function BouquetScene(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spin = useRef({ active: false, started: 0 });
  const invalidate = useRef<() => void>(null);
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
    recordSpin: (seconds = 4) => recordScene(canvasRef.current, seconds, (active) => {
      spin.current = { active, started: performance.now() };
      invalidate.current?.();
    }),
  }));

  return (
    <Canvas
      className={props.className}
      ref={ref}
      dpr={dpr}
      shadows="percentage"
      frameloop="demand"
      flat
      camera={{ position: [0, 0.9, 5.2], fov: 38 }}
      gl={canvasGl({ fx: !low })}
      onCreated={({ gl, invalidate: requestFrame }) => {
        invalidate.current = requestFrame;
        canvasRef.current = gl.domElement;
      }}
    >
      <color attach="background" args={[props.bouquet.background]} />
      <FitCamera layout={layout} radius={BOUQUET_RADIUS[size]} />
      <StudioLights shadowSize={low ? 512 : 1024} />
      <Bouquet {...props} spin={spin} />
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
