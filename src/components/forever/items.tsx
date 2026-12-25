"use client";
// One special item for each kind of gift, modelled in the shared clay and painted gold.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ComponentType } from "react";
import * as T from "three";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { glow } from "../christmas/glow";
import { Clay, DAY, GLOSS, LIT, SATIN, ball, clayMaterial, cushion, hoop, once, tube, wire } from "../three/clay";
import { noRaycast } from "../three/look";
import type { SpecialProps, SpecialType } from "./Special";

const GOLD = "#ffc93f", DEEP = "#f0a52b", PALE = "#fff0b8", CREAM = "#fff7e4", ROSE = "#ff7fa3";
const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ shared pieces */

let day: T.ShaderMaterial | undefined, dark: T.ShaderMaterial | undefined;
/** Kept for the whole visit: every scene shares the same two paints. */
const paint = (night?: boolean) => night ? (dark ??= clayMaterial({ night: true, side: T.DoubleSide })) : (day ??= clayMaterial({ ...DAY, side: T.DoubleSide }));

function Piece({ geo, night }: { geo: T.BufferGeometry; night?: boolean }) {
  return <mesh geometry={geo} material={paint(night)} raycast={noRaycast} />;
}

/** Calls `draw` with the seconds gone by, or once with a fixed time for people who prefer less motion. Scenes that only
 * draw on demand are asked for about 30 frames a second while they are on the screen. */
function useMotion(draw: (t: number) => void) {
  const moving = !useReducedMotion();
  const { gl, invalidate } = useThree();
  const demand = useThree((s) => s.frameloop === "demand");
  useFrame(({ clock }) => draw(moving ? clock.elapsedTime : 2.2));
  useEffect(() => {
    invalidate();
    if (!moving || !demand) return;
    let seen = true;
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    eye.observe(gl.domElement);
    const timer = setInterval(() => { if (seen && !document.hidden) invalidate(); }, 33);
    return () => { clearInterval(timer); eye.disconnect(); };
  }, [moving, demand, gl, invalidate]);
}

const outline = (n: number, at: (a: number) => [number, number]) => Array.from({ length: n }, (_, i) => at((i / n) * TAU));
const heart = () => cushion("fx-heart", outline(44, (a) => [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 + 0.12]), 0.42);
const star = (thick = 0.24) => cushion("fx-star", outline(10, (a) => { const i = Math.round((a / TAU) * 10), r = i % 2 ? 0.5 : 1; return [Math.sin(a) * r, Math.cos(a) * r]; }), thick);

/** Small lights that fly out, fall or trail behind. `place` writes where light `i` is and returns its brightness. */
function Sparks({ count, size, color, place }: { count: number; size: number; color: string; place: (i: number, t: number, out: T.Vector3) => number }) {
  const points = useRef<T.Points>(null);
  const { pos, col, tint } = useMemo(() => ({ pos: new Float32Array(count * 3), col: new Float32Array(count * 4), tint: new T.Color(color) }), [count, color]);
  useMotion((t) => {
    const g = points.current?.geometry;
    if (!g) return;
    const p = g.attributes.position as T.BufferAttribute, c = g.attributes.color as T.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const light = place(i, t, spot);
      p.setXYZ(i, spot.x, spot.y, spot.z);
      // faded by transparency, not by colour: most of these scenes stand on a light page
      c.setXYZW(i, tint.r, tint.g, tint.b, Math.min(1, light));
    }
    p.needsUpdate = c.needsUpdate = true;
  });
  return (
    <points ref={points} raycast={noRaycast} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[col, 4]} />
      </bufferGeometry>
      <pointsMaterial map={glow} size={size} vertexColors transparent depthWrite={false} toneMapped={false} />
    </points>
  );
}
const spot = new T.Vector3();
const part = (n: number) => n - Math.floor(n);

/* ------------------------------------------------------------------ bouquet: golden butterflies */

const wing = () => once("fx-wing", () => {
  const c = new Clay();
  const upper = cushion("fx-wing-up", outline(24, (a) => [Math.cos(a) * 0.62 + Math.cos(2 * a) * 0.1, Math.sin(a) * 0.42 + Math.sin(2 * a) * 0.12]), 0.05);
  const lower = cushion("fx-wing-low", outline(20, (a) => [Math.cos(a) * 0.4, Math.sin(a) * 0.33 - Math.cos(2 * a) * 0.05]), 0.05);
  c.add(upper, GOLD, [0.62, 0.34, 0], { turn: [0, 0, 0.5], finish: LIT }).add(upper, PALE, [0.66, 0.37, 0], { turn: [0, 0, 0.5], scale: [0.66, 0.6, 1.25], finish: SATIN });
  c.add(lower, DEEP, [0.42, -0.36, 0], { turn: [0, 0, -0.6], finish: LIT }).add(lower, CREAM, [0.44, -0.37, 0], { turn: [0, 0, -0.6], scale: [0.6, 0.55, 1.3], finish: SATIN });
  for (const [x, y] of [[1.12, 0.52], [1.02, 0.72], [0.72, -0.56]]) c.puff("#ffffff", [x, y, 0], [0.055, 0.055, 0.075], GLOSS);
  return c.build();
});
const insect = () => once("fx-insect", () => {
  const c = new Clay().puff("#8a5a1c", [0, 0.02, 0], [0.075, 0.4, 0.075], GLOSS).puff("#8a5a1c", [0, 0.46, 0], 0.1, GLOSS);
  for (const s of [1, -1]) c.add(wire(`fx-feeler${s}`, [[0, 0.5, 0], [s * 0.1, 0.72, 0.02], [s * 0.26, 0.86, 0.02]], 0.014, 8), "#8a5a1c").puff(GOLD, [s * 0.26, 0.86, 0.02], 0.035, GLOSS);
  return c.build();
});
function Butterfly({ i, night }: { i: number; night?: boolean }) {
  const fly = useRef<T.Group>(null), left = useRef<T.Group>(null), right = useRef<T.Group>(null);
  useMotion((t) => {
    const g = fly.current;
    if (!g) return;
    const at = (time: number, out: T.Vector3) => {
      const a = time * 0.42 + (i * TAU) / 3 + Math.sin(time * 0.6 + i) * 0.3;
      return out.set(Math.cos(a) * (0.98 + Math.sin(time * 0.9 + i * 2) * 0.08), [0.62, 0.05, 0.98][i] + Math.sin(time * 1.3 + i * 2.1) * 0.14, Math.sin(a) * 0.98);
    };
    at(t, g.position);
    // head first along the path, leaning back so the wings face whoever is looking
    at(t + 0.05, spot).sub(g.position);
    g.rotation.set(0.55, Math.atan2(spot.x, spot.z) * 0.35, -Math.sign(spot.x || 1) * 0.55);
    const flap = 0.35 + Math.abs(Math.sin(t * (5.2 + i * 0.5) + i)) * 0.85;
    left.current!.rotation.y = flap;
    right.current!.rotation.y = -flap;
  });
  return (
    <group ref={fly} scale={[0.19, 0.15, 0.17][i]}>
      <Piece geo={insect()} night={night} />
      <group ref={right}><Piece geo={wing()} night={night} /></group>
      <group ref={left}><group scale={[-1, 1, 1]}><Piece geo={wing()} night={night} /></group></group>
    </group>
  );
}
const Butterflies = ({ night }: SpecialProps) => (
  <>
    {[0, 1, 2].map((i) => <Butterfly key={i} i={i} night={night} />)}
    <Sparks count={24} size={0.045} color="#ffc93f" place={(i, t, out) => {
      const life = part(t * 0.25 + i * 0.137), a = i * 2.4 + t * 0.1;
      out.set(Math.cos(a) * 1.02, 1.15 - life * 1.5 + (i % 5) * 0.08, Math.sin(a) * 1.02);
      return Math.sin(life * Math.PI) * 0.8;
    }} />
  </>
);

/* ------------------------------------------------------------------ cake: star sparkler */

const sparkler = () => once("fx-sparkler", () => new Clay()
  .add(tube(0.012, 0.014, 10), "#f6e3bd", [0, 0.24, 0], { scale: [1, 0.5, 1], finish: GLOSS })
  .add(star(), GOLD, [0, 0.58, 0], { scale: 0.15, finish: GLOSS })
  .add(star(), PALE, [0, 0.58, 0.012], { scale: [0.085, 0.085, 0.14], finish: LIT })
  .add(tube(0.018, 0.018, 10), CREAM, [0, 0.78, 0], { scale: [1, 0.12, 1], finish: SATIN })
  .add(hoop(0.35, 18), ROSE, [0, 0.41, 0], { scale: 0.025, turn: [Math.PI / 2, 0, 0], finish: GLOSS })
  .build());
const Sparkler = ({ night }: SpecialProps) => (
  <>
    <Piece geo={sparkler()} night={night} />
    <Sparks count={80} size={0.075} color="#ffb62e" place={(i, t, out) => {
      const life = part(t * (1.1 + (i % 7) * 0.09) + i * 0.618), a = i * 2.399, up = 0.55 - (i % 11) * 0.09, d = life * (0.2 + (i % 5) * 0.045);
      out.set(Math.cos(a) * d, 0.85 + up * d - life * life * 0.12, Math.sin(a) * d);
      return (1 - life) ** 1.4 * (0.8 + 0.6 * Math.abs(Math.sin(t * 17 + i * 5)));
    }} />
  </>
);

/* ------------------------------------------------------------------ doll: heart balloon */

const balloonHeart = () => once("fx-heart-balloon", () => new Clay()
  .add(heart(), GOLD, [0, 0, 0], { scale: 0.27, finish: GLOSS })
  .add(tube(0.004, 0.03, 12), DEEP, [0, -0.262, 0], { scale: [1, 0.05, 1], finish: GLOSS })
  .build());
const string = () => once("fx-string", () => new Clay().add(wire("fx-string", [[0, -0.28, 0], [0.03, -0.5, 0.01], [-0.02, -0.75, 0], [0.02, -1, 0.01], [0, -1.22, 0]], 0.006, 26), "#fff4dc").add(heart(), ROSE, [0, -1.24, 0], { scale: 0.05, finish: GLOSS }).build());
function HeartBalloon({ night }: SpecialProps) {
  const top = useRef<T.Group>(null);
  useMotion((t) => {
    top.current?.rotation.set(0, Math.sin(t * 0.7) * 0.35, Math.sin(t * 0.9) * 0.05);
    top.current?.position.set(0, Math.sin(t * 1.1) * 0.035, 0);
  });
  return <group ref={top}><Piece geo={balloonHeart()} night={night} /><Piece geo={string()} night={night} /></group>;
}

/* ------------------------------------------------------------------ photobooth: heart light sign */

const HEART_AT = (a: number): [number, number] => [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 + 0.12];
const BULBS = 18;
const board = () => once("fx-board", () => {
  const c = new Clay();
  c.add(cushion("fx-board", outline(52, HEART_AT), 0.13), GOLD, [0, 0.46, 0], { scale: [0.46, 0.42, 0.46], finish: GLOSS });
  c.add(cushion("fx-board", outline(52, HEART_AT), 0.13), "#ff6f96", [0, 0.462, 0.02], { scale: [0.35, 0.32, 0.46], finish: GLOSS });
  // long legs: roofs with towers or a wheel are lower in the middle
  for (const x of [-0.13, 0.13]) c.add(tube(0.02, 0.02, 10), DEEP, [x, -0.27, 0], { scale: [1, 1, 1], finish: GLOSS });
  return c.build();
});
const bulb = () => once("fx-bulb", () => new Clay().add(ball(12), "#fff3c4", [0, 0, 0], { finish: LIT }).build());
function HeartSign({ night }: SpecialProps) {
  const lamps = useRef<T.Group>(null);
  useMotion((t) => lamps.current?.children.forEach((l, i) => l.scale.setScalar(0.026 * ((i + Math.floor(t * 2.5)) % 3 ? 1 : 1.5))));
  return (
    <>
      <Piece geo={board()} night={night} />
      <group ref={lamps}>
        {Array.from({ length: BULBS }, (_, i) => {
          const [x, y] = HEART_AT(((i + 0.5) / BULBS) * TAU);
          return <group key={i} position={[x * 0.405, 0.46 + y * 0.37, 0.05]}><Piece geo={bulb()} /></group>;
        })}
      </group>
      <Sparks count={BULBS} size={0.2} color="#ffb84a" place={(i, t, out) => {
        const [x, y] = HEART_AT(((i + 0.5) / BULBS) * TAU);
        out.set(x * 0.405, 0.46 + y * 0.37, 0.08);
        return (i + Math.floor(t * 2.5)) % 3 ? 0.22 : 0.65;
      }} />
    </>
  );
}

/* ------------------------------------------------------------------ book: comet */

const comet = () => once("fx-comet", () => new Clay().add(star(), GOLD, [0, 0, 0], { scale: 0.11, finish: LIT }).add(star(), PALE, [0, 0, 0.008], { scale: [0.06, 0.06, 0.105], finish: GLOSS }).build());
/** Round the back of the book: out past its sides and over its top, never in front of the words or the answers. */
const cometAt = (t: number, out: T.Vector3) => { const a = t * 0.75; return out.set(Math.cos(a) * 0.96, 1.12 + Math.sin(a) * 0.52, -0.34 + Math.sin(a) * 0.1); };
function Comet({ night }: SpecialProps) {
  const head = useRef<T.Group>(null);
  useMotion((t) => {
    if (!head.current) return;
    cometAt(t, head.current.position);
    head.current.rotation.set(0, Math.sin(t) * 0.5, t * 1.4);
  });
  return (
    <>
      <group ref={head}><Piece geo={comet()} night={night} /></group>
      <Sparks count={46} size={0.1} color="#ffae1f" place={(i, t, out) => {
        const back = i / 46;
        cometAt(t - 0.06 - back * 1.25, out);
        out.x += Math.sin(i * 7.1) * 0.05 * back;
        out.y += Math.cos(i * 4.7) * 0.05 * back;
        return (1 - back) * (0.85 + 0.35 * Math.sin(t * 9 + i * 3));
      }} />
    </>
  );
}

/* ------------------------------------------------------------------ tree: reindeer and sleigh (the scene is measured in pixels) */

const reindeer = () => once("fx-reindeer", () => {
  const c = new Clay();
  c.puff(GOLD, [0, 0, 0], [0.36, 0.2, 0.17], GLOSS).puff(GOLD, [0.3, 0.16, 0], [0.13, 0.2, 0.1], GLOSS, [0, 0, -0.5]);
  c.puff(GOLD, [0.46, 0.34, 0], [0.17, 0.11, 0.1], GLOSS, [0, 0, -0.25]).puff("#ff5a6e", [0.62, 0.29, 0], 0.045, GLOSS).puff(CREAM, [-0.36, 0.08, 0], [0.08, 0.06, 0.06]);
  for (const s of [1, -1]) {
    c.puff("#4a2f1a", [0.5, 0.39, s * 0.085], 0.022, GLOSS).puff(DEEP, [0.36, 0.42, s * 0.11], [0.08, 0.03, 0.04], GLOSS, [s * 0.4, 0, 0.6]);
    c.add(wire(`fx-antler${s}`, [[0.38, 0.42, s * 0.05], [0.33, 0.58, s * 0.12], [0.36, 0.74, s * 0.2]], 0.018, 10), DEEP, [0, 0, 0], { finish: GLOSS });
    c.add(wire(`fx-tine${s}`, [[0.34, 0.57, s * 0.11], [0.44, 0.65, s * 0.15]], 0.015, 4), DEEP, [0, 0, 0], { finish: GLOSS });
    // front legs reach forward, back legs trail: a gallop
    c.add(wire(`fx-fore${s}`, [[0.22, -0.1, s * 0.1], [0.4, -0.2, s * 0.1], [0.36, -0.38, s * 0.1]], 0.035, 8), GOLD, [0, 0, 0], { finish: GLOSS });
    c.add(wire(`fx-hind${s}`, [[-0.24, -0.08, s * 0.1], [-0.36, -0.24, s * 0.1], [-0.54, -0.32, s * 0.1]], 0.035, 8), GOLD, [0, 0, 0], { finish: GLOSS });
  }
  return c.add(hoop(0.2, 18), "#e8455f", [0.26, 0.12, 0], { scale: [0.12, 0.13, 0.13], turn: [0, Math.PI / 2, 0.5], finish: SATIN }).build();
});
const sleigh = () => once("fx-sleigh", () => {
  const c = new Clay();
  c.puff("#d93a55", [0, 0.02, 0], [0.36, 0.2, 0.22], GLOSS).puff("#d93a55", [-0.26, 0.22, 0], [0.12, 0.24, 0.2], GLOSS, [0, 0, 0.3]);
  c.puff("#ffd9a0", [-0.02, 0.2, 0], [0.2, 0.14, 0.15]).puff(ROSE, [0.12, 0.2, 0.05], 0.09, GLOSS).puff("#7fd4be", [0.0, 0.28, -0.04], 0.1, GLOSS);
  for (const s of [1, -1]) c.add(wire(`fx-runner${s}`, [[-0.42, -0.26, s * 0.18], [0.1, -0.28, s * 0.18], [0.42, -0.24, s * 0.18], [0.52, -0.08, s * 0.18]], 0.025, 16), GOLD, [0, 0, 0], { finish: GLOSS })
    .add(tube(0.02, 0.02, 8), GOLD, [-0.2, -0.2, s * 0.18], { scale: [1, 0.16, 1], finish: GLOSS }).add(tube(0.02, 0.02, 8), GOLD, [0.18, -0.2, s * 0.18], { scale: [1, 0.16, 1], finish: GLOSS });
  for (const z of [0.12, -0.12]) c.add(wire(`fx-rein${z}`, [[0.3, 0.12, z], [0.65, 0.02, z], [1.0, 0.1, z * 0.8]], 0.012, 10), DEEP, [0, 0, 0], { finish: GLOSS });
  return c.build();
});
/** High behind the tree, low in front of its pot, so it never hides the ornaments people tap. */
const rideAt = (t: number, out: T.Vector3) => { const a = t * 0.6; return out.set(Math.cos(a) * 128, 12 + Math.sin(a) * -142, Math.sin(a) * 190); };
function Ride({ night }: SpecialProps) {
  const deer = useRef<T.Group>(null), cart = useRef<T.Group>(null);
  useMotion((t) => {
    [deer.current, cart.current].forEach((g, i) => {
      if (!g) return;
      rideAt(t - i * 0.52, g.position);
      rideAt(t - i * 0.52 + 0.05, spot).sub(g.position);
      const flat = Math.abs(spot.x);
      // side on to the viewer, nose up while climbing
      g.rotation.set(0, (spot.x < 0 ? Math.PI : 0) + Math.max(-0.7, Math.min(0.7, -spot.z / (flat + 4))) * (spot.x < 0 ? -0.6 : 0.6), Math.atan2(spot.y, flat + 5) * 0.55 + Math.sin(t * 6) * 0.05 * (1 - i));
    });
  });
  return (
    <>
      <group ref={deer} scale={44}><Piece geo={reindeer()} night={night} /></group>
      <group ref={cart} scale={46}><Piece geo={sleigh()} night={night} /></group>
      <Sparks count={30} size={9} color="#ffd36a" place={(i, t, out) => {
        const back = i / 30;
        rideAt(t - 0.85 - back * 0.9, out);
        out.y += Math.sin(i * 5.3) * 9 * back;
        return (1 - back) * (0.7 + 0.4 * Math.sin(t * 8 + i * 2.7));
      }} />
    </>
  );
}

/* ------------------------------------------------------------------ snow globe: hot-air balloon */

const airship = () => once("fx-airship", () => {
  const c = new Clay(), dome = new T.SphereGeometry(1, 40, 24);
  // striped like a parachute, drawn in towards the basket
  const p = dome.attributes.position, tint = new Float32Array(p.count * 3), a = new T.Color("#ffffff"), b = new T.Color("#ff8fa9");
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), angle = Math.atan2(p.getZ(i), p.getX(i)), pinch = y < 0 ? 1 - y * y * 0.62 : 1;
    (Math.floor(((angle + Math.PI) / TAU) * 10 - 1e-4) % 2 ? a : b).toArray(tint, i * 3);
    p.setXYZ(i, p.getX(i) * pinch, y < 0 ? y * 1.25 : y, p.getZ(i) * pinch);
  }
  dome.setAttribute("color", new T.BufferAttribute(tint, 3));
  dome.computeVertexNormals();
  c.add(dome, "#ffd873", [0, 0, 0], { scale: 0.17, finish: GLOSS }).add(hoop(0.08, 30), GOLD, [0, 0, 0], { scale: 0.172, turn: [Math.PI / 2, 0, 0], finish: GLOSS });
  c.add(tube(0.05, 0.04, 14), "#c98a4a", [0, -0.31, 0], { scale: [1, 0.06, 1] }).add(hoop(0.18, 18), GOLD, [0, -0.28, 0], { scale: 0.05, turn: [Math.PI / 2, 0, 0], finish: GLOSS });
  for (let i = 0; i < 4; i++) { const x = Math.cos((i + 0.5) * Math.PI / 2), z = Math.sin((i + 0.5) * Math.PI / 2); c.add(wire(`fx-rope${i}`, [[x * 0.07, -0.19, z * 0.07], [x * 0.046, -0.28, z * 0.046]], 0.004, 2), DEEP, [0, 0, 0], { finish: GLOSS }); }
  c.puff("#ffb03b", [0, -0.235, 0], [0.018, 0.03, 0.018], LIT).add(heart(), ROSE, [0, 0.02, 0.165], { scale: [0.055, 0.055, 0.04], finish: GLOSS });
  return c.build();
});
function Airship({ night }: SpecialProps) {
  const ship = useRef<T.Group>(null);
  useMotion((t) => {
    // the arc follows the curve of the glass
    const a = t * 0.3 - 0.9, x = Math.sin(a);
    ship.current?.position.set(x * 0.34, 0.68 - x * x * 0.1 + Math.sin(t * 0.8) * 0.02, 0.4 + Math.cos(a) * 0.06);
    ship.current?.rotation.set(0, Math.sin(t * 0.3) * 0.5, Math.sin(t * 0.7) * 0.06);
  });
  return <group ref={ship} scale={0.72}><Piece geo={airship()} night={night} /></group>;
}

/* ------------------------------------------------------------------ card: folded cranes */

/** Flat facets with a crease between them, like folded paper. */
const folded = (key: string, faces: number[][], color: string) => once(key, () => {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(faces.flat(), 3));
  g.computeVertexNormals();
  return new Clay().add(g, color, [0, 0, 0], { finish: SATIN }).build();
});
const craneBody = () => folded("fx-crane", [
  [0.3, 0, 0, 0, 0.17, 0, 0, 0, 0.09], [0.3, 0, 0, 0, 0, -0.09, 0, 0.17, 0], [-0.3, 0, 0, 0, 0, 0.09, 0, 0.17, 0], [-0.3, 0, 0, 0, 0.17, 0, 0, 0, -0.09],
  [0.3, 0, 0, 0, 0, 0.09, 0, -0.1, 0], [0.3, 0, 0, 0, -0.1, 0, 0, 0, -0.09], [-0.3, 0, 0, 0, -0.1, 0, 0, 0, 0.09], [-0.3, 0, 0, 0, 0, -0.09, 0, -0.1, 0],
  // neck and beak, then the tail
  [0.16, 0.02, 0.03, 0.26, -0.02, 0, 0.46, 0.38, 0], [0.16, 0.02, -0.03, 0.46, 0.38, 0, 0.26, -0.02, 0], [0.46, 0.38, 0, 0.4, 0.3, 0.012, 0.64, 0.27, 0], [0.46, 0.38, 0, 0.64, 0.27, 0, 0.4, 0.3, -0.012],
  [-0.16, 0.02, 0.03, -0.62, 0.34, 0, -0.26, -0.02, 0], [-0.16, 0.02, -0.03, -0.26, -0.02, 0, -0.62, 0.34, 0],
], "#ffcf56");
const craneWing = () => folded("fx-crane-wing", [[0.17, 0.05, 0, -0.17, 0.05, 0, 0.0, 0.08, 0.36], [-0.17, 0.05, 0, -0.14, 0.02, 0.62, 0.0, 0.08, 0.36], [0.17, 0.05, 0, 0.0, 0.08, 0.36, -0.14, 0.02, 0.62]], "#ffe08a");
function Crane({ i, night, open }: { i: number; night?: boolean; open?: boolean }) {
  const apart = useRef(open ? 1 : 0);
  const bird = useRef<T.Group>(null), near = useRef<T.Group>(null), far = useRef<T.Group>(null);
  useMotion((t) => {
    const s = i % 2 ? -1 : 1, d = t * 0.5 + i * 2.1;
    // along the edges of the card, never over the words; the open card is twice as wide, so they leave for its rims
    apart.current += ((open ? 1 : 0) - apart.current) * 0.08;
    const k = apart.current, x = [0.7, -0.7, 0.7][i] + ([1.05, -1.05, -1][i] - [0.7, -0.7, 0.7][i]) * k, y = [0.82, -0.78, 0.1][i] + ([1.2, -1.2, 1.26][i] - [0.82, -0.78, 0.1][i]) * k;
    bird.current?.position.set(x + Math.sin(d) * 0.07, y + Math.sin(d * 1.7) * (0.07 - k * 0.03), 0.32 - k * 0.2);
    bird.current?.rotation.set(0.35, s > 0 ? Math.PI - 0.35 : 0.35, Math.sin(d * 1.3) * 0.12);
    const flap = Math.sin(t * 3.4 + i * 2) * 0.55 - 0.35;
    near.current!.rotation.x = flap;
    far.current!.rotation.x = -flap;
  });
  return (
    <group ref={bird} scale={[0.3, 0.26, 0.2][i]}>
      <Piece geo={craneBody()} night={night} />
      <group ref={near}><Piece geo={craneWing()} night={night} /></group>
      <group ref={far}><group scale={[1, 1, -1]}><Piece geo={craneWing()} night={night} /></group></group>
    </group>
  );
}
const Cranes = ({ night, open }: SpecialProps) => <>{[0, 1, 2].map((i) => <Crane key={i} i={i} night={night} open={open} />)}</>;

/* ------------------------------------------------------------------ jar: crescent moon */

const crescent = () => once("fx-crescent", () => {
  const s = new T.Shape(), n = 40;
  // an outer circle and a smaller one cut from its right side, meeting at two rounded tips
  for (let i = 0; i <= n; i++) { const a = 0.75 + (i / n) * (TAU - 1.5); const p = [Math.cos(a), Math.sin(a)] as const; if (i) s.lineTo(...p); else s.moveTo(...p); }
  const tip = [Math.cos(0.75), Math.sin(0.75)], cx = 0.52, r = Math.hypot(tip[0] - cx, tip[1]), from = Math.atan2(tip[1], tip[0] - cx);
  for (let i = 1; i < n; i++) { const a = -from - (i / n) * (TAU - 2 * from); s.lineTo(cx + Math.cos(a) * r, Math.sin(a) * r); }
  const g = new T.ExtrudeGeometry(s, { depth: 0.1, bevelThickness: 0.12, bevelSize: 0.07, bevelSegments: 5, curveSegments: 1 });
  g.translate(0, 0, -0.05);
  return new Clay().add(g, GOLD, [0, 0, 0], { scale: 0.25, finish: GLOSS })
    .add(wire("fx-hang", [[0.13, -0.17, 0], [0.13, -0.27, 0]], 0.004, 2), DEEP, [0, 0, 0], { finish: GLOSS }).build();
});
const hung = () => once("fx-hung", () => new Clay().add(star(), GOLD, [0, 0, 0], { scale: 0.055, finish: GLOSS }).add(star(), PALE, [0, 0, 0.005], { scale: [0.03, 0.03, 0.052], finish: LIT }).build());
const thread = () => once("fx-thread", () => new Clay().add(tube(0.003, 0.003, 6), DEEP, [0, -0.5, 0], { finish: GLOSS }).build());
function Moon({ night }: SpecialProps) {
  const all = useRef<T.Group>(null), stars = useRef<T.Group>(null);
  useMotion((t) => {
    all.current?.position.set(0, Math.sin(t * 0.9) * 0.025, 0);
    all.current?.rotation.set(0, Math.sin(t * 0.5) * 0.3, -0.25 + Math.sin(t * 0.7) * 0.04);
    stars.current?.children.forEach((s, i) => { s.rotation.z = 0.25 + Math.sin(t * 1.2 + i * 1.7) * 0.12; });
  });
  return (
    <group ref={all}>
      <Piece geo={crescent()} night={night} />
      <group ref={stars}>
        {([[-0.12, -0.2, 0.17], [0.02, -0.26, 0.1], [0.13, -0.19, 0.2]] as const).map(([x, y, long]) => (
          <group key={x} position={[x, y, 0]}>
            <group scale={[1, long, 1]}><Piece geo={thread()} night={night} /></group>
            <group position={[0, -long - 0.05, 0]}><Piece geo={hung()} night={night} /></group>
          </group>
        ))}
      </group>
      <Sparks count={14} size={0.06} color="#ffd257" place={(i, t, out) => {
        const a = i * 2.4;
        out.set(Math.cos(a) * (0.32 + (i % 3) * 0.05), Math.sin(a) * 0.32 - 0.05, 0.05);
        return Math.max(0, Math.sin(t * 1.6 + i * 2.3)) * 0.8;
      }} />
    </group>
  );
}

/* ------------------------------------------------------------------ plant: rainbow and clouds */

const BANDS = ["#ff8f9f", "#ffb877", "#ffe07a", "#9fe0ae", "#8fcbff", "#c3a6ff"];
const rainbow = () => once("fx-rainbow", () => {
  const c = new Clay();
  BANDS.forEach((color, i) => {
    const r = 1 - i * 0.075;
    c.add(hoop(0.04 / r, 64, Math.PI), color, [0, 0, 0], { scale: [r, r, r * 1.2], finish: SATIN });
  });
  return c.add(hoop(0.018, 64, Math.PI), GOLD, [0, 0, 0], { scale: 1.05, finish: GLOSS }).build();
});
const cloud = () => once("fx-cloud", () => new Clay().puff("#ffffff", [0, 0, 0], [0.2, 0.15, 0.15]).puff("#ffffff", [0.18, -0.03, 0.02], [0.15, 0.11, 0.12]).puff("#ffffff", [-0.18, -0.04, 0.02], [0.14, 0.1, 0.12]).puff("#ffffff", [0.05, -0.06, 0.08], [0.22, 0.08, 0.1])
  .add(star(), GOLD, [0.02, -0.02, 0.17], { scale: 0.055, finish: GLOSS }).build());
function Rainbow({ night }: SpecialProps) {
  const clouds = useRef<T.Group>(null);
  useMotion((t) => clouds.current?.children.forEach((c, i) => c.position.set((i ? -0.86 : 0.86) + Math.sin(t * 0.5 + i * 2) * 0.03, 0.02 + Math.sin(t * 0.9 + i * 2.4) * 0.025, 0.1)));
  return (
    <>
      <Piece geo={rainbow()} night={night} />
      <group ref={clouds}><group><Piece geo={cloud()} night={night} /></group><group><Piece geo={cloud()} night={night} /></group></group>
      <Sparks count={16} size={0.08} color="#ffd257" place={(i, t, out) => {
        const a = (i / 15) * Math.PI;
        out.set(Math.cos(a) * 1.08, Math.sin(a) * 1.08, 0.06);
        return Math.max(0, Math.sin(t * 1.5 + i * 2.1)) * 0.8;
      }} />
    </>
  );
}

/* ------------------------------------------------------------------ */

const ITEM: Record<SpecialType, ComponentType<SpecialProps>> = {
  bouquet: Butterflies, cake: Sparkler, crochet: HeartBalloon, photobooth: HeartSign, ask: Comet, christmas: Ride, snowglobe: Airship, card: Cranes, jar: Moon, grow: Rainbow,
};
export default function Item({ type, position, scale, night, open }: SpecialProps & { type: SpecialType }) {
  const It = ITEM[type];
  return <group position={position} scale={scale} name="forever-item"><It night={night} open={open} /></group>;
}
