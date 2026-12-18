"use client";
// The shared "soft pastel 3D" look for every scene (bouquet, cake, photobooth):
// physically based materials with per-finish presets, a studio light rig built in code (no HDR download),
// soft contact shadows and a post-processing chain (ambient occlusion + bloom + anti-aliasing).

import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { lazy, memo, Suspense, createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
}

const FINISH: Record<Finish, FinishDef> = {
  matte: { roughness: 0.62 },
  petal: { roughness: 0.62, sheen: 0.38, sheenRoughness: 0.58, sheenColor: "#fff0ef", side: THREE.DoubleSide },
  leaf: { roughness: 0.53, clearcoat: 0.32, clearcoatRoughness: 0.36, side: THREE.DoubleSide },
  paper: { roughness: 0.88, sheen: 0.12, sheenRoughness: 0.8, sheenColor: "#ffffff", side: THREE.DoubleSide },
  satin: { roughness: 0.31, sheen: 0.85, sheenRoughness: 0.38, sheenColor: "#ffffff" },
  frosting: { roughness: 0.69, sheen: 0.21, sheenRoughness: 0.48, sheenColor: "#ffffff" },
  glaze: { roughness: 0.28, clearcoat: 0.85, clearcoatRoughness: 0.12 },
  wax: { roughness: 0.5, clearcoat: 0.19, clearcoatRoughness: 0.4 },
  cookie: { roughness: 0.75 },
  gloss: { roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 },
  metal: { roughness: 0.28, metalness: 0.85, clearcoat: 0.4, clearcoatRoughness: 0.2 },
  pearl: { roughness: 0.22, sheen: 0.7, sheenRoughness: 0.35, sheenColor: "#fff0f8", clearcoat: 1, clearcoatRoughness: 0.1 },
};

export const SELECT_GLOW = "#FF5C8A";

/** One material for everything: picks up the finish preset and honours the current clip (cake cutting). */
export function Mat({
  color = "#ffffff", map, vertexColors, side, transparent, finish = "matte", emissive, emissiveIntensity, alphaTest, opacity,
}: {
  color?: string; map?: THREE.Texture | null; vertexColors?: boolean; side?: THREE.Side; transparent?: boolean;
  finish?: Finish; emissive?: string; emissiveIntensity?: number; alphaTest?: number; opacity?: number;
}) {
  const clip = useContext(ClipCtx);
  const f = FINISH[finish];
  return (
    <meshPhysicalMaterial
      color={color}
      map={map ?? null}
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

/** Size the drawing buffer to the scene, including inline editors and full-screen previews. */
export function useSceneQuality() {
  const [low] = useState(() => {
    if (typeof window === "undefined") return false;
    const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    const cores = navigator.hardwareConcurrency ?? 8;
    return coarse || cores <= 4;
  });
  const ref = useRef<HTMLCanvasElement>(null);
  const [dpr, setDpr] = useState<[number, number]>([1, low ? 1.5 : 2]);
  useLayoutEffect(() => {
    const container = ref.current?.parentElement;
    if (!container) return;
    const resize = () => {
      const area = container.clientWidth * container.clientHeight;
      if (!area) return;
      // Round down to quarter steps so small browser toolbar changes don't
      // churn render targets. Desktop also needs room for full-screen effects.
      const budget = low ? 900_000 : 2_000_000;
      const ratio = Math.floor(Math.sqrt(budget / area) * 4) / 4;
      const max = THREE.MathUtils.clamp(ratio, 1, low ? 1.5 : 2);
      setDpr(prev => prev[1] === max ? prev : [1, max]);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => observer.disconnect();
  }, [low]);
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

/**
 * Studio rig: a warm key light, a cool rim from behind, sky/ground fill and a procedural environment
 * (big soft boxes rendered once into a cube map) so glossy and velvety surfaces have something to reflect.
 */
export const StudioLights = memo(function StudioLights({ strength = 0.76, shadowSize }: { strength?: number; shadowSize?: number }) {
  const s = strength;
  return (
    <>
      <hemisphereLight args={["#fffaff", "#efcfcb", 0.46 * s]} />
      <directionalLight
        position={[-3.8, 6, 3.4]} intensity={3.05 * s} color="#fff4e6"
        castShadow={!!shadowSize}
        shadow-mapSize-width={shadowSize ?? 512} shadow-mapSize-height={shadowSize ?? 512}
        shadow-camera-left={-2.25} shadow-camera-right={2.25}
        shadow-camera-bottom={-2.25} shadow-camera-top={2.25}
        shadow-camera-near={4} shadow-camera-far={12}
        shadow-normalBias={0.008} shadow-bias={-0.00085}
        shadow-radius={shadowSize === 1024 ? 3 : 1.5} shadow-intensity={0.72}
      />
      <directionalLight position={[3, 3, -5]} intensity={1.55 * s} color="#e5edff" />
      <directionalLight position={[2, -1.5, 5]} intensity={0.94 * s} color="#ffeef5" />
      <Environment resolution={64} frames={1} environmentIntensity={0.55 * s}>
        <Lightformer form="rect" intensity={1.3} color="#ffffff" position={[0, 7, 0]} scale={[14, 14, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#ffffff" position={[2, 2, 8]} scale={[9, 6, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#ffe7f0" position={[-8, 2, 1]} scale={[8, 6, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#e7efff" position={[8, 1, -2]} scale={[8, 6, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#f6edff" position={[0, 3, -8]} scale={[10, 5, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#ffeef3" position={[0, -6, 0]} scale={[14, 14, 1]} />
        <Lightformer form="ring" intensity={2.2} color="#ffffff" position={[3, 4, 6]} scale={1.6} />
      </Environment>
    </>
  );
});

const SHADOW_COLOR = new THREE.Color("#4a3a5c");

/** For meshes that should never catch taps (so tapping them still counts as tapping empty space). */
export const noRaycast = () => null;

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
