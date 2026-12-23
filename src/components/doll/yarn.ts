// The yarn: one crochet stitch as a repeating tile, the ball it is wound into, and the material a whole doll shares.
import * as THREE from "three";
import type { Clip } from "../three/look";

const S = 128;
let stitch: THREE.DataTexture | null = null;

/** One stitch: two plump strands of twisted yarn meeting in a V, the round above tucked behind it. RGB = normals, A = how much light reaches the yarn. */
function stitchTexture() {
  if (stitch) return stitch;
  const h = new Float32Array(S * S);
  // each strand, plus the copies that reach in from the neighbouring stitches
  const strands: [number, number, number][] = [];
  for (const side of [-1, 1]) for (const ox of [-1, 0, 1]) for (const oy of [-1, 0, 1]) strands.push([0.5 + side * 0.235 + ox, 0.5 + oy, side]);
  const sin = Math.sin(0.42), cos = Math.cos(0.42);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      let best = 0;
      for (const [cx, cy, side] of strands) {
        const dx = ((x + 0.5) / S - cx) * side, dy = (y + 0.5) / S - cy;
        const t = (dx * sin + dy * cos) / 0.68, w = (dx * cos - dy * sin - 0.05 + 0.11 * t * t) / 0.262, left = 1 - t * t - w * w;
        if (left <= 0) continue;
        const twist = Math.sin(t * 9 + w * 3.4) * 0.5 + 0.5;
        best = Math.max(best, Math.sqrt(left) * (0.82 + 0.18 * t) - 0.075 * twist ** 3);
      }
      h[y * S + x] = best;
    }
  const out = new Uint8Array(S * S * 4), at = (x: number, y: number) => h[((y + S) % S) * S + ((x + S) % S)], k = S * 0.115;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const nx = (at(x - 1, y) - at(x + 1, y)) * k, ny = (at(x, y - 1) - at(x, y + 1)) * k, l = 1 / Math.sqrt(nx * nx + ny * ny + 1), i = (y * S + x) * 4;
      out[i] = (nx * l * 0.5 + 0.5) * 255;
      out[i + 1] = (ny * l * 0.5 + 0.5) * 255;
      out[i + 2] = (l * 0.5 + 0.5) * 255;
      out[i + 3] = (0.5 + 0.5 * THREE.MathUtils.smoothstep(at(x, y), 0, 0.72)) * 255;
    }
  stitch = new THREE.DataTexture(out, S, S);
  stitch.wrapS = stitch.wrapT = THREE.RepeatWrapping;
  stitch.magFilter = THREE.LinearFilter;
  stitch.minFilter = THREE.LinearMipmapLinearFilter;
  stitch.generateMipmaps = true;
  stitch.anisotropy = 8;
  stitch.needsUpdate = true;
  return stitch;
}

let wound: THREE.CanvasTexture | null = null;
/** A wound ball of yarn: many crossing strands. */
export function woundTexture() {
  if (wound) return wound;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const w = c.getContext("2d")!;
  w.fillStyle = "rgb(150,150,150)";
  w.fillRect(0, 0, 256, 256);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const y = rnd() * 256, a = (rnd() - 0.5) * 0.9;
    w.strokeStyle = rnd() < 0.5 ? "rgba(255,255,255,0.8)" : "rgba(210,210,210,0.8)";
    w.lineWidth = 3 + rnd() * 2;
    w.beginPath();
    w.moveTo(-20, y);
    w.lineTo(276, y + Math.tan(a) * 296);
    w.stroke();
  }
  wound = new THREE.CanvasTexture(c);
  wound.colorSpace = THREE.NoColorSpace; // a shading multiplier, not a colour
  wound.wrapS = wound.wrapT = THREE.RepeatWrapping;
  return wound;
}

const chunk = THREE.ShaderChunk;
/** Reads each vertex's finish (see FINISH in kit.ts), so yarn, felt, satin, glass eyes and gold share one shader. */
function readFinish(shader: { vertexShader: string; fragmentShader: string }) {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nattribute vec4 finish;\nvarying vec4 vFinish;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFinish = finish;");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec4 vFinish;")
    .replace("#include <map_fragment>", `float yarn = step( 0.75, vFinish.w );
diffuseColor.rgb *= mix( 1.0, texture2D( normalMap, vNormalMapUv ).a * 1.16, yarn );`)
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vFinish.x;")
    .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vFinish.y;")
    .replace("#include <normal_fragment_maps>", chunk.normal_fragment_maps.replace("mapN.xy *= normalScale;", "mapN.xy *= normalScale * yarn;"))
    .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = diffuseColor.rgb * step( 0.25, vFinish.w ) * ( 1.0 - yarn );")
    .replace("#include <lights_physical_fragment>", chunk.lights_physical_fragment
      .replace("material.clearcoat = clearcoat;", "material.clearcoat = clearcoat * vFinish.z;")
      // only soft things have fuzz, and it takes some of their colour
      .replace("material.sheenColor = sheenColor;", "material.sheenColor = sheenColor * mix( vec3( 1.0 ), diffuseColor.rgb, 0.5 ) * step( 0.3, vFinish.x );"));
}

/** The two materials of a doll scene. `clip` hides what has not been crocheted yet. */
export function dollMaterials(clip: Clip | null) {
  const shared = { vertexColors: true, clippingPlanes: clip?.planes ?? null, side: THREE.DoubleSide };
  // double sided: while it is being crocheted you look into the open (hollow) top, like real amigurumi
  const solid = new THREE.MeshPhysicalMaterial({ ...shared, normalMap: stitchTexture(), clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.55, sheenRoughness: 0.65, sheenColor: "#ffffff" });
  solid.onBeforeCompile = readFinish;
  const clear = new THREE.MeshPhysicalMaterial({ ...shared, transparent: true, opacity: 0.32, roughness: 0.05, clearcoat: 1, depthWrite: false });
  return { solid, clear };
}
export type DollMaterials = ReturnType<typeof dollMaterials>;
