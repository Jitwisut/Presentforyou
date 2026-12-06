"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { memo, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { FLOWER_BY_KIND, type BouquetPayload, type Stem } from "@/lib/bouquet";
import { Mat, PostFX, SELECT_GLOW, SoftShadow, StudioLights, canvasGl, noRaycast, useLowPower } from "../three/look";
import { RIM_Y, bowGeometry, flowerParts, paperTexture, wrapGeometry } from "./geometry";

const RADIUS = { s: 0.5, m: 0.65, l: 0.82 } as const;
/** top of the flower dome above the paper rim, per wrap style */
const DOME_ABOVE_RIM = 0.46;
/** flower heads render a bit larger than their stored scale */
const HEAD = 1.18;
const TIE = new THREE.Vector3(0, -0.95, 0);
/** lowest point of each wrap style (group is lifted by 0.05) */
const WRAP_BOTTOM = { cone: -1.6, round: -1.3, bag: -1.15 } as const;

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

/** blooms stay a little inside the rim so big heads at the edge don't poke through the paper */
const reachOf = (kind: Stem["kind"]) => (FLOWER_BY_KIND[kind]?.green ? 1 : 0.88);

function stemTransform(s: Stem, radius: number, rimY: number) {
  const green = FLOWER_BY_KIND[s.kind]?.green;
  const dome = rimY + DOME_ABOVE_RIM;
  const r = Math.min(1, Math.max(0, s.r));
  const reach = reachOf(s.kind);
  const x = Math.cos(s.theta) * r * radius * reach;
  const z = Math.sin(s.theta) * r * radius * reach;
  // heads sit on a dome that rises well above the paper rim (rim ≈ 0.45–0.55); greens fan out at the edge
  const y = green ? rimY + 0.06 + s.lift : dome - r * r * 0.27 + s.lift;
  const pos = new THREE.Vector3(x, y, z);
  const normal = new THREE.Vector3(x * (green ? 2.0 : 1.3), 1, z * (green ? 2.0 : 1.3)).normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
  return { pos, quat, green };
}

const Flower = memo(function Flower({
  stem, radius, rimY, selected, editable, onDown, appearDelay,
}: {
  stem: Stem; radius: number; rimY: number; selected: boolean; editable: boolean;
  onDown?: (e: ThreeEvent<PointerEvent>, id: string) => void; appearDelay: number;
}) {
  const group = useRef<THREE.Group>(null);
  const t0 = useRef<number | null>(null);
  const { pos, quat, green } = useMemo(() => stemTransform(stem, radius, rimY), [stem, radius, rimY]);
  const parts = flowerParts(stem.kind);

  const stemGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(pos.clone(), pos.clone().lerp(TIE, 0.5).add(new THREE.Vector3(0, 0, 0)), TIE);
    return new THREE.TubeGeometry(curve, 20, 0.014, 7, false);
  }, [pos]);

  useFrame((state) => {
    if (!group.current) return;
    if (t0.current === null) t0.current = state.clock.elapsedTime;
    const t = Math.min(1, Math.max(0, (state.clock.elapsedTime - t0.current - appearDelay) / 0.6));
    const ease = 1 - Math.pow(1 - t, 3);
    const pop = selected ? 1.12 + Math.sin(state.clock.elapsedTime * 6) * 0.02 : 1;
    group.current.scale.setScalar(stem.scale * HEAD * ease * pop);
  });

  return (
    <>
      <mesh geometry={stemGeo}>
        <Mat color={green ? "#76AE83" : "#7DB98A"} finish="leaf" />
      </mesh>
      <group
        ref={group}
        position={pos}
        quaternion={quat}
        scale={0}
        onPointerDown={editable ? (e) => onDown?.(e, stem.id) : undefined}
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

function Wrap({ wrap }: { wrap: BouquetPayload["wrap"] }) {
  const radius = RADIUS[wrap.size];
  const { outer, liner, bed, bandY, bandR } = useMemo(() => wrapGeometry(wrap.style, radius), [wrap.style, radius]);
  const tex = useMemo(() => paperTexture(wrap.paper, wrap.pattern), [wrap.paper, wrap.pattern]);
  const linerColor = useMemo(() => "#" + new THREE.Color(wrap.paper).lerp(new THREE.Color("#FFFFFF"), 0.6).getHexString(), [wrap.paper]);
  // a flat satin band hugging the paper just above and below bandY
  const band = useMemo(() => {
    const h = 0.075;
    return { top: bandR(bandY + h / 2) + 0.024, bottom: bandR(bandY - h / 2) + 0.024, h };
  }, [bandR, bandY]);

  return (
    <group>
      <mesh geometry={outer}>
        <Mat color="#ffffff" map={tex} finish="paper" />
      </mesh>
      <mesh geometry={liner}>
        <Mat color={linerColor} finish="paper" />
      </mesh>
      <mesh geometry={bed} raycast={noRaycast}>
        <Mat color={linerColor} vertexColors finish="paper" />
      </mesh>
      <mesh position={[0, bandY, 0]}>
        <cylinderGeometry args={[band.top, band.bottom, band.h, 72, 1, true]} />
        <Mat color={wrap.ribbon} finish="satin" side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={bowGeometry()} position={[0, bandY + 0.01, (band.top + band.bottom) / 2 + 0.02]}>
        <Mat color={wrap.ribbon} finish="satin" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** Pull the camera back on tall/narrow screens so the whole bouquet fits. */
function FitCamera({ base }: { base: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    // the bouquet is ~1.8 wide × 2.6 tall: back off further when the screen is narrow
    const z = Math.min(9, base * Math.max(1, 1.1 / aspect));
    camera.position.set(0, 0.9 * (z / base), z);
    camera.lookAt(0, -0.2, 0);
  }, [camera, size.width, size.height, base]);
  return null;
}

function DragPlane({ radius, y, onDrag, active, parent }: {
  /** radius the pointer maps to r = 1 (the bouquet radius × the dragged stem's reach) */
  radius: number; y: number; onDrag: (theta: number, r: number) => void; active: boolean; parent: React.RefObject<THREE.Group | null>;
}) {
  if (!active) return null;
  return (
    <mesh
      visible={false}
      position={[0, y, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      onPointerMove={(e) => {
        const local = parent.current ? parent.current.worldToLocal(e.point.clone()) : e.point;
        const { x, z } = local;
        onDrag(Math.atan2(z, x), Math.min(1, Math.hypot(x, z) / radius));
      }}
    >
      <planeGeometry args={[6, 6]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

function Bouquet({ bouquet, editable, selectedId, onSelect, onMove, spin, autoRotate, bloomIn, low }: Props & {
  spin: React.RefObject<{ active: boolean; angle: number }>;
  low: boolean;
}) {
  const radius = RADIUS[bouquet.wrap.size];
  const group = useRef<THREE.Group>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  /* eslint-disable react-hooks/immutability -- spin is a mutable ref shared with recordSpin */
  useFrame((_, dt) => {
    if (!group.current) return;
    if (spin.current.active) {
      spin.current.angle += dt * ((Math.PI * 2) / 4);
      group.current.rotation.y = spin.current.angle;
    } else if (autoRotate && !dragging) {
      group.current.rotation.y += dt * 0.3;
    }
  });
  /* eslint-enable react-hooks/immutability */

  return (
    <group
      onPointerUp={() => setDragging(null)}
      onPointerMissed={() => editable && onSelect?.(null)}
    >
      <group ref={group} position={[0, 0.05, 0]}>
        <Wrap wrap={bouquet.wrap} />
        {bouquet.stems.map((s, i) => (
          <Flower
            key={s.id}
            stem={s}
            radius={radius}
            rimY={RIM_Y[bouquet.wrap.style]}
            selected={s.id === selectedId}
            editable={!!editable}
            appearDelay={bloomIn ? 0.4 + i * 0.07 : 0}
            onDown={(e, id) => {
              e.stopPropagation();
              onSelect?.(id);
              setDragging(id);
            }}
          />
        ))}
        <DragPlane
          radius={radius * reachOf(bouquet.stems.find((s) => s.id === dragging)?.kind ?? "rose")}
          y={RIM_Y[bouquet.wrap.style] + DOME_ABOVE_RIM * 0.6}
          parent={group}
          active={!!dragging}
          onDrag={(theta, r) => dragging && onMove?.(dragging, theta, r)}
        />
      </group>
      {/* the bouquet floats: a wide, very soft shadow rather than a sharp contact one */}
      <SoftShadow y={WRAP_BOTTOM[bouquet.wrap.style] - 0.12} scale={3.2} far={1.2} blur={8} opacity={0.5} low={low} />
    </group>
  );
}

export default function BouquetScene(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spin = useRef({ active: false, angle: 0 });
  const [orbitEnabled, setOrbitEnabled] = useState(true);
  const low = useLowPower();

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
      dpr={low ? [1, 1.5] : [1, 2]}
      flat
      camera={{ position: [0, 0.9, 5.2], fov: 38 }}
      gl={canvasGl({ fx: true })}
      onCreated={({ gl }) => {
        canvasRef.current = gl.domElement;
      }}
    >
      <color attach="background" args={[props.bouquet.background]} />
      <FitCamera base={4.8} />
      <StudioLights />
      <Bouquet
        {...props}
        spin={spin}
        low={low}
        onSelect={(id) => {
          setOrbitEnabled(!id);
          props.onSelect?.(id);
        }}
      />
      <OrbitControls
        enabled={orbitEnabled}
        enablePan={false}
        minDistance={2.5}
        maxDistance={10}
        minPolarAngle={0.35}
        maxPolarAngle={1.75}
        target={[0, -0.2, 0]}
      />
      <PostFX low={low} />
    </Canvas>
  );
}
