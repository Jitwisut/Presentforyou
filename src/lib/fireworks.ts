import { colors, type Lantern, type Wish } from "./countdown";

/**
 * Fireworks drawn as a pure function of time: nothing is simulated from frame to frame. Two phones with the same
 * clock therefore draw the same sky, a phone that drops frames or comes back from the background is still in step,
 * and a still or a video can be rendered at any size.
 */

export interface Burst {
  /** seconds on the show clock (0 = the moment everybody waits for) */
  at: number;
  /** 0..1 of the sky */
  x: number;
  y: number;
  /** radius as a share of the smaller screen side */
  size: number;
  shape: number;
  color: number;
  seed: number;
}

export interface Cue { from: number; to: number; wish: number }
export interface Show { bursts: Burst[]; cues: Cue[]; finale: number; end: number }

export const RISE = 1.1;
export const OPENING = 7;
const WILLOW = 4;
const lifeOf = (b: Burst) => (b.shape === WILLOW ? 3.8 : 2.7);

/** Small seeded random (mulberry32), so "random" is the same everywhere. */
export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function barrage(from: number, seconds: number, seed: number): Burst[] {
  const r = random(seed);
  const out: Burst[] = [];
  // about two a second: festive, and well under the three flashes a second that can harm photosensitive viewers
  for (let t = 0, i = 0; t < seconds; t += 0.5, i++) {
    out.push({ at: from + t, x: 0.14 + r() * 0.72, y: 0.12 + r() * 0.3, size: 0.2 + r() * 0.13, shape: Math.floor(r() * 5), color: Math.floor(r() * colors.length), seed: seed + i * 31 });
  }
  return out;
}

/** Seconds a wish stays up: long enough to read it. */
export const readTime = (text: string) => Math.min(8, 4 + text.length * 0.035);

/** The golden heart of a Forever room: a big one with two small ones beside it, all in the same flash. */
const goldHearts = (at: number): Burst[] => [
  { at, x: 0.5, y: 0.28, size: 0.46, shape: 1, color: 1, seed: 7 },
  { at, x: 0.17, y: 0.15, size: 0.15, shape: 1, color: 1, seed: 8 },
  { at, x: 0.83, y: 0.15, size: 0.15, shape: 1, color: 1, seed: 9 },
];

export function buildShow(wishes: Pick<Wish, "text" | "shape" | "color">[], gold = false): Show {
  const bursts: Burst[] = [
    ...(gold ? goldHearts(0) : [{ at: 0, x: 0.5, y: 0.26, size: 0.42, shape: 1, color: 0, seed: 7 }]),
    ...barrage(0.9, OPENING - 2, 2027),
  ];
  const cues: Cue[] = [];
  let t = OPENING;
  wishes.forEach((w, i) => {
    const r = random(500 + i);
    const x = 0.36 + r() * 0.28;
    bursts.push(
      { at: t, x, y: 0.25, size: 0.36, shape: w.shape, color: w.color, seed: 900 + i },
      { at: t + 1.2, x: x < 0.5 ? 0.8 : 0.2, y: 0.2 + r() * 0.12, size: 0.17, shape: 0, color: w.color, seed: 1900 + i },
    );
    const to = t + readTime(w.text);
    cues.push({ from: t, to, wish: i });
    t = to;
  });
  if (gold) bursts.push(...goldHearts(t));
  bursts.push(...barrage(t + (gold ? 0.9 : 0.4), 5, 4054));
  bursts.sort((a, b) => a.at - b.at);
  return { bursts, cues, finale: t, end: t + 8.5 };
}

/* ------------------------------------------------------------------ drawing */

interface Spark { x: number; y: number }
const cache = new Map<string, Spark[]>();

/** Where each spark ends up, as a unit vector from the centre. */
function sparks(shape: number, seed: number): Spark[] {
  const key = `${shape}:${seed}`;
  const known = cache.get(key);
  if (known) return known;
  const r = random(seed);
  const out: Spark[] = [];
  const outline = (n: number, at: (t: number) => [number, number]) => {
    for (let i = 0; i < n; i++) {
      const [x, y] = at(i / n);
      const j = 0.96 + r() * 0.08;
      out.push({ x: x * j, y: y * j });
    }
  };
  if (shape === 1) {
    outline(64, (t) => {
      const a = t * Math.PI * 2;
      return [Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 - 0.08];
    });
    for (let i = 0; i < 18; i++) out.push({ x: (r() - 0.5) * 0.7, y: (r() - 0.6) * 0.7 });
  } else if (shape === 2) {
    const point = (i: number): [number, number] => {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const d = i % 2 ? 0.42 : 1;
      return [Math.cos(a) * d, Math.sin(a) * d];
    };
    outline(70, (t) => {
      const i = Math.floor(t * 10), f = t * 10 - i;
      const a = point(i), b = point(i + 1);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    });
  } else if (shape === 3) {
    outline(80, (t) => {
      const a = t * Math.PI * 2;
      const d = 0.35 + 0.65 * Math.abs(Math.cos(2.5 * a));
      return [Math.cos(a) * d, Math.sin(a) * d];
    });
    outline(16, (t) => [Math.cos(t * Math.PI * 2) * 0.22, Math.sin(t * Math.PI * 2) * 0.22]);
  } else {
    for (let i = 0; i < 84; i++) {
      // even points on a ball, seen from the front
      const z = 1 - (2 * (i + 0.5)) / 84;
      const d = Math.sqrt(1 - z * z) * (0.82 + r() * 0.18);
      const a = i * 2.39996 + r() * 0.3;
      out.push({ x: Math.cos(a) * d, y: Math.sin(a) * d });
    }
  }
  // an echo inside every outline makes the figure read as a firework, not a drawing
  if (shape >= 1 && shape <= 3) {
    const outer = out.slice(0, 64);
    outer.forEach((s, i) => { if (i % 2) out.push({ x: s.x * 0.66, y: s.y * 0.66 }); });
  }
  if (cache.size > 160) cache.clear();
  cache.set(key, out);
  return out;
}

const glows = new Map<string, HTMLCanvasElement>();
function glow(color: string) {
  let c = glows.get(color);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = 48;
    const g = c.getContext("2d")!;
    const fill = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    fill.addColorStop(0, "#ffffff");
    fill.addColorStop(0.18, color);
    fill.addColorStop(0.45, color + "55");
    fill.addColorStop(1, color + "00");
    g.fillStyle = fill;
    g.fillRect(0, 0, 48, 48);
    glows.set(color, c);
  }
  return c;
}

const travelled = (age: number) => 1 - Math.exp(-2.4 * age);

function drawBurst(g: CanvasRenderingContext2D, b: Burst, t: number, w: number, h: number, reduced: boolean) {
  const life = lifeOf(b);
  let age = t - b.at;
  if (age < (reduced ? 0 : -RISE) || age > life) return;
  const { main, spark } = colors[b.color];
  const side = Math.min(w, h * 0.7);
  const px = Math.max(1, side / 420);
  const cx = b.x * w, cy = b.y * h;
  if (age < 0) {
    const p = 1 + age / RISE;
    const up = 1 - (1 - p) ** 2;
    const x = cx + Math.sin(p * 9 + b.seed) * px * 2;
    const y = h * HORIZON + (cy - h * HORIZON) * up;
    g.globalAlpha = 0.85;
    const s = 9 * px;
    g.drawImage(glow(main), x - s / 2, y - s / 2, s, s);
    g.globalAlpha = 0.35;
    g.strokeStyle = spark;
    g.lineWidth = px;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(cx, y + 26 * px * (1 - p * 0.6));
    g.stroke();
    return;
  }
  let alpha = Math.min(1, age / 0.1) * Math.max(0, 1 - age / life) ** 1.25;
  if (reduced) {
    // no movement: the finished shape fades in and out
    alpha = Math.sin((age / life) * Math.PI);
    age = 0.95;
  }
  const radius = b.size * side;
  const fall = (b.shape === WILLOW ? 0.13 : 0.045) * radius;
  const place = (s: Spark, a: number) => [cx + s.x * radius * travelled(a), cy + s.y * radius * travelled(a) + fall * a * a] as const;
  const tail = b.shape === WILLOW ? 0.5 : 0.13;
  const list = sparks(b.shape, b.seed);
  g.strokeStyle = main;
  g.lineWidth = 2 * px;
  g.globalAlpha = alpha * 0.6;
  g.beginPath();
  for (const s of list) {
    const a = place(s, age), z = place(s, Math.max(0, age - tail));
    g.moveTo(z[0], z[1]);
    g.lineTo(a[0], a[1]);
  }
  g.stroke();
  const image = glow(main);
  const size = (b.shape === WILLOW ? 9 : 16) * px;
  list.forEach((s, i) => {
    const a = place(s, age);
    // the last second glitters softly
    g.globalAlpha = alpha * (reduced || age < 1.2 ? 1 : 0.6 + 0.4 * Math.sin(age * 9 + i * 1.7));
    g.drawImage(image, a[0] - size / 2, a[1] - size / 2, size, size);
  });
  if (!reduced && age < 0.5) {
    const s = radius * 1.1 * (0.5 + age);
    g.globalAlpha = (0.5 - age) * 0.7;
    g.drawImage(image, cx - s / 2, cy - s / 2, s, s);
  }
}

export const HORIZON = 0.76;
const SKIES = [
  ["#0e1433", "#2b2a63", "#6a4c8c"],
  ["#0d1030", "#26235a", "#7a4a78"],
  ["#081630", "#153a63", "#4d6f96"],
];

/** The still part of the picture: sky, stars and the far shore. Drawn once per size. */
export function drawBackdrop(g: CanvasRenderingContext2D, scene: number, w: number, h: number) {
  const r = random(scene * 77 + 5);
  const hz = h * HORIZON;
  const sky = g.createLinearGradient(0, 0, 0, hz);
  SKIES[scene].forEach((c, i) => sky.addColorStop(i / 2, c));
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 110; i++) {
    const y = r() * hz * 0.85;
    g.globalAlpha = 0.25 + r() * 0.6 * (1 - y / hz);
    g.fillStyle = "#fff";
    const s = (r() < 0.12 ? 2.2 : 1.2) * Math.max(1, w / 500);
    g.beginPath();
    g.arc(r() * w, y, s / 2, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
  const unit = Math.min(w, h);
  if (scene === 1) {
    // rooftops and lit windows, no real landmark
    let x = -10;
    while (x < w) {
      const bw = unit * (0.05 + r() * 0.08), bh = unit * (0.06 + r() * 0.2);
      g.fillStyle = r() < 0.5 ? "#171638" : "#1e1b44";
      g.fillRect(x, hz - bh, bw, bh);
      g.fillStyle = "#ffd98a";
      const step = unit * 0.017;
      for (let wx = x + step * 0.7; wx < x + bw - step * 0.6; wx += step)
        for (let wy = hz - bh + step; wy < hz - step * 0.6; wy += step * 1.3)
          if (r() < 0.34) { g.globalAlpha = 0.35 + r() * 0.5; g.fillRect(wx, wy, step * 0.36, step * 0.5); }
      g.globalAlpha = 1;
      x += bw + unit * 0.004;
    }
  } else if (scene === 0) {
    [["#3a3270", 0.2, 3], ["#211d4c", 0.12, 5]].forEach(([fill, height, peaks], layer) => {
      g.fillStyle = fill as string;
      g.beginPath();
      g.moveTo(0, hz);
      for (let i = 0; i <= 60; i++) {
        const p = i / 60;
        const wave = Math.abs(Math.sin(p * Math.PI * (peaks as number) + layer * 1.1)) * 0.7 + Math.sin(p * 23 + layer) * 0.06 + 0.3;
        g.lineTo(p * w, hz - wave * (height as number) * unit);
      }
      g.lineTo(w, hz);
      g.fill();
    });
  } else {
    g.fillStyle = "#0b1a33";
    g.beginPath();
    g.ellipse(w * 0.84, hz, unit * 0.26, unit * 0.07, 0, Math.PI, 0);
    g.fill();
    g.beginPath();
    g.ellipse(w * 0.1, hz, unit * 0.16, unit * 0.035, 0, Math.PI, 0);
    g.fill();
  }
}

function drawLantern(g: CanvasRenderingContext2D, l: Lantern, i: number, n: number, t: number, w: number, h: number, reduced: boolean) {
  const r = random(i * 13 + 3);
  const crowd = n > 24 ? 41 : n > 12 ? 24 : 12;
  const small = crowd > 24 ? 0.7 : crowd > 12 ? 0.85 : 1;
  const s = Math.min(w, h) * 0.05 * small;
  const drift = reduced ? 0 : Math.sin(t * 0.35 + i * 1.9);
  // seats in loose rows; the rows only change when the room outgrows them, so lanterns do not jump about
  const cols = Math.min(Math.ceil(crowd / 3), Math.max(3, Math.round(Math.sqrt((crowd * w) / (h * 0.36)))));
  const rows = Math.ceil(crowd / cols);
  const k = i % cols, row = Math.floor(i / cols);
  // the middle seat first, then right and left of it
  const seat = Math.floor((cols - 1) / 2) + (k % 2 ? Math.ceil(k / 2) : -k / 2);
  const x = (0.1 + ((seat + 0.5 + (row % 2 ? 0.2 : -0.2) + (r() - 0.5) * 0.3) / cols) * 0.8) * w + drift * s * 0.35;
  // in the last ten seconds they float up and away to clear the sky
  const leaving = t > -10 ? ((t + 10) / 10) ** 2 * 1.1 : 0;
  const y = (0.32 + ((rows - 1 - row + 0.5 + (r() - 0.5) * 0.4) / rows) * 0.36 - leaving) * h + (reduced ? 0 : Math.cos(t * 0.5 + i) * s * 0.25);
  if (y < -s * 3) return;
  const { main, spark } = colors[l.color];
  g.globalCompositeOperation = "lighter";
  g.globalAlpha = 0.55;
  g.drawImage(glow(main), x - s * 2, y - s * 2, s * 4, s * 4);
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
  const body = g.createLinearGradient(0, y - s, 0, y + s);
  body.addColorStop(0, main);
  body.addColorStop(1, spark);
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(x - s * 0.5, y - s * 0.8);
  g.quadraticCurveTo(x, y - s * 1.15, x + s * 0.5, y - s * 0.8);
  g.lineTo(x + s * 0.62, y + s * 0.35);
  g.quadraticCurveTo(x, y + s * 0.7, x - s * 0.62, y + s * 0.35);
  g.fill();
  // a full room takes turns showing names, or nobody could read any of them
  const turns = crowd > 24 ? 4 : crowd > 12 ? 2 : 1;
  if (l.name && i % turns === Math.floor(Math.abs(t) / 4) % turns) {
    g.font = `600 ${Math.max(11, s * 0.5)}px sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "top";
    g.fillStyle = "#fff";
    g.shadowColor = "#0e1433";
    g.shadowBlur = 5;
    g.fillText(l.name.length > 12 ? l.name.slice(0, 11) + "…" : l.name, x, y + s * 0.75);
    g.shadowBlur = 0;
  }
}

export interface Sky {
  backdrop: HTMLCanvasElement;
  bursts: Burst[];
  lanterns?: Lantern[];
  reduced?: boolean;
}

/** One frame at show time `t`. */
export function drawSky(g: CanvasRenderingContext2D, sky: Sky, t: number) {
  const { width: w, height: h } = g.canvas;
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
  g.drawImage(sky.backdrop, 0, 0, w, h);
  if (t < 0) sky.lanterns?.forEach((l, i, all) => drawLantern(g, l, i, all.length, t, w, h, !!sky.reduced));
  g.globalCompositeOperation = "lighter";
  for (const b of sky.bursts) {
    if (b.at - RISE > t) break; // sorted by time
    drawBurst(g, b, t, w, h, !!sky.reduced);
  }
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
  // the water mirrors the sky above it
  const hz = Math.round(h * HORIZON), depth = h - hz;
  g.fillStyle = "#0c1230";
  g.fillRect(0, hz, w, depth);
  g.save();
  g.translate(0, hz);
  g.scale(1, -1);
  g.globalAlpha = 0.5;
  g.drawImage(g.canvas, 0, 0, w, hz, 0, -depth, w, depth);
  g.restore();
  const shade = g.createLinearGradient(0, hz, 0, h);
  shade.addColorStop(0, "rgba(12,18,48,0.1)");
  shade.addColorStop(1, "rgba(12,18,48,0.85)");
  g.fillStyle = shade;
  g.fillRect(0, hz, w, depth);
}

export function makeBackdrop(scene: number, w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  drawBackdrop(c.getContext("2d")!, scene, w, h);
  return c;
}
