"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as T from "three";
import { grain } from "../three/grain";
import Glass from "./Glass";
import { profile } from "../three/profile";
import { StudioLights } from "../three/look";
import { glow } from "../christmas/glow";
import { glasses, letterColors, ribbons } from "@/lib/jar";

export interface JarStar {
  id: string;
  color: number;
  locked: boolean;
  opened: boolean;
}
export type StarPositions = RefObject<Map<string, () => { x: number; y: number }>>;
interface Props {
  positions?: StarPositions;
  stars: JarStar[];
  glass: number;
  lid: number;
  ribbon: number;
  dim: boolean;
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
  const a = (i % 4) * Math.PI / 2 + 0.78 + layer * 0.65;
  const r = 0.36 + ((i * 7) % 5) * 0.014;
  return {
    pos: [Math.cos(a) * r, -0.5 + layer * 0.32 + ((i * 3) % 4) * 0.02, Math.sin(a) * r * 0.9],
    rot: [Math.sin(i * 1.7) * 0.52 + 0.12, Math.cos(i * 2.3) * 0.56, i * 1.9],
  };
}

function Star({ positions, star, index, selected, geometry, onPick, reduced }: {
  positions?: StarPositions; star: JarStar; index: number; selected: boolean; geometry: T.BufferGeometry; onPick?: (id: string) => void; reduced: boolean;
}) {
  const ref = useRef<T.Group>(null);
  const { camera, gl } = useThree();
  useEffect(() => {
    if (!positions) return;
    const registry = positions.current;
    registry.set(star.id, () => {
      const point = ref.current!.getWorldPosition(new T.Vector3()).project(camera);
      const bounds = gl.domElement.getBoundingClientRect();
      return {
        x: bounds.left + (point.x + 1) * bounds.width / 2,
        y: bounds.top + (1 - point.y) * bounds.height / 2,
      };
    });
    return () => { registry.delete(star.id); };
  }, [positions, star.id, camera, gl]);
  const spot = useMemo(() => rest(index), [index]);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime;
    const lift = selected && !positions ? 0.34 : 0;
    const bob = reduced ? 0 : Math.sin(t * 1.4 + index) * 0.012;
    g.position.y += (spot.pos[1] + lift + bob - g.position.y) * 0.12;
    g.rotation.z += ((selected && !positions ? 0 : spot.rot[2]) - g.rotation.z) * 0.1;
  });
  const color = star.locked ? "#cfc7dd" : letterColors[star.color];
  return (
    <group ref={ref} visible={!(positions && selected)} position={spot.pos} rotation={spot.rot}>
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

const stopper = profile([[0, -0.1], [0.38, -0.1, 0.02], [0.43, 0.24, 0.035], [0, 0.24]]);
const brass = profile([[0, 0], [0.54, 0, 0.025], [0.53, 0.18, 0.04], [0, 0.18]]);

function Lid({ lid, hasRibbon }: { lid: number; hasRibbon: boolean }) {
  const cork = useMemo(() => grain(0.12), []);
  const plug = useMemo(() => {
    const geometry = new T.LatheGeometry(stopper, 96);
    // Space the grain by surface distance, independent of bevel subdivisions.
    const uv = geometry.attributes.uv;
    let distance = 0;
    stopper.forEach((point, i) => {
      if (i) distance += point.distanceTo(stopper[i - 1]);
      for (let j = i; j < uv.count; j += stopper.length) uv.setY(j, distance * 1.6);
    });
    return geometry;
  }, []);
  useEffect(() => () => {
    cork.dispose();
    plug.dispose();
  }, [cork, plug]);
  return (
    <group position={[0, 0.84, 0]}>
      {lid === 1 ? (
        <>
          <mesh position={[0, -0.06, 0]}>
            <latheGeometry args={[brass, 96]} />
            <meshStandardMaterial color="#e8c26a" metalness={0.65} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <sphereGeometry args={[0.07, 16, 12]} />
            <meshStandardMaterial color="#f4d98d" metalness={0.7} roughness={0.25} />
          </mesh>
        </>
      ) : (
        <mesh geometry={plug}>
          <meshStandardMaterial map={lid === 0 ? cork : null} bumpMap={lid === 0 ? cork : null} bumpScale={0.0018} color={lid === 0 ? "#eaba80" : "#f4ecdc"} roughness={0.85} />
        </mesh>
      )}
      {lid === 2 && (
        <group position={[0, 0.07, 0]} rotation-y={hasRibbon ? -0.94 : 0}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.421, 0.035, 12, 80]} />
            <meshStandardMaterial color="#f698c8" roughness={0.5} />
          </mesh>
          <group position={[0, 0, 0.49]} scale={0.8}>
            <Bow color="#f698c8" lid />
          </group>
        </group>
      )}
    </group>
  );
}

// A strip folded back on itself, gathered at the knot and wider at the bend.
function foldedStrip(tail: boolean) {
  const path = new T.CatmullRomCurve3((tail
    ? [[0,0,0],[.065,-.09,.035],[.1,-.19,.13],[.17,-.29,.19]]
    : [[0,0,0],[.14,.05,.07],[.25,.08,.02],[.23,.075,-.06],[.11,.03,-.07],[0,0,0]]
  ).map(([x,y,z]) => new T.Vector3(x,y,z)));
  const g = new T.PlaneGeometry(1, 1, 36, 8);
  const position = g.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const t = i % 37 / 36;
    const v = Math.floor(i / 37) / 4 - 1;
    const p = path.getPoint(t);
    const w = v * (tail ? .048 : .03 + .068 * Math.sin(Math.PI*t));
    const fold = .016 * Math.cos(v * Math.PI) * Math.cos(t * Math.PI);
    if (tail) position.setXYZ(i, p.x + w, p.y + .028 * (1 - Math.abs(v)) * t**8, p.z + fold);
    else position.setXYZ(i, p.x - w*.28, p.y + w, p.z + fold);
  }
  g.computeVertexNormals();
  return g;
}

function Bow({ color, lid }: { color: string; lid?: boolean }) {
  const loop = useMemo(() => foldedStrip(false), []);
  const tail = useMemo(() => foldedStrip(true), []);
  useEffect(() => () => {
    loop.dispose();
    tail.dispose();
  }, [loop, tail]);
  return (
    <>
      {[-1, 1].map((side) => (
        <group key={side} scale-x={side}>
          {[loop, tail].map((geometry, i) => (
            <mesh key={i} geometry={geometry} scale-z={lid && i === 1 ? 1.65 : 1}>
              <meshPhysicalMaterial color={color} roughness={0.38} sheen={0.55} sheenColor="#fff1ed" side={T.DoubleSide} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh scale={[0.063, 0.068, 0.057]} position-z={0.024}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color={color} roughness={0.42} />
      </mesh>
    </>
  );
}

function Ribbon({ ribbon }: { ribbon: number }) {
  const color = ribbons[ribbon]?.color;
  if (!color) return null;
  return (
    <group position={[0, 0.71, 0]}>
      <mesh>
        <cylinderGeometry args={[0.49, 0.5, 0.093, 96, 1, true]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      <group position-z={0.54}>
        <Bow color={color} />
      </group>
    </group>
  );
}

function Glitter({ stars, selected, reduced }: { stars: JarStar[]; selected: string | null; reduced: boolean }) {
  const group = useRef<T.Group>(null);
  const t0 = useRef(-1);
  const where = useRef<[number, number, number]>([0, 0, 0]);
  const index = selected ? stars.findIndex((s) => s.id === selected) : -1;
  const tint = index >= 0 ? letterColors[stars[index].color] : "#fff3b0";
  useEffect(() => {
    if (index < 0 || reduced) return;
    const p = rest(index).pos;
    where.current = [p[0], p[1] + 0.34, p[2]];
    t0.current = 0;
  }, [index, stars, reduced]);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    if (t0.current >= 0) t0.current += dt;
    const t = t0.current;
    g.visible = t >= 0 && t < 1.3;
    if (!g.visible) return;
    g.position.set(...where.current);
    g.children.forEach((c, i) => {
      const a = i * 0.9 + 0.4, r = (0.25 + (i % 4) * 0.12) * Math.min(1, t * 2.2);
      c.position.set(Math.cos(a) * r, Math.sin(a * 1.3) * r * 0.8 + t * 0.25 - t * t * 0.3, Math.sin(a) * r * 0.6 + 0.35);
      c.scale.setScalar(Math.max(0.001, (0.16 - (i % 3) * 0.03) * (1 - t / 1.3)));
    });
  });
  return (
    <group ref={group} visible={false}>
      {Array.from({ length: 16 }, (_, i) => (
        <sprite key={i}>
          <spriteMaterial map={glow} color={i % 3 === 0 ? "#fff3b0" : tint} blending={T.AdditiveBlending} transparent depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

function Stage({ positions, stars, glass, lid, ribbon, dim, selected, onPick, angle, reduced }: Props) {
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
      <StudioLights strength={dim ? 0.55 : 0.92} />
      <mesh position={[0, -0.9, 0]} rotation-x={-Math.PI / 2} scale={[1.7, 1.1, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={glow} color="#8a6aa0" transparent opacity={0.32} depthWrite={false} />
      </mesh>
      <group ref={spin} position={[0, -0.05, 0]}>
        {stars.map((s, i) => (
          <Star positions={positions} key={s.id} star={s} index={i} selected={s.id === selected} geometry={geometry} onPick={onPick} reduced={reduced} />
        ))}
        <Glass tint={tint} dim={dim} />
        <Lid lid={lid} hasRibbon={!!ribbons[ribbon]?.color} />
        <Ribbon ribbon={ribbon} />
        {!positions && <Glitter stars={stars} selected={selected} reduced={reduced} />}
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
      camera={{ position: [0, 0.3, 5.3], fov: 30, near: 0.1, far: 20 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      dpr={[1.5, 2]}
      frameloop={props.active ? "always" : "never"}
    >
      <Stage {...props} />
    </Canvas>
  );
}
