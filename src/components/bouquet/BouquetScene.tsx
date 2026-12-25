"use client";
import Special from "../forever/Special";
import { useReducedMotion } from "@/lib/useReducedMotion";

import { recordScene } from "@/lib/video";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { memo, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { BouquetPayload, FlowerKind, RibbonStyle, Stem } from "@/lib/bouquet";
import { Mat, PostFX, Precompile, SELECT_GLOW, StudioLights, canvasGl, noRaycast, useSceneQuality } from "../three/look";
import Air, { MOODS } from "../three/Air";
import { castingParts } from "./flowers";
import { basketGeometry, frontWrapGeometry, paperTexture, stemsGeometry, wrapGeometry } from "./geometry";
import { bandGeometry, bowGeometry } from "./ribbon";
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

interface Placed extends ReturnType<typeof flowerPose> {
  stem: Stem;
  /** seconds before it pops up; null = already there */
  delay: number | null;
}

const matrix = new THREE.Matrix4(), size3 = new THREE.Vector3(), tone = new THREE.Color(), glow = new THREE.Color(SELECT_GLOW);

/** Every flower of one kind, drawn together. */
const Blooms = memo(function Blooms({ kind, items, selectedId }: { kind: FlowerKind; items: Placed[]; selectedId: string | null }) {
  const parts = castingParts(kind);
  const room = Math.ceil(items.length / 8) * 8;
  const meshes = useRef<(THREE.InstancedMesh | null)[]>([]);
  const born = useRef(new Map<string, number>());
  const settled = useRef(false);
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    settled.current = false;
    invalidate();
  }, [items, selectedId, room, invalidate]);

  useFrame((state) => {
    if (settled.current) return;
    const now = state.clock.elapsedTime, seen = born.current;
    let moving = false;
    items.forEach(({ stem, pos, quat, scale, delay }, i) => {
      if (!seen.has(stem.id)) seen.set(stem.id, now);
      const t = delay === null ? 1 : THREE.MathUtils.clamp((now - seen.get(stem.id)! - delay) / 0.6, 0, 1);
      const selected = stem.id === selectedId;
      if (t < 1 || selected) moving = true;
      const pop = selected ? 1.12 + Math.sin(now * 6) * 0.02 : 1;
      matrix.compose(pos, quat, size3.setScalar(Math.max(1e-4, stem.scale * scale * (1 - Math.pow(1 - t, 3)) * pop)));
      tone.set(stem.color);
      if (selected) tone.lerp(glow, 0.3);
      meshes.current.forEach((mesh, k) => {
        mesh?.setMatrixAt(i, matrix);
        if (parts[k]?.role === "petal") mesh?.setColorAt(i, tone);
      });
    });
    for (const id of seen.keys()) if (!items.some((item) => item.stem.id === id)) seen.delete(id);
    for (const mesh of meshes.current) {
      if (!mesh) continue;
      mesh.count = items.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    settled.current = !moving;
    if (moving) state.invalidate();
  });

  return parts.map((p, k) => (
    <instancedMesh
      key={`${k}:${room}`}
      ref={(mesh) => {
        meshes.current[k] = mesh;
        // there from the start, because meshes with and without it use different shaders
        if (mesh && p.role === "petal") mesh.instanceColor ??= new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3);
      }}
      args={[p.geo, undefined, room]}
      count={0}
      castShadow={!!p.shadow}
      receiveShadow
      frustumCulled={false}
      raycast={noRaycast}
      onBeforeShadow={(_gl, _object, _camera, _light, geometry) => { if (p.shadow) geometry.setDrawRange(p.drawn!, p.shadow); }}
      onAfterShadow={(_gl, _object, _camera, _light, geometry) => { if (p.shadow) geometry.setDrawRange(0, p.drawn!); }}
    >
      <Mat color={p.role === "petal" ? "#ffffff" : p.color} vertexColors finish={p.finish ?? "petal"} side={THREE.DoubleSide} />
    </instancedMesh>
  ));
});

// An invisible egg around each kind of flower takes the taps: far cheaper to hit-test than its petals.
const eggs = new Map<FlowerKind, { center: THREE.Vector3; radius: THREE.Vector3 }>();
const eggGeometry = new THREE.SphereGeometry(1, 14, 10);
function eggOf(kind: FlowerKind) {
  let egg = eggs.get(kind);
  if (!egg) {
    const box = new THREE.Box3();
    for (const { geo } of castingParts(kind)) {
      geo.computeBoundingBox();
      box.union(geo.boundingBox!);
    }
    egg = { center: box.getCenter(new THREE.Vector3()), radius: box.getSize(new THREE.Vector3()).multiplyScalar(0.46).max(new THREE.Vector3(0.12, 0.12, 0.12)) };
    eggs.set(kind, egg);
  }
  return egg;
}

const Stems = memo(function Stems({ placed, layout }: { placed: Placed[]; layout: BouquetLayout }) {
  const geometry = useMemo(() => stemsGeometry(placed, layout), [placed, layout]);
  useEffect(() => () => geometry?.dispose(), [geometry]);
  return geometry && (
    <mesh castShadow receiveShadow geometry={geometry} raycast={noRaycast}>
      <Mat vertexColors finish="leaf" />
    </mesh>
  );
});

const BAND_HEIGHT = 0.075;

function Bow({ color, style, position, scale }: { color: string; style: RibbonStyle; position: [number, number, number]; scale: number }) {
  return (
    <mesh castShadow receiveShadow geometry={bowGeometry(style)} scale={scale} position={position} raycast={noRaycast}>
      <Mat color={color} finish={style === "twine" ? "cookie" : "satin"} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Ribbon({ color, style = "bow", y, top, bottom }: { color: string; style?: RibbonStyle; y: number; top: number; bottom: number }) {
  const band = useMemo(() => bandGeometry(style, top, bottom, BAND_HEIGHT), [style, top, bottom]);
  useEffect(() => () => band.dispose(), [band]);
  return (
    <>
      <mesh castShadow receiveShadow geometry={band} position={[0, y, 0]} raycast={noRaycast}>
        <Mat color={color} finish={style === "twine" ? "cookie" : "satin"} side={THREE.DoubleSide} />
      </mesh>
      <Bow color={color} style={style} scale={1.5} position={[0, y + 0.01, (top + bottom) / 2 + 0.065]} />
    </>
  );
}

const blend = (from: string, to: string, k: number) => "#" + new THREE.Color(from).lerp(new THREE.Color(to), k).getHexString();

function Wrap({ wrap, filled }: { wrap: BouquetPayload["wrap"]; filled: boolean }) {
  const { style, paper, pattern, ribbon, size, inner, bow = "bow" } = wrap;
  const radius = BOUQUET_RADIUS[size];
  const { tieY } = LAYOUT[style];
  if (style === "handTied") return <Ribbon color={ribbon} style={bow} y={tieY} top={0.115} bottom={0.105} />;

  if (style === "bag") {
    const { body, liner, rim, handle, bowY, bowZ, foliage } = basketGeometry(radius);
    const fiber = blend(paper, "#B68A66", 0.29);
    return (
      <>
        <mesh castShadow receiveShadow geometry={body} raycast={noRaycast}>
          <Mat color={fiber} vertexColors finish="paper" />
        </mesh>
        <mesh castShadow receiveShadow geometry={liner} raycast={noRaycast}>
          <Mat color={inner ?? paper} finish="paper" />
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
        <Bow color={ribbon} style={bow} position={[0, bowY, bowZ]} scale={1.3} />
      </>
    );
  }

  const tex = paperTexture(paper, pattern);
  if (style === "cone" || style === "round") {
    const { outer, liner, bed, foliage, bandY, bandR } = wrapGeometry(style, radius);
    return (
      <>
        <mesh castShadow receiveShadow geometry={outer} raycast={noRaycast}>
          <Mat map={tex} vertexColors finish="paper" />
        </mesh>
        <mesh castShadow receiveShadow geometry={liner} raycast={noRaycast}>
          <Mat color={inner ?? blend(paper, "#FFFFFF", 0.56)} finish="paper" />
        </mesh>
        <mesh receiveShadow geometry={bed} raycast={noRaycast}>
          <Mat color={inner ?? paper} vertexColors finish="paper" />
        </mesh>
        {filled && (
          <mesh castShadow receiveShadow geometry={foliage} raycast={noRaycast}>
            <Mat color="#76A574" vertexColors finish="leaf" />
          </mesh>
        )}
        <Ribbon color={ribbon} style={bow} y={bandY} top={bandR(bandY + BAND_HEIGHT / 2) + 0.024} bottom={bandR(bandY - BAND_HEIGHT / 2) + 0.024} />
      </>
    );
  }

  const { outer, liner, folds } = frontWrapGeometry(style, radius);
  return (
    <>
      <mesh castShadow receiveShadow geometry={outer} raycast={noRaycast}>
        <Mat color="#F3E6EA" map={tex} vertexColors finish="paper" />
      </mesh>
      <mesh castShadow receiveShadow geometry={liner} raycast={noRaycast}>
        <Mat color={inner ?? paper} vertexColors finish="paper" />
      </mesh>
      {folds && <mesh castShadow receiveShadow geometry={folds} raycast={noRaycast}><Mat map={tex} vertexColors finish="paper" /></mesh>}
      <Ribbon color={ribbon} style={bow} y={tieY} top={0.128} bottom={0.116} />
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
  const reduced = useReducedMotion();
  const pops = !reduced && (bloomIn ? "all" : editable ? "new" : null);

  const placed = useMemo<Placed[]>(() => bouquet.stems.map((stem, i) => ({
    stem, ...flowerPose(stem, layout, scale), delay: pops === "all" ? 0.4 + i * 0.07 : pops ? 0 : null,
  })), [bouquet.stems, layout, scale, pops]);
  const kinds = useMemo(() => {
    const map = new Map<FlowerKind, Placed[]>();
    for (const item of placed) map.set(item.stem.kind, [...(map.get(item.stem.kind) ?? []), item]);
    return [...map];
  }, [placed]);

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
        <Stems placed={placed} layout={layout} />
        {kinds.map(([kind, items]) => <Blooms key={kind} kind={kind} items={items} selectedId={selectedId ?? null} />)}
        {editable && placed.map(({ stem, pos, quat, scale: k }) => {
          if (stem.by) return null;
          const { center, radius } = eggOf(stem.kind);
          return (
            <group key={stem.id} position={pos} quaternion={quat} scale={k * stem.scale}>
              <mesh visible={false} geometry={eggGeometry} position={center} scale={radius}
                onPointerDown={(e) => startDrag(e, stem, pos)} onPointerMove={moveDrag} onPointerUp={endDrag} onLostPointerCapture={endDrag} />
            </group>
          );
        })}
      </group>
      <GroundShadow y={layout.bottomY - 0.08} size={scale} wide={style === "bag"} />
      <Special type="bouquet" scale={Math.max(1, scale)} />
      {bouquet.scene && <Air scene={bouquet.scene} background={bouquet.background} moving={!!autoRotate && !reduced} />}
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
      <StudioLights strength={0.84} fill={2.5} shadowSize={low ? 1024 : 2048} mood={props.bouquet.scene && MOODS[props.bouquet.scene]} />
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
      <Precompile fx={!low} />
    </Canvas>
  );
}
