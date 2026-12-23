"use client";
/* eslint-disable react-hooks/immutability -- update Three.js objects and the shared burst ref inside the frame loop */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as T from "three";
import { canopy } from "./botany";
import { grain } from "../three/grain";
import { profile } from "../three/profile";
import { StudioLights } from "../three/look";
import { glow } from "../christmas/glow";
import { pots, species } from "@/lib/grow";

interface Props {
  capture?: RefObject<(() => HTMLCanvasElement) | null>;
  species: number;
  pot: number;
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

const potProfile = profile([
  [0, -1], [0.38, -1, 0.045], [0.51, -0.52, 0.015],
  [0.565, -0.52, 0.025], [0.58, -0.39, 0.035], [0.49, -0.39, 0.025], [0.48, -0.48],
]);
const SOIL = -0.44;
const ball = new T.SphereGeometry(1, 24, 16);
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

/** A sphere whose scale is driven from the frame loop. */
function Part({ at, size = [1, 1, 1], color, set }: {
  at: [number, number, number]; size?: [number, number, number]; color: string; set?: (g: T.Mesh) => void;
}) {
  const ref = useRef<T.Mesh>(null);
  useFrame(() => ref.current && set?.(ref.current));
  return (
    <mesh ref={ref} geometry={ball} position={at} scale={size}>
      <meshStandardMaterial color={color} roughness={0.7} />
    </mesh>
  );
}

function Plant({ sp, shown }: { sp: number; shown: RefObject<number> }) {
  const s = species[sp];
  const trunk = useRef<T.Mesh>(null);
  const crown = useRef<T.Group>(null);
  const blooms = useRef<T.Mesh>(null);
  const { leaves, flowers, clusters } = useMemo(() => canopy(sp), [sp]);
  useEffect(() => () => {
    leaves.dispose();
    flowers.dispose();
  }, [leaves, flowers]);
  const flat = s.mode === "flat", flower = s.mode === "flower";

  const stem = useMemo(() => {
    const geometry = new T.CylinderGeometry(flat ? 0.52 : 1, 1.55, 2, 32, 24);
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = (pos.getY(i) + 1) / 2;
      const bend = flat ? 1.24 * Math.sin(2 * Math.PI * t) : 0.26 * Math.sin(Math.PI * t);
      pos.setX(i, pos.getX(i) + bend);
    }
    geometry.computeVertexNormals();
    return geometry;
  }, [flat]);
  useEffect(() => () => stem.dispose(), [stem]);
  const bark = useMemo(() => grain(0.03), []);
  useEffect(() => () => bark.dispose(), [bark]);

  useFrame(() => {
    const g = shown.current;
    const h = height(g) * (flat ? 0.55 : 1);
    if (trunk.current) {
      const thick = (flower ? 0.018 : 0.028) + g * (flower ? 0.003 : 0.008);
      trunk.current.scale.set(thick, Math.max(0.001, h / 2), thick);
      trunk.current.position.y = SOIL + h / 2;
      trunk.current.visible = g > 0.45;
    }
    if (crown.current) {
      const c = 0.24 * ease(ramp(g, 0.45, 1)) + 0.76 * ease(ramp(g, 1, 3.3));
      crown.current.position.y = SOIL + h;
      crown.current.scale.setScalar(Math.max(0.0001, c));
      crown.current.visible = g > 0.45;
    }
    if (blooms.current?.morphTargetInfluences) {
      blooms.current.visible = g > 3.4;
      blooms.current.morphTargetInfluences[0] = 1 - ease(ramp(g, 3.4, 4));
    }
  });

  return (
    <group>
      {/* seed mound before anything has sprouted */}
      <Part at={[0, SOIL + 0.02, 0]} size={[0.2, 0.09, 0.2]} color="#845f45" set={(m) => { m.visible = shown.current < 1.6; }} />
      <Part at={[0.02, SOIL + 0.07, 0]} size={[0.03, 0.05, 0.03]} color="#8bcf7c" set={(m) => {
        m.visible = shown.current >= 0.3 && shown.current < 1.1;
        m.scale.setScalar(0.03 + ramp(shown.current, 0.3, 1) * 0.05);
      }} />
      <mesh ref={trunk} geometry={stem}>
        <meshStandardMaterial color={s.trunk} bumpMap={flower ? null : bark} bumpScale={0.0025} roughness={0.8} />
      </mesh>

      <group ref={crown}>
        {clusters.map(([x, y, z], i) => (
          <mesh key={i}>
            <tubeGeometry args={[new T.QuadraticBezierCurve3(
              new T.Vector3(flat ? -0.045 : 0, flat ? -0.22 : -0.43, 0),
              new T.Vector3(x * 0.85, y - 0.18, z * 0.55),
              new T.Vector3(x, y, z)
            ), 10, flat ? 0.035 : 0.026, 8]} />
            <meshStandardMaterial color={s.trunk} roughness={0.86} />
          </mesh>
        ))}
        <mesh geometry={leaves}>
          <meshStandardMaterial vertexColors side={T.DoubleSide} roughness={0.58} />
        </mesh>
        <mesh ref={blooms} args={[flowers]}>
          <meshStandardMaterial vertexColors side={T.DoubleSide} roughness={sp === 2 ? 0.36 : 0.72} />
        </mesh>
        {flower && <mesh geometry={ball} scale={0.095}>
          <meshStandardMaterial color={s.leaf} />
        </mesh>}
      </group>
    </group>
  );
}


const sprite = (color: string) => (
  <spriteMaterial map={glow} color={color} blending={T.AdditiveBlending} transparent depthWrite={false} />
);

/** Everything the plant has earned so far; each piece appears with a small pop when its day is reached. */
function Decor({ count, reduced }: { count: number; reduced: boolean }) {
  const mushrooms = useRef<T.Group>(null);
  const butterfly = useRef<T.Group>(null);
  const wingL = useRef<T.Mesh>(null);
  const wingR = useRef<T.Mesh>(null);
  const lights = useRef<T.Group>(null);
  const bird = useRef<T.Group>(null);
  const sign = useRef<T.Group>(null);
  const flies = useRef<T.Group>(null);
  const pop = useRef([0, 0, 0, 0, 0, 0]);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const groups = [mushrooms, butterfly, lights, bird, sign, flies];
    groups.forEach((r, i) => {
      const g = r.current;
      if (!g) return;
      pop.current[i] += ((i < count ? 1 : 0) - pop.current[i]) * Math.min(1, dt * (reduced ? 60 : 5));
      const v = pop.current[i];
      g.visible = v > 0.01;
      g.scale.setScalar(Math.max(0.001, v * (1 + Math.sin(v * Math.PI) * 0.25)));
    });
    const b = butterfly.current;
    if (b) {
      const k = reduced ? 0 : t;
      b.position.set(Math.cos(k * 0.7) * 0.95, 0.35 + Math.sin(k * 1.3) * 0.14, Math.sin(k * 0.7) * 0.55);
      b.rotation.set(0.68, -k * 0.7, 0.3);
      const flap = reduced ? 0.5 : Math.abs(Math.sin(t * 12)) * 1.1;
      if (wingL.current) wingL.current.rotation.y = flap;
      if (wingR.current) wingR.current.rotation.y = -flap;
    }
    lights.current?.children.forEach((c, i) => c.scale.setScalar(reduced ? 1 : 0.8 + Math.abs(Math.sin(t * 2.2 + i * 1.3)) * 0.5));
    const bd = bird.current;
    if (bd && !reduced) bd.rotation.y = 0.5 + Math.sin(t * 1.5) * 0.35;
    flies.current?.children.forEach((c, i) => {
      const k = reduced ? i : t * (0.35 + (i % 3) * 0.12) + i * 1.7;
      c.position.set(Math.cos(k) * (1.0 + (i % 3) * 0.2), 0.1 + (i % 4) * 0.28 + Math.sin(k * 2.3) * 0.1, Math.sin(k) * (0.6 + (i % 2) * 0.2));
      c.scale.setScalar(reduced ? 0.1 : 0.05 + Math.abs(Math.sin(t * 2 + i * 2)) * 0.09);
    });
  });
  return (
    <>
      {/* 1 mushrooms beside the pot */}
      <group ref={mushrooms} position={[0.78, -0.98, 0.35]} visible={false}>
        {[[0, 0, 1], [0.2, 0.03, 0.65], [-0.14, -0.1, 0.5]].map(([x, z, s], i) => (
          <group key={i} position={[x, 0, z]} scale={s}>
            <mesh geometry={ball} position={[0, 0.07, 0]} scale={[0.045, 0.09, 0.045]}>
              <meshStandardMaterial color="#fff2e0" roughness={0.9} />
            </mesh>
            <mesh geometry={ball} position={[0, 0.16, 0]} scale={[0.13, 0.085, 0.13]}>
              <meshStandardMaterial color="#ee5a5a" roughness={0.6} />
            </mesh>
            {[[0.06, 0.2, 0.04], [-0.05, 0.2, 0.06], [0.0, 0.22, -0.07]].map(([dx, dy, dz], k) => (
              <mesh key={k} geometry={ball} position={[dx, dy, dz]} scale={0.025}>
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      {/* 2 butterfly */}
      <group ref={butterfly} visible={false}>
        <mesh geometry={ball} scale={[0.015, 0.015, 0.06]}>
          <meshStandardMaterial color="#5a3b52" />
        </mesh>
        <mesh ref={wingL} geometry={ball} position={[-0.06, 0, 0]} scale={[0.07, 0.012, 0.055]}>
          <meshStandardMaterial color="#ff9fd0" roughness={0.5} side={T.DoubleSide} />
        </mesh>
        <mesh ref={wingR} geometry={ball} position={[0.06, 0, 0]} scale={[0.07, 0.012, 0.055]}>
          <meshStandardMaterial color="#b19cff" roughness={0.5} side={T.DoubleSide} />
        </mesh>
      </group>
      {/* 3 fairy lights on the ground around the pot */}
      <group ref={lights} visible={false}>
        {Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * 0.92, -0.93 + Math.sin(a * 3) * 0.02, Math.sin(a) * 0.62]}>
              <mesh geometry={ball} scale={0.03}>
                <meshBasicMaterial color={["#ffd24a", "#ff7fb0", "#6fd0ff", "#9fe070"][i % 4]} />
              </mesh>
              <sprite scale={0.1}>{sprite(["#ffd86b", "#ff9fc4", "#8fe0ff", "#b6f08a"][i % 4])}</sprite>
            </group>
          );
        })}
      </group>
      {/* 4 a little bird on the rim */}
      <group ref={bird} position={[0.34, -0.33, 0.42]} rotation={[0, 0.5, 0]} visible={false}>
        <mesh geometry={ball} scale={[0.1, 0.085, 0.12]}>
          <meshStandardMaterial color="#7fc4f2" roughness={0.7} />
        </mesh>
        <mesh geometry={ball} position={[0, 0.09, 0.07]} scale={0.063}>
          <meshStandardMaterial color="#8fd0fa" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.085, 0.14]} rotation-x={Math.PI / 2}>
          <coneGeometry args={[0.02, 0.05, 8]} />
          <meshStandardMaterial color="#ffa43c" />
        </mesh>
        <mesh geometry={ball} position={[0, 0.0, -0.13]} scale={[0.045, 0.02, 0.08]}>
          <meshStandardMaterial color="#5aa6d8" roughness={0.7} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={ball} position={[s * 0.03, 0.115, 0.115]} scale={0.011}>
            <meshBasicMaterial color="#2b2140" />
          </mesh>
        ))}
      </group>
      {/* 5 wooden heart sign in the soil */}
      <group ref={sign} position={[-0.3, -0.4, 0.22]} rotation={[0, -0.25, 0]} visible={false}>
        <mesh position={[0, 0.14, 0]}>
          <boxGeometry args={[0.03, 0.3, 0.03]} />
          <meshStandardMaterial color="#b98a5e" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.34, 0]}>
          <boxGeometry args={[0.24, 0.16, 0.025]} />
          <meshStandardMaterial color="#e9c796" roughness={0.9} />
        </mesh>
        {[-0.03, 0.03].map((x) => (
          <mesh key={x} geometry={ball} position={[x, 0.355, 0.02]} scale={0.032}>
            <meshBasicMaterial color="#e94c6a" />
          </mesh>
        ))}
        <mesh position={[0, 0.327, 0.02]} rotation-z={Math.PI / 4}>
          <boxGeometry args={[0.05, 0.05, 0.005]} />
          <meshBasicMaterial color="#e94c6a" />
        </mesh>
      </group>
      {/* 6 fireflies */}
      <group ref={flies} visible={false}>
        {Array.from({ length: 9 }, (_, i) => (
          <sprite key={i} scale={0.1}>
            {sprite("#d4f550")}
          </sprite>
        ))}
      </group>
    </>
  );
}

/** Petals drifting down and sparkles around the crown once the plant has bloomed. */
function Bloom({ sp, shown, reduced }: { sp: number; shown: RefObject<number>; reduced: boolean }) {
  const petals = useRef<T.Group>(null);
  const sparks = useRef<T.Group>(null);
  const bloom = species[sp].bloom;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const on = shown.current > 3.6 && !reduced;
    if (petals.current) {
      petals.current.visible = on;
      if (on)
        petals.current.children.forEach((c, i) => {
          const life = (t * (0.11 + (i % 5) * 0.018) + i * 0.137) % 1;
          const a = i * 2.4 + life * 2.2;
          c.position.set(Math.cos(a) * (0.35 + (i % 4) * 0.2), 1.7 - life * 2.65, Math.sin(a) * (0.3 + (i % 3) * 0.16));
          c.rotation.set(life * 9 + i, life * 6, i);
        });
    }
    if (sparks.current) {
      const show = shown.current > 3.6;
      sparks.current.visible = show;
      if (show)
        sparks.current.children.forEach((c, i) => {
          const k = reduced ? 0.5 : (t * 0.5 + i * 0.17) % 1;
          const a = i * 1.1;
          c.position.set(Math.cos(a) * (0.35 + k * 0.5), 0.95 + k * 0.5 + (i % 3) * 0.1, Math.sin(a) * (0.3 + k * 0.3));
          c.scale.setScalar(reduced ? 0.1 : 0.03 + Math.sin(k * Math.PI) * 0.11);
        });
    }
  });
  return (
    <>
      <group ref={petals} visible={false}>
        {Array.from({ length: 22 }, (_, i) => (
          <mesh key={i} geometry={ball} scale={[0.06, 0.012, 0.038]}>
            <meshStandardMaterial color={bloom} roughness={0.6} side={T.DoubleSide} />
          </mesh>
        ))}
      </group>
      <group ref={sparks} visible={false}>
        {Array.from({ length: 10 }, (_, i) => (
          <sprite key={i} scale={0.1}>
            {sprite(i % 2 ? "#fff3b0" : bloom)}
          </sprite>
        ))}
      </group>
    </>
  );
}

function Drops({ burst, reduced }: { burst: RefObject<number>; reduced: boolean }) {
  const group = useRef<T.Group>(null);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    if (burst.current > 0) burst.current = Math.max(0, burst.current - dt / 1.5);
    const t = 1 - burst.current;
    g.visible = burst.current > 0 && !reduced;
    g.children.forEach((d, i) => {
      const local = clamp01((t - (i % 7) * 0.06) / 0.5);
      d.position.y = 1.9 - local * 2.2;
      d.visible = local > 0 && local < 1;
    });
  });
  return (
    <group ref={group} visible={false}>
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} geometry={ball} position={[Math.cos(i * 2.1) * (0.12 + (i % 4) * 0.1), 1.9, Math.sin(i * 2.1) * 0.25]} scale={[0.035, 0.06, 0.035]}>
          <meshStandardMaterial color="#7cc4f2" roughness={0.2} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function Stage({ capture, species: sp, pot, stage, burst, decor, dim, angle, reduced }: Props) {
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
  const texture = useMemo(() => grain(0.08), []);
  useEffect(() => () => texture.dispose(), [texture]);
  const potColor = pots[pot].color;
  return (
    <>
      <StudioLights strength={dim ? 0.55 : 0.92} />
      <mesh position={[0, -1.02, 0]} rotation-x={-Math.PI / 2} scale={[1.9, 1.2, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={glow} color="#8a6aa0" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <group ref={spin} position={[0, 0, 0]}>
        <mesh>
          <latheGeometry args={[potProfile, 96]} />
          <meshStandardMaterial color={potColor} bumpMap={texture} bumpScale={pot === 0 ? 0.002 : 0.0004} roughness={pot === 0 ? 0.68 : 0.28} />
        </mesh>
        <mesh position={[0, -0.445, 0]}>
          <cylinderGeometry args={[0.49, 0.49, 0.03, 80]} />
          <meshStandardMaterial color="#6b4a36" map={texture} bumpMap={texture} bumpScale={0.009} roughness={1} />
        </mesh>
        <mesh position={[0, -0.426, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.64, 0.64]} />
          <meshBasicMaterial map={glow} color="#301628" transparent opacity={0.44} depthWrite={false} />
        </mesh>
        {Array.from({ length: 16 }, (_, i) => {
          const a = i * 2.4, r = 0.21 + (i % 5) * 0.052;
          return (
            <mesh key={i} geometry={ball} position={[r * Math.cos(a), -0.43, r * Math.sin(a)]}
              rotation-y={a} scale={[0.025 + (i % 3) * 0.009, 0.018, 0.023]}>
              <meshStandardMaterial color={["#be906d", "#886248", "#563727", "#dfbe98"][i % 4]} roughness={0.96} />
            </mesh>
          );
        })}
        <Plant key={sp} sp={sp} shown={shown} />
        <Decor count={decor} reduced={reduced} />
        <Bloom sp={sp} shown={shown} reduced={reduced} />
        <Drops burst={burst} reduced={reduced} />
      </group>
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
