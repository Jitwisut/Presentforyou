"use client";
import Special from "../forever/Special";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as T from "three";
import { glow } from "./glow";
import { pineShape } from "./pineShapes";
import { floor, garland, hangings, lamps, pot } from "./trims";
import { clayMaterial } from "../three/clay";
import { lights } from "@/lib/ornaments";

export type TreeLook = { frost: number; lights: number; style: number; garland: number; balls: number; pot: number; floor: number };
type Props = {
  look: TreeLook;
  color: string;
  ready: () => void;
  lost: () => void;
  angle: number;
  lit: boolean;
};
const lampSpots = new Float32Array(lamps.flat());

/** One choice of decoration, drawn in a single call and thrown away with the choice. */
function Part({ shape, material }: { shape: T.BufferGeometry | null; material: T.Material }) {
  useEffect(() => () => shape?.dispose(), [shape]);
  return shape && <mesh geometry={shape} material={material} />;
}
function Lamps({ palette, big }: { palette: number; big: boolean }) {
  const colors = useMemo(() => new Float32Array(lamps.flatMap((_, i) => new T.Color(lights[palette][i % lights[palette].length]).toArray())), [palette]);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[lampSpots, 3]} />
        <bufferAttribute key={palette} attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial map={glow} vertexColors transparent depthWrite={false} sizeAttenuation={false} size={big ? 14 : 10} toneMapped={false} />
    </points>
  );
}
function Model({ look, color, ready, lost, angle, lit }: Props) {
  const { camera, size, gl, invalidate } = useThree();
  const hues = lights[look.lights];
  useLayoutEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [gl, lost]);
  useLayoutEffect(() => {
    Object.assign(camera, { zoom: size.width / 360 });
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, invalidate]);
  // The drawn tree stays up until the first 3D frame is really on screen.
  const drawn = useRef(false);
  useFrame(() => {
    if (drawn.current) return;
    drawn.current = true;
    requestAnimationFrame(ready);
  });
  const paint = useMemo(() => ({ tree: clayMaterial({ tint: color, side: T.DoubleSide }), rest: clayMaterial() }), [color]);
  useEffect(() => () => Object.values(paint).forEach((m) => m.dispose()), [paint]);
  const { body, trim } = pineShape(look.style, look.frost, false);
  const chain = useMemo(() => garland(look.garland, lit, hues), [look.garland, lit, hues]);
  const hung = useMemo(() => hangings(look.balls, hues), [look.balls, hues]);
  const alone = !look.floor;
  const base = useMemo(() => pot(look.pot, hues, alone), [look.pot, hues, alone]);
  const around = useMemo(() => floor(look.floor, hues), [look.floor, hues]);
  return (
    <>
      <group rotation-y={angle}>
        <group position={[0, -139, 0]} scale={[420, 316, 410]} rotation-y={0.28}>
          <mesh geometry={body} material={paint.tree} />
          <mesh geometry={trim} material={paint.rest} />
        </group>
        <Part shape={base} material={paint.rest} />
        <Part shape={chain} material={paint.rest} />
        <Part shape={hung} material={paint.rest} />
        {lit && <Lamps palette={look.lights} big={look.garland !== 5} />}
      </group>
      {/* The camera looks straight ahead; leaning the ground lets things in front stand lower, as seen from slightly above. */}
      <group matrixAutoUpdate={false} matrix={LEAN}>
        <group rotation-y={angle}>
          <Part shape={around} material={paint.rest} />
        </group>
      </group>
    </>
  );
}
const LEAN = new T.Matrix4().set(1, 0, 0, 0, 0, 1, -0.2, -172, 0, 0, 1, 0, 0, 0, 0, 1);
export default function TreeScene(props: Props) {
  return (
    <Canvas
      orthographic
      flat
      frameloop="demand"
      camera={{ position: [0, 0, 500], near: 1, far: 1000 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      dpr={[1, 2]}
    >
      <Model {...props} />
      <Special type="christmas" />
    </Canvas>
  );
}
