"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  SPRINKLES, TOPPER_BY_ID, candleList, clampTop, radiusAt, tierLayout,
  type CakeDoc, type CandleGift, type CandleSpec, type Piping, type SprinkleKind, type Topper, type TopperKind,
} from "@/lib/cake";
import { loadImage } from "@/lib/stripRender";
import { bowGeometry } from "../bouquet/ribbon";
import { ClipCtx, Glow, Mat, NO_SHADOW, SELECT_GLOW, type Clip, type Finish } from "../three/look";
import { ball, heartPoints, merge, petal, starPoints } from "../three/shapes";
import { creamStrokes, dollop, dripGeometry, dropFlower, paintTier, tierGeometry } from "./cream";
import {
  CANDLE_H, CHARM_H, SPRINKLE_FINISH, boardParts, candleCharm, candleStripes, cookieGeometry, cookieText, digitGeometry, digitTop, flameGeometry, glowTexture,
  perimeter, photoTexture, placeMatrix, sparkTexture, spiralCandle, sprinkleGeometry, stickCandle, surface, taperCandle, writingTexture, type TierInfo,
} from "./parts";
import { plate, topperParts } from "./toppers";

export { ClipCtx, type Clip };

/* ------------------------------------------------------------------ candles */

function Flame({ lit, blow, seed, spark }: { lit: boolean; blow?: React.RefObject<number>; seed: number; spark?: boolean }) {
  const burst = useRef<THREE.SpriteMaterial[]>([]);
  const g = useRef<THREE.Group>(null);
  const k = useRef(lit ? 1 : 0);
  const [smoke, setSmoke] = useState(0);
  const wasLit = useRef(lit);
  useEffect(() => {
    if (wasLit.current && !lit) setSmoke((s) => s + 1);
    wasLit.current = lit;
  }, [lit]);
  useFrame((st, dt) => {
    if (!g.current) return;
    k.current += ((lit ? 1 : 0) - k.current) * Math.min(1, dt * (lit ? 4 : 14));
    const t = st.clock.elapsedTime + seed;
    const b = blow?.current ?? 0;
    const f = 1 + Math.sin(t * 13) * 0.06 + Math.sin(t * 7.3) * 0.05;
    g.current.scale.set(k.current * (1 - b * 0.3), k.current * f * (1 - b * 0.45), k.current);
    g.current.rotation.z = Math.sin(t * 3.1) * 0.06 - b * 0.9;
    g.current.visible = k.current > 0.02;
    // two bursts that jump to a new angle many times a second
    burst.current.forEach((m, i) => { if (m) m.rotation = Math.floor(t * (i ? 15 : 19)) * 2.4; });
  });
  return (
    <>
      <group ref={g}>
        {spark ? [0.46, 0.3].map((size, i) => (
          <sprite key={size} scale={[size, size, 1]}>
            <spriteMaterial ref={(m) => { if (m) burst.current[i] = m; }} map={sparkTexture()} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        )) : (
          <>
            <mesh geometry={flameGeometry()}>
              <Glow color="#FFA43A" glow={3} />
            </mesh>
            <mesh geometry={flameGeometry()} scale={[0.55, 0.6, 0.55]} position={[0, 0.004, 0]}>
              <Glow color="#FFF3C4" glow={4} />
            </mesh>
            <sprite scale={[0.16, 0.2, 1]} position={[0, 0.035, 0]}>
              <spriteMaterial map={glowTexture()} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
          </>
        )}
      </group>
      {smoke > 0 && <Smoke key={smoke} />}
    </>
  );
}

function Smoke() {
  const g = useRef<THREE.Group>(null);
  const t0 = useRef<number | null>(null);
  useFrame((st) => {
    if (!g.current) return;
    if (t0.current === null) t0.current = st.clock.elapsedTime;
    const t = st.clock.elapsedTime - t0.current;
    g.current.children.forEach((c, i) => {
      const m = c as THREE.Mesh;
      const tt = Math.max(0, t - i * 0.12);
      m.position.set(Math.sin(tt * 3 + i) * 0.02, 0.02 + tt * 0.22, 0);
      m.scale.setScalar(0.4 + tt * 1.2);
      (m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.45 - tt * 0.35);
    });
  });
  return (
    <group ref={g}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.018, 12, 8]} />
          <meshBasicMaterial color="#B9B3C4" transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

const Candle = memo(function Candle({ spec, tier, shape, lit, melt, blow }: {
  spec: CandleSpec; tier: TierInfo; shape: CakeDoc["shape"]; lit: boolean; melt: number; blow?: React.RefObject<number>;
}) {
  const { pos } = surface(shape, tier, 0, spec.u, spec.v);
  const seed = spec.id.charCodeAt(1) * 1.7 + spec.u * 9;
  if (spec.type === "digit") {
    const [wx, wy] = digitTop(spec.ch ?? "0");
    return (
      <group position={pos}>
        <mesh geometry={digitGeometry(spec.ch ?? "0")}>
          <Mat color={spec.color} vertexColors finish="wax" />
        </mesh>
        <mesh position={[wx, wy + 0.012, 0]}>
          <cylinderGeometry args={[0.003, 0.0035, 0.03, 8]} />
          <Mat color="#5A4A44" />
        </mesh>
        <group position={[wx, wy + 0.026, 0]}>
          <Flame lit={lit} blow={blow} seed={seed} />
        </group>
      </group>
    );
  }
  const { type } = spec, charm = type === "heart" || type === "star" ? type : null, spark = type === "sparkler";
  const h = CANDLE_H * { stick: 1, spiral: 0.9, taper: 1.35, heart: 0.72, star: 0.72, sparkler: 1.25 }[type] * melt;
  const tip = h + (charm ? CHARM_H : 0);
  return (
    <group position={pos}>
      <mesh geometry={type === "spiral" ? spiralCandle() : type === "taper" || spark ? taperCandle() : stickCandle()} scale={spark ? [0.3, h, 0.3] : charm ? [0.55, h, 0.55] : [1, h, 1]}>
        {type === "stick" ? <Mat map={candleStripes(spec.color)} finish="wax" /> : <Mat color={charm ? "#FFFFFF" : spark ? "#B9B3AE" : spec.color} finish={spark ? "metal" : "wax"} />}
      </mesh>
      {type === "taper" && (
        // the lower half is dipped in gold
        <mesh geometry={taperCandle()} scale={[1.07, h * 0.42, 1.07]}><Mat color="#FFD98A" finish="metal" /></mesh>
      )}
      {charm && <mesh geometry={candleCharm(charm)} position={[0, h - 0.004, 0]}><Mat color={spec.color} finish="wax" /></mesh>}
      {melt < 0.98 && !charm && !spark && (
        <mesh position={[0, h, 0]} scale={type === "taper" ? [0.5, 0.3, 0.5] : [1, 0.35, 1]}>
          <sphereGeometry args={[0.024, 16, 10]} />
          <Mat color={spec.color} finish="wax" />
        </mesh>
      )}
      {!spark && (
        <mesh position={[0, tip + 0.012, 0]}>
          <cylinderGeometry args={[0.003, 0.0035, 0.026, 8]} />
          <Mat color="#5A4A44" />
        </mesh>
      )}
      <group position={[0, tip + (spark ? 0 : 0.024), 0]}>
        <Flame lit={lit} blow={blow} seed={seed} spark={spark} />
      </group>
    </group>
  );
});

/* ------------------------------------------------------------------ instanced decorations */

interface Inst { m: THREE.Matrix4; color: string }

const roomFor = (n: number) => 2 ** Math.ceil(Math.log2(Math.max(8, n)));
function Instances({ geo, items, finish = "frosting", side, onDown }: {
  geo: THREE.BufferGeometry; items: Inst[]; finish?: Finish; side?: THREE.Side; onDown?: (e: ThreeEvent<PointerEvent>, i: number) => void;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  // room to grow, so spraying or placing more does not start a new mesh every time
  const room = roomFor(items.length);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    im.layers.set(NO_SHADOW);
    const c = new THREE.Color();
    items.forEach((it, i) => {
      im.setMatrixAt(i, it.m);
      im.setColorAt(i, c.set(it.color));
    });
    im.count = items.length;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
  }, [items, room]);
  if (!items.length) return null;
  return (
    <instancedMesh key={room} ref={ref} args={[geo, undefined, room]} frustumCulled={false}
      onPointerDown={onDown ? (e) => e.instanceId !== undefined && onDown(e, e.instanceId) : undefined}>
      <Mat finish={finish} side={side} vertexColors={!!geo.attributes.color} />
    </instancedMesh>
  );
}

function pipingInstances(doc: Pick<CakeDoc, "shape">, tiers: TierInfo[], list: Piping[]) {
  const byTip = new Map<string, Inst[]>();
  const tubes: { geo: THREE.BufferGeometry; color: string }[] = [];
  const push = (tip: string, it: Inst) => {
    const arr = byTip.get(tip) ?? [];
    arr.push(it);
    byTip.set(tip, arr);
  };
  for (const p of list) {
    const tier = tiers[p.tier];
    if (!tier) continue;
    const pts: THREE.Vector3[] = [];
    const normals: THREE.Vector3[] = [];
    for (let i = 0; i + 1 < p.pts.length; i += 2) {
      const s = surface(doc.shape, tier, p.face, p.pts[i], p.pts[i + 1]);
      pts.push(s.pos.add(s.normal.clone().multiplyScalar(0.004)));
      normals.push(s.normal);
    }
    if (p.tip === "round" && pts.length > 1) {
      const lifted = pts.map((v, i) => v.clone().add(normals[i].clone().multiplyScalar(0.012)));
      tubes.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lifted), Math.min(500, lifted.length * 4), 0.021, 12, false), color: p.color });
      continue;
    }
    pts.forEach((pos, i) => {
      const next = pts[Math.min(pts.length - 1, i + 1)], prev = pts[Math.max(0, i - 1)];
      const tan = next.clone().sub(prev);
      if (tan.lengthSq() < 1e-8) tan.set(Math.cos(i * 2.4), 0, Math.sin(i * 2.4));
      push(p.tip, { m: placeMatrix(pos, normals[i], tan, 1, p.tip === "rosette" ? i * 1.3 : 0), color: p.color });
    });
  }
  return { byTip, tubes };
}

function borderInstances(doc: Pick<CakeDoc, "shape" | "border">, tiers: TierInfo[]) {
  const out = new Map<string, Inst[]>();
  const add = (kind: string, it: Inst) => out.set(kind, [...(out.get(kind) ?? []), it]);
  const { top, bottom, color } = doc.border;
  // most dollops sit side by side; wide ones need more room
  const gap = (kind: string) => ({ swirl: 1.7, flower: 1.45, cloud: 1.3, heart: 1.25, leaf: 1.25 })[kind] ?? 1;
  tiers.forEach((t, ti) => {
    if (top !== "none") {
      for (const { p, t: tg } of perimeter(doc.shape, t.r * 0.93, (top === "ruffle" ? 0.07 : 0.065) * gap(top))) {
        const pos = new THREE.Vector3(p.x, t.y + t.h, p.y);
        add(top, { m: placeMatrix(pos, new THREE.Vector3(0, 1, 0), new THREE.Vector3(tg.x, 0, tg.y), top === "ruffle" ? 0.8 : 0.9), color });
      }
    }
    if (bottom !== "none") {
      for (const { p, t: tg } of perimeter(doc.shape, t.r * 0.99, 0.075 * gap(bottom))) {
        const out3 = new THREE.Vector3(tg.y, 0, -tg.x);
        if (out3.dot(new THREE.Vector3(p.x, 0, p.y)) < 0) out3.negate();
        const pos = new THREE.Vector3(p.x, t.y + 0.012, p.y).add(out3.clone().multiplyScalar(0.012));
        const n = out3.clone().multiplyScalar(0.8).add(new THREE.Vector3(0, 0.6, 0)).normalize();
        add(bottom, { m: placeMatrix(pos, n, new THREE.Vector3(tg.x, 0, tg.y), ti === 0 ? 1.1 : 0.9), color });
      }
    }
  });
  return out;
}

function sideInstances(doc: Pick<CakeDoc, "shape" | "side">, tiers: TierInfo[]) {
  const kind = doc.side.kind;
  const items: Inst[] = [], batches: Batch[] = [], extra = { a: [] as Inst[], b: [] as Inst[] };
  if (kind === "none") return batches;
  const color = doc.side.color;
  tiers.forEach((t) => {
    const ring = perimeter(doc.shape, t.r, 0.02);
    const N = ring.length;
    const at = (i: number, frac: number, out = 0.012) => {
      const { p, t: tg } = ring[((i % N) + N) % N];
      const o = new THREE.Vector3(tg.y, 0, -tg.x);
      if (o.dot(new THREE.Vector3(p.x, 0, p.y)) < 0) o.negate();
      return { pos: new THREE.Vector3(p.x, t.y + frac * t.h, p.y).add(o.clone().multiplyScalar(out)), n: o, tg: new THREE.Vector3(tg.x, 0, tg.y) };
    };
    if (kind === "swag") {
      const per = Math.max(6, Math.round(N / 16));
      for (let i = 0; i < N; i++) {
        const f = (i % per) / per;
        const s = at(i, 0.82 - Math.sin(f * Math.PI) * 0.28);
        items.push({ m: placeMatrix(s.pos, s.n, s.tg, 0.55), color });
      }
    } else if (kind === "spiral") {
      const lines = Math.max(8, Math.round(N / 14));
      for (let l = 0; l < lines; l++)
        for (let k = 0; k < 7; k++) {
          const s = at(Math.round((l / lines) * N + k * 1.6), 0.12 + k * 0.13);
          items.push({ m: placeMatrix(s.pos, s.n, s.tg, 0.6), color });
        }
    } else if (kind === "dots") {
      for (let row = 0; row < 3; row++)
        for (let i = row % 2 ? 4 : 0; i < N; i += 8) {
          const s = at(i, 0.25 + row * 0.25);
          items.push({ m: placeMatrix(s.pos, s.n, s.tg, 0.55), color });
        }
    } else if (kind === "hearts") {
      for (let i = 0; i < N; i += 14) {
        const s = at(i, 0.5, 0.008);
        items.push({ m: placeMatrix(s.pos, s.n, s.tg, 1), color });
      }
    } else if (kind === "pearls" || kind === "bows") {
      // garlands between evenly spaced points; pearls swell towards the middle of each swag
      const swags = Math.max(5, Math.round(N / 20));
      for (const [drop, big] of kind === "pearls" ? [[0.16, 0.72], [0.34, 1]] : [[0.26, 0.8]])
        for (let k = 0; k < swags * 11; k++) {
          const f = (k % 11) / 11, bow = Math.sin(f * Math.PI), s = at(Math.round((k / (swags * 11)) * N), 0.86 - bow * drop, 0.014);
          items.push({ m: placeMatrix(s.pos, s.n, s.tg, (0.34 + 0.24 * bow) * big), color: kind === "pearls" ? color : "#FFFFFF" });
        }
      for (let k = 0; k < swags; k++) { const s = at(Math.round((k / swags) * N), 0.86, 0.02); extra.a.push({ m: placeMatrix(s.pos, s.n, s.tg, 1), color }); }
    } else if (kind === "flowers") {
      for (let row = 0; row < 3; row++) for (let i = row % 2 ? 7 : 0, k = 0; i < N; i += 14, k++) {
        const s = at(i, 0.22 + row * 0.28, 0.004), size = 0.72 + 0.28 * (((k + row) * 7) % 3) / 2;
        items.push({ m: placeMatrix(s.pos, s.n, s.tg, size, k), color });
        extra.a.push({ m: placeMatrix(s.pos.clone().addScaledVector(s.n, 0.017 * size), s.n, s.tg, size), color: "#FFD45C" });
        if ((k + row) % 2) extra.b.push({ m: placeMatrix(s.pos, s.n, s.tg, size, k * 2.1), color: "#86B97A" });
      }
    } else if (kind === "stars") {
      for (let row = 0; row < 3; row++) for (let i = row % 2 ? 6 : 0, k = 0; i < N; i += 12, k++) {
        const s = at(i, 0.24 + row * 0.27, 0.004);
        items.push({ m: placeMatrix(s.pos, s.n, s.tg, [1, 0.62, 0.8][(k + row) % 3], 0.25 * Math.sin(k * 5 + row)), color });
      }
    } else if (kind === "frills") {
      for (const row of [0.62, 0.36, 0.1]) for (const { p, t: tg } of perimeter(doc.shape, t.r, 0.074)) {
        const o = new THREE.Vector3(tg.y, 0, -tg.x);
        if (o.dot(new THREE.Vector3(p.x, 0, p.y)) < 0) o.negate();
        items.push({ m: placeMatrix(new THREE.Vector3(p.x, t.y + row * t.h, p.y).addScaledVector(o, 0.002), o.clone().multiplyScalar(0.42).setY(0.9), new THREE.Vector3(tg.x, 0, tg.y), 0.9), color });
      }
    } else if (kind === "vine") {
      const turns = Math.max(4, Math.round(N / 30));
      for (let i = 0; i < N; i += 2) {
        const a = (i / N) * turns * Math.PI * 2, s = at(i, 0.5 + 0.2 * Math.sin(a), 0.006), up = Math.cos(a) * 0.5;
        const along = s.tg.clone().multiplyScalar(Math.cos(up)).setY(Math.sin(up));
        extra.b.push({ m: placeMatrix(s.pos, s.n, along, 0.85 + 0.2 * Math.sin(i * 2.7), (i % 4 ? 0.8 : -0.8) + 1.57), color: i % 3 ? "#7DB074" : "#9CC78B" });
        if (i % 8 === 0) { items.push({ m: placeMatrix(s.pos.clone().addScaledVector(s.n, 0.006), s.n, s.tg, 1, i), color }); extra.a.push({ m: placeMatrix(s.pos.clone().addScaledVector(s.n, 0.02), s.n, s.tg, 0.8), color: "#FFD45C" }); }
      }
    }
  });
  const flowery = kind === "flowers" || kind === "vine";
  batches.push({ geo: SIDE_SHAPE[kind](), items, finish: kind === "pearls" || kind === "bows" ? "pearl" : "frosting" });
  if (extra.a.length) batches.push(flowery ? { geo: sideShape("eye", () => merge([ball(0.0125, 0, 0, 0, 10)])), items: extra.a, finish: "frosting" }
    : kind === "bows" ? { geo: sideShape("bow", () => onSide(bowGeometry().clone().scale(0.22, 0.22, 0.22))), items: extra.a, finish: "satin" } : { geo: dollop("pearl"), items: extra.a, finish: "pearl" });
  if (extra.b.length) batches.push({ geo: sideShape("leaf", () => petal({ w: 0.021, len: 0.062, cup: 0.35, curl: 0.35, tip: "point", segU: 4, segV: 5, shadeBase: 0.75 }).rotateX(Math.PI / 2 - 0.25).translate(0, 0.002, 0)), items: extra.b, finish: "leaf" });
  return batches;
}

interface Batch { geo: THREE.BufferGeometry; items: Inst[]; finish: Finish; side?: THREE.Side }
const sideShapes = new Map<string, THREE.BufferGeometry>();
const sideShape = (key: string, make: () => THREE.BufferGeometry) => {
  let g = sideShapes.get(key);
  if (!g) sideShapes.set(key, (g = make()));
  return g;
};
/** Turn a shape that faces +Z so it lies on the side of the cake, upright. */
const onSide = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2).rotateY(Math.PI);
const SIDE_SHAPE: Record<Exclude<CakeDoc["side"]["kind"], "none">, () => THREE.BufferGeometry> = {
  swag: () => dollop("bead"), dots: () => dollop("bead"), pearls: () => dollop("bead"), bows: () => dollop("bead"), spiral: () => dollop("star"), frills: () => dollop("ruffle"),
  hearts: () => sideShape("heart", () => onSide(plate(heartPoints(0.045, 48), 0.008, 0.006, 0.9, 4).translate(0, 0, 0.004))),
  stars: () => sideShape("star", () => onSide(plate(starPoints(0.05, 5, 0.5), 0.007, 0.006, 0.9, 4).translate(0, 0, 0.004))),
  flowers: () => sideShape("flower", () => dropFlower(0.046)), vine: () => sideShape("flower", () => dropFlower(0.046)),
};

/* ------------------------------------------------------------------ toppers / text / photo */

const GROW = 1.6;
const topperColor = (t: Topper) => t.color ?? TOPPER_BY_ID[t.kind].colors?.[0] ?? "#FFFFFF";

/** The topper being edited, breathing and glowing. */
function PickedTopper({ t, tier, shape, onDown }: { t: Topper; tier: TierInfo; shape: CakeDoc["shape"]; onDown?: (e: ThreeEvent<PointerEvent>, id: string) => void }) {
  const { pos } = surface(shape, tier, 0, t.u, t.v);
  const g = useRef<THREE.Group>(null);
  useFrame((st) => g.current?.scale.setScalar(t.scale * GROW * (1.1 + Math.sin(st.clock.elapsedTime * 6) * 0.04)));
  return (
    <group ref={g} position={pos} rotation={[0, -t.rot, 0]} onPointerDown={onDown ? (e) => onDown(e, t.id) : undefined}>
      {topperParts(t.kind).map((p, i) => (
        <mesh key={i} geometry={p.geo}>
          <Mat color={p.main ? topperColor(t) : p.color} vertexColors finish={p.finish} emissive={SELECT_GLOW} emissiveIntensity={0.3} />
        </mesh>
      ))}
    </group>
  );
}

/** All toppers of one kind, one draw per material. */
const Toppers = memo(function Toppers({ kind, list, tiers, shape, onDown }: {
  kind: TopperKind; list: Topper[]; tiers: TierInfo[]; shape: CakeDoc["shape"]; onDown?: (e: ThreeEvent<PointerEvent>, id: string) => void;
}) {
  const parts = topperParts(kind);
  const items = useMemo(() => {
    const at = list.map((t) => new THREE.Matrix4().compose(surface(shape, tiers[t.tier], 0, t.u, t.v).pos, new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, -t.rot), new THREE.Vector3().setScalar(t.scale * GROW)));
    return parts.map((p) => at.map((m, i) => ({ m, color: p.main ? topperColor(list[i]) : p.color })));
  }, [parts, list, tiers, shape]);
  return parts.map((p, i) => <Instances key={i} geo={p.geo} items={items[i]} finish={p.finish} onDown={onDown && ((e, n) => list[n] && onDown(e, list[n].id))} />);
});

function groupToppers(list: Topper[], tiers: number, skip?: string | null) {
  const by = new Map<TopperKind, Topper[]>();
  for (const t of list) if (t.id !== skip && t.tier < tiers) by.set(t.kind, [...(by.get(t.kind) ?? []), t]);
  return [...by];
}

function Writing({ doc, tier }: { doc: CakeDoc; tier: TierInfo }) {
  const { text, color, font, u, v, size } = doc.writing;
  const [fontsReady, setFontsReady] = useState(0);
  useEffect(() => {
    document.fonts?.ready.then(() => setFontsReady((n) => n + 1));
  }, [font]);
  const tex = useMemo(() => (text.trim() ? writingTexture(text.trim().slice(0, 40), color, font) : null), [text, color, font, fontsReady]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => tex?.tex.dispose(), [tex]);
  if (!tex) return null;
  const maxW = tier.r * 1.5;
  const h = Math.min(0.2 * size * tier.r / 0.78 + 0.04, maxW / tex.aspect);
  const { pos } = surface(doc.shape, tier, 0, u, v);
  return (
    <mesh position={[pos.x, pos.y + 0.006, pos.z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
      <planeGeometry args={[h * tex.aspect, h]} />
      <Mat map={tex.tex} transparent finish="frosting" />
    </mesh>
  );
}

function Cookie({ doc, tier }: { doc: CakeDoc; tier: TierInfo }) {
  const { text, shape, color } = doc.cookie;
  const [fontsReady, setFontsReady] = useState(0);
  useEffect(() => {
    document.fonts?.ready.then(() => setFontsReady((n) => n + 1));
  }, []);
  const tex = useMemo(() => (text.trim() ? cookieText(text.trim().slice(0, 14), shape) : null), [text, shape, fontsReady]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => tex?.dispose(), [tex]);
  if (!tex) return null;
  const { base, icing, bottom } = cookieGeometry(shape);
  const w = Math.min(0.62, tier.r * 0.9);
  const back = -radiusAt(doc.shape, -Math.PI / 2) * tier.r * 0.5;
  return (
    <group position={[0, tier.y + tier.h + 0.1 - bottom * w, back]} rotation={[-0.12, 0, 0]}>
      <group scale={w}>
        <mesh geometry={base}><Mat color="#D9A066" finish="cookie" /></mesh>
        <mesh geometry={icing}><Mat color={color} finish="frosting" /></mesh>
        <mesh position={[0, 0, 0.0475]}>
          <planeGeometry args={[1, 0.5]} />
          <Mat map={tex} transparent finish="frosting" />
        </mesh>
      </group>
      {[-w * 0.2, w * 0.2].map((x) => (
        <mesh key={x} position={[x, bottom * w + 0.02, -0.004]}>
          <cylinderGeometry args={[0.006, 0.006, 0.26, 10]} />
          <Mat color="#F5EBDD" />
        </mesh>
      ))}
    </group>
  );
}

function Photo({ url, doc, tier }: { url: string; doc: CakeDoc; tier: TierInfo }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    let t: THREE.Texture | null = null;
    loadImage(url).then((img) => {
      if (!alive) return;
      t = photoTexture(img, doc.shape);
      setTex(t);
    }).catch(() => {});
    return () => {
      alive = false;
      t?.dispose();
    };
  }, [url, doc.shape]);
  if (!tex) return null;
  const s = tier.r * 1.25;
  return (
    <mesh position={[0, tier.y + tier.h + 0.004, -0.02 * tier.r]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={[s, s]} />
      <Mat map={tex} transparent finish="frosting" />
    </mesh>
  );
}

/* ------------------------------------------------------------------ the cake */

const useDispose = (list: THREE.BufferGeometry[]) => useEffect(() => () => list.forEach((g) => g.dispose()), [list]);

export interface CakeModelProps {
  doc: CakeDoc;
  friends?: { name: string; flower: CandleGift }[];
  /** ids of candles that are lit (default: all) */
  lit?: Set<string> | null;
  melt?: number;
  blow?: React.RefObject<number>;
  showCandles?: boolean;
  showBoard?: boolean;
  /** draw the pedestal of the cake stand */
  foot?: boolean;
  selectedTopper?: string | null;
  /** live preview of a stroke / spray being drawn */
  draftPiping?: Piping | null;
  draftSprinkles?: CakeDoc["sprinkles"][number] | null;
  onSurface?: (e: ThreeEvent<PointerEvent>, tier: number, kind: "down" | "move") => void;
  onTopperDown?: (e: ThreeEvent<PointerEvent>, id: string) => void;
}

export default function CakeModel({
  doc, friends, lit, melt = 1, blow, showCandles = true, showBoard = true, foot = false, selectedTopper, draftPiping, draftSprinkles, onSurface, onTopperDown,
}: CakeModelProps) {
  // Dragging replaces the document many times a second: every part below only depends on the fields it is made from.
  const { shape, size, height, frost, flavor, filling, border, side: sideOf, boardStyle } = doc, count = doc.tiers, dripping = !!doc.drip;
  const tiers = useMemo(() => tierLayout({ size, tiers: count, height }), [size, count, height]);
  const bare = useMemo(() => tiers.map((t) => tierGeometry(shape, t.r, t.h, frost.style)), [tiers, shape, frost.style]);
  const tierGeos = useMemo(() => bare.map((g, i) => paintTier(g.clone(), { frost, flavor, filling }, tiers[i].h)), [bare, tiers, frost, flavor, filling]);
  const dripGeos = useMemo(() => (dripping ? tiers.map((t, i) => dripGeometry(shape, t.r, t.h, 7 + i * 13)) : []), [tiers, dripping, shape]);
  const board = useMemo(() => boardParts(shape, tiers[0].r, boardStyle, foot), [shape, tiers, boardStyle, foot]);
  // with a drip the top is covered by a few mm of ganache: everything on top sits on it, not inside it
  const deco = useMemo(() => (dripping ? tiers.map((t) => ({ ...t, y: t.y + 0.008 })) : tiers), [tiers, dripping]);
  useDispose(tierGeos);
  useDispose(dripGeos);
  useEffect(() => () => board.forEach((p) => p.geo.dispose()), [board]);

  const piping = useMemo(() => pipingInstances({ shape }, deco, draftPiping ? [...doc.piping, draftPiping] : doc.piping), [shape, deco, doc.piping, draftPiping]);
  useEffect(() => () => piping.tubes.forEach((t) => t.geo.dispose()), [piping]);
  const borders = useMemo(() => borderInstances({ shape, border }, deco), [shape, border, deco]);
  const side = useMemo(() => sideInstances({ shape, side: sideOf }, deco), [shape, sideOf, deco]);
  const toppers = useMemo(() => groupToppers(doc.toppers, count, selectedTopper), [doc.toppers, count, selectedTopper]);
  const picked = selectedTopper ? doc.toppers.find((t) => t.id === selectedTopper && t.tier < count) : undefined;
  const sprinkles = useMemo(() => {
    const by = new Map<string, Inst[]>();
    const list = draftSprinkles ? [...doc.sprinkles, draftSprinkles] : doc.sprinkles;
    list.forEach((s, si) => {
      const tier = deco[s.tier];
      if (!tier) return;
      const def = SPRINKLES.find((x) => x.id === s.kind) ?? SPRINKLES[0];
      const arr = by.get(s.kind) ?? [];
      for (let i = 0; i + 2 < s.pts.length; i += 3) {
        const [u, v] = clampTop(doc.shape, s.pts[i], s.pts[i + 1], 0.03);
        const pos = new THREE.Vector3(u * tier.r, tier.y + tier.h + 0.002, v * tier.r);
        const m = new THREE.Matrix4().makeRotationY(s.pts[i + 2] * 2).setPosition(pos);
        arr.push({ m, color: def.colors[(i / 3 + si * 7) % def.colors.length] });
      }
      by.set(s.kind, arr);
    });
    return by;
  }, [doc.shape, doc.sprinkles, draftSprinkles, deco]);

  const candles = useMemo(() => candleList(doc, friends), [doc, friends]);
  const topTier = deco[deco.length - 1];

  return (
    <group>
      {showBoard && (
        board.map((p, i) => <mesh key={i} geometry={p.geo}><Mat color={p.color ?? doc.board} vertexColors={!!p.geo.attributes.color} finish={p.finish} /></mesh>)
      )}
      {tiers.map((t, i) => (
        <group key={i} position={[0, t.y, 0]}>
          <mesh
            geometry={tierGeos[i]}
            onPointerDown={onSurface ? (e) => onSurface(e, i, "down") : undefined}
            onPointerMove={onSurface ? (e) => onSurface(e, i, "move") : undefined}
          >
            <Mat vertexColors finish="frosting" grain={creamStrokes()} grainDepth={0.32} />
          </mesh>
          {dripGeos[i] && (
            <mesh geometry={dripGeos[i]}>
              <Mat color={doc.drip!} vertexColors finish="glaze" />
            </mesh>
          )}
        </group>
      ))}

      {[...borders].map(([kind, items]) => <Instances key={`b-${kind}`} geo={dollop(kind as Piping["tip"])} items={items} />)}
      {side.map((b, i) => <Instances key={`side${i}`} {...b} />)}
      {[...piping.byTip].map(([tip, items]) => <Instances key={`p-${tip}`} geo={dollop(tip as Piping["tip"])} items={items} />)}
      {piping.tubes.map((t, i) => (
        <mesh key={`t${i}`} geometry={t.geo}>
          <Mat color={t.color} finish="frosting" />
        </mesh>
      ))}
      {[...sprinkles].map(([kind, items]) => <Instances key={`s-${kind}`} geo={sprinkleGeometry(kind)} items={items} finish={SPRINKLE_FINISH[kind as SprinkleKind] ?? "glaze"} side={kind === "gold" ? THREE.DoubleSide : undefined} />)}

      {doc.photo && <Photo url={doc.photo} doc={doc} tier={topTier} />}
      <Writing doc={doc} tier={topTier} />
      <Cookie doc={doc} tier={topTier} />

      {toppers.map(([kind, list]) => <Toppers key={kind} kind={kind} list={list} tiers={deco} shape={shape} onDown={onTopperDown} />)}
      {picked && <PickedTopper t={picked} tier={deco[picked.tier]} shape={shape} onDown={onTopperDown} />}

      {/* there from the start, so their shaders are ready when the gift box opens */}
      <group visible={showCandles}>
        {candles.map((c) => (
          <Candle key={c.id} spec={c} tier={deco[c.tier]} shape={shape} lit={lit ? lit.has(c.id) : true} melt={melt} blow={blow} />
        ))}
      </group>
    </group>
  );
}

/** Cut faces showing the inside: one quad per tier on each cut plane. */
export function CutFaces({ doc, angles, tex }: { doc: CakeDoc; angles: number[]; tex: THREE.Texture }) {
  const tiers = useMemo(() => tierLayout(doc), [doc]);
  return (
    <group>
      {tiers.map((t, i) =>
        angles.map((a) => {
          const len = radiusAt(doc.shape, a) * t.r - 0.004;
          return (
            <mesh key={`${i}-${a}`} position={[Math.cos(a) * len * 0.5, t.y + t.h / 2, Math.sin(a) * len * 0.5]} rotation={[0, -a, 0]}>
              <planeGeometry args={[len, t.h - 0.004]} />
              <Mat map={tex} finish="cookie" side={THREE.DoubleSide} />
            </mesh>
          );
        }),
      )}
    </group>
  );
}
