// One-colour shapes we drew ourselves, in a box from -50 to 50. Paper patterns, rubber stamps, page corners and the
// buttons that choose them all come from the same outlines. `cut` is taken back out of the shape: eyes, a flower's middle.
export interface Doodle { d: string; cut?: string }

const round = (n: number) => Math.round(n * 10) / 10;
const dot = (x: number, y: number, r: number, ry = r) => `M${round(x - r)} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0Z`;
/** An outline from its distance to the middle at every angle, starting at the top. */
const around = (far: (turn: number) => number, n = 60) =>
  "M" + Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return `${round(Math.sin(a) * far(a))} ${round(-Math.cos(a) * far(a))}`; }).join("L") + "Z";
const bar = (x0: number, y0: number, x1: number, y1: number, w: number) => {
  const l = Math.hypot(x1 - x0, y1 - y0), nx = ((y0 - y1) / l) * w / 2, ny = ((x1 - x0) / l) * w / 2;
  return `M${round(x0 + nx)} ${round(y0 + ny)}L${round(x1 + nx)} ${round(y1 + ny)}L${round(x1 - nx)} ${round(y1 - ny)}L${round(x0 - nx)} ${round(y0 - ny)}Z`;
};
const spokes = Array.from({ length: 6 }, (_, i) => {
  const a = (i * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a), at = (r: number, side: number) => [c * r - s * side, s * r + c * side] as const;
  return bar(0, 0, ...at(46, 0), 7) + [1, -1].map((k) => bar(...at(24, 0), ...at(37, 13 * k), 6)).join("");
}).join("");

export const DOODLES = {
  heart: { d: "M0 44C-60 4-46-42-18-40C-7-39 0-31 0-24C0-31 7-39 18-40C46-42 60 4 0 44Z" },
  star: { d: around((a) => 46 - 23 * Math.pow(Math.abs(Math.sin(a * 2.5)), 0.8)) },
  sparkle: { d: "M0-48C5-12 12-5 48 0C12 5 5 12 0 48C-5 12-12 5-48 0C-12-5-5-12 0-48Z" },
  flower: { d: around((a) => 26 + 20 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.7)), cut: dot(0, 0, 11) },
  daisy: { d: around((a) => 19 + 27 * Math.pow(Math.abs(Math.cos(a * 4)), 0.55), 96), cut: dot(0, 0, 12) },
  tulip: { d: "M-24-42C-28-8-17 6 0 6C17 6 28-8 24-42L11-25L0-44L-11-25Z" + bar(0, 4, 0, 46, 5) + "M0 42C-22 40-28 24-28 14C-12 16-2 26 0 42ZM0 42C22 40 28 24 28 14C12 16 2 26 0 42Z" },
  leaf: { d: "M-38 42C-46-10-8-46 44-44C46 8 8 46-38 42Z", cut: bar(-30, 34, 26, -26, 4) },
  clover: { d: [45, 135, 225, 315].map((t) => { const a = (t * Math.PI) / 180; return dot(Math.sin(a) * 24, round(-Math.cos(a) * 24 - 6), 19); }).join("") + "M-3 0Q4 26 16 46L22 42Q8 22 4-2Z" },
  butterfly: { d: "M0-10C-10-46-48-44-46-16C-45 0-26 6-8 4C-32 8-34 40-14 38C-4 36 0 18 0 10C0 18 4 36 14 38C34 40 32 8 8 4C26 6 45 0 46-16C48-44 10-46 0-10Z" },
  bow: { d: "M0-9C-14-31-46-36-46-22V20C-46 34-14 27 0 7C14 27 46 34 46 20V-22C46-36 14-31 0-9ZM-4 8L-24 44L-10 40L2 12ZM4 8L24 44L10 40L-2 12Z", cut: bar(-9, -9, -9, 8, 3) + bar(9, -9, 9, 8, 3) },
  cloud: { d: "M-28 28C-54 28-54-4-30-5C-31-32 6-40 14-17C33-28 50-10 39 4C54 9 48 28 32 28Z" },
  moon: { d: "M12-46A47 47 0 1 0 46 20A39 39 0 0 1 12-46Z" },
  sun: { d: around((a) => 38 + 9 * Math.cos(a * 11), 132), cut: dot(-11, -4, 3.4) + dot(11, -4, 3.4) + "M-11 8Q0 20 11 8Q0 14-11 8Z" },
  snowflake: { d: spokes },
  raindrop: { d: "M0-46C22-14 32 2 32 16A32 30 0 0 1-32 16C-32 2-22-14 0-46Z", cut: "M-20 16C-20 26-12 34-2 35L-2 31C-10 30-16 24-16 16Z" },
  bolt: { d: "M10-48L-30 8H-4L-12 48L30-10H4Z" },
  paw: { d: dot(-32, -8, 10, 12) + dot(-12, -29, 11, 13) + dot(12, -29, 11, 13) + dot(32, -8, 10, 12) + "M0-8C18-8 32 14 27 28C21 41 9 33 0 33C-9 33-21 41-27 28C-32 14-18-8 0-8Z" },
  cat: { d: "M-39-44L-15-27Q0-31 15-27L39-44Q48-10 41 9Q32 39 0 39Q-32 39-41 9Q-48-10-39-44Z", cut: dot(-17, 2, 4.5, 6) + dot(17, 2, 4.5, 6) + "M-5 13H5L0 19Z" },
  bunny: { d: dot(-15, -26, 9, 22) + dot(15, -26, 9, 22) + dot(0, 14, 32, 29), cut: dot(-13, 10, 4, 5) + dot(13, 10, 4, 5) + "M-4 20H4L0 25Z" },
  bear: { d: dot(-27, -26, 15) + dot(27, -26, 15) + dot(0, 6, 38, 36), cut: dot(-15, 0, 4, 5) + dot(15, 0, 4, 5) + dot(0, 14, 8, 6) },
  duck: { d: dot(-10, -20, 20) + "M-46-20L-26-28V-12ZM-28-6C-34 34-4 42 14 40C36 38 48 18 46-6C32 6 20 4 6-8Z", cut: dot(-15, -24, 3.4) },
  fish: { d: "M-46 0C-26-30 10-30 28-5L46-23V23L28 5C10 30-26 30-46 0Z", cut: dot(-25, -5, 4.5) + "M-2-16Q8 0-2 16L2 16Q13 0 2-16Z" },
  shell: { d: "M-12 32L-44-4C-46-36-24-44 0-44C24-44 46-36 44-4L12 32L18 42H-18Z", cut: bar(0, 28, 0, -34, 3) + bar(-5, 27, -22, -30, 3) + bar(5, 27, 22, -30, 3) },
  cherry: { d: dot(-21, 25, 20) + dot(22, 22, 20) + "M-23 8Q-14-26 12-46L16-42Q-8-22-18 8ZM19 4Q22-22 12-44L17-46Q28-22 24 4ZM14-44C28-50 42-42 44-30C30-28 18-32 14-44Z" },
  strawberry: { d: "M0 47C-32 30-46-2-35-17C-27-28-11-26 0-20C11-26 27-28 35-17C46-2 32 30 0 47ZM0-20L-26-32L-9-36L0-49L9-36L26-32Z", cut: [[-18, 0], [0, 8], [18, 0], [-9, 24], [9, 24]].map(([x, y]) => dot(x, y, 2.6, 3.6)).join("") },
  mushroom: { d: "M-46 2C-46-30-24-44 0-44C24-44 46-30 46 2ZM-15 2H15C13 18 18 30 14 40Q0 46-14 40C-18 30-13 18-15 2Z", cut: dot(-20, -18, 6) + dot(8, -28, 7) + dot(26, -8, 5) },
  icecream: { d: "M-23 4L0 48L23 4ZM-28 4C-34-8-24-18-20-18C-20-40 20-40 20-18C26-18 34-8 28 4Z" },
  crown: { d: "M-42 32L-47-20L-22 4L0-38L22 4L47-20L42 32Z", cut: dot(0, 18, 5) + dot(-22, 20, 3.6) + dot(22, 20, 3.6) },
  gift: { d: "M-40-18H40V-2H-40ZM-35 2H35V42H-35ZM0-18C-12-48-40-42-30-24C-24-16-8-17 0-18C8-17 24-16 30-24C40-42 12-48 0-18Z", cut: bar(0, -18, 0, 42, 7) },
  note: { d: dot(-21, 31, 14, 11) + dot(25, 22, 14, 11) + "M-15 32V-34L39-45V22H31V-20L-7-12V32Z" },
  lips: { d: "M-48-2C-30-25-14-29 0-17C14-29 30-25 48-2C32 27 12 31 0 31C-12 31-32 27-48-2Z", cut: "M-36-2Q0 12 36-2Q14 3 0 0Q-14 3-36-2Z" },
  lock: { d: "M-32-6H32V40H-32ZM-24-6V-20A24 24 0 0 1 24-20V-6H14V-20A14 14 0 0 0-14-20V-6Z", cut: "M0 30C-16 20-12 6-5 7C-2 7 0 10 0 12C0 10 2 7 5 7C12 6 16 20 0 30Z" },
  plane: { d: "M-48 6L48-42L20 42L2 16L-10 36L-12 10Z", cut: bar(-10, 10, 32, -27, 3) },
  camera: { d: "M-46-20H-22L-14-34H14L22-20H46V32H-46Z", cut: around((a) => 19 + 0 * a) + dot(34, -10, 3.5) },
  ghost: { d: "M-34 42V-8A34 36 0 0 1 34-8V42L22 32L11 42L0 32L-11 42L-22 32Z", cut: dot(-12, -10, 4.5, 6) + dot(12, -10, 4.5, 6) + dot(0, 6, 4, 5) },
  check: { d: "M-48-48H0V0H-48ZM0 0H48V48H0Z" },
} satisfies Record<string, Doodle>;
export type DoodleId = keyof typeof DOODLES;
export const doodle = (id: string): Doodle | undefined => (Object.hasOwn(DOODLES, id) ? DOODLES[id as DoodleId] : undefined);

const kept = new Map<string, HTMLCanvasElement>();
/** The shape on its own small canvas, so what is cut out stays see-through. Kept between frames. */
export function doodleImage(id: DoodleId, px: number, color: string) {
  const size = Math.max(8, Math.round(px)), key = `${id}|${size}|${color}`, hit = kept.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas"), ctx = c.getContext("2d")!, shape = DOODLES[id] as Doodle;
  c.width = c.height = size;
  ctx.setTransform(size / 104, 0, 0, size / 104, size / 2, size / 2);
  ctx.fillStyle = color;
  ctx.fill(new Path2D(shape.d));
  if (shape.cut) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.fill(new Path2D(shape.cut));
  }
  if (kept.size > 160) kept.delete(kept.keys().next().value!);
  kept.set(key, c);
  return c;
}

/** Draws one centred on (x, y), `size` across. */
export function drawDoodle(ctx: CanvasRenderingContext2D, id: DoodleId, x: number, y: number, size: number, turn: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  // twice as sharp as needed: strips are saved at double size
  ctx.drawImage(doodleImage(id, size * 2, color), -size / 2, -size / 2, size, size);
  ctx.restore();
}
