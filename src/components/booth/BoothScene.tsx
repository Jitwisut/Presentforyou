"use client";

import Special from "../forever/Special";
import { useForeverItem } from "@/lib/forever";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useReducedMotion } from "@/lib/useReducedMotion";
import type { SceneKey } from "@/lib/skies";
import { BOOTH_BY_ID, type BoothDef, type BoothId } from "@/lib/strip";
import Air, { MOODS } from "../three/Air";
import { Clay, SATIN, clayMaterial, once } from "../three/clay";
import { useSceneQuality } from "../three/look";
import { BD, BH, HUB, SLOT, TOP, boothShape, type BoothShape } from "./boothModel";
import { PRINT_MS, type BoothPreviewProps } from "./BoothPreview";

/** The pleats are fixed; only the whole cloth sways around the rod. */
const cloth = () => once("curtain", () => {
  const plane = new THREE.PlaneGeometry(0.95, 1.75, 32, 6);
  const pos = plane.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const fall = 0.5 - y / 1.75;
    const wave = Math.sin(x * 34 + fall * Math.sin(x * 11));
    pos.setXYZ(i, x, y - 0.875 + 0.02 * fall ** 4 * wave, wave * (0.02 + 0.022 * fall));
    colors.fill(0.86 + 0.14 * wave - 0.18 * (1 - fall) ** 6, i * 3, i * 3 + 3);
  }
  plane.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  plane.computeVertexNormals();
  return plane;
});
function Curtain({ color, material, still }: { color: string; material: THREE.Material; still: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new Clay().add(cloth(), color, [0, 0, 0], { finish: SATIN }).build(), [color]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }) => {
    if (mesh.current) mesh.current.rotation.x = still ? 0 : Math.sin(clock.elapsedTime * 1.4) * 0.008;
  });
  return <mesh ref={mesh} geometry={geometry} material={material} position={[-0.3, 0.975, BD / 2 + 0.076]} />;
}

function Strip({ canvas, start, still }: { canvas: HTMLCanvasElement; start: number; still: boolean }) {
  const paper = useRef<THREE.Mesh>(null);
  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [canvas]);
  useEffect(() => () => texture.dispose(), [texture]);
  // Fit the slot and the space above the floor without stretching landscape prints.
  const aspect = canvas.width / canvas.height;
  const width = Math.min(0.42, 1.08 * aspect);
  const height = width / aspect;
  const clip = useMemo(() => [new THREE.Plane(new THREE.Vector3(0, -1, 0), SLOT[1])], []);
  useFrame(() => {
    if (!paper.current) return;
    const progress = still ? 1 : Math.min(1, (performance.now() - start) / PRINT_MS);
    paper.current.position.y = (0.5 - progress) * height;
  });
  return (
    <group position={[SLOT[0], SLOT[1], SLOT[2] + 0.062]} rotation={[-0.12, 0, 0]}>
      <mesh ref={paper}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} alphaTest={0.5} clippingPlanes={clip} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** The name over the door: only the letters, the board belongs to the model. */
function Sign({ b, at }: { b: BoothDef; at: NonNullable<BoothShape["sign"]> }) {
  const invalidate = useThree((s) => s.invalidate);
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 256;
    const x = c.getContext("2d")!;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const font = `700 64px ${getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "sans-serif"}`;
    const write = () => {
      x.setTransform(2, 0, 0, 2, 0, 0);
      x.clearRect(0, 0, 512, 128);
      x.font = font;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.lineJoin = "round";
      x.shadowColor = "rgba(59,47,74,0.28)";
      x.shadowBlur = 8;
      x.shadowOffsetY = 4;
      x.strokeStyle = "#FFFFFF";
      x.lineWidth = 11;
      x.strokeText("photo ♥ booth", 256, 68);
      x.shadowColor = "transparent";
      x.fillStyle = b.accent;
      x.fillText("photo ♥ booth", 256, 68);
    };
    write();
    if (!document.fonts.check(font, "photo ♥ booth")) void document.fonts.load(font, "photo ♥ booth").then(() => {
      write();
      t.needsUpdate = true;
      invalidate();
    }).catch(() => {});
    return t;
  }, [b, invalidate]);
  useEffect(() => () => texture.dispose(), [texture]);
  const width = at.w * 0.94;
  return (
    <mesh position={[0, at.y, at.z + 0.103]}>
      <planeGeometry args={[width, Math.min(0.37, width / 4)]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** Every other bulb is brighter, taking turns. */
function Bulbs({ pair, still }: { pair: NonNullable<BoothShape["bulbs"]>; still: boolean }) {
  const paint = useMemo(() => [clayMaterial(), clayMaterial()], []);
  useEffect(() => () => paint.forEach((m) => m.dispose()), [paint]);
  const lamps = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    lamps.current?.children.forEach((lamp, i) => {
      const glow = still ? 1.05 : 0.9 + 0.22 * Math.sin(clock.elapsedTime * 3 + i * Math.PI);
      ((lamp as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.tint.value.setRGB(glow, glow, glow);
    });
  });
  return <group ref={lamps}>{pair.map((g, i) => <mesh key={i} geometry={g} material={paint[i]} />)}</group>;
}

function Booth({ booth, printStarted, stripCanvas, scene = "studio", still }: BoothPreviewProps & { still: boolean }) {
  const b = BOOTH_BY_ID[booth], shape = boothShape(b);
  const material = useMemo(() => {
    const mood = MOODS[scene];
    const m = clayMaterial(mood ? { sky: mood.sky, ground: mood.ground, rim: mood.rim } : { ground: "#c3b3cf", rim: "#dfe8ff" });
    // the front faces the camera, away from the lamp above: a little more light keeps white paint white
    m.uniforms.tint.value.setScalar(1.15);
    return m;
  }, [scene]);
  useEffect(() => () => material.dispose(), [material]);
  const group = useRef<THREE.Group>(null), wheel = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (still) return;
    if (group.current && printStarted == null) group.current.rotation.y = Math.sin(clock.elapsedTime * 0.5) * 0.18;
    if (wheel.current) wheel.current.rotation.z = clock.elapsedTime * 0.25;
  });
  return (
    <group ref={group}>
      <mesh geometry={shape.body} material={material} />
      {booth !== "instant" && <Curtain color={b.curtain} material={material} still={still} />}
      {shape.wheel && <mesh ref={wheel} geometry={shape.wheel} material={material} position={HUB} />}
      {shape.bulbs && <Bulbs pair={shape.bulbs} still={still} />}
      {shape.sign && <Sign b={b} at={shape.sign} />}
      {stripCanvas && printStarted != null && <Strip canvas={stripCanvas} start={printStarted} still={still} />}
    </group>
  );
}

const LOW = 1.37; // the floor
const middle = (booth: BoothId) => (TOP[booth] - LOW) / 2;
function FitCamera({ booth, pad = [0, 0], over }: { booth: BoothId; pad?: [number, number]; /** room above the roof */ over: number }) {
  const { camera, size, invalidate } = useThree();
  const [above, below] = pad;
  /* eslint-disable react-hooks/immutability -- camera is a three.js object */
  useLayoutEffect(() => {
    const lens = camera as THREE.PerspectiveCamera, high = Math.max(1, size.height - above - below), aspect = size.width / high;
    const z = Math.max((TOP[booth] + over + LOW) * 1.9, 5 / Math.max(0.1, aspect));
    lens.aspect = aspect;
    // the sky may run past the booth: the view is wider than the frame the booth is fitted to
    if (above || below) lens.setViewOffset(size.width, high, 0, -above, size.width, size.height);
    else lens.clearViewOffset();
    lens.updateProjectionMatrix();
    camera.position.set(0.17 * z, middle(booth) + over / 2 + 0.075 * z, z);
    camera.lookAt(0, middle(booth) + over / 2, 0);
    invalidate();
  }, [camera, size.width, size.height, booth, above, below, over, invalidate]);
  /* eslint-enable react-hooks/immutability */
  return null;
}

// A single soft footprint avoids rendering the full model and four blur passes per frame.
function Footprint({ dark }: { dark: boolean }) {
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const shade = ctx.createRadialGradient(64, 64, 12, 64, 64, 64);
    shade.addColorStop(0, "rgba(59,47,74,0.4)");
    shade.addColorStop(0.55, "rgba(59,47,74,0.2)");
    shade.addColorStop(1, "rgba(59,47,74,0)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[0, -BH / 2 - 0.121, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[3.5, 2.7]} />
      <meshBasicMaterial map={texture} transparent opacity={dark ? 1 : 0.9} depthWrite={false} />
    </mesh>
  );
}

function Watch({ onUnavailable }: { onUnavailable: () => void }) {
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onUnavailable);
    if (gl.getContext().isContextLost()) onUnavailable();
    return () => canvas.removeEventListener("webglcontextlost", onUnavailable);
  }, [gl, onUnavailable]);
  return null;
}

// Demand rendering keeps OrbitControls responsive. Only schedule ambient motion in view.
function Motion({ printing }: { printing: boolean }) {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    let timer: number | undefined;
    let visible = true;
    const update = () => {
      window.clearInterval(timer);
      if (!visible || document.hidden) return;
      invalidate();
      timer = window.setInterval(() => invalidate(), 1000 / (printing ? 60 : 20));
    };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    if (observer) observer.observe(gl.domElement);
    else update();
    document.addEventListener("visibilitychange", update);
    return () => {
      observer?.disconnect();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [gl, invalidate, printing]);
  return null;
}

export default function BoothScene({ onUnavailable, ...props }: BoothPreviewProps & { onUnavailable: () => void }) {
  const { ref, dpr } = useSceneQuality();
  const still = !!useReducedMotion();
  const scene: SceneKey = props.scene ?? "studio";
  const sign = useForeverItem("photobooth") ? 0.66 : 0;
  return (
    <Canvas
      ref={ref}
      dpr={dpr}
      flat
      frameloop="demand"
      camera={{ position: [0.5, 0.45, 6.2], fov: 38, manual: true }}
      gl={{ antialias: true, alpha: true, powerPreference: "default" }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
        gl.debug.onShaderError = onUnavailable;
      }}
    >
      {!still && <Motion printing={props.printStarted != null} />}
      <Watch onUnavailable={onUnavailable} />
      <FitCamera booth={props.booth} pad={props.pad} over={sign} />
      {scene !== "studio" && <Air scene={scene} background={props.background ?? "#FFF9F4"} moving={!still} size={1.25} y={middle(props.booth)} behind />}
      <group onClick={props.onTap}>
        <Booth {...props} still={still} />
        <Special type="photobooth" position={[0, TOP[props.booth] - 0.06, 0]} scale={0.8} />
      </group>
      <Footprint dark={scene === "night"} />
      <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={1.1} maxPolarAngle={1.75} minAzimuthAngle={-0.7} maxAzimuthAngle={0.7} target={[0, middle(props.booth) + sign / 2, 0]} />
    </Canvas>
  );
}
