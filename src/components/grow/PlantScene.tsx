"use client";
/* eslint-disable react-hooks/immutability -- update Three.js objects and the shared burst ref inside the frame loop */
import Special from "../forever/Special";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as T from "three";
import { canopy, trunk } from "./botany";
import { FLOOR, MOTES, SOIL, bed, besidePot, can, falling, flyer, mound, onRim, pot as potOf, ringLights, sign, sprout } from "./models";
import { glow } from "../christmas/glow";
import Nook from "../nook/Nook";
import Halos from "../three/Halos";
import { Clay, DAY, GLOSS, ball, clayMaterial } from "../three/clay";
import { pots, species, type GrowLook } from "@/lib/grow";

interface Props {
  capture?: RefObject<(() => HTMLCanvasElement) | null>;
  look: GrowLook;
  /** target growth stage 0..4; the plant eases towards it */
  stage: number;
  /** 1 right after watering, counts down to 0 */
  burst: RefObject<number>;
  /** how many decorations are unlocked (one per grown day, 0..6) */
  decor: number;
  /** night scene: lower the light so the fairy lights and fireflies stand out */
  dim: boolean;
  angle: RefObject<number>;
  active: boolean;
  reduced: boolean;
  lost: () => void;
}
type P = [number, number, number];
/** Day in the garden: more light thrown back up from the table, or petals and pale pots turn grey. */
const LIGHT = { ...DAY, ground: "#ecd9e0" };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** 0 → 1 while `g` goes from a to b */
const ramp = (g: number, a: number, b: number) => clamp01((g - a) / (b - a));
const ease = (v: number) => v * v * (3 - 2 * v);
/** Plant height above the soil at each growth stage, interpolated in between. */
const HEIGHTS = [0.02, 0.28, 0.55, 0.85, 1.05];
const height = (g: number) => {
  const i = Math.min(3, Math.floor(g));
  return HEIGHTS[i] + (HEIGHTS[i + 1] - HEIGHTS[i]) * Math.min(1, g - i);
};
/** How much of that height each habit puts into its trunk, and how thick it gets: at the start, and per stage. */
const TRUNK = { round: [1, 0.028, 0.008], flat: [0.55, 0.028, 0.008], flower: [1, 0.018, 0.003], bush: [0.42, 0.016, 0.005], palm: [1.04, 0.024, 0.0075], tuft: [0, 0, 0] } as const;

/** A joined model that is thrown away with its scene. */
function useBuilt(make: () => Clay, key: string) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` names everything `make` depends on
  const shape = useMemo(() => make().build(), [key]);
  useEffect(() => () => shape.dispose(), [shape]);
  return shape;
}
function useClay(night: boolean, bud = false) {
  const clay = useMemo(() => clayMaterial({ ...(night ? { night } : LIGHT), bud, side: T.DoubleSide }), [night, bud]);
  useEffect(() => () => clay.dispose(), [clay]);
  return clay;
}

function Plant({ sp, hang, clay, night, shown, reduced }: { sp: number; hang: number; clay: T.Material; night: boolean; shown: RefObject<number>; reduced: boolean }) {
  const { mode } = species[sp], [tall, thin, thicker] = TRUNK[mode];
  const stem = useRef<T.Mesh>(null), top = useRef<T.Group>(null), flowers = useRef<T.Mesh>(null), seed = useRef<T.Mesh>(null), baby = useRef<T.Mesh>(null);
  const petals = useClay(night, true);
  const { crown, blooms, lamps } = useMemo(() => canopy(sp, hang), [sp, hang]);
  useEffect(() => () => {
    crown.dispose();
    blooms.dispose();
  }, [crown, blooms]);
  const bark = useBuilt(() => { const g = trunk(sp), c = new Clay(); return g ? c.add(g, species[sp].trunk, [0, 0, 0], { finish: mode === "flower" ? 0.6 : 0 }) : c; }, `${sp}`);
  const heap = useBuilt(mound, ""), shoot = useBuilt(sprout, "");

  useFrame(({ clock }) => {
    const g = shown.current, h = height(g) * tall;
    if (stem.current) {
      const thick = thin + g * thicker;
      stem.current.scale.set(thick, Math.max(0.001, h / 2), thick);
      stem.current.position.y = SOIL + h / 2;
      stem.current.visible = g > 0.45 && tall > 0;
    }
    if (top.current) {
      const c = 0.24 * ease(ramp(g, 0.45, 1)) + 0.76 * ease(ramp(g, 1, 3.3));
      top.current.position.y = SOIL + h;
      top.current.scale.setScalar(Math.max(0.0001, c));
      top.current.rotation.z = reduced ? 0 : Math.sin(clock.elapsedTime * 0.9) * 0.012;
      top.current.visible = g > 0.45;
    }
    if (flowers.current) {
      flowers.current.visible = g > 3.4;
      petals.uniforms.open.value = ease(ramp(g, 3.4, 4));
    }
    if (seed.current) {
      seed.current.visible = g < 1.6;
      seed.current.scale.setScalar(1 - 0.35 * ramp(g, 1, 1.6));
    }
    if (baby.current) {
      baby.current.visible = g >= 0.3 && g < 0.95;
      baby.current.scale.setScalar(0.35 + ramp(g, 0.3, 0.9) * 0.65);
    }
  });

  return (
    <group>
      <mesh ref={seed} geometry={heap} material={clay} position-y={SOIL} />
      <mesh ref={baby} geometry={shoot} material={clay} position-y={SOIL + 0.08} visible={false} />
      <mesh ref={stem} geometry={bark} material={clay} visible={false} />
      <group ref={top} visible={false}>
        <mesh geometry={crown} material={clay} />
        <mesh ref={flowers} geometry={blooms} material={petals} visible={false} />
        {lamps && <Halos key={`${sp}/${hang}`} spots={lamps} size={hang === 4 ? 0.42 : 0.26} night={night} reduced={reduced} />}
      </group>
    </group>
  );
}

/** Shows its children with a small pop once `on`. */
function Pop({ on, reduced, at = [0, 0, 0], children }: { on: boolean; reduced: boolean; at?: P; children: ReactNode }) {
  const ref = useRef<T.Group>(null), v = useRef(0);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    v.current += ((on ? 1 : 0) - v.current) * Math.min(1, dt * (reduced ? 60 : 5));
    g.visible = v.current > 0.01;
    g.scale.setScalar(Math.max(0.001, v.current * (1 + Math.sin(v.current * Math.PI) * 0.25)));
  });
  return <group ref={ref} position={at} visible={false}>{children}</group>;
}

/** Every point has a size of its own: dimming one instead would leave a dark speck on a light page. */
const ownSize = (shader: { vertexShader: string }) => { shader.vertexShader = shader.vertexShader.replace("uniform float size;", "attribute float size;"); };
/** Points of light on the move; `move` fills in where one is and gives back how large it shines, 0 to 1. */
function Lights({ colors, size, move, reduced, show }: { colors: string[]; size: number; move: (i: number, t: number, at: T.Vector3) => number; reduced: boolean; show?: () => boolean }) {
  const ref = useRef<T.Points>(null);
  const { place, large, rgb, at } = useMemo(() => ({ place: new Float32Array(colors.length * 3), large: new Float32Array(colors.length), rgb: new Float32Array(colors.flatMap((c) => new T.Color(c).toArray())), at: new T.Vector3() }), [colors]);
  useFrame(({ clock }) => {
    const p = ref.current;
    if (!p) return;
    p.visible = !show || show();
    if (!p.visible) return;
    for (let i = 0; i < colors.length; i++) {
      p.geometry.attributes.size.setX(i, size * move(i, reduced ? 1.7 : clock.elapsedTime, at));
      p.geometry.attributes.position.setXYZ(i, at.x, at.y, at.z);
    }
    p.geometry.attributes.position.needsUpdate = true;
    p.geometry.attributes.size.needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false} renderOrder={2}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[place, 3]} />
        <bufferAttribute attach="attributes-color" args={[rgb, 3]} />
        <bufferAttribute attach="attributes-size" args={[large, 1]} />
      </bufferGeometry>
      <pointsMaterial map={glow} onBeforeCompile={ownSize} vertexColors transparent depthWrite={false} blending={T.AdditiveBlending} toneMapped={false} />
    </points>
  );
}

const fly = (i: number, t: number, at: T.Vector3) => {
  const k = t * (0.35 + (i % 3) * 0.12) + i * 1.7;
  at.set(Math.cos(k) * (1.0 + (i % 3) * 0.2), 0.1 + (i % 4) * 0.28 + Math.sin(k * 2.3) * 0.1, Math.sin(k) * (0.6 + (i % 2) * 0.2));
  return 0.45 + Math.abs(Math.sin(t * 2 + i * 2)) * 0.55;
};
const sparkle = (i: number, t: number, at: T.Vector3) => {
  const k = (t * 0.5 + i * 0.17) % 1, a = i * 1.1;
  at.set(Math.cos(a) * (0.35 + k * 0.5), 0.95 + k * 0.5 + (i % 3) * 0.1, Math.sin(a) * (0.3 + k * 0.3));
  return Math.sin(k * Math.PI);
};

/** Everything the plant has earned so far, one more each grown day. `Ground` pieces stay put, the others turn with the pot. */
function Ground({ set, count, look, clay, night, reduced }: { set: number; count: number; look: GrowLook; clay: T.Material; night: boolean; reduced: boolean }) {
  const beside = useBuilt(() => besidePot(set), `${set}`);
  const ring = useMemo(() => ringLights(set), [set]);
  const string = useBuilt(() => ring.clay, `${set}`);
  const flyers = useMemo(() => { const { body, wing } = flyer(set); return { body: body.build(), wing: wing?.build() ?? null }; }, [set]);
  useEffect(() => () => {
    flyers.body.dispose();
    flyers.wing?.dispose();
  }, [flyers]);
  const guest = useRef<T.Group>(null), wingL = useRef<T.Group>(null), wingR = useRef<T.Group>(null);
  const motes = useMemo(() => Array<string>(9).fill(MOTES[set]), [set]);
  useFrame(({ clock }) => {
    const t = reduced ? 0.6 : clock.elapsedTime, b = guest.current;
    if (!b) return;
    const a = t * 0.7;
    // nose along the path, belly down; the first theme is a butterfly and shows its wings to the viewer
    b.position.set(Math.cos(a) * 0.95, 0.35 + Math.sin(t * 1.3) * 0.14, Math.sin(a) * 0.55);
    b.rotation.set(set ? -Math.cos(t * 1.3) * 0.2 : 0.55, -Math.atan2(Math.cos(a) * 0.55, -Math.sin(a) * 0.95) + Math.PI / 2, 0, "YXZ");
    const flap = reduced ? 0.45 : set === 1 ? Math.sin(t * 7) * 0.5 : 0.1 + Math.abs(Math.sin(t * (set ? 16 : 9))) * 1.05;
    if (wingL.current) wingL.current.rotation.z = -flap;
    if (wingR.current) wingR.current.rotation.z = flap;
  });
  // the first free place: right of the pot, left of it, or just in front
  const spot: P = !look.right ? [0.78, FLOOR + 0.02, 0.35] : !look.left ? [-0.78, FLOOR + 0.02, 0.35] : [look.potShape === 5 || look.potShape === 6 ? 0.44 : 0.2, FLOOR + 0.02, 0.76];
  return (
    <>
      <Pop on={count > 0} reduced={reduced} at={spot}><mesh geometry={beside} material={clay} /></Pop>
      <Pop on={count > 1} reduced={reduced}>
        <group ref={guest} scale={1.25}>
          <mesh geometry={flyers.body} material={clay} />
          {flyers.wing && <><group ref={wingR}><mesh geometry={flyers.wing} material={clay} /></group><group ref={wingL}><mesh geometry={flyers.wing} material={clay} scale={[-1, 1, 1]} /></group></>}
        </group>
      </Pop>
      <Pop on={count > 2} reduced={reduced}>
        <mesh geometry={string} material={clay} />
        <Halos key={set} spots={ring.glow} size={0.4} night={night} reduced={reduced} />
      </Pop>
      <Pop on={count > 5} reduced={reduced}><Lights colors={motes} size={0.3} move={fly} reduced={reduced} /></Pop>
    </>
  );
}
function OnPot({ set, count, wide, eared, clay, reduced }: { set: number; wide: boolean; eared: boolean; count: number; clay: T.Material; reduced: boolean }) {
  const guest = useBuilt(() => onRim(set), `${set}`), board = useBuilt(() => sign(set), `${set}`);
  const look = useRef<T.Group>(null);
  useFrame(({ clock }) => { if (look.current) look.current.rotation.y = reduced ? 0 : Math.sin(clock.elapsedTime * 1.5) * 0.35; });
  return (
    <>
      <Pop on={count > 3} reduced={reduced} at={eared ? [0.1, SOIL + 0.045, 0.5] : [0.34, SOIL + 0.045, 0.42]}><group ref={look} rotation-y={0}><mesh geometry={guest} material={clay} rotation-y={0.4} /></group></Pop>
      <Pop on={count > 4} reduced={reduced} at={wide ? [-0.36, SOIL, 0.33] : [-0.32, SOIL, 0.24]}><mesh geometry={board} material={clay} rotation-y={-0.2} /></Pop>
    </>
  );
}

const FALLING = 22, DROPS = 18, mover = new T.Object3D(), hue = new T.Color();
/** Petals drifting down and sparkles around the crown once the plant has bloomed. */
function Bloom({ sp, clay, shown, reduced }: { sp: number; clay: T.Material; shown: RefObject<number>; reduced: boolean }) {
  const petals = useRef<T.InstancedMesh>(null), { bloom } = species[sp];
  const one = useMemo(() => falling(sp, bloom), [sp, bloom]);
  const colors = useMemo(() => Array.from({ length: 10 }, (_, i) => (i % 2 ? "#fff3b0" : sp === 10 ? "#ff9fbd" : bloom)), [bloom, sp]); // a brown coconut cannot sparkle
  useEffect(() => {
    const m = petals.current!;
    for (let i = 0; i < FALLING; i++) m.setColorAt(i, hue.setScalar(0.9 + (i % 4) * 0.05));
    m.instanceColor!.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    const m = petals.current, t = clock.elapsedTime;
    if (!m) return;
    m.visible = shown.current > 3.6 && !reduced;
    if (!m.visible) return;
    for (let i = 0; i < FALLING; i++) {
      const life = (t * (0.11 + (i % 5) * 0.018) + i * 0.137) % 1, a = i * 2.4 + life * 2.2;
      mover.position.set(Math.cos(a) * (0.35 + (i % 4) * 0.2), 1.7 - life * 2.65, Math.sin(a) * (0.3 + (i % 3) * 0.16));
      mover.rotation.set(life * 9 + i, life * 6, i);
      mover.scale.setScalar(Math.min(1, life * 8, (1 - life) * 8));
      mover.updateMatrix();
      m.setMatrixAt(i, mover.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={petals} args={[one, clay, FALLING]} frustumCulled={false} visible={false} dispose={null} />
      <Lights colors={colors} size={0.3} move={sparkle} reduced={reduced} show={() => shown.current > 3.6} />
    </>
  );
}

/** A watering can tips in from the right and its drops fall over the plant. */
function Watering({ burst, clay, reduced }: { burst: RefObject<number>; clay: T.Material; reduced: boolean }) {
  const drops = useRef<T.InstancedMesh>(null), jug = useRef<T.Group>(null);
  const body = useBuilt(can, ""), drop = useBuilt(() => new Clay().add(ball(12), "#7cc8f6", [0, 0, 0], { scale: [0.026, 0.046, 0.026], finish: GLOSS }), "");
  useFrame((_, dt) => {
    if (burst.current > 0) burst.current = Math.max(0, burst.current - dt / 1.9);
    const on = burst.current > 0 && !reduced, t = 1 - burst.current, d = drops.current, j = jug.current;
    if (!d || !j) return;
    d.visible = j.visible = on;
    if (!on) return;
    const here = ease(ramp(t, 0, 0.18)) * (1 - ease(ramp(t, 0.84, 1)));
    j.position.set(0.78 + (1 - here) * 0.5, 1.02 + (1 - here) * 0.2, 0.42);
    j.rotation.z = 0.62 * ease(ramp(t, 0.12, 0.3)) * (1 - ease(ramp(t, 0.78, 0.92)));
    j.scale.setScalar(Math.max(0.001, here));
    for (let i = 0; i < DROPS; i++) {
      const life = ramp(t, 0.24 + (i % 9) * 0.05, 0.5 + (i % 9) * 0.05), spread = ((i * 7) % 11) / 11 - 0.5;
      mover.position.set(0.36 - life * (0.42 + spread * 0.5), 1.02 - life * life * 1.45 + life * 0.05, 0.42 - life * (0.3 + ((i * 5) % 7) / 14));
      mover.rotation.set(0, 0, 0);
      mover.scale.setScalar(life > 0 && life < 1 ? 1 : 0.0001);
      mover.updateMatrix();
      d.setMatrixAt(i, mover.matrix);
    }
    d.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <group ref={jug} visible={false}><mesh geometry={body} material={clay} /></group>
      <instancedMesh ref={drops} args={[drop, clay, DROPS]} frustumCulled={false} visible={false} />
    </>
  );
}

function Stage({ capture, look, stage, burst, decor, dim, angle, reduced }: Props) {
  const { gl, advance, clock } = useThree();
  const shown = useRef(0);
  useEffect(() => {
    if (!capture) return;
    capture.current = () => {
      // The save button can be tapped while growth is easing or the canvas is offscreen.
      shown.current = 4;
      advance(clock.elapsedTime, false);
      return gl.domElement;
    };
    return () => { capture.current = null; };
  }, [capture, gl, advance, clock]);
  const spin = useRef<T.Group>(null);
  const target = useRef(stage);
  useEffect(() => {
    target.current = stage;
    if (reduced) shown.current = stage;
  }, [stage, reduced]);
  useFrame(({ clock }, dt) => {
    shown.current += (target.current - shown.current) * Math.min(1, dt * 1.6);
    const g = spin.current;
    if (!g) return;
    const sway = reduced ? 0 : Math.sin(clock.elapsedTime * 0.8) * 0.1;
    g.rotation.y += (angle.current + sway - g.rotation.y) * 0.1;
  });
  const clay = useClay(dim);
  const { species: sp, pot, potShape, potArt, soil } = look;
  const base = useBuilt(() => new Clay().take(potOf(potShape, pots[pot].color, potArt, pot === 0)).take(bed(soil)), `${pot}/${potShape}/${potArt}/${soil}`);
  return (
    <>
      <mesh position={[0, FLOOR - 0.016 + (look.base ? 0.03 : 0), 0]} rotation-x={-Math.PI / 2} scale={[1.9, 1.2, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={glow} color="#8a6aa0" transparent opacity={0.34} depthWrite={false} />
      </mesh>
      <Nook left={look.left} right={look.right} base={look.base} accent={pots[pot].color} y={FLOOR} night={dim} out={0.9} near={0.42} />
      <Ground set={look.set} count={decor} look={look} clay={clay} night={dim} reduced={reduced} />
      <Special type="grow" position={[0, 0.05, -0.8]} scale={1.08} night={dim} />
      <group ref={spin}>
        <mesh geometry={base} material={clay} />
        <mesh position={[0, SOIL + 0.028, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.64, 0.64]} />
          <meshBasicMaterial map={glow} color="#301628" transparent opacity={0.4} depthWrite={false} />
        </mesh>
        <Plant key={sp} sp={sp} hang={look.hang} clay={clay} night={dim} shown={shown} reduced={reduced} />
        <OnPot eared={potShape === 5 || potShape === 6} wide={species[sp].mode === "bush"} set={look.set} count={decor} clay={clay} reduced={reduced} />
        <Bloom key={`fall${sp}`} sp={sp} clay={clay} shown={shown} reduced={reduced} />
      </group>
      <Watering burst={burst} clay={clay} reduced={reduced} />
    </>
  );
}

export default function PlantScene(props: Props) {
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
      camera={{ position: [0, 0.85, 5.2], fov: 34, near: 0.1, far: 20 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      dpr={[1.5, 2]}
      frameloop={props.active ? "always" : "never"}
    >
      <Stage {...props} />
    </Canvas>
  );
}
