"use client";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { Pine } from "./Pine";

type Props = { frost: number; color: string; ready: () => void; lost: () => void };
function Model({ frost, color, ready, lost }: Props) {
  const { camera, size, gl, invalidate } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", lost);
    ready();
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [gl, ready, lost]);
  useEffect(() => {
    Object.assign(camera, { zoom: size.width / 360 });
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, invalidate]);
  return (
    <>
      <hemisphereLight args={["#fff7ee", "#8493c5", 1.6]} />
      <directionalLight position={[-3, 5, 4]} intensity={2.15} />
      <directionalLight position={[4, 3, -2]} color="#8beaff" intensity={2} />
      <group position={[0, -139, 0]} scale={[420, 316, 380]} rotation-y={0.28}>
        <Pine frost={frost} color={color} palette={0} lit={false} top={false} />
      </group>
    </>
  );
}
export default function TreeScene(props: Props) {
  return (
    <Canvas
      orthographic
      flat
      frameloop="demand"
      camera={{ position: [0, 0, 500], near: 1, far: 1000 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      dpr={[1, 1.5]}
    >
      <Model {...props} />
    </Canvas>
  );
}
