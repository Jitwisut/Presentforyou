"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BOOTH_BY_ID, type BoothId } from "@/lib/strip";
import { Glow, Mat, PostFX, SoftShadow, StudioLights, canvasGl, useLowPower } from "../three/look";

const BW = 1.7, BH = 2.5, BD = 1.2;
const SLOT = new THREE.Vector3(0.52, -0.62, BD / 2 + 0.02);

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

function signTexture(booth: BoothId) {
  const b = BOOTH_BY_ID[booth];
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const x = c.getContext("2d")!;
  x.scale(2, 2);
  x.fillStyle = b.sign;
  x.fillRect(0, 0, 512, 128);
  const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "sans-serif";
  x.font = `700 64px ${fam}`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.lineJoin = "round";
  // sticker look: soft drop shadow + white rim instead of a dark outline
  x.shadowColor = "rgba(59,47,74,0.25)";
  x.shadowBlur = 8;
  x.shadowOffsetY = 4;
  x.strokeStyle = "#FFFFFF";
  x.lineWidth = 10;
  x.strokeText("photo ♥ booth", 256, 68);
  x.shadowColor = "transparent";
  x.fillStyle = b.accent;
  x.fillText("photo ♥ booth", 256, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function Curtain({ color }: { color: string }) {
  const mesh = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(0.95, 1.75, 72, 14), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  /* eslint-disable react-hooks/immutability -- three.js buffers are mutated per frame by design */
  useFrame(({ clock }) => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1];
      const sway = Math.sin(t * 1.4 + y * 2) * 0.006 * (0.9 - y);
      pos.setZ(i, Math.sin(x * 34) * 0.026 + sway);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });
  /* eslint-enable react-hooks/immutability */
  return (
    // the doorway sits at BD/2 + 0.005: folds (±0.026) + sway (≤0.011) never reach behind it
    <mesh ref={mesh} geometry={geo} position={[-0.3, 0.1, BD / 2 + 0.05]}>
      <Mat color={color} finish="satin" side={THREE.DoubleSide} />
    </mesh>
  );
}

function Strip({ texture, aspect, progress }: { texture: THREE.Texture | null; aspect: number; progress: React.RefObject<number> }) {
  const group = useRef<THREE.Group>(null);
  const width = aspect >= 1 ? 0.7 : 0.42;
  const height = width / aspect;
  const clip = useMemo(() => [new THREE.Plane(new THREE.Vector3(0, -1, 0), SLOT.y)], []);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- renderer flag needed for the slot clipping plane
    gl.localClippingEnabled = true;
  }, [gl]);
  useFrame(() => {
    if (!group.current) return;
    const p = progress.current ?? 0;
    // the strip's top edge starts at the slot and travels down until fully out
    group.current.position.y = SLOT.y + height / 2 - p * height - 0.02;
    group.current.rotation.x = -p * 0.08;
  });
  if (!texture) return null;
  return (
    // in front of the side panel (front face at BD/2 + 0.06) and the slot lip, so none of it hides behind them
    <group ref={group} position={[SLOT.x, SLOT.y, SLOT.z + 0.07]}>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} clippingPlanes={clip} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Booth({ booth, bob }: { booth: BoothId; bob: boolean }) {
  const b = BOOTH_BY_ID[booth];
  const body = useMemo(() => bodyTexture(booth), [booth]);
  const sign = useMemo(() => signTexture(booth), [booth]);
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (group.current && bob) group.current.rotation.y = Math.sin(clock.elapsedTime * 0.5) * 0.18;
  });
  const lights = useMemo(() => Array.from({ length: 9 }, (_, i) => -BW / 2 + 0.1 + (i * (BW - 0.2)) / 8), []);
  return (
    <group ref={group}>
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
      {/* side panel: screen, buttons, slot */}
      <RoundedBox args={[0.5, 1.6, 0.06]} radius={0.04} smoothness={4} position={[0.52, 0.05, BD / 2 + 0.03]}>
        <Mat color={b.trim} finish="gloss" />
      </RoundedBox>
      <RoundedBox args={[0.38, 0.32, 0.03]} radius={0.025} smoothness={4} position={[0.52, 0.55, BD / 2 + 0.065]}>
        <Mat color={darken(b.trim, 0.85)} finish="gloss" />
      </RoundedBox>
      <RoundedBox args={[0.33, 0.27, 0.03]} radius={0.022} smoothness={4} position={[0.52, 0.55, BD / 2 + 0.072]}>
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
      {/* sign + bulbs */}
      <RoundedBox args={[BW * 0.92, 0.42, 0.18]} radius={0.06} smoothness={5} position={[0, BH / 2 + 0.26, 0.2]}>
        <Mat color={b.sign} finish="gloss" />
      </RoundedBox>
      <mesh position={[0, BH / 2 + 0.26, 0.2905]}>
        <planeGeometry args={[BW * 0.85, 0.34]} />
        <Mat map={sign} finish="gloss" />
      </mesh>
      {lights.map((x) => (
        <mesh key={x} position={[x, BH / 2 + 0.03, BD / 2 + 0.02]}>
          <sphereGeometry args={[0.035, 16, 12]} />
          <Glow color="#FFE9A8" glow={2.8} />
        </mesh>
      ))}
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

function FitCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const z = Math.min(12, 6.2 * Math.max(1, 0.95 / aspect));
    camera.position.set(0.5 * (z / 6.2), 0.45, z);
    camera.lookAt(0, 0.15, 0);
  }, [camera, size.width, size.height]);
  return null;
}

export interface BoothSceneProps {
  booth: BoothId;
  /** canvas the strip is rendered into (renderStrip); shown sliding out when `printing` */
  stripCanvas?: HTMLCanvasElement | null;
  printing?: boolean;
  onPrinted?: () => void;
  onTap?: () => void;
  bob?: boolean;
  className?: string;
}

export default function BoothScene({ booth, stripCanvas, printing, onPrinted, onTap, bob = true, className }: BoothSceneProps) {
  const low = useLowPower();
  const progress = useRef(0);
  const done = useRef(false);
  const texture = useMemo(() => {
    if (!stripCanvas) return null;
    const t = new THREE.CanvasTexture(stripCanvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [stripCanvas]);
  const aspect = stripCanvas ? stripCanvas.width / stripCanvas.height : 0.32;

  return (
    // see-through canvas: the booth stands on the page's own gradient
    <Canvas className={className} dpr={low ? [1, 1.5] : [1, 2]} flat camera={{ position: [0.5, 0.45, 6.2], fov: 38 }} gl={canvasGl({ fx: true, alpha: true })}>
      <StudioLights />
      <FitCamera />
      <group onClick={onTap}>
        <Booth booth={booth} bob={bob && !printing} />
        <Strip texture={texture} aspect={aspect} progress={progress} />
        <Printer
          printing={!!printing}
          tick={(dt) => {
            if (!printing || done.current) return;
            progress.current = Math.min(1, progress.current + dt / 3.2);
            if (progress.current >= 1) {
              done.current = true;
              onPrinted?.();
            }
          }}
        />
      </group>
      <SoftShadow y={-BH / 2 - 0.12} scale={4.6} far={1.2} blur={4.5} opacity={0.55} low={low} />
      <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={1.1} maxPolarAngle={1.75} minAzimuthAngle={-0.7} maxAzimuthAngle={0.7} target={[0, 0.15, 0]} />
      <PostFX low={low} aoRadius={0.4} />
    </Canvas>
  );
}

function Printer({ tick }: { printing: boolean; tick: (dt: number) => void }) {
  useFrame((_, dt) => tick(Math.min(dt, 0.05)));
  return null;
}
