"use client";
/* eslint-disable react-hooks/immutability -- update Three.js objects inside the frame loop */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useEffect, useState, type RefObject } from "react";
import * as T from "three";
import { Pine, glow } from "../christmas/Pine";
import { colors } from "@/lib/ornaments";
import { skies, type GlobeDoc } from "@/lib/globe";

type Point = [number, number, number];
type Controls = { angle: RefObject<number>; burst: RefObject<number>; reduced: boolean };
const puffGeometry = new T.SphereGeometry(1, 32, 20);
function Puff({ at, size, color = "#fffaff" }: { at: Point; size: Point; color?: string }) {
  return (
    <mesh geometry={puffGeometry} position={at} scale={size}>
      <meshStandardMaterial color={color} roughness={color === "#2b1e35" ? 0.18 : 0.76} />
    </mesh>
  );
}
function Snowman({ color, friend, layout }: { color: string; friend: number; layout: number }) {
  const fur = friend === 1 ? "#c88656" : friend === 2 ? "#ffeedf" : "#fffaff";
  return (
    <group position={[[-0.43, 0.43, 0][layout], -0.59, 0.37]} rotation-y={[0.23, -0.23, 0][layout]}>
      <Puff at={[0, 0.18, 0]} size={[0.21, 0.224, 0.184]} color={fur} />
      <Puff at={[0, 0.435, 0]} size={[0.2, 0.18, 0.188]} color={fur} />
      {[-1, 1].map((s) => (
        <group key={s}>
          {friend > 0 && (
            <group position={[s * 0.116, 0.595, -0.03]} rotation-z={-s * 0.22}>
              <Puff
                at={[0, 0, 0]}
                size={friend === 1 ? [0.09, 0.09, 0.056] : [0.061, 0.187, 0.048]}
                color={fur}
              />
              <Puff
                at={[0, 0, 0.027]}
                size={friend === 1 ? [0.061, 0.06, 0.039] : [0.034, 0.14, 0.028]}
                color="#f5a390"
              />
            </group>
          )}
          <Puff at={[s * 0.077 - 0.005, 0.454, 0.193]} size={[0.006, 0.006, 0.005]} />
          <Puff at={[s * 0.106, 0.035, 0.102]} size={[0.089, 0.067, 0.098]} color={fur} />
          <Puff at={[s * 0.077, 0.446, 0.177]} size={[0.018, 0.024, 0.017]} color="#2b1e35" />
          <Puff at={[s * 0.116, 0.406, 0.148]} size={[0.034, 0.018, 0.022]} color="#ff92a1" />
          <Puff at={[s * 0.205, 0.245, 0.033]} size={[0.066, 0.072, 0.066]} color={color} />
        </group>
      ))}
      {friend ? (
        <>
          <Puff at={[0, 0.396, 0.177]} size={[0.072, 0.045, 0.026]} color="#fff3da" />
          <Puff at={[0, 0.413, 0.205]} size={[0.024, 0.016, 0.012]} color="#49273b" />
        </>
      ) : (
        <mesh position={[0.012, 0.414, 0.22]} rotation={[Math.PI / 2, 0, -0.22]}>
          <coneGeometry args={[0.026, 0.106, 12]} />
          <meshStandardMaterial color="#ff822b" />
        </mesh>
      )}
      <mesh position={[0.081, 0.286, 0.18]}>
        <torusGeometry args={[0.03, 0.008, 8, 24]} />
        <meshStandardMaterial color="#ffcd65" metalness={0.4} />
      </mesh>
      <Puff at={[0.081, 0.286, 0.18]} size={[0.024, 0.024, 0.024]} color="#fdbf4e" />
      <Puff at={[0, 0.315, 0]} size={[0.19, 0.057, 0.18]} color={color} />
      <Puff at={[0.091, 0.222, 0.166]} size={[0.045, 0.127, 0.03]} color={color} />
      <Puff at={[-0.027, 0.21, 0.18]} size={[0.018, 0.018, 0.016]} color="#773641" />
      <Puff at={[-0.027, 0.142, 0.178]} size={[0.018, 0.018, 0.016]} color="#773641" />
      {!friend && (
        <group position={[-0.028, 0.55, 0]} rotation-z={0.19}>
          <Puff at={[0, 0.043, 0]} size={[0.191, 0.156, 0.185]} color={color} />
          <Puff at={[0, 0.207, 0]} size={[0.064, 0.064, 0.064]} />
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.178, 0.033, 10, 32]} />
            <meshStandardMaterial color="#fff2da" />
          </mesh>
        </group>
      )}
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
      t.anisotropy = 4;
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
function Snow({ burst, reduced, level }: { level: number } & Pick<Controls, "burst" | "reduced">) {
  const attr = useRef<T.BufferAttribute>(null);
  const points = useMemo(() => {
    let seed = 971;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const a = new Float32Array([240, 90, 420][level] * 3);
    for (let i = 0; i < a.length; i += 3) {
      const r = 0.94 * Math.sqrt(next()),
        t = next() * Math.PI * 2;
      a[i] = r * Math.cos(t);
      a[i + 2] = r * Math.sin(t);
      const h = Math.sqrt(1 - r * r);
      a[i + 1] = (next() * 2 - 1) * h;
    }
    return a;
  }, [level]);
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
      <pointsMaterial
        map={glow}
        size={5}
        sizeAttenuation={false}
        transparent
        opacity={0.84}
        depthWrite={false}
      />
    </points>
  );
}
function Village({ doc, angle, burst, reduced }: Controls & { doc: GlobeDoc }) {
  const group = useRef<T.Group>(null);
  const theme = skies[doc.theme];
  const accent = colors[doc.accent - 1] ?? theme.scarf;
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
      <hemisphereLight args={["#fff7ee", "#9fbcdf", 1.24]} />
      <directionalLight position={[-3, 5, 4]} intensity={2.45} color="#fff1dc" />
      <directionalLight position={[3, 1, -3]} color="#e3ffff" intensity={2.2} />
      <group ref={group}>
        <Puff at={[0, -0.681, 0]} size={[0.79, 0.187, 0.76]} color="#ebf6ff" />
        <group position={[0.494, -0.515, 0.03]} scale={0.94}>
          <Pine frost={doc.snow === 2 ? 1 : 0} color={theme.pine} palette={doc.lights} />
        </group>
        <group position={[-0.516, -0.47, -0.28]} scale={0.91}>
          <Pine frost={doc.snow === 2 ? 1 : 0} color={theme.pine} palette={doc.lights} />
        </group>
        {doc.photo ? (
          <Photo key={doc.photo} url={doc.photo} />
        ) : (
          <group position={[0, -0.52, -0.09]} scale={1.32}>
            <Pine frost={doc.snow === 2 ? 1 : 0} color={theme.pine} palette={doc.lights} />
          </group>
        )}

        <mesh
          position={[[-0.43, 0.43, 0][doc.layout], -0.57, 0.49]}
          rotation-x={-Math.PI / 2 + 0.23}
          scale={[0.69, 0.42, 1]}
        >
          <planeGeometry />
          <meshBasicMaterial map={glow} color="#5476a4" transparent opacity={0.34} depthWrite={false} />
        </mesh>
        <Snowman color={accent} friend={doc.friend} layout={doc.layout} />
        {[0, 1].map((i) => (
          <group
            key={i}
            position={[
              doc.layout === 2 ? (i ? -0.41 : 0.41) : (doc.layout === 1 ? -1 : 1) * (0.18 + i * 0.241),
              -0.445 - i * 0.042,
              0.45,
            ]}
            rotation-y={i ? 0.26 : -0.18}
            scale={i ? 0.73 : 1}
          >
            <mesh>
              <boxGeometry args={[0.26, 0.2, 0.22]} />
              <meshStandardMaterial color={i ? "#ffc155" : accent} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.046, 0.228, 0.246]} />
              <meshStandardMaterial color="#fff0ba" />
            </mesh>
            <mesh position-y={0.076}>
              <boxGeometry args={[0.282, 0.065, 0.24]} />
              <meshStandardMaterial color={i ? "#ffb33e" : accent} roughness={0.4} />
            </mesh>
            <mesh position-y={0.053}>
              <boxGeometry args={[0.285, 0.013, 0.243]} />
              <meshStandardMaterial color="#ffe391" />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.041, 0.135, 0]} rotation-z={s * 0.45}>
                <torusGeometry args={[0.036, 0.011, 6, 14]} />
                <meshStandardMaterial color="#ffdb80" metalness={0.34} roughness={0.3} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <Snow level={doc.snow} burst={burst} reduced={reduced} />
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
      dpr={[1, 2]}
      frameloop={props.active ? "always" : "never"}
    >
      <Village {...props} />
    </Canvas>
  );
}
