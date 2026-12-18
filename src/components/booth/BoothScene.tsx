"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, RoundedBox } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BOOTH_BY_ID, type BoothId } from "@/lib/strip";
import { Glow, Mat, StudioLights, useSceneQuality } from "../three/look";
import { BoothRoof, InstantCamera } from "./BoothDetails";
import { PRINT_MS, type BoothPreviewProps } from "./BoothPreview";

const BW = 1.7, BH = 2.5, BD = 1.2;
const SLOT = new THREE.Vector3(0.52, -0.2, BD / 2 + 0.02);

const darken = (hex: string, k: number) => "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();

/** Body pattern per booth, painted on a small canvas. */
function bodyTexture(booth: BoothId) {
  const b = BOOTH_BY_ID[booth];
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d")!;
  x.scale(2, 2);
  x.fillStyle = b.body;
  x.fillRect(0, 0, 256, 256);
  x.fillStyle = "rgba(255,255,255,0.55)";
  x.strokeStyle = "rgba(255,255,255,0.5)";
  if (booth === "candy") for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 64 + (j % 2) * 32 + 16, j * 64 + 32, 9, 0, 7); x.fill(); }
  if (booth === "retro") { x.fillStyle = "rgba(91,58,41,0.35)"; for (let y = 0; y < 256; y += 64) x.fillRect(0, y, 256, 22); }
  if (booth === "garden") { x.fillStyle = "rgba(255,255,255,0.5)"; for (let i = 0; i < 10; i++) { x.beginPath(); x.ellipse((i * 97) % 256, (i * 53) % 256, 14, 7, i, 0, 7); x.fill(); } }
  if (booth === "cloud") for (let i = 0; i < 5; i++) { const cx = (i * 71) % 256, cy = (i * 113) % 256; [0, 18, 36].forEach((d) => { x.beginPath(); x.arc(cx + d, cy, 14 + (d === 18 ? 6 : 0), 0, 7); x.fill(); }); }
  if (booth === "arcade") { x.strokeStyle = "rgba(255,111,181,0.35)"; x.lineWidth = 2; for (let i = 0; i <= 256; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); } }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function Curtain({ color }: { color: string }) {
  const pivot = useRef<THREE.Group>(null);
  // The pleats are fixed. Only sway the fabric around the rod, not every vertex.
  const geo = useMemo(() => {
    const plane = new THREE.PlaneGeometry(0.95, 1.75, 64, 7);
    const pos = plane.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const fall = 0.5 - y / 1.75;
      const wave = Math.sin(x * 34 + fall * Math.sin(x * 11));
      pos.setXYZ(i, x, y + 0.02 * fall ** 4 * wave, wave * (0.018 + 0.019 * fall));
      colors.fill(0.85 + 0.15 * wave - 0.15 * (1 - fall) ** 6, i * 3, i * 3 + 3);
    }
    plane.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    plane.computeVertexNormals();
    return plane;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(({ clock }) => {
    if (pivot.current) pivot.current.rotation.x = Math.sin(clock.elapsedTime * 1.4) * 0.006;
  });
  return (
    <group ref={pivot} position={[-0.3, 0.975, BD / 2 + 0.05]}>
      <mesh geometry={geo} position={[0, -0.875, 0]}>
        <Mat color={color} vertexColors finish="satin" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Strip({ canvas, start }: { canvas: HTMLCanvasElement; start: number }) {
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
  const clip = useMemo(() => [new THREE.Plane(new THREE.Vector3(0, -1, 0), SLOT.y)], []);
  useFrame(() => {
    if (!paper.current) return;
    const progress = Math.min(1, (performance.now() - start) / PRINT_MS);
    paper.current.position.y = (0.5 - progress) * height;
  });
  return (
    <group position={[SLOT.x, SLOT.y, SLOT.z + 0.059]} rotation={[-0.12, 0, 0]}>
      <mesh ref={paper}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} alphaTest={0.5} clippingPlanes={clip} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Booth({ booth, printStarted, stripCanvas }: BoothPreviewProps) {
  const b = BOOTH_BY_ID[booth];
  const body = useMemo(() => booth === "instant" ? null : bodyTexture(booth), [booth]);
  useEffect(() => () => body?.dispose(), [body]);
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (group.current && printStarted == null) group.current.rotation.y = Math.sin(clock.elapsedTime * 0.5) * 0.18;
  });

  return (
    <group ref={group}>
      {booth === "instant" ? <InstantCamera b={b} /> : (
        <>
          {/* cabinet */}
          <RoundedBox args={[BW, BH, BD]} radius={0.12} smoothness={6}>
            <Mat color="#ffffff" map={body} finish="gloss" />
          </RoundedBox>
          {/* doorway (the dim inside of the booth) + curtain */}
          <RoundedBox args={[1.04, 1.87, 0.02]} radius={0.01} smoothness={2} position={[-0.3, 0.1, BD / 2 - 0.004]}>
            <Mat color={darken(b.curtain, 0.32)} />
          </RoundedBox>
          <Curtain color={b.curtain} />
          <mesh position={[-0.3, 1.02, BD / 2 + 0.08]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, 1.1, 20]} />
            <Mat color={b.trim} finish="metal" />
          </mesh>
          {[-0.86, 0.26].map((x) => (
            <mesh key={x} position={[x, 1.02, BD / 2 + 0.08]}>
              <sphereGeometry args={[0.04, 20, 14]} />
              <Mat color={b.trim} finish="metal" />
            </mesh>
          ))}
          <BoothRoof b={b} />
        </>
      )}
      {/* side panel: screen, buttons, slot */}
      <RoundedBox args={[0.5, 1.6, 0.06]} radius={0.029} smoothness={3} position={[0.52, 0.05, BD / 2 + 0.03]}>
        <Mat color={b.trim} finish="gloss" />
      </RoundedBox>
      <RoundedBox args={[0.38, 0.32, 0.03]} radius={0.014} smoothness={3} position={[0.52, 0.55, BD / 2 + 0.065]}>
        <Mat color={darken(b.trim, 0.85)} finish="gloss" />
      </RoundedBox>
      <RoundedBox args={[0.33, 0.27, 0.03]} radius={0.014} smoothness={3} position={[0.52, 0.55, BD / 2 + 0.072]}>
        <Glow color={b.accent} glow={1.08} />
      </RoundedBox>
      {[0.42, 0.52, 0.62].map((x, i) => (
        <group key={x} position={[x, 0.2, BD / 2 + 0.06]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.048, 0.05, 0.02, 28]} />
            <Mat color={darken(b.trim, 0.85)} finish="gloss" />
          </mesh>
          <mesh position={[0, 0, 0.018]} scale={[1, 1, 0.6]}>
            <sphereGeometry args={[0.038, 24, 16]} />
            <Mat color={["#F48FB1", "#FFC93C", "#7FC8A9"][i]} finish="glaze" />
          </mesh>
        </group>
      ))}
      <RoundedBox args={[0.5, 0.08, 0.05]} radius={0.02} smoothness={3} position={[SLOT.x, SLOT.y, SLOT.z + 0.03]}>
        <Mat color={darken(b.trim, 0.8)} finish="gloss" />
      </RoundedBox>
      <mesh position={[SLOT.x, SLOT.y, SLOT.z + 0.056]}>
        <planeGeometry args={[0.44, 0.022]} />
        <Mat color="#2A2032" />
      </mesh>
      {stripCanvas && printStarted != null && <Strip canvas={stripCanvas} start={printStarted} />}
      {/* feet */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (BW / 2 - 0.15), -BH / 2 - 0.06, sz * (BD / 2 - 0.15)]}>
            <cylinderGeometry args={[0.07, 0.09, 0.12, 24]} />
            <Mat color={darken(b.trim, 0.75)} finish="gloss" />
          </mesh>
        )),
      )}
    </group>
  );
}

// Frame the feet and the highest point, including the ears and spires.
const top: Record<BoothId, number> = {
  candy: 1.72, retro: 1.72, garden: 2.04, cloud: 2.02, arcade: 2.2,
  instant: 1.06, cafe: 1.82, cat: 1.98, rocket: 2.07, castle: 2.21,
};

function FitCamera({ booth }: { booth: BoothId }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const center = (top[booth] - 1.37) / 2;
    const z = Math.max((top[booth] + 1.37) * 1.96, (booth === "instant" ? 5.3 : 4.8) / Math.max(0.1, aspect));
    camera.position.set(0.17 * z, center + 0.075 * z, z);
    camera.lookAt(0, center, 0);
  }, [camera, size.width, size.height, booth]);
  return null;
}

// A single soft footprint avoids rendering the full model and four blur passes per frame.
function Footprint() {
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const shade = ctx.createRadialGradient(64, 64, 12, 64, 64, 64);
    shade.addColorStop(0, "rgba(59,47,74,0.36)");
    shade.addColorStop(0.55, "rgba(59,47,74,0.18)");
    shade.addColorStop(1, "rgba(59,47,74,0)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[0, -BH / 2 - 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2.8, 2.2]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

function Studio({ onUnavailable }: { onUnavailable: () => void }) {
  const gl = useThree(s => s.gl);
  useLayoutEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onUnavailable);
    if (gl.getContext().isContextLost()) onUnavailable();
    return () => canvas.removeEventListener("webglcontextlost", onUnavailable);
  }, [gl, onUnavailable]);
  // The studio environment uses a half-float render target.
  if (gl.extensions.has("EXT_color_buffer_float") || gl.extensions.has("EXT_color_buffer_half_float")) {
    return <StudioLights />;
  }
  return (
    <>
      <hemisphereLight args={["#fff9f4", "#ffe6ef", 1.5]} />
      <directionalLight position={[3, 4, 6]} intensity={2.5} />
      <directionalLight position={[-4, 2, 2]} intensity={1} />
    </>
  );
}

export default function BoothScene({ onUnavailable, ...props }: BoothPreviewProps & { onUnavailable: () => void }) {
  const { ref, dpr } = useSceneQuality();
  return (
    <Canvas
      ref={ref}
      dpr={dpr}
      flat
      camera={{ position: [0.5, 0.45, 6.2], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: "default" }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
        gl.debug.onShaderError = onUnavailable;
      }}
    >
      <Studio onUnavailable={onUnavailable} />
      <FitCamera booth={props.booth} />
      <group onClick={props.onTap}>
        <Booth {...props} />
      </group>
      <Footprint />
      <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={1.1} maxPolarAngle={1.75} minAzimuthAngle={-0.7} maxAzimuthAngle={0.7} target={[0, (top[props.booth] - 1.37) / 2, 0]} />
    </Canvas>
  );
}
