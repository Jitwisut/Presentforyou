"use client";
/* eslint-disable react-hooks/immutability -- update Three.js objects inside the frame loop */
import Special from "../forever/Special";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useEffect, useLayoutEffect, useState, type RefObject } from "react";
import * as T from "three";
import { glow } from "../christmas/glow";
import { friend } from "../christmas/friends";
import { bulbs, pineShape } from "../christmas/pineShapes";
import { centrepiece, present, toy } from "../christmas/props";
import { Clay, GLOSS, block, clayMaterial } from "../three/clay";
import { seeded } from "../three/shapes";
import { colors, lights } from "@/lib/ornaments";
import { skies, type GlobeDoc } from "@/lib/globe";
import { flake, FLAKES } from "./flakes";

type Controls = { angle: RefObject<number>; burst: RefObject<number>; reduced: boolean };
type P = [number, number, number];

/** Three pines, or two when something else stands in the middle: [position, size, turn]. */
const PINES: [P, number, number][] = [[[0.494, -0.515, 0.03], 0.94, 0], [[-0.516, -0.47, -0.28], 0.91, 0.7], [[0, -0.52, -0.09], 1.32, 0.3]];
const bulbSpots = bulbs();

function Pines({ doc, color, count }: { doc: GlobeDoc; color: string; count: number }) {
  const { body, trim } = pineShape(doc.pine, doc.snow === 2 ? 1 : 0, true);
  const paint = useMemo(() => ({ tree: clayMaterial({ tint: color, side: T.DoubleSide }), rest: clayMaterial() }), [color]);
  useEffect(() => () => Object.values(paint).forEach((m) => m.dispose()), [paint]);
  const places = useMemo(() => PINES.slice(0, count).map(([at, s, turn]) => new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(0, turn, 0)), new T.Vector3(s, s, s))), [count]);
  const strings = useMemo(() => {
    const at = places.flatMap((m) => bulbSpots.map((p) => new T.Vector3(...p).applyMatrix4(m))), hues = lights[doc.lights];
    return { at: new Float32Array(at.flatMap((v) => v.toArray())), rgb: new Float32Array(at.flatMap((_, i) => new T.Color(hues[(i % bulbSpots.length) % hues.length]).toArray())) };
  }, [places, doc.lights]);
  const place = (mesh: T.InstancedMesh | null) => {
    if (!mesh) return;
    places.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
  };
  return (
    <>
      <instancedMesh key={`body${count}/${doc.pine}`} ref={place} args={[body, paint.tree, count]} dispose={null} frustumCulled={false} />
      <instancedMesh key={`trim${count}/${doc.pine}/${doc.snow === 2}`} ref={place} args={[trim, paint.rest, count]} dispose={null} frustumCulled={false} />
      <points key={`${count}/${doc.lights}`}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[strings.at, 3]} />
          <bufferAttribute attach="attributes-color" args={[strings.rgb, 3]} />
        </bufferGeometry>
        <pointsMaterial map={glow} transparent depthWrite={false} size={10} sizeAttenuation={false} vertexColors toneMapped={false} />
      </points>
    </>
  );
}

const SIDE = [-1, 1, 0];
/** Snow, friend, presents and centrepiece as one shape. */
function village(doc: GlobeDoc, accent: string) {
  const c = new Clay(), side = SIDE[doc.layout], rnd = seeded(12);
  c.puff("#eef7ff", [0, -0.681, 0], [0.79, 0.187, 0.76]).puff("#f8fcff", [-0.3, -0.62, 0.34], [0.32, 0.1, 0.24]).puff("#f8fcff", [0.32, -0.63, 0.32], [0.34, 0.1, 0.26]).puff("#e4f1fd", [0, -0.6, -0.3], [0.5, 0.12, 0.34]);
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2, r = 0.6 + rnd() * 0.1; c.puff("#ffffff", [Math.sin(a) * r, -0.6, Math.cos(a) * r], [0.07 + rnd() * 0.04, 0.04, 0.06]); }
  c.take(friend(doc.friend, accent), [side * 0.43, -0.59, 0.37], doc.friend === 10 ? 0.94 : 1, [0, -side * 0.23, 0]);
  if (!doc.toy) {
    const at = (i: number): P => [doc.layout === 2 ? (i ? -0.41 : 0.41) : -side * (0.18 + i * 0.241), -0.545 - i * 0.012, 0.45];
    c.take(present(accent), at(0), 1, [0, -0.18, 0]).take(present("#ffc155", "#fff0ba"), at(1), 0.73, [0, 0.26, 0]);
  } else {
    const beside = toy(doc.toy, accent);
    if (beside) c.take(beside, doc.layout === 2 ? [0.44, -0.55, 0.3] : [-side * 0.32, -0.55, 0.42], doc.layout === 2 ? 0.72 : 0.95);
  }
  if (doc.photo) {
    // a rounded frame with a bow; the picture itself lies on top
    c.add(block(1, 1, 1, 0.35), "#fff5df", [0.03, 0.046, -0.08], { scale: [0.88, 0.976, 0.07], turn: [0, 0, -0.074], finish: GLOSS });
    for (const s of [-1, 1]) c.puff(accent, [0.066 + s * 0.06, 0.53, -0.03], [0.07, 0.042, 0.03], GLOSS, [0, 0, s * 0.4]).puff(accent, [0.066 + s * 0.028, 0.46, -0.032], [0.022, 0.06, 0.016], GLOSS, [0, 0, s * 0.35]);
    c.puff(accent, [0.066, 0.525, -0.018], 0.03, GLOSS);
  } else {
    const middle = centrepiece(doc.place, accent);
    if (middle) c.take(middle, [0, -0.535, -0.13], [1.45, 1.45, 1.3, 1.35, 1.3, 1.45, 1.35, 1.4, 1.45][doc.place]);
  }
  return c.build();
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
  return map && (
    <group position={[0.03, 0.046, -0.08]} rotation-z={-0.074}>
      <mesh position={[0, 0.041, 0.037]}>
        <planeGeometry args={[0.774, 0.774]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
    </group>
  );
}
function Snow({ burst, reduced, kind }: { kind: number } & Pick<Controls, "burst" | "reduced">) {
  const attr = useRef<T.BufferAttribute>(null);
  const look = FLAKES[kind];
  const { points, rgb } = useMemo(() => {
    const next = seeded(971), a = new Float32Array(look.count * 3), rgb = new Float32Array(a.length), c = new T.Color();
    for (let i = 0; i < a.length; i += 3) {
      const r = 0.94 * Math.sqrt(next()), t = next() * Math.PI * 2;
      a[i] = r * Math.cos(t);
      a[i + 2] = r * Math.sin(t);
      a[i + 1] = (next() * 2 - 1) * Math.sqrt(1 - r * r);
      c.set(look.hues[(i / 3) % look.hues.length]).toArray(rgb, i);
    }
    return { points: a, rgb };
  }, [look]);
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
    <points key={kind} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute ref={attr} attach="attributes-position" args={[points, 3]} />
        <bufferAttribute attach="attributes-color" args={[rgb, 3]} />
      </bufferGeometry>
      <pointsMaterial map={flake(look.shape)} vertexColors size={look.size} sizeAttenuation={false} transparent opacity={look.shape ? 0.95 : 0.84} depthWrite={false} toneMapped={false} />
    </points>
  );
}
function Village({ doc, angle, burst, reduced }: Controls & { doc: GlobeDoc }) {
  const group = useRef<T.Group>(null);
  const theme = skies[doc.theme];
  const accent = colors[doc.accent - 1] ?? theme.scarf;
  const width = useThree((s) => s.size.width);
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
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
  const clay = useMemo(() => clayMaterial(), []);
  // Typing a name or message must not rebuild the scene, so name just the choices that shape it.
  const { friend: who, toy: beside, place, layout, photo } = doc, framed = !!photo;
  const shape = useMemo(() => village({ friend: who, toy: beside, place, layout, photo: framed ? "x" : "" } as GlobeDoc, accent), [who, beside, place, layout, framed, accent]);
  useEffect(() => () => shape.dispose(), [shape]);
  useEffect(() => () => clay.dispose(), [clay]);
  return (
    <>
      <group ref={group}>
        <mesh geometry={shape} material={clay} />
        <Pines doc={doc} color={theme.pine} count={photo || place ? 2 : 3} />
        {photo && <Photo key={photo} url={photo} />}
        <mesh position={[SIDE[layout] * 0.43, -0.548, 0.5]} rotation-x={-Math.PI / 2 + 0.23} scale={[0.69, 0.42, 1]} renderOrder={-1}>
          <planeGeometry />
          <meshBasicMaterial map={glow} color="#5476a4" transparent opacity={0.34} depthWrite={false} />
        </mesh>
      </group>
      <Snow kind={doc.snow} burst={burst} reduced={reduced} />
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
      <Special type="snowglobe" />
    </Canvas>
  );
}
