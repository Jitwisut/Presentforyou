// Procedural flowers. No model files to download: every flower is built in code, merged into one or two
// geometries per kind, then cached and shared by every stem of that kind.
import * as THREE from "three";
import type { FlowerKind } from "@/lib/bouquet";
import type { Finish } from "../three/look";
import {
  GOLDEN, Y, atDetail, ball, bead, capPoints, disc, lerp, merge, petal, place, ring, seeded, sepals, shade, smooth, stalk, v3, wrapPetal,
  type Paint, type PetalOpts, type WrapPetalOpts, copy, pose } from "../three/shapes";
import { buildPick, isPick } from "./picks";

export type PartRole = "petal" | "center" | "green" | "white" | "dark";
export interface FlowerPart {
  geo: THREE.BufferGeometry;
  role: PartRole;
  color?: string;
  finish?: Finish;
  /** triangles after `drawn` are a light copy used only to cast the shadow */
  drawn?: number;
  shadow?: number;
}

const GREEN = "#6FA877";

/** Yellow-green at the throat of the petal, the picked colour from there on. */
const throat = (strength: number, reach = 0.45): Paint => (_u, v) => {
  const k = strength * (1 - smooth(v, 0.05, reach));
  return [1 - k * 0.12, 1 - k * 0.02, 1 - k * 0.42];
};
/** Centre and edge in different tones of the same colour. */
const blush = (base: number, tip: number): Paint => (u, v) => {
  const k = lerp(base, tip, smooth(v, 0.1, 0.95)) + 0.03 * u * u;
  return [Math.min(1.04, k + 0.1), k, k + 0.02];
};

/** Rings of wrapped petals, inside out. `open` [count, half angle, profile, lip ruffle?] */
type Layer = { n: number; o: WrapPetalOpts; turn?: number };
function wrapped(layers: Layer[], rnd: () => number) {
  return layers.flatMap(({ n, o, turn = 0 }, li) => Array.from({ length: n }, (_, i) => {
    const size = 0.95 + rnd() * 0.1;
    return wrapPetal(
      { ...o, seed: i * 1.7 + li * 3, prof: o.prof.map(([r, y], k) => [r * (k ? size : 1), y * (0.97 + (size - 0.95) * 0.6)]) },
      turn + li * 0.83 + (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.16,
    );
  }));
}

function build(kind: FlowerKind): FlowerPart[] {
  const rnd = seeded(kind.length * 977 + kind.charCodeAt(0));
  if (isPick(kind)) return buildPick(kind);
  switch (kind) {
    case "rose": {
      const p = wrapped([
        { n: 3, o: { span: 1.35, spiral: 0.012, round: 0.1, prof: [[0.008, 0.05], [0.026, 0.1], [0.024, 0.16], [0.016, 0.2]], segU: 8, segV: 7, shadeBase: 0.5, shadeTip: 0.86 } },
        { n: 3, o: { span: 1.25, spiral: 0.016, round: 0.16, prof: [[0.012, 0.03], [0.052, 0.08], [0.054, 0.15], [0.048, 0.2], [0.056, 0.207]], segU: 9, segV: 8, shadeBase: 0.5, shadeTip: 0.94 } },
        { n: 4, o: { span: 1.08, spiral: 0.02, round: 0.22, prof: [[0.014, 0.015], [0.08, 0.06], [0.09, 0.13], [0.085, 0.185], [0.103, 0.195]], shadeBase: 0.54 } },
        { n: 5, o: { span: 0.95, spiral: 0.022, round: 0.3, prof: [[0.016, 0.005], [0.1, 0.035], [0.13, 0.1], [0.137, 0.155], [0.168, 0.165]], shadeBase: 0.58 } },
        { n: 5, o: { span: 0.84, spiral: 0.022, round: 0.34, prof: [[0.018, 0], [0.12, 0.012], [0.175, 0.07], [0.195, 0.122], [0.232, 0.118]], shadeBase: 0.62 } },
        { n: 5, o: { span: 0.74, spiral: 0.018, round: 0.4, prof: [[0.018, -0.008], [0.13, -0.014], [0.212, 0.03], [0.244, 0.07], [0.272, 0.052]], shadeBase: 0.68 } },
      ], rnd);
      return [{ geo: merge(p), role: "petal" }, { geo: merge([...sepals(5, 0.15), ball(0.045, 0, -0.005, 0, 10)]), role: "green", color: GREEN, finish: "leaf" }];
    }
    case "ranunculus": {
      // many thin petals packed like an onion, opening only at the rim
      const layers: Layer[] = Array.from({ length: 8 }, (_, i) => {
        const t = i / 7, r = lerp(0.03, 0.2, t), top = lerp(0.165, 0.115, t * t);
        return { n: i < 2 ? 3 : 5 + (i > 4 ? 1 : 0), o: { span: lerp(1.2, 0.66, t), spiral: 0.016, round: 0.5, segU: 8, segV: 7, shadeBase: 0.56, shadeTip: lerp(0.94, 1.06, t), paint: i < 3 ? throat(0.5, 1.4) : undefined,
          prof: [[0.012, 0.02 - t * 0.02], [r * 0.82, lerp(0.05, 0.005, t)], [r, lerp(0.11, 0.065, t)], [r * lerp(0.62, 1.05, t), top]] } };
      });
      return [{ geo: merge([...wrapped(layers, rnd), ball(0.028, 0, 0.13, 0, 8)]), role: "petal" }, { geo: merge(sepals(5, 0.13)), role: "green", color: GREEN, finish: "leaf" }];
    }
    case "peony": {
      const layers: Layer[] = [
        { n: 4, o: { span: 1.0, ruffle: 0.014, prof: [[0.01, 0.05], [0.036, 0.12], [0.05, 0.19]], segU: 9, segV: 6, shadeBase: 0.56, shadeTip: 0.92 } },
        { n: 6, o: { span: 0.72, ruffle: 0.016, prof: [[0.012, 0.03], [0.075, 0.09], [0.085, 0.16], [0.098, 0.2]], segU: 9, segV: 7, shadeBase: 0.54, shadeTip: 0.95 } },
        { n: 7, o: { span: 0.62, ruffle: 0.015, prof: [[0.014, 0.02], [0.105, 0.06], [0.13, 0.13], [0.142, 0.18]], segV: 7, shadeBase: 0.56 } },
        { n: 7, o: { span: 0.66, ruffle: 0.012, prof: [[0.016, 0.01], [0.135, 0.035], [0.175, 0.1], [0.192, 0.15]], segV: 8, shadeBase: 0.6 } },
        { n: 7, o: { span: 0.68, ruffle: 0.012, round: 0.36, prof: [[0.018, 0], [0.15, 0.008], [0.216, 0.066], [0.243, 0.115]], segV: 8, shadeBase: 0.64 } },
        { n: 6, o: { span: 0.72, ruffle: 0.01, round: 0.42, prof: [[0.018, -0.01], [0.16, -0.018], [0.25, 0.026], [0.29, 0.058]], segV: 8, shadeBase: 0.7 } },
      ];
      layers.forEach((l) => { l.o.paint = blush(0.92, 1.02); l.o.ruffleFreq = 2.4; l.o.spiral = 0.02; });
      return [{ geo: merge(wrapped(layers, rnd)), role: "petal" }, { geo: merge(sepals(5, 0.14)), role: "green", color: GREEN, finish: "leaf" }];
    }
    case "tulip": {
      const flame: Paint = (u, v) => {
        const k = 1 - 0.13 * Math.exp(-u * u * 9) * smooth(v, 0.1, 0.4) * (1 - smooth(v, 0.7, 1));
        const t = throat(0.75, 0.3)(u, v);
        return [t[0], t[1] * k, t[2] * k];
      };
      const o = (r: number, h: number): WrapPetalOpts => ({ span: 0.98, spiral: 0.012, round: 0.74, segU: 12, segV: 12, shadeBase: 0.7, paint: flame,
        prof: [[0.012, -0.004], [r * 0.72, 0.03], [r, h * 0.36], [r * 0.93, h * 0.7], [r * 0.6, h]] });
      const p = [0, 1, 2].flatMap((i) => [wrapPetal({ ...o(0.128, 0.385), seed: i }, (i * Math.PI * 2) / 3), wrapPetal({ ...o(0.146, 0.4), seed: i + 5 }, ((i + 0.5) * Math.PI * 2) / 3)]);
      const pistil = merge([stalk([v3(0, 0, 0), v3(0, 0.12, 0)], 0.014, 4, 8, 0.9), ball(0.022, 0, 0.13, 0, 10)]);
      return [{ geo: merge(p), role: "petal" }, { geo: pistil, role: "center", color: "#E9DC9B", finish: "matte" }];
    }
    case "daisy": {
      const mk = (len: number) => (i: number) => petal({ w: 0.031, len, cup: 0.4, curl: 0.3, widest: 0.62, base: 0.45, rib: 0.18, segU: 4, segV: 7, shadeBase: 0.78, seed: i });
      const p = [...ring(20, mk(0.27), 1.36, 0.06, 0.01), ...ring(15, mk(0.24), 1.2, 0.052, 0.02, Math.PI / 16)];
      const eye: THREE.BufferGeometry[] = [disc(0.084, 0.05, 0, 0.72)];
      for (let i = 0; i < 90; i++) {
        const t = Math.sqrt(i / 90), a = i * GOLDEN;
        eye.push(shade(bead(0.0075, Math.cos(a) * t * 0.08, 0.05 * Math.sqrt(1 - (t * 0.95) ** 2), Math.sin(a) * t * 0.08), lerp(0.78, 1.05, t)));
      }
      return [{ geo: merge(p), role: "petal" }, { geo: merge(eye), role: "center", color: "#FFC93C", finish: "matte" }];
    }
    case "sunflower": {
      const gold: Paint = (_u, v) => { const k = 1 - smooth(v, 0, 0.5); return [1, 1 - 0.22 * k, 1 - 0.3 * k]; };
      const mk = (len: number) => (i: number) => petal({ w: 0.052, len, cup: 0.5, curl: 0.35, widest: 0.42, base: 0.35, rib: 0.16, tip: "point", segU: 4, segV: 8, shadeBase: 0.76, seed: i, paint: gold });
      const p = [...ring(21, mk(0.27), 1.32, 0.15), ...ring(21, mk(0.24), 1.12, 0.14, 0.012, Math.PI / 21)];
      const seeds: THREE.BufferGeometry[] = [disc(0.17, 0.05, 0.0, 0.6)];
      for (let i = 0; i < 190; i++) {
        const rr = Math.sqrt(i / 190) * 0.163, a = i * GOLDEN;
        const y = 0.052 * Math.sqrt(Math.max(0, 1 - (rr / 0.17) ** 2));
        const s = lerp(0.6, 1.35, smooth(rr, 0.07, 0.16));
        seeds.push(shade(bead(0.0092, Math.cos(a) * rr, y, Math.sin(a) * rr), [s * 1.08, s, s * 0.8]));
      }
      return [{ geo: merge(p), role: "petal" }, { geo: merge(seeds), role: "dark", color: "#7A4E2A", finish: "matte" }];
    }
    case "carnation": {
      const p: THREE.BufferGeometry[] = [], n = 34;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const g = petal({
          w: lerp(0.06, 0.1, t), len: lerp(0.1, 0.165, t), cup: 0.5, bend: lerp(-0.2, 0, t), curl: lerp(0.15, 0.7, t),
          widest: 0.72, base: 0.3, tip: "frill", ruffle: 0.24, ruffleFreq: 7, segU: 12, segV: 5,
          shadeBase: lerp(0.62, 0.74, t), seed: i * 2.3, paint: blush(0.9, 1.03),
        });
        p.push(place(g, lerp(0.3, 1.38, t), i * GOLDEN, lerp(0.012, 0.06, t), lerp(0.07, 0.0, t)));
      }
      return [{ geo: merge(p), role: "petal" }, { geo: merge(sepals(5, 0.12)), role: "green", color: "#7DB58A", finish: "leaf" }];
    }
    case "lisianthus": {
      const p = wrapped([
        { n: 4, o: { span: 1.0, spiral: 0.024, ruffle: 0.004, prof: [[0.01, 0.01], [0.045, 0.07], [0.055, 0.14], [0.075, 0.19]], segV: 8, shadeBase: 0.55, shadeTip: 0.95 } },
        { n: 5, o: { span: 0.92, spiral: 0.028, ruffle: 0.007, prof: [[0.012, 0], [0.075, 0.05], [0.105, 0.13], [0.15, 0.19]], segV: 9, shadeBase: 0.6 } },
        { n: 5, o: { span: 0.86, spiral: 0.03, ruffle: 0.01, round: 0.36, prof: [[0.014, -0.005], [0.09, 0.03], [0.155, 0.11], [0.215, 0.16], [0.25, 0.158]], segV: 9, shadeBase: 0.66 } },
      ].map((l) => ({ ...l, o: { ...l.o, paint: throat(0.8, 0.4) } })) as Layer[], rnd);
      const stamens: THREE.BufferGeometry[] = [stalk([v3(0, 0, 0), v3(0, 0.1, 0)], 0.008, 4, 6, 0.8), ball(0.018, 0, 0.11, 0, 8)];
      for (let i = 0; i < 5; i++) stamens.push(ball(0.012, Math.cos(i * 1.257) * 0.028, 0.085, Math.sin(i * 1.257) * 0.028, 6));
      return [{ geo: merge(p), role: "petal" }, { geo: merge(stamens), role: "center", color: "#C7E59A", finish: "matte" }];
    }
    case "cosmos": {
      const deep: Paint = (u, v) => { const k = (1 - smooth(v, 0.05, 0.4)) * 0.22 + 0.04 * Math.cos(u * 16); return [1 - k * 0.5, 1 - k * 1.3, 1 - k]; };
      const p = ring(8, (i) => petal({ w: 0.088, len: 0.27, cup: 0.2, curl: 0.18, widest: 0.74, base: 0.2, tip: "notch", ruffle: 0.05, ruffleFreq: 3, segU: 12, segV: 8, shadeBase: 0.78, seed: i, paint: deep }), 1.42, 0.045, 0.012);
      return [{ geo: merge(p), role: "petal" }, { geo: merge(eyeOf(0.05, 0.035, 46)), role: "center", color: "#FFC93C", finish: "matte" }];
    }
    case "anemone": {
      const pale: Paint = (_u, v) => { const k = smooth(v, 0.18, 0.3) * (1 - smooth(v, 0.32, 0.46)); return [1 + k * 0.3, 1 + k * 0.3, 1 + k * 0.3]; };
      const mk = (len: number) => (i: number) => petal({ w: 0.112, len, cup: 0.42, bend: -0.25, curl: 0.35, widest: 0.62, base: 0.3, ruffle: 0.03, ruffleFreq: 2, segU: 10, segV: 9, shadeBase: 0.74, seed: i, paint: pale });
      const p = [...ring(5, mk(0.26), 1.3, 0.035), ...ring(5, mk(0.23), 1.08, 0.03, 0.01, Math.PI / 5)];
      const eye: THREE.BufferGeometry[] = [ball(0.036, 0, 0.045, 0, 12)];
      for (let i = 0; i < 34; i++) {
        const a = i * GOLDEN, r = 0.052 + (i % 3) * 0.011;
        eye.push(bead(0.0085, Math.cos(a) * r, 0.052 + (i % 2) * 0.008, Math.sin(a) * r), stalk([v3(0, 0.02, 0), v3(Math.cos(a) * r, 0.05, Math.sin(a) * r)], 0.002, 1, 3, 1));
      }
      return [{ geo: merge(p), role: "petal" }, { geo: merge(eye), role: "dark", color: "#33304F", finish: "matte" }];
    }
    case "lily": {
      const spots: Paint = (u, v) => {
        const rib = 0.2 * Math.exp(-u * u * 26) * (1 - smooth(v, 0.55, 0.95));
        return [1 - rib * 0.35, 1 - rib * 0.6, 1 - rib * 1.1];
      };
      const mk = (w: number) => (i: number) => petal({ w, len: 0.42, cup: 0.42, curl: 1.55, widest: 0.38, base: 0.25, rib: 0.2, tip: "point", ruffle: 0.07, ruffleFreq: 3, segU: 8, segV: 14, shadeBase: 0.8, seed: i, paint: spots });
      const p = [...ring(3, mk(0.08), 0.66, 0.02), ...ring(3, mk(0.092), 0.58, 0.02, 0.01, Math.PI / 3)];
      const filaments: THREE.BufferGeometry[] = [], anthers: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.2, end = v3(Math.cos(a) * 0.1, 0.27, Math.sin(a) * 0.1);
        filaments.push(stalk([v3(0, 0.02, 0), v3(Math.cos(a) * 0.04, 0.16, Math.sin(a) * 0.04), end], 0.0045, 7, 4, 0.8));
        anthers.push(new THREE.CapsuleGeometry(0.009, 0.03, 3, 7).rotateZ(Math.PI / 2).rotateY(-a + Math.PI / 2).translate(end.x, end.y + 0.008, end.z));
      }
      filaments.push(stalk([v3(0, 0.02, 0), v3(0.01, 0.18, 0), v3(0.02, 0.3, 0.01)], 0.006, 7, 5, 0.9), ball(0.014, 0.02, 0.305, 0.01, 8));
      return [
        { geo: merge(p), role: "petal" },
        { geo: merge(anthers), role: "dark", color: "#B5651D", finish: "matte" },
        { geo: merge(filaments), role: "green", color: "#D9E8B5", finish: "leaf" },
      ];
    }
    case "orchid": {
      // three narrow sepals behind two broad petals and a small lip; the face looks up the stem's axis
      const veins: Paint = (u, v) => { const k = (1 - smooth(v, 0.1, 0.75)) * (0.1 + 0.07 * Math.cos(u * 20)); return [1 - k * 0.3, 1 - k, 1 - k * 0.45]; };
      const p: THREE.BufferGeometry[] = [];
      for (const a of [0, 2.2, -2.2]) p.push(place(petal({ w: 0.075, len: 0.24, cup: 0.25, curl: 0.2, widest: 0.5, base: 0.3, segU: 8, segV: 8, shadeBase: 0.8, paint: veins }), 1.45, a + Math.PI, 0.01, 0));
      for (const s of [-1, 1]) p.push(place(petal({ w: 0.15, len: 0.255, cup: 0.16, curl: 0.25, widest: 0.55, base: 0.12, ruffle: 0.03, segU: 12, segV: 10, shadeBase: 0.84, paint: veins }), 1.36, s * 1.3 + Math.PI, 0.01, 0.018));
      const lip = [
        place(petal({ w: 0.05, len: 0.13, cup: 0.9, curl: 1.1, widest: 0.6, base: 0.5, tip: "notch", segU: 8, segV: 8, shadeBase: 0.7 }), 0.95, 0, 0.012, 0.02),
        ...[-1, 1].map((s) => place(petal({ w: 0.032, len: 0.075, cup: 0.8, widest: 0.6, base: 0.4, segU: 5, segV: 5 }), 0.55, s * 1.15, 0.014, 0.024)),
      ];
      return [{ geo: merge(p), role: "petal" }, { geo: merge(lip), role: "center", color: "#C2387E", finish: "petal" },
        { geo: merge([ball(0.017, 0, 0.055, 0.006, 8), ball(0.012, 0, 0.042, 0.032, 8)]), role: "white", color: "#FFE27A", finish: "matte" }];
    }
    case "lotus": {
      const tipped: Paint = (_u, v) => { const k = smooth(v, 0.3, 1), w = 0.3 * (1 - k); return [1 + w * 0.25, 1 + w * 0.8, 1 + w * 0.6]; };
      const o = (len: number, w: number): PetalOpts => ({ w, len, cup: 0.62, bend: -0.5, curl: 0.25, widest: 0.5, base: 0.3, tip: "point", rib: 0.08, segU: 8, segV: 9, shadeBase: 0.74, paint: tipped });
      const p = [...ring(6, () => petal(o(0.22, 0.062)), 0.42, 0.045, 0.02), ...ring(7, () => petal(o(0.27, 0.078)), 0.74, 0.05, 0.01, 0.4), ...ring(8, () => petal(o(0.29, 0.088)), 1.1, 0.05, 0, 0.15)];
      const pod = [new THREE.CylinderGeometry(0.05, 0.026, 0.07, 18).translate(0, 0.065, 0), ...capPoints(9, 0.001).map((_, i) => shade(bead(0.007, Math.cos(i * GOLDEN) * 0.013 * Math.sqrt(i), 0.101, Math.sin(i * GOLDEN) * 0.013 * Math.sqrt(i)), 0.7))];
      const stamens = Array.from({ length: 30 }, (_, i) => stalk([v3(Math.cos(i * 0.419) * 0.03, 0.02, Math.sin(i * 0.419) * 0.03), v3(Math.cos(i * 0.419) * 0.075, 0.085 + (i % 3) * 0.008, Math.sin(i * 0.419) * 0.075)], 0.0035, 2, 4, 1.3));
      return [{ geo: merge(p), role: "petal" }, { geo: merge(pod), role: "green", color: "#A9C765", finish: "matte" }, { geo: merge(stamens), role: "center", color: "#FFD257", finish: "matte" }];
    }
    case "plumeria": {
      const sun: Paint = (u, v) => { const k = 1 - smooth(v + u * 0.1, 0.12, 0.62); return [1, 1 - k * 0.24, 1 - k * 0.78]; };
      const one = (x: number, y: number, z: number, s: number, lean: number, turn: number) => ring(5, () => petal({ w: 0.075, len: 0.2, cup: 0.32, curl: 0.5, widest: 0.62, base: 0.22, twist: 0.5, segU: 8, segV: 9, shadeBase: 0.86, paint: sun }), 1.05, 0.006, 0, turn, 0.42)
        .map((g) => g.scale(s, s, s).rotateX(lean * Math.cos(turn)).rotateZ(-lean * Math.sin(turn)).translate(x, y, z));
      const heads = [one(0, 0.09, 0, 1, 0, 0.2), one(0.17, 0.02, 0.06, 0.8, 0.7, 1.3), one(-0.12, 0.02, 0.14, 0.82, 0.7, 5.6), one(-0.07, 0.02, -0.17, 0.78, 0.7, 3.5)];
      const leaves = [0.6, 2.7, 4.8].map((a) => place(petal({ w: 0.055, len: 0.3, cup: 0.2, curl: 0.5, widest: 0.5, base: 0.2, tip: "point", rib: 0.2, segU: 6, segV: 8, shadeBase: 0.74 }), 1.35, a, 0.02, -0.03));
      return [{ geo: merge(heads.flat()), role: "petal" }, { geo: merge(leaves), role: "green", color: "#5E9E6C", finish: "leaf" }];
    }
    case "jasmine": {
      const buds: THREE.BufferGeometry[] = [], leaves: THREE.BufferGeometry[] = [], twigs: THREE.BufferGeometry[] = [];
      const spots: [number, number, number, number][] = [[0, 0.2, 0, 1], [0.12, 0.14, 0.05, 0.9], [-0.1, 0.15, 0.09, 0.92], [-0.08, 0.15, -0.11, 0.88], [0.07, 0.13, -0.12, 0.84], [0.02, 0.12, 0.16, 0.86]];
      spots.forEach(([x, y, z, s], k) => {
        const tilt = new THREE.Quaternion().setFromUnitVectors(Y, v3(x * 2.4, 0.5, z * 2.4).normalize());
        const make = (n: number, len: number, t: number, off: number) => ring(n, (i) => petal({ w: 0.024, len, cup: 0.5, curl: 0.3, widest: 0.55, base: 0.4, segU: 4, segV: 5, shadeBase: 0.8, seed: i }), t, 0.008, 0, off);
        [...make(7, 0.085, 1.25, k), ...make(6, 0.066, 0.75, k + 0.4), ...make(4, 0.046, 0.25, k)].forEach((g) => buds.push(g.scale(s, s, s).applyQuaternion(tilt).translate(x, y, z)));
        twigs.push(stalk([v3(0, 0, 0), v3(x * 0.6, y * 0.6, z * 0.6), v3(x, y, z)], 0.005, 4, 4, 0.7));
      });
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 0.5, x = Math.cos(a) * 0.17, z = Math.sin(a) * 0.17;
        buds.push(shade(new THREE.SphereGeometry(0.02, 7, 6).scale(1, 1.8, 1).translate(x, 0.2, z), 0.95));
        twigs.push(stalk([v3(0, 0.04, 0), v3(x, 0.17, z)], 0.004, 3, 4, 0.7));
      }
      for (let i = 0; i < 6; i++) leaves.push(place(petal({ w: 0.05, len: 0.17, cup: 0.25, curl: 0.4, widest: 0.45, base: 0.2, tip: "point", rib: 0.2, segU: 5, segV: 7, shadeBase: 0.72 }), 1.1 + (i % 2) * 0.35, i * 1.05, 0.03, 0.03));
      return [{ geo: merge(buds), role: "petal" }, { geo: merge([...leaves, ...twigs]), role: "green", color: "#4F9462", finish: "leaf" }];
    }
    case "calla": {
      // a single sheet rolled around the spadix, its tip leaning out
      const g = wrapPetal({ span: 3.5, spiral: 0.022, round: 0.5, segU: 34, segV: 14, shadeBase: 0.7, paint: throat(0.8, 0.45),
        prof: [[0.014, -0.02], [0.03, 0.08], [0.062, 0.2], [0.12, 0.31], [0.17, 0.36]] });
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i), y = p.getY(i), k = smooth(y, 0.12, 0.36);
        p.setXYZ(i, p.getX(i), y + k * (z > 0 ? z * 0.95 : z * 0.25), z + k * 0.03);
      }
      g.computeVertexNormals();
      const spadix = stalk([v3(0, 0.02, 0), v3(0, 0.16, 0.01), v3(0, 0.29, 0.025)], 0.019, 8, 9, 0.62);
      return [{ geo: g, role: "petal" }, { geo: merge([spadix, ball(0.012, 0, 0.29, 0.025, 8)]), role: "center", color: "#FFC341", finish: "matte" }];
    }
    case "marigold": {
      const p: THREE.BufferGeometry[] = [], n = 74;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        p.push(place(petal({ w: lerp(0.032, 0.056, t), len: lerp(0.07, 0.125, t), cup: 0.4, bend: lerp(-0.3, 0.1, t), curl: lerp(0.2, 0.9, t), widest: 0.74, base: 0.35, tip: "frill", ruffle: 0.22, ruffleFreq: 4, segU: 6, segV: 4, shadeBase: 0.6, seed: i * 1.9, paint: blush(0.86, 1.04) }),
          lerp(0.12, 1.75, Math.pow(t, 0.9)), i * GOLDEN, lerp(0.02, 0.098, Math.sin(t * Math.PI * 0.55)), lerp(0.13, 0.015, t * t)));
      }
      // a dark heart, so nothing green shows between the petals
      p.push(shade(ball(0.07, 0, 0.055, 0, 10), 0.62));
      return [{ geo: merge(p), role: "petal" }, { geo: merge([...sepals(6, 0.1), new THREE.CylinderGeometry(0.05, 0.02, 0.07, 10).translate(0, -0.03, 0)]), role: "green", color: GREEN, finish: "leaf" }];
    }
    case "mum": {
      const p: THREE.BufferGeometry[] = [], n = 96;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        p.push(place(petal({ w: 0.024, len: lerp(0.09, 0.22, t), cup: 0.9, bend: lerp(-1.3, -0.55, t), curl: lerp(0, 0.4, t), widest: 0.7, base: 0.5, segU: 2, segV: 6, shadeBase: 0.58, seed: i, paint: blush(0.9, 1.03) }),
          lerp(0.2, 1.62, Math.pow(t, 0.8)), i * GOLDEN, lerp(0.01, 0.055, t), lerp(0.05, 0.01, t)));
      }
      return [{ geo: merge(p), role: "petal" }, { geo: merge(sepals(6, 0.12)), role: "green", color: GREEN, finish: "leaf" }];
    }
    case "hydrangea": {
      const parts: THREE.BufferGeometry[] = [shade(ball(0.175, 0, 0.08, 0, 14), 0.5)];
      for (const d of capPoints(60, 1.35)) {
        const q = new THREE.Quaternion().setFromUnitVectors(Y, d), s = 0.88 + rnd() * 0.14, warm = (rnd() - 0.5) * 0.12, turn = rnd() * Math.PI;
        const paint: Paint = (_u, v) => { const e = 1 + 0.06 * v; return [s * e * (1 + warm), s * e, s * e * (1 - warm * 0.6)]; };
        const floret = ring(4, () => petal({ w: 0.037, len: 0.072, cup: 0.25, curl: 0.3, widest: 0.58, base: 0.35, segU: 4, segV: 3, shadeBase: 0.86, paint }), 1.25, 0.006, 0, turn);
        floret.push(shade(bead(0.0085, 0, 0.012, 0), 1.12));
        floret.forEach((g) => parts.push(pose(g, q, d.x * 0.215, d.y * 0.215 + 0.08, d.z * 0.215)));
      }
      return [{ geo: merge(parts), role: "petal" }];
    }
    case "lavender": {
      const buds: THREE.BufferGeometry[] = [], levels = 11;
      for (let l = 0; l < levels; l++) {
        const t = l / (levels - 1), y = 0.06 + Math.pow(t, 0.85) * 0.5, n = l > levels - 3 ? 3 : 6, r = 0.026 * (1 - t * 0.6);
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2 + l * 0.7, s = 0.02 * (1 - t * 0.4) * (0.85 + rnd() * 0.3), tone = 0.76 + rnd() * 0.28;
          buds.push(shade(new THREE.SphereGeometry(1, 7, 5).scale(s, s * 1.55, s).rotateZ(-0.6).rotateY(-a).translate(Math.cos(a) * r, y + (rnd() - 0.5) * 0.012, Math.sin(a) * r), [tone, tone * 0.98, Math.min(1.05, tone * 1.06)]));
        }
      }
      buds.push(shade(ball(0.012, 0, 0.585, 0, 8), 0.95));
      return [{ geo: merge(buds), role: "petal" }, { geo: stalk([v3(0, -0.02, 0), v3(0, 0.5, 0)], 0.007, 4, 6, 0.6), role: "green", color: "#86B88F", finish: "leaf" }];
    }
    case "babysbreath": {
      const dots: THREE.BufferGeometry[] = [], twigs: THREE.BufferGeometry[] = [];
      // a ruffled five-petal floret instead of a plain bead, stamped at every tip
      const floret = merge(Array.from({ length: 5 }, (_, m) => new THREE.SphereGeometry(0.0095, 5, 3).scale(1, 0.62, 1).translate(Math.cos(m * 1.257) * 0.0095, 0, Math.sin(m * 1.257) * 0.0095)));
      for (let b = 0; b < 7; b++) {
        const a = (b / 7) * Math.PI * 2 + rnd() * 0.8, r = 0.11 + rnd() * 0.09;
        const tip = v3(Math.cos(a) * r, 0.18 + rnd() * 0.13, Math.sin(a) * r);
        twigs.push(stalk([v3(0, 0, 0), tip.clone().multiplyScalar(0.5).add(v3(0, 0.04, 0)), tip], 0.0036, 6, 4, 0.6));
        for (let k = 0; k < 7; k++) {
          const c = tip.clone().add(v3((rnd() - 0.5) * 0.14, (rnd() - 0.3) * 0.09, (rnd() - 0.5) * 0.14)), turn = rnd() * 6;
          twigs.push(stalk([tip, c], 0.002, 1, 3, 0.7));
          const s = 0.88 + rnd() * 0.14, q = new THREE.Quaternion().setFromUnitVectors(Y, c.clone().normalize());
          dots.push(pose(shade(copy(floret), s), q.multiply(spin.setFromAxisAngle(Y, -turn)), c.x, c.y, c.z));
        }
      }
      return [{ geo: merge(dots), role: "petal" }, { geo: merge(twigs), role: "green", color: "#8DBF8F", finish: "leaf" }];
    }
    case "cotton": {
      const fluff: THREE.BufferGeometry[] = [], husk: THREE.BufferGeometry[] = [];
      const bolls: [number, number, number, number][] = [[0, 0.22, 0, 1], [0.15, 0.1, 0.05, 0.86], [-0.12, 0.12, 0.11, 0.88], [-0.05, 0.09, -0.15, 0.82]];
      bolls.forEach(([x, y, z, s], k) => {
        for (let i = 0; i < 5; i++) {
          const g = new THREE.SphereGeometry(0.05 * s, 12, 9), p = g.attributes.position;
          for (let j = 0; j < p.count; j++) {
            const n = 1 + 0.07 * Math.sin(p.getX(j) * 170 + k) * Math.sin(p.getY(j) * 150 + i) * Math.sin(p.getZ(j) * 160);
            p.setXYZ(j, p.getX(j) * n, p.getY(j) * n, p.getZ(j) * n);
          }
          g.computeVertexNormals();
          const a = i * 1.257 + k, r = i === 4 ? 0 : 0.036 * s;
          fluff.push(shade(g, (_x, py) => lerp(0.82, 1, smooth(py, -0.05, 0.02))).translate(x + Math.cos(a) * r, y + (i === 4 ? 0.032 : 0) * s, z + Math.sin(a) * r));
        }
        ring(5, () => petal({ w: 0.022, len: 0.085, cup: 0.4, curl: 0.5, widest: 0.35, base: 0.6, tip: "point", segU: 3, segV: 5 }), 1.25, 0.012, 0, k).forEach((g) => husk.push(g.scale(s, s, s).translate(x, y - 0.042 * s, z)));
        husk.push(stalk([v3(0, -0.02, 0), v3(x * 0.7, y * 0.5, z * 0.7), v3(x, y - 0.03, z)], 0.007, 5, 5, 0.7));
      });
      return [{ geo: merge(fluff), role: "petal", finish: "frosting" }, { geo: merge(husk), role: "dark", color: "#8A6242", finish: "cookie" }];
    }
    case "berry": {
      const fruit: THREE.BufferGeometry[] = [], green: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 9; i++) {
        const a = i * GOLDEN, r = i ? 0.06 + 0.05 * Math.sqrt(i / 8) : 0, c = v3(Math.cos(a) * r * 1.25, 0.26 - r * 0.75 + rnd() * 0.03, Math.sin(a) * r * 1.25), s = 0.036 * (0.86 + rnd() * 0.24);
        fruit.push(shade(new THREE.SphereGeometry(s, 12, 9).scale(1, 1.18, 1), (_x, y) => lerp(0.78, 1.04, smooth(y, -s, s))).translate(c.x, c.y, c.z));
        green.push(stalk([v3(0, 0, 0), v3(c.x * 0.7, c.y * 0.5, c.z * 0.7), v3(c.x, c.y - s, c.z)], 0.005, 4, 4, 0.7));
        ring(4, () => petal({ w: 0.012, len: 0.032, cup: 0.3, curl: 0.3, tip: "point", base: 0.5, segU: 2, segV: 3 }), 1.2, 0.004, 0, i).forEach((g) => green.push(g.translate(c.x, c.y - s * 1.05, c.z)));
      }
      for (let i = 0; i < 4; i++) green.push(place(petal({ w: 0.042, len: 0.17, cup: 0.25, curl: 0.4, widest: 0.42, base: 0.2, tip: "point", rib: 0.2, segU: 5, segV: 7, shadeBase: 0.72 }), 1.0, i * 1.57 + 0.5, 0.02, 0.05));
      return [{ geo: merge(fruit), role: "petal", finish: "glaze" }, { geo: merge(green), role: "green", color: "#5F9A66", finish: "leaf" }];
    }
    case "eucalyptus": {
      const pts = [v3(0, 0, 0), v3(0.02, 0.3, 0.01), v3(-0.01, 0.6, 0.02), v3(0.03, 0.82, 0)], curve = new THREE.CatmullRomCurve3(pts);
      const parts: THREE.BufferGeometry[] = [shade(stalk(pts, 0.009, 16, 6, 0.4), [0.86, 0.66, 0.6])];
      for (let i = 0; i < 16; i++) {
        const c = curve.getPointAt(0.05 + (i / 16) * 0.92), s = 0.135 - i * 0.0052, dust = 0.94 + rnd() * 0.12;
        parts.push(place(petal({ w: s * 0.54, len: s, cup: 0.2, curl: 0.2, widest: 0.5, base: 0.1, rib: 0.12, segU: 7, segV: 7, shadeBase: 0.8, paint: (_u, v) => [dust, dust * (1 + 0.04 * v), dust * (1 + 0.05 * v)] }), 1.05 + (i % 2) * 0.2, i * 2.4).translate(c.x, c.y, c.z));
      }
      return [{ geo: merge(parts), role: "petal", finish: "leaf" }];
    }
    case "ruscus": {
      const pts = [v3(0, 0, 0), v3(0.01, 0.28, 0.03), v3(-0.02, 0.55, 0.1), v3(0, 0.78, 0.2)], curve = new THREE.CatmullRomCurve3(pts);
      const parts: THREE.BufferGeometry[] = [shade(stalk(pts, 0.008, 16, 6, 0.4), 0.72)];
      for (let i = 0; i < 17; i++) {
        const c = curve.getPointAt(0.08 + (i / 17) * 0.92), s = 0.2 * (1 - 0.4 * Math.pow(i / 17, 2));
        parts.push(place(petal({ w: s * 0.2, len: s, cup: 0.35, curl: 0.25, widest: 0.42, base: 0.12, rib: 0.24, tip: "point", segU: 6, segV: 7, shadeBase: 0.74, paint: (u) => { const k = 1 + 0.1 * Math.exp(-u * u * 30); return [k, k, k]; } }), 0.85 + (i % 3) * 0.1, (i % 2) * Math.PI + i * 0.35 + 1.57).translate(c.x, c.y, c.z));
      }
      return [{ geo: merge(parts), role: "petal", finish: "leaf" }];
    }
    case "fern": {
      const pts = [v3(0, 0, 0), v3(0, 0.35, 0.04), v3(0, 0.7, 0.16), v3(0, 0.88, 0.3)], curve = new THREE.CatmullRomCurve3(pts);
      const parts: THREE.BufferGeometry[] = [shade(stalk(pts, 0.007, 16, 5, 0.3), 0.72)];
      for (let i = 0; i < 20; i++) {
        const t = 0.08 + (i / 20) * 0.9, c = curve.getPointAt(t), q = new THREE.Quaternion().setFromUnitVectors(Y, curve.getTangentAt(t)), len = 0.2 * (1 - (i / 22) ** 1.4);
        for (const side of [-1, 1])
          parts.push(petal({ w: 0.023, len, cup: 0.35, curl: 0.25, widest: 0.32, base: 0.5, tip: "point", rib: 0.2, segU: 4, segV: 5, shadeBase: 0.8 }).rotateZ(side * 1.1).applyQuaternion(q).translate(c.x, c.y, c.z));
      }
      return [{ geo: merge(parts), role: "petal", finish: "leaf" }];
    }
    case "pampas": {
      const pts = [v3(0, 0, 0), v3(0.005, 0.35, 0.02), v3(0.03, 0.66, 0.08), v3(0.09, 0.88, 0.17)], curve = new THREE.CatmullRomCurve3(pts);
      const parts: THREE.BufferGeometry[] = [shade(stalk(pts, 0.008, 14, 5, 0.4), 0.8)];
      for (let i = 0; i < 150; i++) {
        const t = 0.26 + 0.74 * (i / 150), c = curve.getPointAt(t), body = Math.sin(Math.PI * Math.pow((t - 0.2) / 0.84, 0.8)), len = 0.06 + 0.13 * body * (0.8 + rnd() * 0.4), s = 0.86 + rnd() * 0.18;
        parts.push(place(petal({ w: 0.008, len, cup: 0.3, curl: 0.9, widest: 0.4, base: 0.4, tip: "point", segU: 2, segV: 4, shadeBase: 0.7 * s, shadeTip: s * 1.03 }), 0.35 + rnd() * 0.4, i * GOLDEN).translate(c.x, c.y, c.z));
      }
      return [{ geo: merge(parts), role: "petal", finish: "paper" }];
    }
  }
}

/** A domed centre covered in tiny florets. */
function eyeOf(r: number, h: number, n: number) {
  const eye: THREE.BufferGeometry[] = [disc(r, h, 0, 0.7)];
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt(i / n), a = i * GOLDEN;
    eye.push(shade(bead(r * 0.13, Math.cos(a) * t * r * 1.06, h * Math.sqrt(Math.max(0.05, 1 - t * t)) + r * 0.04, Math.sin(a) * t * r * 1.06), lerp(0.85, 1.06, t)));
  }
  return eye;
}

/** The same flower with about half the triangles, for places where it is drawn small. */
export const smallFlower = (kind: FlowerKind) => atDetail(0.65, () => {
  const parts = build(kind);
  for (const { geo } of parts) if (!geo.attributes.color) shade(geo, 1);
  return parts;
});

const spin = new THREE.Quaternion();
const cache = new Map<FlowerKind, FlowerPart[]>();
export function flowerParts(kind: FlowerKind) {
  let parts = cache.get(kind);
  if (!parts) {
    parts = build(kind);
    // every material reads vertex colours, so a lone shape without them would come out black
    for (const { geo } of parts) if (!geo.attributes.color) shade(geo, 1);
    cache.set(kind, parts);
  }
  return parts;
}

/** Build flowers ahead of time, one per idle moment, so opening the scene has less left to do. */
export function warmUp(kinds: Iterable<FlowerKind>) {
  const list = [...new Set(kinds)];
  const idle = (run: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(run, { timeout: 400 }) : setTimeout(run, 40));
  const next = () => {
    const kind = list.shift();
    if (!kind) return;
    castingParts(kind);
    idle(next);
  };
  idle(next);
}

const vertexCount = (g: THREE.BufferGeometry) => g.index?.count ?? g.attributes.position.count;
const casting = new Map<FlowerKind, FlowerPart[]>();
/**
 * The same parts with a coarse copy of the main one appended after its own triangles. The shadow pass draws only
 * the copy, so a bouquet costs about half as many triangles per frame.
 */
export function castingParts(kind: FlowerKind) {
  let parts = casting.get(kind);
  if (!parts) {
    const [main, ...rest] = flowerParts(kind);
    const light = atDetail(0.4, () => build(kind)[0].geo);
    const geo = merge([main.geo, light]);
    const drawn = vertexCount(main.geo);
    geo.setDrawRange(0, drawn);
    parts = [{ ...main, geo, drawn, shadow: vertexCount(light) }, ...rest];
    casting.set(kind, parts);
  }
  return parts;
}
