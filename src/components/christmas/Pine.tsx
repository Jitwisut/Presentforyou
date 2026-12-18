import { useMemo } from "react";
import * as T from "three";
import { lights } from "@/lib/ornaments";

// Shared soft-edged sprite for the light strings and snow particles.
function glowTexture() {
  const pixels = new Uint8Array(32 * 32 * 4).fill(255);
  for (let i = 0; i < 1024; i++) {
    const distance = Math.hypot((i % 32) - 15.5, Math.floor(i / 32) - 15.5) / 16;
    pixels[i * 4 + 3] =
      255 * T.MathUtils.clamp(Math.max(0, 0.55 - distance) * 10 + 0.45 * (1 - distance), 0, 1);
  }
  const texture = new T.DataTexture(pixels, 32, 32);
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
export const glow = glowTexture();
// Revolve a curved branch profile, dipping the lower edge at each branch tip.
function skirt(snow: boolean) {
  const profile = snow
    ? [
        [0.02, 1.02],
        [0.15, 0.81],
        [0.36, 0.56],
        [0.62, 0.32],
        [0.9, 0.16],
        [0.91, 0.12],
        [0.86, 0.1],
        [0.76, 0.15],
      ]
    : [
        [0.01, 1],
        [0.14, 0.8],
        [0.34, 0.55],
        [0.6, 0.31],
        [0.92, 0.1],
        [1, 0.04],
        [0.97, -0.02],
        [0.8, -0.04],
        [0, 0],
      ];
  const shades: number[] = [];
  const pos: number[] = [],
    indices: number[] = [];
  const segments = 120;
  profile.forEach(([r, h], row) => {
    for (let i = 0; i < segments; i++) {
      const a = (i * Math.PI * 2) / segments;
      const wave = (Math.cos(10 * a) * 0.84 + 0.16 * Math.cos(20 * a) + 1) * 0.5;
      const needles = Math.sin(27 * a + h * 3) * Math.cos(13 * a);
      const radius = r * (1 + r * (0.095 * wave + 0.023 * needles));
      const light = snow ? 0.91 + 0.08 * wave : 0.71 + 0.23 * wave + 0.06 * needles;
      const shade = light * (h < 0 ? 0.52 : 1);
      shades.push(shade, shade, shade * (snow ? 1.06 : 1));
      pos.push(radius * Math.sin(a), h - r * r * wave * 0.155, radius * Math.cos(a));
      const j = row * segments + i,
        k = row * segments + ((i + 1) % segments);
      if (row) indices.push(j - segments, j, k, k, k - segments, j - segments);
    }
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
const branches = skirt(false),
  icing = skirt(true);
const star = new T.Shape();
for (let i = 0; i < 10; i++) {
  const r = i % 2 ? 0.47 : 1,
    a = (i * Math.PI) / 5;
  if (!i) star.moveTo(0, 1);
  else star.lineTo(Math.sin(a) * r, Math.cos(a) * r);
}
star.closePath();
const goldStar = new T.ExtrudeGeometry(star, {
  depth: 0.16,
  bevelThickness: 0.13,
  bevelSize: 0.08,
  bevelSegments: 3,
});
export function Pine({
  color,
  palette,
  frost = 0,
  lit = true,
  top = true,
}: {
  color: string;
  palette: number;
  frost?: number;
  lit?: boolean;
  top?: boolean;
}) {
  const bulbs = useMemo(() => {
    const coords: number[] = [],
      rgb: number[] = [];
    for (let row = 0; row < 4; row++) {
      const n = 18 - row * 3;
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n + row * 0.43;
        const h = 0.15 + 0.12 * Math.cos(3 * a + row);
        const r = (0.305 - row * 0.049) * (1.085 - h * 0.95);
        coords.push(r * Math.sin(a), 0.035 + row * 0.178 + h * 0.36, r * Math.cos(a));
        rgb.push(...new T.Color(lights[palette][i % lights[palette].length]).toArray());
      }
    }
    return { coords: new Float32Array(coords), rgb: new Float32Array(rgb) };
  }, [palette]);
  return (
    <group>
      {[0, 1, 2, 3].map((i) => {
        const r = 0.305 - i * 0.049;
        return (
          <group key={i} position-y={0.035 + i * 0.178} scale={[r, 0.36, r]} rotation-y={0.32 * i}>
            <mesh geometry={branches}>
              <meshStandardMaterial vertexColors color={color} roughness={0.76} />
            </mesh>
            {frost !== 2 && (
              <mesh geometry={icing} scale={frost === 1 ? 1 : 0.73} position-y={frost === 1 ? 0 : 0.27}>
                <meshStandardMaterial vertexColors color="#e5f6ff" roughness={0.82} />
              </mesh>
            )}
          </group>
        );
      })}
      {lit && (
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[bulbs.coords, 3]} />
            <bufferAttribute attach="attributes-color" args={[bulbs.rgb, 3]} />
          </bufferGeometry>
          <pointsMaterial
            map={glow}
            transparent
            depthWrite={false}
            size={10}
            sizeAttenuation={false}
            vertexColors
            toneMapped={false}
          />
        </points>
      )}
      {top && (
        <mesh geometry={goldStar} scale={0.087} position-y={0.952} rotation-y={-0.16}>
          <meshStandardMaterial
            color="#ffbe32"
            emissive="#ff8a00"
            emissiveIntensity={0.54}
            metalness={0.23}
            roughness={0.32}
          />
        </mesh>
      )}
    </group>
  );
}
