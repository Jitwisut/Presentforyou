import * as T from "three";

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
