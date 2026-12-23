// Soft clay for the small winter scenes. One light shader draws matte, glossy, metal and glowing parts from a number
// stored on each vertex, so a whole set of props is a single draw and there is nothing to download or bake.
import * as THREE from "three";

export const MATTE = 0, SATIN = 0.6, GLOSS = 1, METAL = 2, LIT = 3, NEEDLES = 4, CORK = 5, WOOD = 6;

type V3 = [number, number, number];
interface Part { g: THREE.BufferGeometry; color: string; finish: number; m: THREE.Matrix4; bud?: THREE.Vector3 }
const euler = new THREE.Euler(), quat = new THREE.Quaternion(), tint = new THREE.Color(), normalM = new THREE.Matrix3();

/** Collects painted parts and joins them into one geometry. Shapes are only read, so they can be shared. */
export class Clay {
  private parts: Part[] = [];
  add(g: THREE.BufferGeometry, color: string, at: V3 = [0, 0, 0], o: { turn?: V3; scale?: V3 | number; finish?: number } = {}) {
    const s = typeof o.scale === "number" ? [o.scale, o.scale, o.scale] : o.scale ?? [1, 1, 1];
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), quat.setFromEuler(euler.set(...(o.turn ?? [0, 0, 0]))), new THREE.Vector3(...(s as V3)));
    this.parts.push({ g, color, finish: o.finish ?? MATTE, m });
    return this;
  }
  /** A ball squashed to the given half sizes. */
  puff(color: string, at: V3, size: V3 | number, finish = MATTE, turn?: V3) {
    const r = typeof size === "number" ? size : Math.max(...size);
    return this.add(sphere(r), color, at, { scale: size, finish, turn });
  }
  /** Take over a finished set, moved and turned as a whole. */
  take(other: Clay, at: V3 = [0, 0, 0], scale: number | V3 = 1, turn: V3 = [0, 0, 0]) {
    const s = typeof scale === "number" ? [scale, scale, scale] as V3 : scale;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), quat.setFromEuler(euler.set(...turn)), new THREE.Vector3(...s));
    for (const p of other.parts) this.parts.push({ ...p, m: m.clone().multiply(p.m) });
    return this;
  }
  /** Like `take`, but the whole set can fold away into its own middle: see `bud` of clayMaterial. */
  bloom(other: Clay, at: V3, scale: number | V3 = 1, turn: V3 = [0, 0, 0]) {
    const from = this.parts.length;
    this.take(other, at, scale, turn);
    for (const p of this.parts.slice(from)) p.bud = new THREE.Vector3(...at);
    return this;
  }
  build() {
    let verts = 0, corners = 0;
    for (const { g } of this.parts) {
      if (!g.attributes.normal) g.computeVertexNormals();
      verts += g.attributes.position.count;
      corners += g.index?.count ?? g.attributes.position.count;
    }
    const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), col = new Float32Array(verts * 3), uv = new Float32Array(verts * 2), fin = new Float32Array(verts);
    const idx = verts > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
    let v = 0, c = 0;
    for (const { g, color, finish, m } of this.parts) {
      const n = g.attributes.position.count, own = g.index?.array, e = m.elements, k = normalM.getNormalMatrix(m).elements;
      const p = g.attributes.position.array, q = g.attributes.normal.array, shade = g.attributes.color?.array, map = g.attributes.uv?.array;
      tint.set(color);
      for (let i = 0; i < n; i++) {
        const a = i * 3, o = (v + i) * 3, x = p[a], y = p[a + 1], z = p[a + 2], s = q[a], t = q[a + 1], u = q[a + 2];
        pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
        pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const nx = k[0] * s + k[3] * t + k[6] * u, ny = k[1] * s + k[4] * t + k[7] * u, nz = k[2] * s + k[5] * t + k[8] * u, l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        nor[o] = nx * l; nor[o + 1] = ny * l; nor[o + 2] = nz * l;
        col[o] = tint.r * (shade ? shade[a] : 1);
        col[o + 1] = tint.g * (shade ? shade[a + 1] : 1);
        col[o + 2] = tint.b * (shade ? shade[a + 2] : 1);
      }
      fin.fill(finish, v, v + n);
      if (map) uv.set(map, v * 2);
      if (own) for (let i = 0; i < own.length; i++) idx[c++] = own[i] + v;
      else for (let i = 0; i < n; i++) idx[c++] = i + v;
      v += n;
    }
    const made = geometry(pos, nor, col, uv, idx, fin);
    if (this.parts.some((p) => p.bud)) {
      const bud = new Float32Array(pos);
      let at = 0;
      for (const p of this.parts) { const n = p.g.attributes.position.count; if (p.bud) for (let i = 0; i < n; i++) p.bud.toArray(bud, (at + i) * 3); at += n; }
      made.setAttribute("bud", new THREE.BufferAttribute(bud, 3));
    }
    return made;
  }
}

export function geometry(pos: Float32Array, nor: Float32Array, col: Float32Array, uv: Float32Array, idx: Uint16Array | Uint32Array, finish?: Float32Array) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  if (finish) g.setAttribute("finish", new THREE.BufferAttribute(finish, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

/* ------------------------------------------------------------------ shapes, each made once */

const made = new Map<string, THREE.BufferGeometry>();
export function once(key: string, make: () => THREE.BufferGeometry) {
  let g = made.get(key);
  if (!g) made.set(key, (g = make()));
  return g;
}
/** Unit ball, with fewer faces the smaller it will be drawn. Sizes are fractions of the scene. */
const sphere = (r: number) => {
  const n = r > 0.14 ? 30 : r > 0.05 ? 20 : r > 0.02 ? 12 : 8;
  return once(`ball${n}`, () => new THREE.SphereGeometry(1, n, Math.round(n * 0.7)));
};
export const ball = (n = 20) => once(`ball${n}`, () => new THREE.SphereGeometry(1, n, Math.round(n * 0.7)));
export const tube = (top: number, bottom: number, around = 24) => once(`tube${top}/${bottom}/${around}`, () => new THREE.CylinderGeometry(top, bottom, 1, around));
export const hoop = (thick: number, around = 28, arc = Math.PI * 2) => once(`hoop${thick}/${around}/${arc}`, () => new THREE.TorusGeometry(1, thick, 8, around, arc));

/** A box with rounded edges, one unit on each side before scaling. */
export function block(w: number, h: number, d: number, r = 0.12) {
  return once(`block${w}/${h}/${d}/${r}`, () => {
    const e = Math.min(w, h, d) * r, x = w / 2 - e, y = h / 2 - e, s = new THREE.Shape();
    s.moveTo(-x, -y).lineTo(x, -y).lineTo(x, y).lineTo(-x, y).closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d - e * 2, bevelThickness: e, bevelSize: e, bevelSegments: 2, curveSegments: 1 });
    return g.translate(0, 0, -(d - e * 2) / 2);
  });
}

/** Turned on a lathe from [radius, height] points. */
export const spin = (key: string, points: [number, number][], around = 32) => once(`spin${key}`, () => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), around));

/** An outline puffed up like a cushion; the outline must be visible from its middle. */
export function cushion(key: string, points: [number, number][], thick: number) {
  return once(`cushion${key}/${thick}`, () => {
    // outlines come both ways round; the faces must always look outwards
    const area = points.reduce((sum, [x, y], i) => { const [a, b] = points[(i + 1) % points.length]; return sum + x * b - a * y; }, 0);
    if (area < 0) points = [...points].reverse();
    const n = points.length, rings = 5, pos: number[] = [], idx: number[] = [];
    for (const side of [1, -1]) {
      const from = pos.length / 3;
      for (let j = 0; j <= rings; j++) {
        const a = (j / rings) * (Math.PI / 2);
        for (const [x, y] of points) pos.push(x * Math.sin(a), y * Math.sin(a), side * Math.cos(a) * thick);
      }
      for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) {
        const a = from + j * n + i, b = from + j * n + ((i + 1) % n), c = a + n, d = b + n;
        if (side > 0) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
}
/** A round wire through points. */
export const wire = (key: string, points: V3[], r: number, seg = 24, closed = false) =>
  once(`wire${key}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed), seg, r, 7, closed));

/* ------------------------------------------------------------------ material */

const vertexShader = `
attribute float finish;
#ifdef BUD
attribute vec3 bud; uniform float open;
#endif
varying vec3 vN; varying vec3 vC; varying vec2 vUv; varying float vF; varying vec3 vP;
void main() {
  vP = position;
  vC = vec3(1.0);
  #ifdef USE_COLOR
    vC = color;
  #endif
  #ifdef BUD
    vec4 p = vec4(mix(bud, position, open), 1.0);
  #else
    vec4 p = vec4(position, 1.0);
  #endif
  vec3 n = normal;
  #ifdef USE_INSTANCING
    mat3 m = mat3(instanceMatrix);
    n = m * (n / vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])));
    p = instanceMatrix * p;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vC *= instanceColor;
  #endif
  vN = normalize(normalMatrix * n);
  vUv = uv;
  vF = finish;
  gl_Position = projectionMatrix * modelViewMatrix * p;
}`;
// The lamps of the old scenes (a warm key, a cool rim and a sky) worked out by hand, plus a window for shiny things to reflect.
const fragmentShader = `
uniform vec3 tint; uniform vec3 sky; uniform vec3 ground; uniform vec3 rim; uniform float lamps;
varying vec3 vN; varying vec3 vC; varying vec2 vUv; varying float vF; varying vec3 vP;
float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float grain(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
void main() {
  vec3 n = normalize(vN);
  vec3 base = vC * tint;
  if (vF > 5.5) {
    // long grain running along x, with darker year lines
    float line = grain(vec3(vP.x * 2.2, vP.y * 26.0, vP.z * 26.0));
    base *= 0.86 + 0.2 * line + 0.07 * grain(vP * vec3(9.0, 90.0, 90.0));
  } else if (vF > 4.5) {
    float crumb = grain(vP * 46.0), pit = smoothstep(0.66, 0.8, grain(vP * 92.0 + 7.0));
    base *= (0.9 + 0.24 * crumb) * (1.0 - 0.3 * pit);
  } else if (vF > 3.5) {
    float phase = (vUv.y * 9.0 - abs(vUv.x * 2.0 - 1.0) * 4.6) * 6.2832;
    float detail = 1.0 - smoothstep(0.9, 2.6, fwidth(phase));
    float needle = sin(phase) * detail;
    base *= 1.0 + needle * 0.13;
    n = normalize(n + vec3(0.0, needle * 0.1, 0.0));
  }
  float up = n.y * 0.5 + 0.5;
  float key = max(0.0, dot(n, vec3(-0.424, 0.707, 0.566)) * 0.88 + 0.12);
  float back = max(0.0, dot(n, vec3(0.743, 0.557, -0.371)));
  float edge = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);
  vec3 light = mix(ground, sky, up) * 0.4 + vec3(1.0, 0.955, 0.87) * key * 0.8 + rim * back * 0.6;
  vec3 c = base * light + rim * base * edge * 0.12;
  if (vF > 0.5 && vF < 3.5) {
    vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
    float window = smoothstep(0.9, 0.955, dot(r, vec3(-0.51, 0.66, 0.55)));
    float glow = pow(max(0.0, dot(r, vec3(-0.424, 0.707, 0.566))), 5.0);
    if (vF < 1.5) c += vec3(window * (vF - 0.5) * 1.24 + glow * 0.1) + rim * edge * 0.2;
    else if (vF < 2.5) c = base * (0.34 + 0.62 * smoothstep(-0.5, 0.75, r.y) + glow * 0.75 + rim * back * 0.5) + vec3(1.0, 0.95, 0.82) * window * 0.55;
    else c = mix(base, vC, lamps) * (0.92 + 0.16 * up);
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/** Bright, warm shade for things standing in front of a pastel page. */
export const DAY = { sky: "#fff6ea", ground: "#cdb9d2", rim: "#fff1f6" };
/** `tint` colours the whole mesh; `sky` and `rim` let the time of day fall on everything. `night` turns the light down but leaves lamps and flames bright. `bud` adds the uniform `open`: 0 folds everything added with `bloom` into its middle. */
export function clayMaterial(o: { tint?: string; sky?: string; ground?: string; rim?: string; side?: THREE.Side; night?: boolean; bud?: boolean } = {}) {
  if (o.night) o = { tint: "#d3c9c9", sky: "#efe8ff", ground: "#938bb0", rim: "#c9c2ff", ...o };
  return new THREE.ShaderMaterial({
    vertexShader, fragmentShader, vertexColors: true, defines: o.bud ? { BUD: "" } : {}, side: o.side ?? THREE.FrontSide,
    uniforms: {
      tint: { value: new THREE.Color(o.tint ?? "#ffffff") },
      sky: { value: new THREE.Color(o.sky ?? "#fff1dc") },
      ground: { value: new THREE.Color(o.ground ?? "#8199c6") },
      rim: { value: new THREE.Color(o.rim ?? "#9aeaff") },
      lamps: { value: o.night ? 1 : 0 },
      open: { value: 1 },
    },
  });
}
