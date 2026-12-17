"use client";
/* eslint-disable react-hooks/immutability -- update Three.js objects inside the frame loop */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useEffect, useState, type RefObject } from "react";
import * as T from "three";
import { skies, type GlobeDoc } from "@/lib/globe";

type Point = [number, number, number];
type Controls = { angle: RefObject<number>; burst: RefObject<number>; reduced: boolean };
function Puff({ at, size, color = "#fffaff" }: { at: Point; size: Point; color?: string }) {
  return (
    <mesh position={at} scale={size}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color={color} roughness={0.68} />
    </mesh>
  );
}
function Snowman({ color }: { color: string }) {
  return (
    <group position={[-0.43, -0.59, 0.37]} rotation-y={0.23}>
      <Puff at={[0, 0.18, 0]} size={[0.21, 0.224, 0.184]} />
      <Puff at={[0, 0.435, 0]} size={[0.2, 0.18, 0.188]} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Puff at={[s * 0.077, 0.446, 0.177]} size={[0.018, 0.024, 0.017]} color="#2b1e35" />
          <Puff at={[s * 0.116, 0.406, 0.148]} size={[0.034, 0.018, 0.022]} color="#ff92a1" />
          <Puff at={[s * 0.205, 0.245, 0.033]} size={[0.066, 0.072, 0.066]} color={color} />
        </group>
      ))}
      <mesh position={[0.012, 0.414, 0.22]} rotation={[Math.PI / 2, 0, -0.22]}>
        <coneGeometry args={[0.026, 0.106, 12]} />
        <meshStandardMaterial color="#ff822b" />
      </mesh>
      <Puff at={[0, 0.315, 0]} size={[0.19, 0.057, 0.18]} color={color} />
      <Puff at={[0.091, 0.222, 0.166]} size={[0.045, 0.127, 0.03]} color={color} />
      <group position={[-0.028, 0.55, 0]} rotation-z={0.19}>
        <Puff at={[0, 0.043, 0]} size={[0.191, 0.156, 0.185]} color={color} />
        <Puff at={[0, 0.207, 0]} size={[0.064, 0.064, 0.064]} />
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.178, 0.033, 10, 32]} />
          <meshStandardMaterial color="#fff2da" />
        </mesh>
      </group>
    </group>
  );
}
function Fir({ at, size, color }: { at: Point; size: number; color: string }) {
  return (
    <group position={at} scale={size}>
      {[0, 1, 2].map((i) => (
        <group key={i} position-y={0.22 + i * 0.21}>
          <mesh>
            <coneGeometry args={[0.282 - i * 0.044, 0.49, 16]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position-y={0.073}>
            <coneGeometry args={[0.211 - i * 0.03, 0.365, 16]} />
            <meshStandardMaterial color="#e7f7ff" />
          </mesh>
        </group>
      ))}
      {Array.from({ length: 11 }, (_, i) => {
        const r = 0.274 - i * 0.014;
        return (
          <mesh key={i} position={[r * Math.cos(i * 2.4), 0.055 + i * 0.048, r * Math.sin(i * 2.4)]}>
            <sphereGeometry args={[0.029, 8, 6]} />
            <meshBasicMaterial color={i % 3 === 0 ? "#ff6173" : "#ffdc73"} />
          </mesh>
        );
      })}
      <mesh position-y={0.92}>
        <octahedronGeometry args={[0.082]} />
        <meshStandardMaterial color="#ffc250" emissive="#f38a00" emissiveIntensity={0.55} />
      </mesh>
    </group>
  );
}
function Photo({ url }: { url: string }) {
  const [map, setMap] = useState<T.Texture | null>(null);
  useEffect(() => {
    let live = true;
    const tex = new T.TextureLoader().load(url, (t) => {
      if (!live) return;
      const aspect = t.image.width / t.image.height;
      t.repeat.set(Math.min(1, 1 / aspect), Math.min(1, aspect));
      t.offset.set((1 - t.repeat.x) / 2, (1 - t.repeat.y) / 2);
      t.colorSpace = T.SRGBColorSpace;
      setMap(t);
    });
    return () => {
      live = false;
      tex.dispose();
    };
  }, [url]);
  return (
    <group position={[0.03, 0.046, -0.08]} rotation-z={-0.074}>
      <mesh>
        <boxGeometry args={[0.86, 0.956, 0.042]} />
        <meshStandardMaterial color="#fff2d6" />
      </mesh>
      {map && (
        <mesh position={[0, 0.041, 0.023]}>
          <planeGeometry args={[0.774, 0.774]} />
          <meshBasicMaterial map={map} toneMapped={false} />
        </mesh>
      )}
      <Puff at={[0, 0.477, 0.03]} size={[0.054, 0.054, 0.04]} color="#df3a50" />
    </group>
  );
}
function Snow({ burst, reduced }: Pick<Controls, "burst" | "reduced">) {
  const attr = useRef<T.BufferAttribute>(null);
  const points = useMemo(() => {
    let seed = 971;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const a = new Float32Array(240 * 3);
    for (let i = 0; i < a.length; i += 3) {
      const r = 0.94 * Math.sqrt(next()),
        t = next() * Math.PI * 2;
      a[i] = r * Math.cos(t);
      a[i + 2] = r * Math.sin(t);
      const h = Math.sqrt(1 - r * r);
      a[i + 1] = (next() * 2 - 1) * h;
    }
    return a;
  }, []);
  useFrame((_, delta) => {
    if (!attr.current) return;
    const dt = Math.min(delta, 0.05);
    const power = burst.current;
    burst.current = Math.max(0, power - dt * 0.55);
    if (reduced && power <= 0) return;
    for (let i = 0; i < points.length; i += 3) {
      const x = points[i],
        z = points[i + 2],
        h = Math.sqrt(Math.max(0.01, 0.95 - x * x - z * z));
      const turn = dt * (0.105 + power * (2 + (i % 5) * 0.36));
      points[i] = x * Math.cos(turn) - z * Math.sin(turn);
      points[i + 2] = x * Math.sin(turn) + z * Math.cos(turn);
      points[i + 1] += dt * (power * 1.47 - 0.13 - 0.025 * (i % 7));
      if (points[i + 1] < -h) points[i + 1] = h;
      if (points[i + 1] > h) points[i + 1] = -h;
    }
    attr.current.needsUpdate = true;
  });
  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute ref={attr} attach="attributes-position" args={[points, 3]} />
      </bufferGeometry>
      <pointsMaterial size={2.4} sizeAttenuation={false} transparent opacity={0.84} depthWrite={false} />
    </points>
  );
}
function Village({ doc, angle, burst, reduced }: Controls & { doc: GlobeDoc }) {
  const group = useRef<T.Group>(null);
  const theme = skies[doc.theme];
  const width = useThree((s) => s.size.width);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.zoom = width / 2;
    camera.updateProjectionMatrix();
  }, [camera, width]);
  useFrame(({ clock }, dt) => {
    if (group.current)
      group.current.rotation.y = T.MathUtils.damp(
        group.current.rotation.y,
        angle.current + (reduced ? 0 : 0.056 * Math.sin(clock.elapsedTime * 0.71)),
        8,
        dt,
      );
  });
  return (
    <>
      <hemisphereLight args={["#fff7ee", "#9fbcdf", 1.7]} />
      <directionalLight position={[-3, 5, 4]} intensity={2.05} />
      <directionalLight position={[3, 1, -3]} color="#e3ffff" intensity={2.2} />
      <group ref={group}>
        <Puff at={[0, -0.681, 0]} size={[0.79, 0.187, 0.76]} color="#ebf6ff" />
        <Fir at={[0.494, -0.515, 0.03]} size={0.99} color={theme.pine} />
        <Fir at={[-0.516, -0.47, -0.28]} size={0.91} color={theme.pine} />
        {doc.photo ? (
          <Photo key={doc.photo} url={doc.photo} />
        ) : (
          <Fir at={[0, -0.52, -0.09]} size={1.39} color={theme.pine} />
        )}
        <Snowman color={theme.scarf} />
        {[0, 1].map((i) => (
          <group
            key={i}
            position={[0.18 + i * 0.241, -0.445 - i * 0.042, 0.45]}
            rotation-y={i ? 0.26 : -0.18}
            scale={i ? 0.73 : 1}
          >
            <mesh>
              <boxGeometry args={[0.26, 0.2, 0.22]} />
              <meshStandardMaterial color={i ? "#ffc155" : theme.scarf} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.046, 0.205, 0.225]} />
              <meshStandardMaterial color="#fff0ba" />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.041, 0.135, 0]} rotation-z={s * 0.45}>
                <torusGeometry args={[0.036, 0.011, 6, 14]} />
                <meshStandardMaterial color="#ffdb80" />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <Snow burst={burst} reduced={reduced} />
    </>
  );
}
export default function Scene(props: Controls & { doc: GlobeDoc; active: boolean; lost: () => void }) {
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
      orthographic
      flat
      camera={{ position: [0, 0.49, 5], near: 0.1, far: 10 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      dpr={[1, 1.5]}
      frameloop={props.active ? "always" : "never"}
    >
      <Village {...props} />
    </Canvas>
  );
}
