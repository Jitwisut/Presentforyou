// Procedural low-poly flower geometry. No model files to download: every flower is built from a
// handful of primitives and merged into one or two geometries per kind, then cached and shared.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { FlowerKind } from "@/lib/bouquet";

export type PartRole = "petal" | "center" | "green" | "white" | "dark";
export interface FlowerPart { geo: THREE.BufferGeometry; role: PartRole; color?: string }

const Y = new THREE.Vector3(0, 1, 0);

/** A petal: half-flattened ellipsoid whose base sits at the origin and grows along +Y. */
function petal(w: number, len: number, thick: number, seg = 8): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, seg, Math.max(4, seg - 2));
  g.scale(w, len / 2, thick);
  g.translate(0, len / 2, 0);
  return g;
}

/** Place a petal: tilt outward from vertical by `tilt` (rad), then spin around Y by `az`. */
function place(g: THREE.BufferGeometry, tilt: number, az: number, offset = 0, y = 0) {
  const m = new THREE.Matrix4()
    .makeRotationY(az)
    .multiply(new THREE.Matrix4().makeTranslation(0, y, offset))
    .multiply(new THREE.Matrix4().makeRotationX(tilt));
  g.applyMatrix4(m);
  return g;
}

function ring(count: number, make: () => THREE.BufferGeometry, tilt: number, offset = 0, y = 0, azShift = 0) {
  const out: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) out.push(place(make(), tilt, (i / count) * Math.PI * 2 + azShift, offset, y));
  return out;
}

function ball(r: number, x = 0, y = 0, z = 0, seg = 6): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(r, seg, Math.max(4, seg - 2));
  g.translate(x, y, z);
  return g;
}

function merge(list: THREE.BufferGeometry[]) {
  // mergeGeometries needs matching attributes; all our primitives are non-indexed-compatible spheres/cylinders
  const normalized = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const m = mergeGeometries(normalized, false)!;
  m.computeVertexNormals();
  return m;
}

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function build(kind: FlowerKind): FlowerPart[] {
  const rnd = seeded(kind.length * 977 + kind.charCodeAt(0));
  switch (kind) {
    case "rose": {
      const p = [ball(0.11, 0, 0.12, 0, 8)];
      p.push(...ring(4, () => petal(0.12, 0.22, 0.05), 0.25, 0.03, 0, 0.3));
      p.push(...ring(5, () => petal(0.15, 0.25, 0.05), 0.6, 0.06, -0.02, 0.9));
      p.push(...ring(6, () => petal(0.17, 0.26, 0.05), 1.0, 0.09, -0.04, 0.1));
      return [{ geo: merge(p), role: "petal" }];
    }
    case "peony": {
      const p = [ball(0.13, 0, 0.13, 0, 8)];
      [0.3, 0.7, 1.05, 1.35].forEach((t, i) =>
        p.push(...ring(7 + i, () => petal(0.13 + i * 0.015, 0.24 + i * 0.02, 0.05), t, 0.04 + i * 0.03, -i * 0.02, i * 0.4)));
      return [{ geo: merge(p), role: "petal" }];
    }
    case "tulip": {
      const p = ring(3, () => petal(0.13, 0.44, 0.05), 0.12, 0.04);
      p.push(...ring(3, () => petal(0.13, 0.42, 0.05), 0.22, 0.05, 0, Math.PI / 3));
      return [{ geo: merge(p), role: "petal" }];
    }
    case "daisy": {
      const center = new THREE.CylinderGeometry(0.08, 0.09, 0.06, 12);
      center.translate(0, 0.03, 0);
      return [
        { geo: merge(ring(16, () => petal(0.045, 0.3, 0.015), 1.4, 0.06)), role: "petal" },
        { geo: center, role: "center", color: "#FFC93C" },
      ];
    }
    case "sunflower": {
      const center = new THREE.CylinderGeometry(0.17, 0.18, 0.07, 18);
      center.translate(0, 0.035, 0);
      const p = ring(18, () => petal(0.065, 0.28, 0.02), 1.35, 0.15);
      p.push(...ring(18, () => petal(0.06, 0.25, 0.02), 1.2, 0.14, 0.01, Math.PI / 18));
      return [
        { geo: merge(p), role: "petal" },
        { geo: center, role: "dark", color: "#6B4423" },
      ];
    }
    case "carnation": {
      const p: THREE.BufferGeometry[] = [];
      for (let layer = 0; layer < 4; layer++)
        p.push(...ring(9, () => petal(0.09, 0.16, 0.03, 6), 0.3 + layer * 0.35, 0.03 + layer * 0.025, 0.05 - layer * 0.02, layer));
      return [{ geo: merge(p), role: "petal" }];
    }
    case "lisianthus": {
      const center = ball(0.04, 0, 0.06, 0);
      return [
        { geo: merge(ring(5, () => petal(0.15, 0.28, 0.04), 0.65, 0.03)), role: "petal" },
        { geo: center, role: "center", color: "#C7E59A" },
      ];
    }
    case "cosmos": {
      const center = new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10);
      center.translate(0, 0.03, 0);
      return [
        { geo: merge(ring(8, () => petal(0.09, 0.28, 0.015), 1.45, 0.04)), role: "petal" },
        { geo: center, role: "center", color: "#FFC93C" },
      ];
    }
    case "lily": {
      const st: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 6; i++) {
        const c = new THREE.CylinderGeometry(0.006, 0.006, 0.26, 4);
        c.translate(0, 0.13, 0);
        place(c, 0.35, (i / 6) * Math.PI * 2);
        st.push(c, place(ball(0.018, 0, 0.26, 0, 5), 0.35, (i / 6) * Math.PI * 2));
      }
      const p = ring(3, () => petal(0.08, 0.42, 0.02), 0.95, 0.02);
      p.push(...ring(3, () => petal(0.07, 0.4, 0.02), 0.85, 0.02, 0.01, Math.PI / 3));
      return [
        { geo: merge(p), role: "petal" },
        { geo: merge(st), role: "dark", color: "#B5651D" },
      ];
    }
    case "hydrangea": {
      const florets: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 26; i++) {
        const phi = Math.acos(1 - rnd() * 1.1);
        const th = rnd() * Math.PI * 2;
        const pos = new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)).multiplyScalar(0.24);
        const q = new THREE.Quaternion().setFromUnitVectors(Y, pos.clone().normalize());
        ring(4, () => petal(0.035, 0.07, 0.012, 5), 1.3, 0.01).forEach((g) => {
          g.applyQuaternion(q);
          g.translate(pos.x, pos.y + 0.02, pos.z);
          florets.push(g);
        });
      }
      return [{ geo: merge(florets), role: "petal" }];
    }
    case "lavender": {
      const buds: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 16; i++) {
        const t = i / 16;
        const a = i * 2.4;
        const r = 0.03 * (1 - t * 0.5);
        buds.push(ball(0.032 * (1 - t * 0.4), Math.cos(a) * r, t * 0.55, Math.sin(a) * r, 5));
      }
      return [{ geo: merge(buds), role: "petal" }];
    }
    case "babysbreath": {
      const dots: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 30; i++) {
        const phi = Math.acos(1 - rnd() * 1.4);
        const th = rnd() * Math.PI * 2;
        const rr = 0.12 + rnd() * 0.14;
        dots.push(ball(0.026, Math.sin(phi) * Math.cos(th) * rr, Math.cos(phi) * rr, Math.sin(phi) * Math.sin(th) * rr, 5));
      }
      const twigs: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 5; i++) {
        const c = new THREE.CylinderGeometry(0.005, 0.006, 0.24, 3);
        c.translate(0, 0.12, 0);
        place(c, 0.5, (i / 5) * Math.PI * 2);
        twigs.push(c);
      }
      return [
        { geo: merge(dots), role: "petal" },
        { geo: merge(twigs), role: "green", color: "#8DBF8F" },
      ];
    }
    case "eucalyptus": {
      const leaves: THREE.BufferGeometry[] = [];
      const stalk = new THREE.CylinderGeometry(0.008, 0.012, 0.8, 4);
      stalk.translate(0, 0.4, 0);
      leaves.push(stalk);
      for (let i = 0; i < 9; i++) {
        const y = 0.08 + i * 0.08;
        const s = 0.085 - i * 0.004;
        const leaf = new THREE.SphereGeometry(1, 8, 6);
        leaf.scale(s, s, 0.012);
        leaf.translate(i % 2 ? 0.07 : -0.07, y, 0);
        leaf.rotateY(i * 0.7);
        leaves.push(leaf);
      }
      return [{ geo: merge(leaves), role: "petal" }];
    }
    case "fern": {
      const parts: THREE.BufferGeometry[] = [];
      const stalk = new THREE.CylinderGeometry(0.006, 0.01, 0.85, 4);
      stalk.translate(0, 0.42, 0);
      parts.push(stalk);
      for (let i = 0; i < 12; i++) {
        const y = 0.12 + i * 0.06;
        const len = 0.2 * (1 - i / 14);
        for (const side of [-1, 1]) {
          const leaf = petal(0.025, len, 0.008, 5);
          leaf.rotateZ(side * 1.15);
          leaf.translate(0, y, 0);
          parts.push(leaf);
        }
      }
      return [{ geo: merge(parts), role: "petal" }];
    }
  }
}

const cache = new Map<FlowerKind, FlowerPart[]>();
export function flowerParts(kind: FlowerKind) {
  let parts = cache.get(kind);
  if (!parts) {
    parts = build(kind);
    cache.set(kind, parts);
  }
  return parts;
}

/** Toon shading ramp shared by everything: three soft bands, the "hand-drawn" look. */
let ramp: THREE.DataTexture | null = null;
export function toonRamp() {
  if (!ramp) {
    const data = new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]);
    ramp = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
    ramp.minFilter = THREE.NearestFilter;
    ramp.magFilter = THREE.NearestFilter;
    ramp.needsUpdate = true;
  }
  return ramp;
}

/** Paper texture: plain, dots or stripes drawn on a tiny canvas. */
const paperCache = new Map<string, THREE.CanvasTexture>();
export function paperTexture(color: string, pattern: "plain" | "dots" | "stripes") {
  const key = color + pattern;
  const hit = paperCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  if (pattern === "dots") {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        ctx.beginPath();
        ctx.arc(x * 32 + (y % 2 ? 24 : 8), y * 32 + 16, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
  } else if (pattern === "stripes") {
    ctx.lineWidth = 9;
    for (let x = -128; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 128, 128);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  paperCache.set(key, tex);
  return tex;
}
