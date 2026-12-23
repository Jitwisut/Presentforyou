// The two leaves of the card as thin paper: cut to any outline, printed on both sides, and able to curl while they turn.
import * as THREE from "three";
import type { CutId } from "@/lib/card";
import { FACE_ASPECT } from "@/lib/card";
import { cardOutline, type Point } from "@/lib/cardCut";

export const W = 1.5, H = W * FACE_ASPECT, THICK = 0.012;
const COLUMNS = 18;

/** Keep the part of a closed outline on one side of x = at. */
function clip(points: Point[], at: number, keep: 1 | -1) {
  const out: Point[] = [], side = (p: Point) => (p[0] - at) * keep;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length], sa = side(a), sb = side(b);
    if (sa >= 0) out.push(a);
    if ((sa > 0 && sb < 0) || (sa < 0 && sb > 0)) out.push([at, a[1] + ((b[1] - a[1]) * sa) / (sa - sb)]);
  });
  return out;
}

export interface Leaf { front: THREE.BufferGeometry; back: THREE.BufferGeometry; edge: THREE.BufferGeometry }
const leaves = new Map<string, Leaf>();

/** Lies in the xy plane with the fold on x = 0 and its middle at y = 0. */
export function leaf(cut: CutId | undefined): Leaf {
  const known = leaves.get(cut ?? "");
  if (known) return known;
  const outline = cardOutline(cut, false), flat: number[] = [], tris: number[] = [];
  for (let c = 0; c < COLUMNS; c++) {
    const piece = clip(clip(outline, c / COLUMNS, 1), (c + 1) / COLUMNS, -1).filter((p, i, l) => { const q = l[(i + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-7; });
    if (piece.length < 3) continue;
    const start = flat.length / 2;
    piece.forEach(([x, y]) => flat.push(x, y));
    for (const t of THREE.ShapeUtils.triangulateShape(piece.map(([x, y]) => new THREE.Vector2(x, y)), [])) {
      const [a, b, d] = t, area = (piece[b][0] - piece[a][0]) * (piece[d][1] - piece[a][1]) - (piece[d][0] - piece[a][0]) * (piece[b][1] - piece[a][1]);
      // y points down in the outline, so a clockwise triangle there faces us here
      tris.push(start + a, start + (area < 0 ? b : d), start + (area < 0 ? d : b));
    }
  }
  const print = (z: number) => {
    const g = new THREE.BufferGeometry(), n = flat.length / 2, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const x = flat[i * 2], y = flat[i * 2 + 1];
      pos.set([x * W, H / 2 - y * W, z], i * 3);
      uv.set([z > 0 ? x : 1 - x, 1 - y / FACE_ASPECT], i * 2);
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(z > 0 ? tris : tris.flatMap((_, i) => (i % 3 ? [] : [tris[i], tris[i + 2], tris[i + 1]])));
    return g;
  };
  // the cut edge, in steps short enough to follow a curl
  const rim: Point[] = [];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length], n = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) * COLUMNS));
    for (let k = 0; k < n; k++) rim.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
  const edge = new THREE.BufferGeometry(), pos: number[] = [], idx: number[] = [];
  rim.forEach(([x, y], i) => {
    for (const z of [THICK / 2, -THICK / 2]) pos.push(x * W, H / 2 - y * W, z);
    const a = i * 2, b = ((i + 1) % rim.length) * 2;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  });
  edge.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  edge.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(rim.length * 4), 2));
  edge.setIndex(idx);
  const made = { front: print(THICK / 2), back: print(-THICK / 2), edge };
  leaves.set(cut ?? "", made);
  return made;
}

/** `bend`: how far the paper curls from fold to edge, in radians. `turn`: the angle of the fold, for the light. `cast`: shade under the cover. */
export interface Paper { bend: { value: number }; turn: { value: number }; cast: { value: number } }
export const paper = (): Paper => ({ bend: { value: 0 }, turn: { value: 0 }, cast: { value: 0 } });

/** Print is not lit, so the colours are the sender's own; paper turned away from us only gets a little darker. */
export function paperMaterial(u: Paper, map: THREE.Texture | null, color = "#FFFFFF") {
  const m = new THREE.MeshBasicMaterial({ map, color, toneMapped: false, side: map ? THREE.FrontSide : THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uBend: u.bend, uTurn: u.turn, uCast: u.cast });
    s.vertexShader = "uniform float uBend, uTurn, uCast;\nvarying float vShade;\n" + s.vertexShader.replace("#include <begin_vertex>", `
      float k = uBend / ${W.toFixed(3)}, a = position.x * k;
      vec3 transformed = abs(k) < 1e-4 ? position : vec3(sin(a) / k - position.z * sin(a), position.y, (1.0 - cos(a)) / k + position.z * cos(a));
      vShade = mix(0.7, 1.0, smoothstep(0.0, 0.95, abs(cos(uTurn - a)))) * (1.0 - uCast * (1.0 - 0.7 * position.x / ${W.toFixed(3)}));`);
    s.fragmentShader = "varying float vShade;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= vShade;");
  };
  m.customProgramCacheKey = () => "card-paper";
  return m;
}
