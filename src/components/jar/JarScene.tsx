"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as T from "three";
import Glass from "./Glass";
import { filling, lampString, letter, lid as lidOf, neckwear, rest, stickered } from "./models";
import { glow } from "../christmas/glow";
import Nook from "../nook/Nook";
import { Clay, DAY, clayMaterial } from "../three/clay";
import { glasses, letterColors, ribbons, type JarLook } from "@/lib/jar";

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
  look: JarLook;
  dim: boolean;
  selected: string | null;
  onPick?: (id: string) => void;
  angle: RefObject<number>;
  active: boolean;
  reduced: boolean;
  lost: () => void;
}
type P = [number, number, number];
/** The table, where the rim is, and how high a lid may reach before the jar has to shrink. */
const TABLE = -0.89, RIM = 0.84, CEILING = 1.22;

function Star({ positions, star, index, selected, look, clay, lit, onPick, reduced }: {
  positions?: StarPositions; star: JarStar; index: number; selected: boolean; look: JarLook; clay: T.Material; lit: T.Material; onPick?: (id: string) => void; reduced: boolean;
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
  const { shape, fold } = look, filled = look.filling > 0;
  const spot = useMemo(() => rest(index, shape, filled, fold > 0), [index, shape, filled, fold]);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime;
    const lift = selected && !positions ? 0.34 : 0;
    const bob = reduced ? 0 : Math.sin(t * 1.4 + index) * 0.012;
    g.position.y += (spot.pos[1] + lift + bob - g.position.y) * 0.12;
    g.rotation.z += ((selected && !positions ? 0 : spot.rot[2]) - g.rotation.z) * 0.1;
  });
  return (
    <group ref={ref} visible={!(positions && selected)} position={spot.pos} rotation={spot.rot}>
      <mesh
        geometry={letter(fold, index, star.locked ? "#cfc7dd" : letterColors[star.color])}
        material={selected ? lit : clay}
        dispose={null}
        onClick={(e) => {
          if (e.delta > 6) return; // a drag that turned the jar, not a tap
          e.stopPropagation();
          onPick?.(star.id);
        }}
        onPointerOver={() => onPick && (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      />
    </group>
  );
}

function Glitter({ stars, selected, look, reduced }: { stars: JarStar[]; selected: string | null; look: JarLook; reduced: boolean }) {
  const group = useRef<T.Group>(null);
  const t0 = useRef(-1);
  const where = useRef<P>([0, 0, 0]);
  const index = selected ? stars.findIndex((s) => s.id === selected) : -1;
  const tint = index >= 0 ? letterColors[stars[index].color] : "#fff3b0";
  const { shape } = look, filled = look.filling > 0;
  useEffect(() => {
    if (index < 0 || reduced) return;
    const p = rest(index, shape, filled).pos;
    where.current = [p[0], p[1] + 0.34, p[2]];
    t0.current = 0;
  }, [index, stars, shape, filled, reduced]);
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

/** Soft halos around the small lamps, breathing slowly; fireflies wander as well. */
function Halos({ spots, wander, night, reduced }: { spots: { at: P; color: string }[]; wander: boolean; night: boolean; reduced: boolean }) {
  const ref = useRef<T.Points>(null);
  const [at, rgb] = useMemo(() => [new Float32Array(spots.flatMap((s) => s.at)), new Float32Array(spots.flatMap((s) => new T.Color(s.color).toArray()))], [spots]);
  useFrame(({ clock }) => {
    const p = ref.current;
    if (!p || reduced) return;
    const t = clock.elapsedTime;
    (p.material as T.PointsMaterial).opacity = (night ? 0.8 : 0.6) + Math.sin(t * 1.7) * 0.15;
    if (!wander) return;
    const pos = p.geometry.attributes.position as T.BufferAttribute;
    spots.forEach((s, i) => pos.setXYZ(i, s.at[0] + Math.sin(t * 0.5 + i * 2) * 0.09, s.at[1] + Math.sin(t * 0.7 + i) * 0.08, s.at[2] + Math.cos(t * 0.4 + i * 3) * 0.09));
    pos.needsUpdate = true;
  });
  return (
    <points ref={ref} renderOrder={1} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[at, 3]} />
        <bufferAttribute attach="attributes-color" args={[rgb, 3]} />
      </bufferGeometry>
      <pointsMaterial map={glow} transparent opacity={0.9} depthWrite={false} size={wander ? 0.5 : night ? 0.75 : 0.5} vertexColors blending={night || wander ? T.AdditiveBlending : T.NormalBlending} toneMapped={false} />
    </points>
  );
}

function Stage({ positions, stars, look, dim, selected, onPick, angle, reduced }: Props) {
  const spin = useRef<T.Group>(null);
  useFrame(({ clock }) => {
    const g = spin.current;
    if (!g) return;
    const sway = reduced ? 0 : Math.sin(clock.elapsedTime * 0.7) * 0.12;
    g.rotation.y += (angle.current + sway - g.rotation.y) * 0.1;
  });
  const clay = useMemo(() => clayMaterial(dim ? { night: true } : DAY), [dim]);
  const lit = useMemo(() => { const m = clayMaterial(DAY); m.uniforms.tint.value.setScalar(1.22); return m; }, []);
  useEffect(() => () => clay.dispose(), [clay]);
  useEffect(() => () => lit.dispose(), [lit]);

  // Everything that never moves inside the jar is one mesh. Typing must not rebuild it, so only the choices that shape it are named.
  const { shape, lid, neck, ribbon, filling: inside, lamp, sticker } = look, color = ribbons[ribbon]?.color ?? "";
  const { fixed, spots, top } = useMemo(() => {
    const c = new Clay(), cover = lidOf(lid, color), round = neckwear(neck, color), loose = filling(inside, shape), string = lampString(lamp, shape), seals = stickered(sticker, shape);
    const alone = cover.build();
    alone.computeBoundingBox();
    const top = RIM + alone.boundingBox!.max.y;
    alone.dispose();
    c.take(cover, [0, RIM, 0]);
    if (round) c.take(round, [0, 0.71, 0]);
    for (const part of [loose, string?.clay, seals]) if (part) c.take(part);
    return { fixed: c.build(), spots: string?.glow ?? null, top };
  }, [shape, lid, neck, color, inside, lamp, sticker]);
  useEffect(() => () => fixed.dispose(), [fixed]);
  // a tall lid shrinks the jar towards the table instead of leaving the picture
  const fit = Math.min(1, (CEILING - TABLE) / (top - 0.05 - TABLE));
  return (
    <>
      <mesh position={[0, -0.9 + (look.base ? 0.014 : 0), 0]} rotation-x={-Math.PI / 2} scale={[1.7, 1.1, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={glow} color="#8a6aa0" transparent opacity={0.32} depthWrite={false} />
      </mesh>
      <Nook left={look.left} right={look.right} base={look.base} accent={color || "#ff8fb0"} y={TABLE} night={dim} />
      <group position-y={TABLE} scale={fit}>
        <group ref={spin} position={[0, -0.05 - TABLE, 0]}>
          {stars.map((s, i) => (
            <Star positions={positions} key={s.id} star={s} index={i} selected={s.id === selected} look={look} clay={clay} lit={lit} onPick={onPick} reduced={reduced} />
          ))}
          <mesh geometry={fixed} material={clay} />
          {spots && <Halos key={`${lamp}/${shape}`} spots={spots} wander={lamp === 3} night={dim} reduced={reduced} />}
          <Glass tint={glasses[look.glass].tint} dim={dim} shape={shape} />
          {!positions && <Glitter stars={stars} selected={selected} look={look} reduced={reduced} />}
        </group>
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
