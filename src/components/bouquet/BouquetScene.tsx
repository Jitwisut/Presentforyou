"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Outlines } from "@react-three/drei";
import { memo, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { FLOWER_BY_KIND, type BouquetPayload, type Stem } from "@/lib/bouquet";
import { flowerParts, paperTexture, toonRamp } from "./geometry";

export const INK = "#3B2F4A";
const RADIUS = { s: 0.5, m: 0.65, l: 0.82 } as const;
const DOME_H = 0.74;
const TIE = new THREE.Vector3(0, -0.95, 0);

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

function Toon({ color, map, side }: { color: string; map?: THREE.Texture; side?: THREE.Side }) {
  return <meshToonMaterial color={color} gradientMap={toonRamp()} map={map ?? null} side={side ?? THREE.FrontSide} />;
}

function stemTransform(s: Stem, radius: number) {
  const green = FLOWER_BY_KIND[s.kind]?.green;
  const r = Math.min(1, Math.max(0, s.r));
  const x = Math.cos(s.theta) * r * radius;
  const z = Math.sin(s.theta) * r * radius;
  // heads sit on a dome that rises well above the paper rim (rim ≈ 0.4); greens peek out at the edge
  const y = green ? 0.38 + s.lift : DOME_H - r * r * 0.32 + s.lift;
  const pos = new THREE.Vector3(x, y, z);
  const normal = new THREE.Vector3(x * (green ? 2.0 : 1.3), 1, z * (green ? 2.0 : 1.3)).normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
  return { pos, quat, green };
}

const Flower = memo(function Flower({
  stem, radius, selected, editable, onDown, appearDelay,
}: {
  stem: Stem; radius: number; selected: boolean; editable: boolean;
  onDown?: (e: ThreeEvent<PointerEvent>, id: string) => void; appearDelay: number;
}) {
  const group = useRef<THREE.Group>(null);
  const t0 = useRef<number | null>(null);
  const { pos, quat, green } = useMemo(() => stemTransform(stem, radius), [stem, radius]);
  const parts = flowerParts(stem.kind);

  const stemGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(pos.clone(), pos.clone().lerp(TIE, 0.5).add(new THREE.Vector3(0, 0, 0)), TIE);
    return new THREE.TubeGeometry(curve, 6, 0.012, 4, false);
  }, [pos]);

  useFrame((state) => {
    if (!group.current) return;
    if (t0.current === null) t0.current = state.clock.elapsedTime;
    const t = Math.min(1, Math.max(0, (state.clock.elapsedTime - t0.current - appearDelay) / 0.6));
    const ease = 1 - Math.pow(1 - t, 3);
    const pop = selected ? 1.12 + Math.sin(state.clock.elapsedTime * 6) * 0.02 : 1;
    group.current.scale.setScalar(stem.scale * ease * pop);
  });

  return (
    <>
      <mesh geometry={stemGeo}>
        <Toon color={green ? "#7DB58A" : "#86C08F"} />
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
            <Toon color={p.role === "petal" ? stem.color : p.color ?? stem.color} />
            {p.role === "petal" && <Outlines thickness={selected ? 0.022 : 0.012} color={selected ? "#FF5C8A" : INK} />}
          </mesh>
        ))}
      </group>
    </>
  );
});

function Wrap({ wrap }: { wrap: BouquetPayload["wrap"] }) {
  const radius = RADIUS[wrap.size];
  const { outer, inner, bandY, bandR } = useMemo(() => {
    let prof: [number, number][];
    if (wrap.style === "round") prof = [[0.12, -1.35], [0.22, -1.0], [radius * 0.8, -0.35], [radius + 0.28, 0.0], [radius + 0.38, 0.22]];
    else if (wrap.style === "bag") prof = [[0.001, -1.2], [radius * 0.75, -1.2], [radius * 0.8, -0.6], [radius + 0.1, -0.05], [radius + 0.14, 0.12]];
    else prof = [[0.04, -1.65], [0.16, -1.05], [radius * 0.85, -0.2], [radius + 0.3, 0.18], [radius + 0.42, 0.42]];
    const pts = prof.map(([r, y]) => new THREE.Vector2(r, y));
    const outer = new THREE.LatheGeometry(pts, 9);
    const inner = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p.x * 0.96, p.y + 0.06)), 9, Math.PI / 9);
    const bandY = wrap.style === "bag" ? -0.55 : -0.92;
    // radius of the profile at bandY (linear interpolate)
    let bandR = 0.2;
    for (let i = 0; i < prof.length - 1; i++) {
      const [r1, y1] = prof[i], [r2, y2] = prof[i + 1];
      if (bandY >= y1 && bandY <= y2) bandR = r1 + ((bandY - y1) / (y2 - y1)) * (r2 - r1);
    }
    return { outer, inner, bandY, bandR };
  }, [wrap.style, radius]);
  const tex = useMemo(() => paperTexture(wrap.paper, wrap.pattern), [wrap.paper, wrap.pattern]);

  return (
    <group>
      <mesh geometry={outer}>
        <Toon color="#ffffff" map={tex} side={THREE.DoubleSide} />
        <Outlines thickness={0.015} color={INK} />
      </mesh>
      <mesh geometry={inner}>
        <Toon color="#FFFDF8" side={THREE.DoubleSide} />
      </mesh>
      {/* ribbon band + bow */}
      <mesh position={[0, bandY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[bandR + 0.02, 0.03, 6, 24]} />
        <Toon color={wrap.ribbon} />
      </mesh>
      <group position={[0, bandY, bandR + 0.05]}>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.13, 0.02, 0]} rotation={[0, 0, side * 0.35]} scale={[1.25, 0.75, 0.5]}>
            <torusGeometry args={[0.09, 0.035, 6, 14]} />
            <Toon color={wrap.ribbon} />
            <Outlines thickness={0.01} color={INK} />
          </mesh>
        ))}
        <mesh>
          <sphereGeometry args={[0.055, 8, 6]} />
          <Toon color={wrap.ribbon} />
          <Outlines thickness={0.01} color={INK} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={"t" + side} position={[side * 0.07, -0.17, 0.01]} rotation={[0, 0, side * 0.25]}>
            <boxGeometry args={[0.06, 0.3, 0.012]} />
            <Toon color={wrap.ribbon} />
          </mesh>
        ))}
      </group>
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

function DragPlane({ radius, onDrag, active, parent }: {
  radius: number; onDrag: (theta: number, r: number) => void; active: boolean; parent: React.RefObject<THREE.Group | null>;
}) {
  if (!active) return null;
  return (
    <mesh
      position={[0, DOME_H * 0.6, 0]}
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

function Bouquet({ bouquet, editable, selectedId, onSelect, onMove, spin, autoRotate, bloomIn }: Props & {
  spin: React.RefObject<{ active: boolean; angle: number }>;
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
          radius={radius}
          parent={group}
          active={!!dragging}
          onDrag={(theta, r) => dragging && onMove?.(dragging, theta, r)}
        />
      </group>
    </group>
  );
}

export default function BouquetScene(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spin = useRef({ active: false, angle: 0 });
  const [orbitEnabled, setOrbitEnabled] = useState(true);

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
      dpr={[1, 2]}
      camera={{ position: [0, 0.9, 5.2], fov: 38 }}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      onCreated={({ gl }) => {
        canvasRef.current = gl.domElement;
      }}
    >
      <color attach="background" args={[props.bouquet.background]} />
      <FitCamera base={4.8} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[2, 4, 3]} intensity={1.9} />
      <directionalLight position={[-3, 1, -2]} intensity={0.35} />
      <Bouquet
        {...props}
        spin={spin}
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
    </Canvas>
  );
}
