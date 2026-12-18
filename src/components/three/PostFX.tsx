import { Bloom, EffectComposer, N8AO } from "@react-three/postprocessing";
import { useEffect, useRef } from "react";
import * as THREE from "three";

const AO_TINT = new THREE.Color("#4a3858");

/**
 * Ambient occlusion (soft contact darkening in every crease), bloom for things that glow
 * (flames, bulbs: anything brighter than 1.0), and anti-aliasing.
 * On touch and low-power devices we use native MSAA instead, keeping the extra
 * resolution without paying for full-screen passes on every frame.
 */
export default function PostFX({ aoRadius = 0.26, aoIntensity = 1.9 }: { aoRadius?: number; aoIntensity?: number }) {
  const ao = useRef<{ configuration: { gammaCorrection: boolean } } | null>(null);
  useEffect(() => {
    // other effects follow, so stay in linear space (the last pass encodes to sRGB once)
    if (ao.current) ao.current.configuration.gammaCorrection = false;
  });
  return (
    <EffectComposer multisampling={2} stencilBuffer={false}>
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
