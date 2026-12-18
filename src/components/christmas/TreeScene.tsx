"use client";
import { Canvas, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import * as T from "three";
import { Pine, glow } from "./Pine";
import { lights } from "@/lib/ornaments";

type Props = {
  frost: number;
  color: string;
  ready: () => void;
  lost: () => void;
  angle: number;
  lit: boolean;
  palette: number;
};
function strand(row: number) {
  const n = 24 + row * 12;
  const path = Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n;
    const drop = Math.cos(a * 4 + row * 0.6);
    const r = 51 + row * 31 + drop * 7;
    return new T.Vector3(Math.sin(a) * r, 205 - (132 + row * 76 + drop * 10), Math.cos(a) * r);
  });
  return {
    curve: new T.CatmullRomCurve3(path, true),
    positions: new Float32Array(path.flatMap((p) => p.toArray())),
  };
}
const strands = [0, 1, 2].map(strand);
function Garland({ lit, palette }: Pick<Props, "lit" | "palette">) {
  const colors = useMemo(
    () =>
      new Float32Array(
        Array.from({ length: 48 }, (_, i) =>
          new T.Color(lights[palette][i % lights[palette].length]).toArray(),
        ).flat(),
      ),
    [palette],
  );
  return (
    <>
      {strands.map(({ curve, positions }, row) => (
        <group key={row}>
          <mesh>
            <tubeGeometry args={[curve, 96, 1.12, 6, true]} />
            <meshStandardMaterial color={lit ? "#ffce75" : "#ac8953"} metalness={0.2} />
          </mesh>
          {lit && (
            <points>
              <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[positions, 3]} />
                <bufferAttribute attach="attributes-color" args={[colors, 3]} />
              </bufferGeometry>
              <pointsMaterial
                map={glow}
                vertexColors
                transparent
                depthWrite={false}
                sizeAttenuation={false}
                size={14}
                toneMapped={false}
              />
            </points>
          )}
        </group>
      ))}
    </>
  );
}
// Back and side ornaments share two draw calls even when fully rotated.
function Baubles({ palette }: { palette: number }) {
  const { balls, caps } = useMemo(() => {
    const balls = new T.InstancedMesh(
      new T.SphereGeometry(1, 24, 16),
      new T.MeshStandardMaterial({ metalness: 0.32, roughness: 0.24 }),
      24,
    );
    const caps = new T.InstancedMesh(
      new T.CylinderGeometry(3, 3.8, 5, 12),
      new T.MeshStandardMaterial({ color: "#f9c962", metalness: 0.42, roughness: 0.3 }),
      24,
    );
    for (let i = 0; i < 24; i++) {
      const row = Math.floor(i / 8);
      const a = 1.18 + (i % 8) * 0.56 + row * 0.09;
      const r = 55 + row * 31;
      const x = r * Math.sin(a),
        y = 60 - row * 76 - 10 * Math.cos(a * 4 + row * 0.6),
        z = r * Math.cos(a);
      const size = 8 + row;
      balls.setMatrixAt(i, new T.Matrix4().makeScale(size, size, size).setPosition(x, y, z));
      balls.setColorAt(i, new T.Color(i % 3 ? lights[palette][i % lights[palette].length] : "#e02b54"));
      caps.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y + size, z));
    }
    return { balls, caps };
  }, [palette]);
  useLayoutEffect(
    () => () => {
      for (const m of [balls, caps]) {
        m.dispose();
        m.geometry.dispose();
        m.material.dispose();
      }
    },
    [balls, caps],
  );
  return (
    <>
      <primitive object={balls} />
      <primitive object={caps} />
    </>
  );
}
function Model({ frost, color, ready, lost, angle, lit, palette }: Props) {
  const { camera, size, gl, invalidate } = useThree();
  useLayoutEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", lost);
    ready();
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [gl, ready, lost]);
  useLayoutEffect(() => {
    Object.assign(camera, { zoom: size.width / 360 });
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, invalidate]);
  return (
    <>
      <hemisphereLight args={["#fff1dc", "#8199c6", 1.19]} />
      <directionalLight position={[-3, 5, 4]} intensity={2.64} color="#fff3de" />
      <directionalLight position={[4, 3, -2]} color="#9aeaff" intensity={2} />
      <group rotation-y={angle}>
        <mesh position-y={-152}>
          <cylinderGeometry args={[39, 30, 50, 48]} />
          <meshStandardMaterial color="#ac3d32" />
        </mesh>
        {[-139, -165].map((y) => (
          <mesh key={y} position-y={y}>
            <cylinderGeometry args={[y === -139 ? 39 : 35, y === -139 ? 39 : 35, 5, 48]} />
            <meshStandardMaterial color="#ffcc69" metalness={0.32} />
          </mesh>
        ))}
        <group position={[0, -139, 0]} scale={[420, 316, 410]} rotation-y={0.28}>
          <Pine frost={frost} color={color} palette={palette} lit={false} top={false} />
        </group>
        <Garland lit={lit} palette={palette} />
        <Baubles palette={palette} />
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
      dpr={[1, 2]}
    >
      <Model {...props} />
    </Canvas>
  );
}
