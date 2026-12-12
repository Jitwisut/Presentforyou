"use client";
// The shared "soft pastel 3D" look for every scene (bouquet, cake, photobooth):
// physically based materials with per-finish presets, a studio light rig built in code (no HDR download),
// soft contact shadows and a post-processing chain (ambient occlusion + bloom + anti-aliasing).

import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer, N8AO } from "@react-three/postprocessing";
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
  petal: { roughness: 0.55, sheen: 0.6, sheenRoughness: 0.45, sheenColor: "#ffffff", side: THREE.DoubleSide },
  leaf: { roughness: 0.48, clearcoat: 0.25, clearcoatRoughness: 0.5, side: THREE.DoubleSide },
  paper: { roughness: 0.82, sheen: 0.25, sheenRoughness: 0.8, sheenColor: "#ffffff", side: THREE.DoubleSide },
  satin: { roughness: 0.38, sheen: 0.8, sheenRoughness: 0.3, sheenColor: "#ffffff" },
  frosting: { roughness: 0.58, sheen: 0.3, sheenRoughness: 0.6, sheenColor: "#ffffff" },
  glaze: { roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.15 },
  wax: { roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.4 },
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
      const budget = low ? 1_100_000 : 4_000_000;
      const ratio = Math.floor(Math.sqrt(budget / area) * 4) / 4;
      // Only supersample 1x displays when there is room. Keep the existing
      // native resolution on large Retina screens even without headroom.
      const min = ratio >= 1.25 ? 1.25 : 1;
      const max = low ? THREE.MathUtils.clamp(ratio, 1.5, 2) : THREE.MathUtils.clamp(ratio, 2, 2.5);
      setDpr(prev => prev[0] === min && prev[1] === max ? prev : [min, max]);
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
export function StudioLights({ strength = 0.76 }: { strength?: number }) {
  const s = strength;
  return (
    <>
      <hemisphereLight args={["#ffffff", "#fbe6ee", 0.6 * s]} />
      <directionalLight position={[3, 4.5, 6]} intensity={2.3 * s} color="#fff6ee" />
      <directionalLight position={[-5, 3, -4.5]} intensity={1.1 * s} color="#efe6ff" />
      <directionalLight position={[-3, -0.5, 5]} intensity={0.75 * s} color="#fff0f6" />
      <Environment resolution={128} frames={1} environmentIntensity={0.62 * s}>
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
}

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

const AO_TINT = new THREE.Color("#4a3858");

/**
 * Ambient occlusion (soft contact darkening in every crease), bloom for things that glow
 * (flames, bulbs: anything brighter than 1.0), and anti-aliasing.
 * On touch and low-power devices we use native MSAA instead, keeping the extra
 * resolution without paying for full-screen passes on every frame.
 */
export function PostFX({ aoRadius = 0.26, aoIntensity = 1.9 }: { aoRadius?: number; aoIntensity?: number }) {
  const ao = useRef<{ configuration: { gammaCorrection: boolean } } | null>(null);
  useEffect(() => {
    // other effects follow, so stay in linear space (the last pass encodes to sRGB once)
    if (ao.current) ao.current.configuration.gammaCorrection = false;
  });
  return (
    <EffectComposer multisampling={4} stencilBuffer={false}>
      <N8AO
        ref={ao as React.Ref<never>}
        aoRadius={aoRadius}
        distanceFalloff={0.6}
        intensity={aoIntensity}
        color={AO_TINT}
        quality="medium"
        halfRes
        depthAwareUpsampling
      />
      <Bloom mipmapBlur luminanceThreshold={1.5} luminanceSmoothing={0.3} intensity={0.75} radius={0.6} />
    </EffectComposer>
  );
}
