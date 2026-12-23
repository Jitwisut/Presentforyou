// The air around a gift: a sky that fades into the page colour, and one batch of drifting shapes.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { sceneOf, skyStops, type SceneKey } from "@/lib/skies";
import { noRaycast, type Mood } from "./look";
import { petal, seeded } from "./shapes";

export const MOODS: Partial<Record<SceneKey, Mood>> = {
  morning: { key: "#ffdf9e", sky: "#fff4d8", ground: "#f3c9a8", rim: "#ffe9c2", fill: "#fff0dc" },
  sunset: { key: "#ffc09a", sky: "#ffe2d6", ground: "#e9a9b4", rim: "#ffc3da", fill: "#ffe0d4" },
  night: { key: "#dfe3ff", sky: "#c9cdf2", ground: "#8f86b8", rim: "#9fb4ff", fill: "#ffe6cf" },
  snow: { key: "#f6f8ff", sky: "#f2f7ff", ground: "#cfd9ee", rim: "#dcebff", fill: "#f2f4ff" },
};

type Drift = { shape: () => THREE.BufferGeometry; colors: string[]; count: number; size: [number, number]; fall: number; sway: number; spin: number; opacity?: number; glow?: number };
const dot = () => new THREE.CircleGeometry(1, 16);
const heart = () => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.9);
  s.bezierCurveTo(-1.5, 0.2, -0.8, 1.2, 0, 0.45);
  s.bezierCurveTo(0.8, 1.2, 1.5, 0.2, 0, -0.9);
  return new THREE.ShapeGeometry(s, 10);
};
const star = () => new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2, r = i % 2 ? 0.28 : 1;
  return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r);
})));
const bubble = () => new THREE.RingGeometry(0.84, 1, 26);
const DRIFT: Partial<Record<SceneKey, Drift>> = {
  morning: { shape: dot, colors: ["#FFF3C9", "#FFE39B", "#FFFFFF"], count: 26, size: [0.03, 0.12], fall: -0.03, sway: 0.1, spin: 0, opacity: 0.5 },
  sunset: { shape: dot, colors: ["#FFE0B5", "#FFC1B0", "#FFFFFF"], count: 26, size: [0.03, 0.12], fall: -0.03, sway: 0.1, spin: 0, opacity: 0.45 },
  night: { shape: star, colors: ["#FFF6CF", "#FFFFFF", "#FFDFA0"], count: 54, size: [0.016, 0.05], fall: 0, sway: 0.02, spin: 0, glow: 1.3 },
  petals: { shape: () => petal({ w: 0.62, len: 1.6, cup: 0.6, curl: 0.6, tip: "notch", segU: 4, segV: 4, shadeBase: 0.85 }), colors: ["#FF9DBB", "#FFC4D5", "#FFE1E9"], count: 40, size: [0.035, 0.065], fall: 0.16, sway: 0.2, spin: 1.1 },
  hearts: { shape: heart, colors: ["#FF6F96", "#FFA9C0", "#FFFFFF"], count: 30, size: [0.028, 0.07], fall: -0.12, sway: 0.1, spin: 0, opacity: 0.85 },
  bubbles: { shape: bubble, colors: ["#FFFFFF", "#DDF1FF", "#FFE3F3"], count: 28, size: [0.03, 0.12], fall: -0.11, sway: 0.12, spin: 0, opacity: 0.85 },
  snow: { shape: dot, colors: ["#FFFFFF"], count: 80, size: [0.012, 0.038], fall: 0.18, sway: 0.12, spin: 0, opacity: 0.95 },
  confetti: { shape: () => new THREE.PlaneGeometry(1.1, 1.8), colors: ["#FF7FA3", "#FFD34D", "#7FB6FF", "#7FD4BE", "#B99CF2"], count: 64, size: [0.018, 0.032], fall: 0.2, sway: 0.14, spin: 2.2 },
};

const TOP = 2.3, SPAN = 4.4;
const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s3 = new THREE.Vector3();

/** `size` and `y` fit the drifting shapes around things larger or lower than a bouquet; `behind` keeps them out of the front;
 * `clear` leaves the sky to the page around the canvas. */
export default function Air({ scene: key, background, moving, size = 1, y = 0, behind, clear }: { scene: SceneKey; background: string; moving: boolean; size?: number; y?: number; behind?: boolean; clear?: boolean }) {
  const { scene, invalidate, camera } = useThree();
  /* eslint-disable react-hooks/immutability -- scene is a three.js object */
  useLayoutEffect(() => {
    const stops = skyStops(sceneOf({ scene: key }), background);
    if (clear || !stops.length) return;
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 256;
    const ctx = c.getContext("2d")!, g = ctx.createLinearGradient(0, 0, 0, 256);
    for (const [at, color] of stops) g.addColorStop(at, color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
    const sky = new THREE.CanvasTexture(c), before = scene.background;
    sky.colorSpace = THREE.SRGBColorSpace;
    scene.background = sky;
    invalidate();
    return () => {
      scene.background = before;
      sky.dispose();
      invalidate();
    };
  }, [scene, key, background, invalidate, clear]);
  /* eslint-enable react-hooks/immutability */

  const drift = DRIFT[key];
  const mesh = useRef<THREE.InstancedMesh>(null);
  const kit = useMemo(() => {
    if (!drift) return null;
    const rnd = seeded(key.length * 131 + 7);
    return {
      geometry: drift.shape(),
      bits: Array.from({ length: drift.count }, (_, i) => {
        // a ring around the bouquet, thinner in front so nothing covers the flowers
        const turn = rnd() * Math.PI * 2, a = behind && Math.sin(turn) > 0.1 ? -turn : turn, back = Math.sin(a) < 0.25, r = back ? 1.3 + rnd() * 1.5 : 1.75 + rnd() * 0.6;
        return { x: Math.cos(a) * r, y: rnd() * SPAN, z: Math.sin(a) * r, size: THREE.MathUtils.lerp(...drift.size, rnd() ** 1.6), phase: rnd() * 6.3, color: drift.colors[i % drift.colors.length] };
      }),
    };
  }, [drift, key, behind]);
  useEffect(() => () => kit?.geometry.dispose(), [kit]);
  useLayoutEffect(() => {
    kit?.bits.forEach((b, i) => mesh.current?.setColorAt(i, new THREE.Color(b.color).multiplyScalar(drift?.glow ?? 1)));
    invalidate();
  }, [kit, drift, invalidate]);
  useFrame((state) => {
    if (!mesh.current || !kit || !drift) return;
    const t = moving ? state.clock.elapsedTime : 0;
    kit.bits.forEach((b, i) => {
      const y = TOP - ((((b.y + t * drift.fall) % SPAN) + SPAN) % SPAN);
      p.set(b.x + Math.sin(t * 0.7 + b.phase) * drift.sway, y, b.z);
      if (drift.spin) q.setFromEuler(e.set(b.phase + t * drift.spin * 0.8, b.phase * 2 + t * drift.spin, b.phase * 3));
      else q.copy(camera.quaternion);
      // shapes grow in and out at the ends so none of them pops
      const fade = Math.min(1, (TOP - y) / 0.4, (y - TOP + SPAN) / 0.4);
      const twinkle = drift.glow && moving ? 0.8 + 0.3 * Math.sin(t * 2 + b.phase * 5) : 1;
      mesh.current!.setMatrixAt(i, m.compose(p, q, s3.setScalar(Math.max(1e-4, b.size * fade * twinkle))));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  if (!kit || !drift) return null;
  return (
    <instancedMesh key={key} ref={mesh} args={[kit.geometry, undefined, drift.count]} scale={size} position={[0, y, 0]} frustumCulled={false} raycast={noRaycast}>
      <meshBasicMaterial side={THREE.DoubleSide} transparent={drift.opacity !== undefined} opacity={drift.opacity ?? 1} depthWrite={drift.opacity === undefined} toneMapped={false} />
    </instancedMesh>
  );
}
