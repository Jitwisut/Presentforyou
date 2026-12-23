// The solid parts of the book: rounded boards, the leaves between them and whatever is tied around the cover.
import * as THREE from "three";
import { COVER_BY_ID, tintOf, type CoverId, type TieId } from "@/lib/ask";
import { bowGeometry } from "../bouquet/ribbon";
import { Clay, GLOSS, LIT, MATTE, METAL, SATIN, ball, block, cushion, hoop, once, tube, wire } from "../three/clay";
import { heartPoints } from "../three/shapes";

export const PAGE_W = 1.5, PAGE_D = 1.5, LEAF_T = 0.007, COVER_T = 0.034;
export const COVER_W = PAGE_W + 0.09, COVER_D = PAGE_D + 0.055;

/** A page or a board seen from above: square at the hinge, round at the two outer corners. `y` runs away from the hinge. */
const leafShape = (w: number, d: number, r: number, inset = 0) => {
  const s = new THREE.Shape(), x = w / 2 - inset, y = d - inset, q = r - inset;
  s.moveTo(-x, inset);
  s.lineTo(x, inset);
  s.lineTo(x, y - q);
  s.quadraticCurveTo(x, y, x - q, y);
  s.lineTo(q - x, y);
  s.quadraticCurveTo(-x, y, -x, y - q);
  s.closePath();
  return s;
};

/** Lies on the floor with the hinge at z = 0 and its underside at y = 0. */
const slab = (w: number, d: number, t: number, r: number, soft: number) => once(`leaf${[w, d, t, r]}`, () => {
  const g = new THREE.ExtrudeGeometry(leafShape(w, d, r, soft), { depth: t - soft * 2, bevelEnabled: soft > 0, bevelSize: soft, bevelThickness: soft, bevelSegments: 3, curveSegments: 8 });
  return g.rotateX(Math.PI / 2).translate(0, t - soft, 0);
});

/** One leaf, a little darker along its cut edges so a closed book shows its pages. */
export const leafGeometry = () => once("page", () => {
  const g = slab(PAGE_W, PAGE_D, LEAF_T, 0.05, 0).clone(), n = g.attributes.normal, shade = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) shade.fill(Math.abs(n.getY(i)) > 0.5 ? 1 : 0.86, i * 3, i * 3 + 3);
  g.setAttribute("color", new THREE.BufferAttribute(shade, 3));
  return g.translate(0, -LEAF_T / 2, 0);
});

/** What is printed on a leaf or board: the same outline, flat. `down` = the lower face, read when the leaf stands up. */
export const printGeometry = (w: number, d: number, r: number, down: boolean) => once(`print${[w, d, r, down]}`, () => {
  const g = new THREE.ShapeGeometry(leafShape(w, d, r), 8), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, down ? p.getY(i) / d : 1 - p.getY(i) / d);
  if (down) return g.rotateX(Math.PI / 2);
  // face up: turn the triangles over instead of mirroring the picture
  const idx = g.index!.array;
  for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  return g.rotateX(Math.PI / 2);
});

const shades = new Map<string, string>();
const darker = (hex: string, k: number) => {
  const key = hex + k;
  if (!shades.has(key)) shades.set(key, "#" + new THREE.Color(hex).multiplyScalar(k).getHexString());
  return shades.get(key)!;
};

/** Back board, spine and a ribbon marker. */
export function backBoard(cover: CoverId, stack: number) {
  const c = COVER_BY_ID[cover], h = COVER_T * 2 + stack, mark = c.pale ? tintOf(c) : darker(c.color, 0.72), clay = new Clay();
  clay.add(slab(COVER_W, COVER_D, COVER_T, 0.07, 0.008), c.color, [0, 0, -0.03], { finish: SATIN });
  clay.add(block(COVER_W, h, COVER_T, 0.01), c.color, [0, h / 2, -stack - COVER_T / 2 + 0.002], { finish: SATIN });
  // the strips seen between the pages are in no shade
  clay.add(block(COVER_W - 0.012, h - 0.012, COVER_T, 0.004), c.color, [0, h / 2, -stack - COVER_T / 2 + 0.004], { finish: LIT });
  clay.add(block(0.05, 0.004, 0.16, 0.001), mark, [0.46, COVER_T + 0.004, COVER_D - 0.02], { finish: SATIN });
  for (const s of [-1, 1]) clay.add(block(0.018, 0.004, 0.05, 0.001), mark, [0.46 + s * 0.016, COVER_T + 0.004, COVER_D + 0.075], { finish: SATIN });
  return clay.build();
}

/** Front board, hinged at z = 0, with the tie across it. */
export function frontBoard(cover: CoverId, tie?: TieId) {
  const c = COVER_BY_ID[cover], clay = new Clay(), y = COVER_T, z = 1.215, w = COVER_W;
  clay.add(slab(COVER_W, COVER_D, COVER_T, 0.07, 0.008), c.color, [0, 0, -0.01], { finish: SATIN });
  clay.add(slab(COVER_W - 0.012, COVER_D - 0.012, 0.004, 0.066, 0), c.color, [0, -0.0008, -0.004], { finish: LIT });
  if (tie) addTie(clay, tie, {
    w, y, z, board: COVER_T, holes: darker(c.color, 0.9),
    ribbon: c.id === "strawberry" || c.id === "cherry" || c.id === "coral" ? "#FFF3EE" : "#F27C97",
    wax: c.id === "wine" || c.id === "berry" || c.id === "cherry" ? "#E9B65A" : "#B8344A",
  });
  return clay.build();
}

/** Ribbon, wax, lace… around a flat board `w` wide and `board` thick whose top is at `y`; `z` = how far down it is tied. Cards use it too. */
export function addTie(clay: Clay, tie: TieId, { w, y, z, board, ribbon, wax, holes }: { w: number; y: number; z: number; board: number; ribbon: string; wax: string; holes: string }) {
  const band = (color: string, wide: number, thick: number, finish: number) => {
    clay.add(block(w + 0.016, thick, wide, 0.002), color, [0, y + thick / 2, z], { finish });
    for (const s of [-1, 1]) clay.add(block(0.008, board + thick, wide, 0.002), color, [s * (w / 2 + 0.004), y + (thick - board) / 2, z], { finish });
  };
  if (tie === "bow") {
    band(ribbon, 0.075, 0.008, SATIN);
    clay.add(bowGeometry("bow"), ribbon, [0.46, y + 0.03, z], { turn: [-Math.PI / 2, 0, 0.1], scale: 0.62, finish: SATIN });
  } else if (tie === "seal") {
    for (const o of [-0.016, 0.016]) clay.add(wire(`twine${o}${w}`, [[-w / 2 - 0.006, y - board, z + o], [-w / 2 - 0.006, y + 0.006, z + o], [-0.3, y + 0.008, z + o * 1.6], [0, y + 0.01, z], [0.3, y + 0.008, z - o * 1.6], [w / 2 + 0.006, y + 0.006, z - o], [w / 2 + 0.006, y - board, z - o]], 0.008, 40), "#C9A574", [0, 0, 0]);
    clay.add(cushion("wax", Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2, r = 0.115 + Math.sin(a * 5) * 0.006 + Math.sin(a * 3 + 1) * 0.005; return [Math.cos(a) * r, Math.sin(a) * r]; }), 0.026), wax, [0, y + 0.012, z], { turn: [-Math.PI / 2, 0, 0], finish: GLOSS });
    clay.add(hoop(0.09, 40), darker(wax, 0.82), [0, y + 0.034, z], { turn: [Math.PI / 2, 0, 0], scale: 0.078, finish: GLOSS });
    clay.add(cushion("waxheart", heartPoints(0.044, 26), 0.014), darker(wax, 1.12), [0, y + 0.034, z], { turn: [-Math.PI / 2, 0, 0], finish: GLOSS });
  } else if (tie === "lace") {
    const n = 26, step = w / n;
    band("#FFFFFF", 0.07, 0.006, MATTE);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) clay.add(tube(1, 1, 14), "#FFFFFF", [-w / 2 + (i + 0.5) * step, y + 0.003, z + s * 0.038], { scale: [step * 0.52, 0.006, step * 0.52] });
    for (let i = 0; i < n; i++) clay.add(tube(1, 1, 10), holes, [-w / 2 + (i + 0.5) * step, y + 0.0062, z], { scale: [0.012, 0.002, 0.02] });
  } else if (tie === "belt") {
    band("#A06A42", 0.1, 0.012, SATIN);
    for (const s of [-1, 1]) for (let i = 0; i < 30; i++) clay.add(block(0.026, 0.002, 0.005, 0.0005), "#F3D3A2", [-w / 2 + (i + 0.5) * (w / 30), y + 0.0125, z + s * 0.038]);
    for (const [a, b, l, d] of [[0.5, z - 0.075, 0.13, 0.02], [0.5, z + 0.075, 0.13, 0.02], [0.435, z, 0.02, 0.17], [0.565, z, 0.02, 0.17]]) clay.add(block(l, 0.018, d, 0.004), "#F0C15A", [a, y + 0.018, b], { finish: METAL });
    clay.add(block(0.12, 0.01, 0.012, 0.003), "#F0C15A", [0.49, y + 0.024, z], { finish: METAL });
  } else if (tie === "pearls") {
    const n = 37;
    for (let i = 0; i < n; i++) { const t = i / (n - 1) - 0.5, sag = 0.045 * (1 - 4 * t * t); clay.add(ball(12), i % 6 === 3 ? "#FFE1EA" : "#FFFBF4", [t * w, y + 0.018, z - 0.02 + sag], { scale: 0.0205, finish: GLOSS }); }
    clay.add(cushion("locket", heartPoints(0.06, 28), 0.024), "#F0C15A", [0, y + 0.02, z + 0.075], { turn: [-Math.PI / 2, 0, 0], finish: METAL });
  }
}
