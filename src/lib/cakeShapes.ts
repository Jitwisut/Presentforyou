type Point = [number, number];
type Contour = (fraction: number) => Point;

const TAU = Math.PI * 2;

function mix([ax, az]: Point, [bx, bz]: Point, t: number): Point {
  return [ax + (bx - ax) * t, az + (bz - az) * t];
}

/** Trim each corner to a quadratic curve so sharp silhouettes still look frosted. */
function rounded(vertices: Point[], trim: number): Contour {
  const count = vertices.length;
  const corners = vertices.map((point, i) => ({
    point,
    from: mix(point, vertices[(i + count - 1) % count], trim),
    to: mix(point, vertices[(i + 1) % count], trim),
  }));
  return (fraction) => {
    const index = Math.floor(fraction * count);
    const t = fraction * count - index;
    const { point, from, to } = corners[index];
    if (t < 0.5) return mix(mix(from, point, 2 * t), mix(point, to, 2 * t), 2 * t);
    return mix(to, corners[(index + 1) % count].from, 2 * t - 1);
  };
}

/** Mirror a left-hand outline from the front centre to the back centre. */
function mirrored(left: Point[], trim: number): Contour {
  const right: Point[] = left.slice(1, -1).reverse().map(([x, z]) => [-x, z]);
  return rounded([...left, ...right], trim);
}

function polar(angle: number, radius = 1): Point {
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
}

// The new silhouettes all surround the centre and have one edge along any ray.
// Tier stacking, tool positions, ganache and slicing use that same outline.
const contours = {
  round: { th: "กลม", tint: "#F2C58D", point: (f: number) => polar(f * TAU) },
  square: { th: "สี่เหลี่ยม", tint: "#D6C6F4", point: (f: number): Point => {
    const [x, z] = polar(f * TAU);
    return [Math.sign(x) * Math.abs(x) ** 0.25 * 0.9, Math.sign(z) * Math.abs(z) ** 0.25 * 0.9];
  } },
  heart: { th: "หัวใจ", tint: "#F7A8C3", point: (f: number): Point => {
    const t = f * TAU;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return [16 * Math.sin(t) ** 3 / 16.5, -(y + 2.5) / 16.5];
  } },
  star: { th: "ดาวห้าแฉก", tint: "#F2CC69", point: rounded(Array.from({ length: 10 }, (_, i) => polar(Math.PI / 2 + TAU * i / 10, i % 2 ? 0.53 : 1.1)), 0.20) },
  cloud: { th: "เมฆ", tint: "#ABD5F3", point: rounded([
    [0, 0.58], [-0.30, 0.62], [-0.52, 0.56], [-0.86, 0.57], [-1.02, 0.36], [-1.04, 0.10],
    [-0.95, -0.15], [-0.73, -0.25], [-0.78, -0.49], [-0.64, -0.73], [-0.38, -0.78], [-0.23, -0.63],
    [-0.05, -0.92], [0.29, -0.97], [0.52, -0.84], [0.60, -0.60], [0.85, -0.56], [1.04, -0.34],
    [1.05, -0.10], [0.91, 0.08], [0.94, 0.38], [0.74, 0.58], [0.47, 0.63], [0.30, 0.59],
  ], 0.49) },
  flower: { th: "ดอกไม้", tint: "#F5A6C0", point: (f: number) => {
    const a = f * TAU + Math.PI / 2;
    return polar(a, 0.78 + 0.24 * Math.cos(f * TAU * 6));
  } },
  butterfly: { th: "ผีเสื้อ", tint: "#C5ABE8", point: mirrored([
    [0, 0.34], [-0.23, 0.57], [-0.50, 0.77], [-0.79, 0.75], [-0.91, 0.53], [-0.82, 0.34], [-0.59, 0.19],
    [-0.93, -0.12], [-1.04, -0.48], [-0.92, -0.84], [-0.66, -0.89], [-0.36, -0.65], [-0.18, -0.40], [0, -0.36],
  ], 0.46) },
  crown: { th: "มงกุฎ", tint: "#EDBF60", point: rounded([
    [0.69, 0.65], [-0.69, 0.65], [-0.88, 0.28], [-1.03, -0.67], [-0.68, -0.56], [-0.42, -0.37],
    [-0.31, -0.65], [0, -1.04], [0.31, -0.65], [0.42, -0.37], [0.68, -0.56], [1.03, -0.67], [0.88, 0.28],
  ], 0.23) },
  shell: { th: "เปลือกหอย", tint: "#F2AD9E", point: mirrored([
    [0, 0.96], [-0.26, 0.85], [-0.46, 0.92], [-0.65, 0.82], [-0.68, 0.65], [-0.87, 0.68], [-1.00, 0.48],
    [-0.98, 0.25], [-0.87, 0.08], [-0.73, -0.16], [-0.55, -0.39], [-0.30, -0.73], [-0.23, -0.84], [0, -0.87],
  ], 0.44) },
  comet: { th: "ดาวหาง", tint: "#F2A46F", point: rounded([
    [0.52, 0.21], [0.31, 0.61], [-0.15, 0.90], [-0.65, 0.68], [-0.96, 0.25], [-0.92, -0.22],
    [-0.62, -0.60], [-0.24, -0.69], [0.11, -0.58], [0.56, -0.84], [1.02, -0.95], [0.72, -0.26],
  ], 0.37) },
  gem: { th: "อัญมณี", tint: "#93D2C5", point: rounded([
    [0.91, -0.15], [0.63, 0.39], [0, 0.98], [-0.63, 0.39], [-0.91, -0.15], [-0.57, -0.70], [0.57, -0.70],
  ], 0.14) },
  bear: { th: "หน้าหมี", tint: "#DBB18F", point: mirrored([
    [0, 0.78], [-0.42, 0.73], [-0.73, 0.54], [-0.90, 0.25], [-0.91, -0.01], [-0.83, -0.28],
    [-1.00, -0.51], [-0.97, -0.76], [-0.80, -0.92], [-0.57, -0.94], [-0.41, -0.83], [-0.30, -0.68], [0, -0.72],
  ], 0.47) },
} satisfies Record<string, { th: string; tint: string; point: Contour }>;

export type CakeShape = keyof typeof contours;

export const CAKE_SHAPES = (Object.keys(contours) as CakeShape[]).map((id) => ({
  id, th: contours[id].th, tint: contours[id].tint,
}));

export function contourPoint(shape: CakeShape, fraction: number): Point {
  return contours[shape].point(fraction);
}
