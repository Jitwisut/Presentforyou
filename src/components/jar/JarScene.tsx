"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as T from "three";
import { glow } from "../christmas/Pine";
import { glasses, letterColors } from "@/lib/jar";

export interface JarStar {
  id: string;
  color: number;
  locked: boolean;
  opened: boolean;
}
interface Props {
  stars: JarStar[];
  glass: number;
  lid: number;
  selected: string | null;
  onPick?: (id: string) => void;
  angle: RefObject<number>;
  active: boolean;
  reduced: boolean;
  lost: () => void;
}

/** A puffy five-point paper star: a rounded star outline extruded with a soft bevel. */
function starGeometry() {
  const shape = new T.Shape();
  const points = 5, outer = 0.2, inner = 0.1;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i) shape.lineTo(x, y);
    else shape.moveTo(x, y);
  }
  shape.closePath();
  const g = new T.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.035, bevelSegments: 4, curveSegments: 1 });
  g.center();
  return g;
}

/** Where the n-th star rests in the jar: a loose heap, deterministic so the sender and recipient see the same jar. */
function rest(i: number): { pos: [number, number, number]; rot: [number, number, number] } {
  const layer = Math.floor(i / 4);
  const a = i * 2.4 + layer * 0.9;
  const r = 0.12 + ((i * 7) % 5) * 0.085;
  return {
    pos: [Math.cos(a) * r, -0.5 + layer * 0.27 + ((i * 3) % 4) * 0.02, Math.sin(a) * r * 0.9],
    rot: [Math.sin(i * 1.7) * 0.9 + 0.2, Math.cos(i * 2.3) * 0.9, i * 1.9],
  };
}

function Star({ star, index, selected, geometry, onPick, reduced }: {
  star: JarStar; index: number; selected: boolean; geometry: T.BufferGeometry; onPick?: (id: string) => void; reduced: boolean;
}) {
  const ref = useRef<T.Group>(null);
  const spot = useMemo(() => rest(index), [index]);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime;
    const lift = selected ? 0.34 : 0;
    const bob = reduced ? 0 : Math.sin(t * 1.4 + index) * 0.012;
    g.position.y += (spot.pos[1] + lift + bob - g.position.y) * 0.12;
    g.rotation.z += ((selected ? 0 : spot.rot[2]) - g.rotation.z) * 0.1;
  });
  const color = star.locked ? "#cfc7dd" : letterColors[star.color];
  return (
    <group ref={ref} position={spot.pos} rotation={spot.rot}>
      <mesh
        geometry={geometry}
        onClick={(e) => {
          if (e.delta > 6) return; // a drag that turned the jar, not a tap
          e.stopPropagation();
          onPick?.(star.id);
        }}
        onPointerOver={() => onPick && (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <meshStandardMaterial color={color} roughness={0.55} emissive={selected ? color : "#000000"} emissiveIntensity={selected ? 0.5 : 0} />
      </mesh>
    </group>
  );
}

function Lid({ lid }: { lid: number }) {
  return (
    <group position={[0, 0.84, 0]}>
      {lid === 1 ? (
        <>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.5, 0.52, 0.2, 40]} />
            <meshStandardMaterial color="#e8c26a" metalness={0.65} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <sphereGeometry args={[0.07, 16, 12]} />
            <meshStandardMaterial color="#f4d98d" metalness={0.7} roughness={0.25} />
          </mesh>
        </>
      ) : (
        <mesh position={[0, 0.14, 0]}>
          <cylinderGeometry args={[0.43, 0.38, 0.26, 36]} />
          <meshStandardMaterial color={lid === 0 ? "#d9a86c" : "#f4ecdc"} roughness={0.85} />
        </mesh>
      )}
      {lid === 2 && (
        <group position={[0, 0.03, 0]}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.46, 0.035, 8, 40]} />
            <meshStandardMaterial color="#f698c8" roughness={0.5} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.1, -0.02, 0.5]} rotation={[0.3, 0, s * 0.7]}>
              <sphereGeometry args={[0.1, 16, 10]} />
              <meshStandardMaterial color="#f698c8" roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, -0.02, 0.5]}>
            <sphereGeometry args={[0.05, 12, 10]} />
            <meshStandardMaterial color="#e66aa8" roughness={0.5} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function Stage({ stars, glass, lid, selected, onPick, angle, reduced }: Props) {
  const spin = useRef<T.Group>(null);
  const geometry = useMemo(() => starGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }) => {
    const g = spin.current;
    if (!g) return;
    const sway = reduced ? 0 : Math.sin(clock.elapsedTime * 0.7) * 0.12;
    g.rotation.y += (angle.current + sway - g.rotation.y) * 0.1;
  });
  const tint = glasses[glass].tint;
  return (
    <>
      <ambientLight intensity={1.15} />
      <hemisphereLight args={["#ffffff", "#ffd9e6", 0.7]} />
      <directionalLight position={[2.2, 3.4, 3]} intensity={1.7} />
      <mesh position={[0, -0.86, 0]} rotation-x={-Math.PI / 2} scale={[1.7, 1.1, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={glow} color="#8a6aa0" transparent opacity={0.32} depthWrite={false} />
      </mesh>
      <group ref={spin} position={[0, -0.05, 0]}>
        {stars.map((s, i) => (
          <Star key={s.id} star={s} index={i} selected={s.id === selected} geometry={geometry} onPick={onPick} reduced={reduced} />
        ))}
        {/* glass body, shoulder and neck */}
        <mesh position={[0, -0.05, 0]} renderOrder={2}>
          <cylinderGeometry args={[0.66, 0.62, 1.5, 48, 1, true]} />
          <meshStandardMaterial color={tint} transparent opacity={0.34} roughness={0.08} metalness={0.1} side={T.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.72, 0]} renderOrder={2}>
          <cylinderGeometry args={[0.46, 0.66, 0.2, 48, 1, true]} />
          <meshStandardMaterial color={tint} transparent opacity={0.3} roughness={0.08} side={T.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.82, 0]} rotation-x={Math.PI / 2} renderOrder={2}>
          <torusGeometry args={[0.46, 0.035, 10, 48]} />
          <meshStandardMaterial color={tint} transparent opacity={0.6} roughness={0.1} />
        </mesh>
        <mesh position={[0, -0.8, 0]}>
          <cylinderGeometry args={[0.62, 0.62, 0.1, 48]} />
          <meshStandardMaterial color={tint} transparent opacity={0.55} roughness={0.1} />
        </mesh>
        <Lid lid={lid} />
      </group>
    </>
  );
}

export default function JarScene(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { lost } = props;
  useEffect(() => {
    const canvas = ref.current;
    canvas?.addEventListener("webglcontextlost", lost);
    return () => canvas?.removeEventListener("webglcontextlost", lost);
  }, [lost]);
  return (
    <Canvas
      ref={ref}
      flat
      camera={{ position: [0, 0.3, 5.3], fov: 34, near: 0.1, far: 20 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      dpr={[1, 2]}
      frameloop={props.active ? "always" : "never"}
    >
      <Stage {...props} />
    </Canvas>
  );
}
