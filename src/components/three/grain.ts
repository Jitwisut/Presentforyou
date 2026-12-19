import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from "three";

/** Tileable fine grain with occasional darker pores. */
export function grain(pores: number) {
  const data = new Uint8Array(128 * 128 * 4);
  let seed = 42;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < data.length; i += 4) {
    const tone = (random() < pores ? 60 : 190) + random() * 65;
    data.set([tone, tone, tone, 255], i);
  }
  const texture = new DataTexture(data, 128, 128);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.repeat.set(4, 1);
  texture.needsUpdate = true;
  return texture;
}
