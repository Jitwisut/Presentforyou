"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Outlines } from "@react-three/drei";
import { createContext, memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  SPRINKLES, autoCandleSpots, outlineCache, radiusAt, tierLayout, TOPPER_BY_ID,
  type CakeDoc, type CandleGift, type Piping, type Topper,
} from "@/lib/cake";
import { loadImage } from "@/lib/stripRender";
import { toonRamp } from "../bouquet/geometry";
import {
  CANDLE_H, TIP_SPACING, boardGeometry, candleStripes, cookieTexture, digitGeometry, digitTop, dollop, dripGeometry,
  flameGeometry, glowTexture, paintTier, perimeter, photoTexture, placeMatrix, spiralCandle, sprinkleGeometry, stickCandle,
  surface, tierGeometry, topperParts, writingTexture, type TierInfo,
} from "./parts";

export const INK = "#3B2F4A";

/* ------------------------------------------------------------------ clipping (cutting the cake) */

export interface Clip { planes: THREE.Plane[]; intersection: boolean }
export const ClipCtx = createContext<Clip | null>(null);

/** Toon material that honours the current clip and the shared hand-drawn ramp. */
export function Toon({ color = "#ffffff", map, vertexColors, side, transparent }: {
  color?: string; map?: THREE.Texture | null; vertexColors?: boolean; side?: THREE.Side; transparent?: boolean;
}) {
  const clip = useContext(ClipCtx);
  return (
    <meshToonMaterial
      color={color}
      gradientMap={toonRamp()}
      map={map ?? null}
      vertexColors={!!vertexColors}
      side={side ?? THREE.FrontSide}
      transparent={!!transparent}
      alphaTest={transparent ? 0.4 : 0}
      clippingPlanes={clip?.planes ?? null}
      clipIntersection={clip?.intersection ?? false}
    />
  );
}

/** Outlines don't respect clipping planes, so they drop out while the cake is being cut. */
function Line({ thickness = 1.6 }: { thickness?: number }) {
  const clip = useContext(ClipCtx);
  if (clip) return null;
  return <Outlines thickness={thickness} color={INK} />;
}

/* ------------------------------------------------------------------ candles */

export interface CandleSpec {
  id: string;
  type: "stick" | "spiral" | "digit";
  ch?: string;
  color: string;
  tier: number;
  u: number;
  v: number;
  /** friend's name for wish candles */
  by?: string;
}

/** Every flame on the cake, the sender's own candles first, then one per friend. */
export function candleList(doc: CakeDoc, friends: { name: string; flower: CandleGift }[] = []): CandleSpec[] {
  const top = doc.tiers - 1;
  const out: CandleSpec[] = [];
  const c = doc.candles;
  if (c.kind === "number") {
    const chars = (c.number || "").replace(/\D/g, "").slice(0, 3).split("");
    const [cu, cv] = c.spots?.[0] ?? [0, -0.32];
    const tier = tierLayout(doc)[top];
    const w = 0.21 / tier.r;
    chars.forEach((ch, i) => out.push({ id: `n${i}`, type: "digit", ch, color: c.color, tier: top, u: cu + (i - (chars.length - 1) / 2) * w, v: cv }));
  } else if (c.kind !== "none") {
    const spots = c.spots ?? autoCandleSpots(c.count, doc.shape);
    spots.forEach(([u, v], i) => out.push({ id: `c${i}`, type: c.kind as "stick" | "spiral", color: c.color, tier: top, u, v }));
  }
  const n = friends.length;
  friends.forEach((f, i) => {
    // first friend's candle at the front, the rest spread evenly around
    const a = Math.PI / 2 + (i / Math.max(n, 1)) * Math.PI * 2 + (n > 1 ? 0.3 : 0);
    const k = radiusAt(doc.shape, a) * (n > 10 ? 0.8 : 0.74);
    out.push({ id: `f${i}`, type: f.flower.style === "spiral" ? "spiral" : "stick", color: f.flower.color, tier: top, u: Math.cos(a) * k, v: Math.sin(a) * k, by: f.name });
  });
  return out;
}

function Flame({ lit, blow, seed }: { lit: boolean; blow?: React.RefObject<number>; seed: number }) {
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
  });
  return (
    <>
      <group ref={g}>
        <mesh geometry={flameGeometry()}>
          <meshBasicMaterial color="#FFB347" toneMapped={false} />
        </mesh>
        <mesh geometry={flameGeometry()} scale={[0.55, 0.6, 0.55]} position={[0, 0.004, 0]}>
          <meshBasicMaterial color="#FFF6C8" toneMapped={false} />
        </mesh>
        <sprite scale={[0.16, 0.2, 1]} position={[0, 0.035, 0]}>
          <spriteMaterial map={glowTexture()} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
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
          <sphereGeometry args={[0.018, 8, 6]} />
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
          <Toon color={spec.color} />
          <Line thickness={1.6} />
        </mesh>
        <mesh position={[wx, wy + 0.012, 0]}>
          <cylinderGeometry args={[0.003, 0.003, 0.03, 4]} />
          <meshBasicMaterial color="#3B2F4A" />
        </mesh>
        <group position={[wx, wy + 0.026, 0]}>
          <Flame lit={lit} blow={blow} seed={seed} />
        </group>
      </group>
    );
  }
  const h = (spec.type === "spiral" ? CANDLE_H * 0.9 : CANDLE_H) * melt;
  return (
    <group position={pos}>
      <mesh geometry={spec.type === "spiral" ? spiralCandle() : stickCandle()} scale={[1, h, 1]}>
        {spec.type === "spiral" ? <Toon color={spec.color} /> : <Toon map={candleStripes(spec.color)} />}
        <Line thickness={1.4} />
      </mesh>
      {melt < 0.98 && (
        <mesh position={[0, h, 0]} scale={[1, 0.35, 1]}>
          <sphereGeometry args={[0.024, 10, 6]} />
          <Toon color={spec.color} />
        </mesh>
      )}
      <mesh position={[0, h + 0.012, 0]}>
        <cylinderGeometry args={[0.003, 0.003, 0.026, 4]} />
        <meshBasicMaterial color="#3B2F4A" />
      </mesh>
      <group position={[0, h + 0.024, 0]}>
        <Flame lit={lit} blow={blow} seed={seed} />
      </group>
    </group>
  );
});

/* ------------------------------------------------------------------ instanced decorations */

interface Inst { m: THREE.Matrix4; color: string }

function Instances({ geo, items, outline }: { geo: THREE.BufferGeometry; items: Inst[]; outline?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const c = new THREE.Color();
    items.forEach((it, i) => {
      im.setMatrixAt(i, it.m);
      im.setColorAt(i, c.set(it.color));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
  }, [items]);
  if (!items.length) return null;
  return (
    <instancedMesh key={items.length} ref={ref} args={[geo, undefined, items.length]} frustumCulled={false}>
      <Toon />
      {outline && <Line thickness={1.4} />}
    </instancedMesh>
  );
}

function pipingInstances(doc: CakeDoc, tiers: TierInfo[], list: Piping[]) {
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
      tubes.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lifted), Math.min(400, lifted.length * 3), 0.021, 8, false), color: p.color });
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

function borderInstances(doc: CakeDoc, tiers: TierInfo[]) {
  const out = new Map<string, Inst[]>();
  const add = (kind: string, it: Inst) => out.set(kind, [...(out.get(kind) ?? []), it]);
  const { top, bottom, color } = doc.border;
  tiers.forEach((t, ti) => {
    if (top !== "none") {
      for (const { p, t: tg } of perimeter(doc.shape, t.r * 0.93, top === "ruffle" ? 0.07 : 0.065)) {
        const pos = new THREE.Vector3(p.x, t.y + t.h, p.y);
        add(top, { m: placeMatrix(pos, new THREE.Vector3(0, 1, 0), new THREE.Vector3(tg.x, 0, tg.y), top === "ruffle" ? 0.8 : 0.9), color });
      }
    }
    if (bottom !== "none") {
      for (const { p, t: tg } of perimeter(doc.shape, t.r * 0.99, 0.075)) {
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

function sideInstances(doc: CakeDoc, tiers: TierInfo[]) {
  const kind = doc.side.kind;
  const items: Inst[] = [];
  if (kind === "none") return { kind, items };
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
    }
  });
  return { kind, items };
}

let _sideHeart: THREE.BufferGeometry | null = null;
function sideHeart() {
  if (!_sideHeart) {
    const s = new THREE.Shape();
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      const x = (16 * Math.pow(Math.sin(t), 3)) / 17 * 0.045, y = ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17) * 0.045;
      if (i) s.lineTo(x, y);
      else s.moveTo(x, y);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 });
    // stand it on the surface: face points along +Y (the "normal" axis in placeMatrix)
    g.rotateX(-Math.PI / 2);
    g.rotateY(Math.PI);
    _sideHeart = g;
  }
  return _sideHeart;
}

/* ------------------------------------------------------------------ toppers / text / photo */

const TopperMesh = memo(function TopperMesh({ t, tier, shape, selected, onDown }: {
  t: Topper; tier: TierInfo; shape: CakeDoc["shape"]; selected: boolean; onDown?: (e: ThreeEvent<PointerEvent>, id: string) => void;
}) {
  const parts = topperParts(t.kind);
  const main = t.color ?? TOPPER_BY_ID[t.kind]?.colors?.[0] ?? "#FFFFFF";
  const { pos } = surface(shape, tier, 0, t.u, t.v);
  const g = useRef<THREE.Group>(null);
  useFrame((st) => {
    if (g.current) g.current.scale.setScalar(t.scale * 1.6 * (selected ? 1.1 + Math.sin(st.clock.elapsedTime * 6) * 0.04 : 1));
  });
  return (
    <group ref={g} position={pos} rotation={[0, -t.rot, 0]} onPointerDown={onDown ? (e) => onDown(e, t.id) : undefined}>
      {parts.map((p, i) => (
        <mesh key={i} geometry={p.geo}>
          <Toon color={p.color === "main" ? main : p.color} />
          {p.outline && <Line thickness={selected ? 3.2 : 1.6} />}
        </mesh>
      ))}
    </group>
  );
});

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
      <Toon map={tex.tex} transparent />
    </mesh>
  );
}

function Cookie({ doc, tier }: { doc: CakeDoc; tier: TierInfo }) {
  const { text, shape, color } = doc.cookie;
  const [fontsReady, setFontsReady] = useState(0);
  useEffect(() => {
    document.fonts?.ready.then(() => setFontsReady((n) => n + 1));
  }, []);
  const tex = useMemo(() => (text.trim() ? { front: cookieTexture(text.trim().slice(0, 14), shape, color), back: cookieTexture("", shape, color, true) } : null), [text, shape, color, fontsReady]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { tex?.front.tex.dispose(); tex?.back.tex.dispose(); }, [tex]);
  if (!tex) return null;
  const w = Math.min(0.62, tier.r * 0.9);
  const h = w / tex.front.aspect;
  const back = -radiusAt(doc.shape, -Math.PI / 2) * tier.r * 0.5;
  const y = tier.y + tier.h + 0.1 + h / 2;
  return (
    <group position={[0, y, back]} rotation={[-0.12, 0, 0]}>
      <mesh>
        <planeGeometry args={[w, h]} />
        <Toon map={tex.front.tex} transparent />
      </mesh>
      <mesh rotation={[0, Math.PI, 0]} position={[0, 0, -0.004]}>
        <planeGeometry args={[w, h]} />
        <Toon map={tex.back.tex} transparent />
      </mesh>
      {[-w * 0.25, w * 0.25].map((x) => (
        <mesh key={x} position={[x, -h / 2 - 0.04, -0.006]}>
          <cylinderGeometry args={[0.006, 0.006, 0.22, 5]} />
          <Toon color="#F5EBDD" />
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
      <Toon map={tex} transparent />
    </mesh>
  );
}

/* ------------------------------------------------------------------ the cake */

export interface CakeModelProps {
  doc: CakeDoc;
  friends?: { name: string; flower: CandleGift }[];
  /** ids of candles that are lit (default: all) */
  lit?: Set<string> | null;
  melt?: number;
  blow?: React.RefObject<number>;
  showCandles?: boolean;
  showBoard?: boolean;
  selectedTopper?: string | null;
  /** live preview of a stroke / spray being drawn */
  draftPiping?: Piping | null;
  draftSprinkles?: CakeDoc["sprinkles"][number] | null;
  onSurface?: (e: ThreeEvent<PointerEvent>, tier: number, kind: "down" | "move") => void;
  onTopperDown?: (e: ThreeEvent<PointerEvent>, id: string) => void;
}

export default function CakeModel({
  doc, friends, lit, melt = 1, blow, showCandles = true, showBoard = true, selectedTopper, draftPiping, draftSprinkles, onSurface, onTopperDown,
}: CakeModelProps) {
  const tiers = useMemo(() => tierLayout(doc), [doc]);
  const tierGeos = useMemo(
    () => tiers.map((t) => paintTier(tierGeometry(doc.shape, t.r, t.h), doc, t.h)),
    [tiers, doc.shape, doc.frost, doc.flavor, doc.filling], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const dripGeos = useMemo(() => (doc.drip ? tiers.map((t, i) => dripGeometry(doc.shape, t.r, t.h, 7 + i * 13)) : []), [tiers, doc.drip, doc.shape]);
  const board = useMemo(() => boardGeometry(doc.shape, tiers[0].r), [doc.shape, tiers]);
  useEffect(() => () => tierGeos.forEach((g) => g.dispose()), [tierGeos]);

  const piping = useMemo(() => pipingInstances(doc, tiers, draftPiping ? [...doc.piping, draftPiping] : doc.piping), [doc, tiers, draftPiping]);
  useEffect(() => () => piping.tubes.forEach((t) => t.geo.dispose()), [piping]);
  const borders = useMemo(() => borderInstances(doc, tiers), [doc, tiers]);
  const side = useMemo(() => sideInstances(doc, tiers), [doc, tiers]);
  const sprinkles = useMemo(() => {
    const by = new Map<string, Inst[]>();
    const list = draftSprinkles ? [...doc.sprinkles, draftSprinkles] : doc.sprinkles;
    list.forEach((s, si) => {
      const tier = tiers[s.tier];
      if (!tier) return;
      const def = SPRINKLES.find((x) => x.id === s.kind) ?? SPRINKLES[0];
      const arr = by.get(s.kind) ?? [];
      for (let i = 0; i + 2 < s.pts.length; i += 3) {
        const pos = new THREE.Vector3(s.pts[i] * tier.r, tier.y + tier.h + 0.002, s.pts[i + 1] * tier.r);
        const m = new THREE.Matrix4().makeRotationY(s.pts[i + 2] * 2).setPosition(pos);
        arr.push({ m, color: def.colors[(i / 3 + si * 7) % def.colors.length] });
      }
      by.set(s.kind, arr);
    });
    return by;
  }, [doc.sprinkles, draftSprinkles, tiers]);

  const candles = useMemo(() => (showCandles ? candleList(doc, friends) : []), [doc, friends, showCandles]);
  const topTier = tiers[tiers.length - 1];

  return (
    <group>
      {showBoard && (
        <mesh geometry={board}>
          <Toon color={doc.board} />
          <Line thickness={1.6} />
        </mesh>
      )}
      {tiers.map((t, i) => (
        <group key={i} position={[0, t.y, 0]}>
          <mesh
            geometry={tierGeos[i]}
            onPointerDown={onSurface ? (e) => onSurface(e, i, "down") : undefined}
            onPointerMove={onSurface ? (e) => onSurface(e, i, "move") : undefined}
          >
            <Toon vertexColors />
            <Line thickness={2.2} />
          </mesh>
          {dripGeos[i] && (
            <mesh geometry={dripGeos[i]}>
              <Toon color={doc.drip!} side={THREE.DoubleSide} />
            </mesh>
          )}
        </group>
      ))}

      {[...borders].map(([kind, items]) => <Instances key={`b-${kind}`} geo={dollop(kind as Piping["tip"])} items={items} />)}
      {side.items.length > 0 && (
        <Instances geo={side.kind === "hearts" ? sideHeart() : side.kind === "spiral" ? dollop("star") : dollop("bead")} items={side.items} />
      )}
      {[...piping.byTip].map(([tip, items]) => <Instances key={`p-${tip}`} geo={dollop(tip as Piping["tip"])} items={items} />)}
      {piping.tubes.map((t, i) => (
        <mesh key={`t${i}`} geometry={t.geo}>
          <Toon color={t.color} />
        </mesh>
      ))}
      {[...sprinkles].map(([kind, items]) => <Instances key={`s-${kind}`} geo={sprinkleGeometry(kind)} items={items} />)}

      {doc.photo && <Photo url={doc.photo} doc={doc} tier={topTier} />}
      <Writing doc={doc} tier={topTier} />
      <Cookie doc={doc} tier={topTier} />

      {doc.toppers.map((t) =>
        tiers[t.tier] ? (
          <TopperMesh key={t.id} t={t} tier={tiers[t.tier]} shape={doc.shape} selected={t.id === selectedTopper} onDown={onTopperDown} />
        ) : null,
      )}

      {candles.map((c) => (
        <Candle key={c.id} spec={c} tier={tiers[c.tier]} shape={doc.shape} lit={lit ? lit.has(c.id) : true} melt={melt} blow={blow} />
      ))}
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
              <meshToonMaterial map={tex} gradientMap={toonRamp()} side={THREE.DoubleSide} />
            </mesh>
          );
        }),
      )}
    </group>
  );
}

/** A soft round shadow under the cake. */
let _shadow: THREE.CanvasTexture | null = null;
export function shadowTexture() {
  if (!_shadow) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 64);
    g.addColorStop(0, "rgba(59,47,74,0.28)");
    g.addColorStop(1, "rgba(59,47,74,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    _shadow = new THREE.CanvasTexture(c);
  }
  return _shadow;
}

export { outlineCache, TIP_SPACING };
