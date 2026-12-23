"use client";
// The shared "soft pastel 3D" look for every scene (bouquet, cake, photobooth):
// physically based materials with per-finish presets, a studio light rig built in code (no HDR download),
// soft contact shadows and a post-processing chain (ambient occlusion + bloom + anti-aliasing).

import { useFrame, useThree } from "@react-three/fiber";
import { lazy, memo, Suspense, createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { HorizontalBlurShader } from "three/examples/jsm/shaders/HorizontalBlurShader.js";
import { VerticalBlurShader } from "three/examples/jsm/shaders/VerticalBlurShader.js";

/* ------------------------------------------------------------------ clipping (cutting the cake) */

export interface Clip { planes: THREE.Plane[]; intersection: boolean }
export const ClipCtx = createContext<Clip | null>(null);

/* ------------------------------------------------------------------ materials */

export type Finish =
  | "matte"     // default: soft painted plastic / clay
  | "petal"     // velvety petals: sheen, double sided
  | "leaf"      // waxy leaves and stems
  | "paper"     // wrapping paper, cardboard
  | "satin"     // ribbon
  | "frosting"  // buttercream
  | "glaze"     // ganache drip, glossy fruit, candy
  | "wax"       // candles
  | "cookie"    // baked things
  | "gloss"     // lacquered booth body, buttons, cake board
  | "ceramic"   // thin glazed china seen from both sides
  | "metal"     // gold crown
  | "pearl";    // sugar pearls

interface FinishDef {
  roughness: number;
  metalness?: number;
  sheen?: number;
  sheenRoughness?: number;
  sheenColor?: string;
  clearcoat?: number;
  clearcoatRoughness?: number;
  side?: THREE.Side;
  /** thin enough for the key light to shine through from behind */
  translucent?: boolean;
}

const FINISH: Record<Finish, FinishDef> = {
  matte: { roughness: 0.62 },
  petal: { roughness: 0.62, sheen: 0.38, sheenRoughness: 0.58, sheenColor: "#fff0ef", side: THREE.DoubleSide, translucent: true },
  leaf: { roughness: 0.53, clearcoat: 0.32, clearcoatRoughness: 0.36, side: THREE.DoubleSide },
  paper: { roughness: 0.88, sheen: 0.12, sheenRoughness: 0.8, sheenColor: "#ffffff", side: THREE.DoubleSide },
  satin: { roughness: 0.31, sheen: 0.85, sheenRoughness: 0.38, sheenColor: "#ffffff" },
  frosting: { roughness: 0.69, sheen: 0.21, sheenRoughness: 0.48, sheenColor: "#ffffff" },
  glaze: { roughness: 0.28, clearcoat: 0.85, clearcoatRoughness: 0.12 },
  wax: { roughness: 0.5, clearcoat: 0.19, clearcoatRoughness: 0.4 },
  cookie: { roughness: 0.75 },
  gloss: { roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 },
  ceramic: { roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25, side: THREE.DoubleSide },
  metal: { roughness: 0.28, metalness: 0.85, clearcoat: 0.4, clearcoatRoughness: 0.2 },
  pearl: { roughness: 0.22, sheen: 0.7, sheenRoughness: 0.35, sheenColor: "#fff0f8", clearcoat: 1, clearcoatRoughness: 0.1 },
};

export const SELECT_GLOW = "#FF5C8A";

/** Petals lit from behind glow in a deeper shade of their own colour instead of turning grey. */
function shineThrough(shader: { fragmentShader: string }) {
  shader.fragmentShader = shader.fragmentShader.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
  reflectedLight.directDiffuse += directionalLights[ 0 ].color * saturate( dot( -geometryNormal, directionalLights[ 0 ].direction ) )
    * diffuseColor.rgb * mix( diffuseColor.rgb, vec3( 1.0 ), 0.35 ) * 0.16;
#endif`);
}
const opaque = () => {};

/** One material for everything: picks up the finish preset and honours the current clip (cake cutting). */
export function Mat({
  color = "#ffffff", map, vertexColors, side, transparent, finish = "matte", emissive, emissiveIntensity, alphaTest, opacity, grain, grainDepth = 1,
}: {
  color?: string; map?: THREE.Texture | null; vertexColors?: boolean; side?: THREE.Side; transparent?: boolean;
  finish?: Finish; emissive?: string; emissiveIntensity?: number; alphaTest?: number; opacity?: number;
  /** fine surface marks (a normal map) */
  grain?: THREE.Texture | null; grainDepth?: number;
}) {
  const clip = useContext(ClipCtx);
  const f = FINISH[finish];
  return (
    <meshPhysicalMaterial
      color={color}
      map={map ?? null}
      normalMap={grain ?? null}
      normalScale={[grainDepth, grainDepth]}
      vertexColors={!!vertexColors}
      side={side ?? f.side ?? THREE.FrontSide}
      transparent={!!transparent}
      opacity={opacity ?? 1}
      alphaTest={alphaTest ?? (transparent ? 0.02 : 0)}
      depthWrite={!transparent || (alphaTest ?? 0) > 0}
      roughness={f.roughness}
      metalness={f.metalness ?? 0}
      sheen={f.sheen ?? 0}
      sheenRoughness={f.sheenRoughness ?? 1}
      sheenColor={f.sheenColor ?? "#000000"}
      clearcoat={f.clearcoat ?? 0}
      clearcoatRoughness={f.clearcoatRoughness ?? 0}
      emissive={emissive ?? "#000000"}
      emissiveIntensity={emissiveIntensity ?? 1}
      onBeforeCompile={f.translucent ? shineThrough : opaque}
      clippingPlanes={clip?.planes ?? null}
      clipIntersection={clip?.intersection ?? false}
    />
  );
}

/** Self-lit material for flames, bulbs and screens. `glow` > 1 pushes it over the bloom threshold. */
export function Glow({ color, glow = 1, transparent, opacity, map }: {
  color: string; glow?: number; transparent?: boolean; opacity?: number; map?: THREE.Texture | null;
}) {
  const c = new THREE.Color(color).multiplyScalar(glow);
  return <meshBasicMaterial color={c} toneMapped={false} transparent={!!transparent} opacity={opacity ?? 1} map={map ?? null} />;
}

/* ------------------------------------------------------------------ device tier */

// Phones start sharp (2x). One that cannot keep up while a scene is moving drops to 1.5x for the rest of the visit.
let phoneRatio = 2;
const ratioListeners = new Set<() => void>();
const watchRatio = (listener: () => void) => {
  ratioListeners.add(listener);
  return () => void ratioListeners.delete(listener);
};
const isPhone = () => typeof window !== "undefined"
  && ((window.matchMedia?.("(pointer: coarse)").matches ?? false) || (navigator.hardwareConcurrency ?? 8) <= 4);

/** Lowers the phone ratio when frames keep taking longer than 26 ms. Still scenes are not judged. */
function KeepSmooth() {
  const gaps = useRef<number[]>([]);
  const warm = useRef(0);
  useFrame((_, dt) => {
    if (phoneRatio === 1.5 || !isPhone()) return;
    // the first second includes shader compilation; long gaps are pauses, not slow frames
    if ((warm.current += dt) < 1 || dt > 0.2) return;
    gaps.current.push(dt);
    if (gaps.current.length < 45) return;
    const typical = gaps.current.sort((a, b) => a - b)[22];
    gaps.current = [];
    if (typical > 0.026) {
      phoneRatio = 1.5;
      ratioListeners.forEach((listener) => listener());
    }
  });
  return null;
}

/** Size the drawing buffer to the scene, including inline editors and full-screen previews. */
export function useSceneQuality() {
  const [low] = useState(isPhone);
  const phoneMax = useSyncExternalStore(watchRatio, () => phoneRatio, () => 2);
  const ref = useRef<HTMLCanvasElement>(null);
  const [fit, setFit] = useState(2);
  useLayoutEffect(() => {
    const container = ref.current?.parentElement;
    if (!container) return;
    const resize = () => {
      const area = container.clientWidth * container.clientHeight;
      if (!area) return;
      // Round down to quarter steps so small browser toolbar changes don't
      // churn render targets. Desktop also needs room for full-screen effects.
      const budget = low ? 900_000 : 2_000_000;
      setFit(THREE.MathUtils.clamp(Math.floor(Math.sqrt(budget / area) * 4) / 4, 1, 2));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => observer.disconnect();
  }, [low]);
  const max = low ? Math.min(fit, phoneMax) : fit;
  const dpr = useMemo<[number, number]>(() => [1, max], [max]);
  return { low, ref, dpr };
}

/** Canvas props shared by all scenes. */
export function canvasGl(opts: { fx: boolean; alpha?: boolean }): Partial<THREE.WebGLRendererParameters> {
  return {
    // MSAA happens inside the effect composer; the default framebuffer only needs it without effects
    antialias: !opts.fx,
    alpha: !!opts.alpha,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
    stencil: false,
  };
}

/* ------------------------------------------------------------------ lighting */

/** The big soft boxes of the studio: [shape, intensity, colour, position, scale]. */
const PANELS: ["rect" | "ring", number, string, [number, number, number], [number, number]][] = [
  ["rect", 1.3, "#ffffff", [0, 7, 0], [14, 14]],
  ["rect", 1.4, "#ffffff", [2, 2, 8], [9, 6]],
  ["rect", 0.8, "#ffe7f0", [-8, 2, 1], [8, 6]],
  ["rect", 0.6, "#e7efff", [8, 1, -2], [8, 6]],
  ["rect", 0.9, "#f6edff", [0, 3, -8], [10, 5]],
  ["rect", 0.6, "#ffeef3", [0, -6, 0], [14, 14]],
  ["ring", 2.2, "#ffffff", [3, 4, 6], [1.6, 1.6]],
];

/**
 * Renders the soft boxes once into a small reflection map. drei's <Environment> does the same but brings
 * HDR, EXR and gain-map loaders with it, which no scene here uses.
 */
function StudioReflections({ intensity }: { intensity: number }) {
  const { gl, scene, invalidate } = useThree();
  /* eslint-disable react-hooks/immutability -- the renderer and scene are three.js objects */
  useLayoutEffect(() => {
    // Checking every shader stalls the first frame. The photobooth keeps the check: its fallback depends on it.
    if (process.env.NODE_ENV === "production" && !gl.debug.onShaderError) gl.debug.checkShaderErrors = false;
    const room = new THREE.Scene();
    const shapes = { rect: new THREE.PlaneGeometry(), ring: new THREE.RingGeometry(0.25, 0.5, 64) };
    const materials = PANELS.map(([shape, power, color, position, [w, h]]) => {
      const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide, toneMapped: false });
      const panel = new THREE.Mesh(shapes[shape], material);
      panel.position.set(...position);
      panel.scale.set(w, h, 1);
      panel.lookAt(0, 0, 0);
      room.add(panel);
      return material;
    });
    const baker = new THREE.PMREMGenerator(gl);
    const map = baker.fromScene(room, 0, 0.1, 100, { size: 64 });
    baker.dispose();
    materials.forEach((m) => m.dispose());
    Object.values(shapes).forEach((g) => g.dispose());
    scene.environment = map.texture;
    invalidate();
    return () => {
      scene.environment = null;
      map.dispose();
    };
  }, [gl, scene, invalidate]);
  useLayoutEffect(() => {
    scene.environmentIntensity = intensity;
    invalidate();
  }, [scene, intensity, invalidate]);
  /* eslint-enable react-hooks/immutability */
  return null;
}

/**
 * Put this last in a scene. It hands every shader to the graphics driver at once, so they compile side by side;
 * otherwise the first frame asks for them one at a time and waits for each.
 */
export function Precompile({ fx }: { fx: boolean }) {
  const { gl, scene, camera } = useThree();
  useLayoutEffect(() => {
    // Effects draw into an off-screen target, which needs its own flavour of each shader.
    const target = fx ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }) : null;
    const before = gl.getRenderTarget();
    gl.setRenderTarget(target);
    gl.compile(scene, camera);
    gl.setRenderTarget(before);
    target?.dispose();
  }, [gl, scene, camera, fx]);
  return null;
}

/** Colours of the light itself, for scenes set at another time of day. */
export interface Mood { key: string; sky: string; ground: string; rim: string; fill: string }
const STUDIO: Mood = { key: "#fff4e6", sky: "#fffaff", ground: "#efcfcb", rim: "#e5edff", fill: "#ffeef5" };

/**
 * Studio rig: a warm key light, a cool rim from behind, sky/ground fill and a procedural environment
 * (big soft boxes rendered once into a cube map) so glossy and velvety surfaces have something to reflect.
 */
export const StudioLights = memo(function StudioLights({ strength = 0.76, shadowSize, fill = 0.94, mood = STUDIO }: {
  strength?: number; shadowSize?: number; fill?: number; mood?: Mood;
}) {
  const s = strength;
  return (
    <>
      <KeepSmooth />
      <hemisphereLight args={[mood.sky, mood.ground, 0.46 * s]} />
      <directionalLight
        position={[-3.8, 6, 3.4]} intensity={3.05 * s} color={mood.key}
        castShadow={!!shadowSize}
        shadow-mapSize-width={shadowSize ?? 512} shadow-mapSize-height={shadowSize ?? 512}
        shadow-camera-left={-2.05} shadow-camera-right={2.05}
        shadow-camera-bottom={-2.05} shadow-camera-top={2.05}
        shadow-camera-near={4} shadow-camera-far={12}
        shadow-normalBias={0.02} shadow-bias={-0.0008}
        shadow-radius={shadowSize && shadowSize > 1024 ? 5 : 3.5} shadow-intensity={0.6}
      />
      <directionalLight position={[3, 3, -5]} intensity={1.55 * s} color={mood.rim} />
      <directionalLight position={[2, -1.5, 5]} intensity={fill * s} color={mood.fill} />
      <StudioReflections intensity={0.55 * s} />
    </>
  );
});

const SHADOW_COLOR = new THREE.Color("#4a3a5c");

/** For meshes that should never catch taps (so tapping them still counts as tapping empty space). */
export const noRaycast = () => null;

/** Layer for small things that never reach the ground shadow: seen by the camera, skipped by SoftShadow. */
export const NO_SHADOW = 1;

/**
 * Soft contact shadow: the scene is rendered from below into a small map (closer = darker), blurred, and shown
 * on a plane under the object. Everything invisible (visible=false) is skipped.
 *
 * Our own take on drei's ContactShadows, which doesn't work here: it never clears its render target (the effect
 * composer turns autoClear off, so the shadow piles up), its blur quad only renders when the plane is within
 * `far` of the world origin, and without a depth test whatever is drawn last (not what is lowest) wins.
 */
export function SoftShadow({ y, scale, far, opacity = 0.42, blur = 2.6, low }: {
  y: number; scale: number; far: number; opacity?: number; blur?: number; low: boolean;
}) {
  const { gl, scene } = useThree();
  const res = low ? 256 : 512;
  const plane = useRef<THREE.Mesh>(null);
  const cam = useMemo(() => {
    const c = new THREE.OrthographicCamera(-scale / 2, scale / 2, scale / 2, -scale / 2, 0, far);
    c.rotation.x = Math.PI / 2; // look straight up; image up = +Z
    return c;
  }, [scale, far]);
  const kit = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(res, res);
    const tmp = new THREE.WebGLRenderTarget(res, res);
    // depth-tested: the surface closest to the ground decides how dark the shadow is
    const depth = new THREE.MeshDepthMaterial();
    depth.onBeforeCompile = (shader) => {
      shader.uniforms.ucolor = { value: SHADOW_COLOR };
      shader.fragmentShader = shader.fragmentShader
        .replace("void main() {", "uniform vec3 ucolor;\nvoid main() {")
        .replace("gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );", "gl_FragColor = vec4( ucolor, 1.0 - fragCoordZ );");
    };
    const hBlur = new THREE.ShaderMaterial(HorizontalBlurShader);
    const vBlur = new THREE.ShaderMaterial(VerticalBlurShader);
    hBlur.depthTest = vBlur.depthTest = false;
    return { rt, tmp, depth, hBlur, vBlur, quad: new FullScreenQuad() };
  }, [res]);
  useEffect(
    () => () => {
      kit.rt.dispose();
      kit.tmp.dispose();
      kit.depth.dispose();
      kit.hBlur.dispose();
      kit.vBlur.dispose();
      kit.quad.dispose();
    },
    [kit],
  );
  const prevColor = useMemo(() => new THREE.Color(), []);

  /* eslint-disable react-hooks/immutability -- imperative three.js: renderer state + render targets mutated per frame */
  useFrame(() => {
    const p = plane.current;
    if (!p) return;
    const prevTarget = gl.getRenderTarget(), prevAuto = gl.autoClear, prevAlpha = gl.getClearAlpha();
    gl.getClearColor(prevColor);
    const bg = scene.background, override = scene.overrideMaterial;
    p.visible = false;
    scene.background = null;
    scene.overrideMaterial = kit.depth;
    gl.autoClear = false;
    gl.setClearColor(0x000000, 0);
    gl.setRenderTarget(kit.rt);
    gl.clear();
    gl.render(scene, cam);
    scene.overrideMaterial = override;
    scene.background = bg;
    p.visible = true;
    const pass = (b: number) => {
      kit.hBlur.uniforms.tDiffuse.value = kit.rt.texture;
      kit.hBlur.uniforms.h.value = b / 256;
      kit.quad.material = kit.hBlur;
      gl.setRenderTarget(kit.tmp);
      gl.clear();
      kit.quad.render(gl);
      kit.vBlur.uniforms.tDiffuse.value = kit.tmp.texture;
      kit.vBlur.uniforms.v.value = b / 256;
      kit.quad.material = kit.vBlur;
      gl.setRenderTarget(kit.rt);
      gl.clear();
      kit.quad.render(gl);
    };
    pass(blur);
    pass(blur * 0.4);
    gl.setRenderTarget(prevTarget);
    gl.setClearColor(prevColor, prevAlpha);
    gl.autoClear = prevAuto;
  });
  /* eslint-enable react-hooks/immutability */

  return (
    <group position={[0, y, 0]}>
      <primitive object={cam} />
      {/* flipped on y so the map's "up" (+Z, as the camera sees it from below) lines up with the plane's */}
      <mesh ref={plane} rotation={[-Math.PI / 2, 0, 0]} scale={[1, -1, 1]} raycast={noRaycast}>
        <planeGeometry args={[scale, scale]} />
        <meshBasicMaterial map={kit.rt.texture} transparent opacity={opacity} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ post-processing */

// Touch devices and previews without effects never need the composer bundle.
const Effects = lazy(() => import("./PostFX"));

export function PostFX(props: { aoRadius?: number; aoIntensity?: number }) {
  return (
    <Suspense fallback={null}>
      <Effects {...props} />
    </Suspense>
  );
}
