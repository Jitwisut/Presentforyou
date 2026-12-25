"use client";
import Special from "../forever/Special";
import { useForeverItem } from "@/lib/forever";
import { useReducedMotion } from "@/lib/useReducedMotion";
/* eslint-disable react-hooks/immutability -- imperative three.js: per-frame animation, clip planes, orbit controls toggled during gestures */

import { recordScene } from "@/lib/video";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, RoundedBox } from "@react-three/drei";
import { useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitImpl } from "three-stdlib";
import {
  LIMITS, autoCandleSpots, clampTop, insideTop, outlineCache, q, radiusAt, tierLayout, uid,
  type CakeDoc, type CandleGift, type Piping, type SprinkleKind, type SprinkleSpray, type TipKind, type TopperKind,
} from "@/lib/cake";
import { bowGeometry, paperTexture } from "../bouquet/geometry";
import Air, { MOODS } from "../three/Air";
import { ClipCtx, Mat, NO_SHADOW, PostFX, Precompile, SoftShadow, StudioLights, canvasGl, useSceneQuality, type Clip } from "../three/look";
import CakeModel, { CutFaces } from "./CakeModel";
import { TIP_SPACING } from "./cream";
import { STAND_FOOT, crossSectionTexture } from "./parts";

export type Tool =
  | { type: "orbit" }
  | { type: "pipe"; tip: TipKind; color: string }
  | { type: "sprinkle"; kind: SprinkleKind }
  | { type: "topper"; kind: TopperKind; color?: string }
  | { type: "writing" }
  | { type: "candle" };

export type BoxStage = "closed" | "untied" | "lidoff" | "open" | "gone";
export type CutStage = "none" | "marked" | "served";

export interface CakeSceneHandle {
  snapshot: () => Promise<Blob | null>;
  recordSpin: (seconds?: number) => Promise<{ blob: Blob; ext: string } | null>;
  canvas: () => HTMLCanvasElement | null;
}

interface Props {
  doc: CakeDoc;
  className?: string;
  handle?: React.RefObject<CakeSceneHandle | null>;
  /** transparent canvas (for "photo with the cake") */
  transparent?: boolean;
  autoRotate?: boolean;
  friends?: { name: string; flower: CandleGift }[];
  lit?: Set<string> | null;
  melt?: number;
  blow?: React.RefObject<number>;
  box?: BoxStage;
  onBoxTap?: () => void;
  cut?: CutStage;
  /* editing */
  tool?: Tool;
  selectedTopper?: string | null;
  onSelectTopper?: (id: string | null) => void;
  /** apply a change; push=false for live drags that shouldn't add an undo step */
  onCommit?: (fn: (d: CakeDoc) => CakeDoc, push: boolean) => void;
  /** look down on the cake, to place things on the whole top */
  above?: boolean;
}

/* ------------------------------------------------------------------ camera */

const maxReach = (shape: CakeDoc["shape"]) => Math.max(...outlineCache(shape).map(([x, z]) => Math.hypot(x, z)));

function FitCamera({ doc, box, cut, above, foot }: { doc: CakeDoc; box: boolean; cut: boolean; above: boolean; foot: number }) {
  const { camera, size, controls } = useThree();
  const tiers = tierLayout(doc);
  const sparkler = useForeverItem("cake");
  const tall = doc.candles.kind !== "none" || !!doc.cookie.text.trim() || sparkler;
  const H = tiers.reduce((a, t) => a + t.h, 0) + (box ? 0.6 : tall ? 0.6 : 0.3);
  const R = tiers[0].r * maxReach(doc.shape) + (box ? 0.45 : 0.25) + (cut ? 0.35 : 0);
  // from above only the top matters: let it fill the frame, so there is room for a finger
  const top = tiers.reduce((a, t) => a + t.h, 0), near = tiers[0].r * maxReach(doc.shape) * 1.08;
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const tan = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2));
    // fit the cake (seen from ~30° above) both vertically and horizontally
    const vFit = (((H + foot) * 0.85 + R) * 0.58) / tan;
    const hFit = (R * 1.28) / (tan * aspect);
    // the closed gift box is bigger than the cake and shares the frame with a title + button on top: back off more
    const d = above ? Math.max(near * 0.92, near / aspect) / tan : Math.min(14, (Math.max(vFit, hFit) + 0.25) * (box ? 1.24 : 1));
    // aim a little low so the cake sits above the overlaid controls
    const target = new THREE.Vector3(0, above ? top : H * (box ? 0.58 : 0.3) - 0.12 - foot * 0.45, 0);
    camera.position.copy(target.clone().add(new THREE.Vector3(0, above ? 1.7 : 0.6, 1).normalize().multiplyScalar(d)));
    camera.lookAt(target);
    const c = controls as unknown as OrbitImpl | null;
    if (c) {
      c.target.copy(target);
      c.update();
    }
  }, [camera, size.width, size.height, H, R, top, near, controls, cut, box, above, foot]);
  return null;
}

/* ------------------------------------------------------------------ gift box (recipient) */

function GiftBox({ doc, stage, onTap }: { doc: CakeDoc; stage: BoxStage; onTap?: () => void }) {
  const tiers = tierLayout(doc);
  const W = (tiers[0].r + 0.32) * 2;
  const H = tiers.reduce((a, t) => a + t.h, 0) + 0.62;
  const walls = useRef<THREE.Group[]>([]);
  const lid = useRef<THREE.Group>(null);
  const bow = useRef<THREE.Group>(null);
  const ribbons = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const paper = useMemo(() => {
    const t = paperTexture("#FFF4EC", "dots").clone();
    t.repeat.set(3, 3);
    t.needsUpdate = true;
    return t;
  }, []);
  const ribbon = "#F48FB1";
    useFrame((st, dt) => {
    const k = Math.min(1, dt * 3.2);
    if (bow.current) {
      const s = stage === "closed" ? 1 + Math.sin(st.clock.elapsedTime * 3) * 0.04 : 0;
      bow.current.scale.lerp(new THREE.Vector3(s, s, s), k * 1.4);
      bow.current.rotation.y += stage === "closed" ? 0 : dt * 6;
    }
    if (ribbons.current) {
      const target = stage === "closed" ? 1 : 0;
      ribbons.current.scale.y += (target - ribbons.current.scale.y) * k;
      ribbons.current.visible = ribbons.current.scale.y > 0.02;
    }
    if (lid.current) {
      const up = stage === "closed" || stage === "untied" ? 0 : 2.6;
      lid.current.position.y += (H + up - lid.current.position.y) * k * 0.8;
      lid.current.rotation.z += ((up ? 0.5 : 0) - lid.current.rotation.z) * k;
      lid.current.position.x += ((up ? 1.4 : 0) - lid.current.position.x) * k * 0.6;
      lid.current.visible = lid.current.position.y < H + 2.4;
    }
    walls.current.forEach((w) => {
      if (!w) return;
      const target = stage === "open" || stage === "gone" ? Math.PI / 2 : 0;
      w.rotation.x += (target - w.rotation.x) * k * 0.9;
    });
    if (root.current) {
      const s = stage === "gone" ? 0 : 1;
      root.current.scale.y += (s - root.current.scale.y) * k;
      root.current.visible = root.current.scale.y > 0.02;
    }
  });
  const wall = (i: number) => {
    const rotY = (i * Math.PI) / 2;
    return (
      <group key={i} rotation={[0, rotY, 0]}>
        <group position={[0, -0.05, W / 2]} ref={(g) => { if (g) walls.current[i] = g; }}>
          <RoundedBox args={[W, H, 0.03]} radius={0.012} smoothness={3} position={[0, H / 2, 0]}>
            <Mat map={paper} finish="paper" side={THREE.FrontSide} />
          </RoundedBox>
          <mesh position={[0, H / 2, 0.018]}>
            <boxGeometry args={[0.12, H, 0.006]} />
            <Mat color={ribbon} finish="satin" />
          </mesh>
        </group>
      </group>
    );
  };
  return (
    <group ref={root} onPointerDown={(e) => { e.stopPropagation(); onTap?.(); }}>
      {[0, 1, 2, 3].map(wall)}
      <group ref={lid} position={[0, H, 0]}>
        <RoundedBox args={[W + 0.08, 0.16, W + 0.08]} radius={0.03} smoothness={4} position={[0, 0.06, 0]}>
          <Mat map={paper} finish="paper" side={THREE.FrontSide} />
        </RoundedBox>
        <group ref={ribbons}>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[0.13, 0.17, W + 0.1]} />
            <Mat color={ribbon} finish="satin" />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[W + 0.1, 0.17, 0.13]} />
            <Mat color={ribbon} finish="satin" />
          </mesh>
        </group>
        <group ref={bow} position={[0, 0.16, 0]}>
          <mesh geometry={bowGeometry()} rotation={[-Math.PI / 2 + 0.5, 0, 0]} scale={1.5} position={[0, 0.04, 0.02]}>
            <Mat color={ribbon} finish="satin" side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ cutting */

const CUT_CENTER = Math.PI / 2 + 0.28;
const CUT_HALF = 0.34;
export const CUT_ANGLES = [CUT_CENTER - CUT_HALF, CUT_CENTER + CUT_HALF];

/** Plane through the vertical axis at angle θ; `inside` selects which side is negative (= clipped). */
function wedgePlanes() {
  const [a1, a2] = CUT_ANGLES;
  // negative inside the wedge for both → clipIntersection removes exactly the wedge
  return [new THREE.Plane(new THREE.Vector3(Math.sin(a1), 0, -Math.cos(a1)), 0), new THREE.Plane(new THREE.Vector3(-Math.sin(a2), 0, Math.cos(a2)), 0)];
}

function CutMarker({ doc }: { doc: CakeDoc }) {
  const tiers = tierLayout(doc);
  const top = tiers[tiers.length - 1];
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    for (let i = 0; i <= 24; i++) {
      const a = CUT_ANGLES[0] + (i / 24) * (CUT_ANGLES[1] - CUT_ANGLES[0]);
      const r = radiusAt(doc.shape, a) * top.r * 0.94;
      s.lineTo(Math.cos(a) * r, -Math.sin(a) * r);
    }
    s.closePath();
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [doc.shape, top.r]);
  useEffect(() => () => geo.dispose(), [geo]);
  const m = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((st) => {
    if (m.current) m.current.opacity = 0.35 + Math.sin(st.clock.elapsedTime * 4) * 0.12;
  });
  return (
    <mesh geometry={geo} position={[0, top.y + top.h + 0.02, 0]} renderOrder={5}>
      <meshBasicMaterial ref={m} color="#FF5C8A" transparent opacity={0.4} depthWrite={false} />
    </mesh>
  );
}

function CutCake({ doc, friends, melt }: { doc: CakeDoc; friends?: Props["friends"]; melt?: number }) {
  const base = useMemo(() => wedgePlanes(), []);
  const keep = useMemo<Clip>(() => ({ planes: base.map((p) => p.clone()), intersection: true }), [base]);
  const slicePlanes = useMemo(() => base.map((p) => p.clone().negate()), [base]);
  const sliceClip = useMemo<Clip>(() => ({ planes: slicePlanes, intersection: false }), [slicePlanes]);
  const slice = useRef<THREE.Group>(null);
  const plate = useRef<THREE.Group>(null);
  const tex = useMemo(() => crossSectionTexture(doc), [doc]);
  useEffect(() => () => tex.dispose(), [tex]);
  const tiers = tierLayout(doc);
  const out = tiers[0].r * 0.8 + 0.2;
  const dir = new THREE.Vector3(Math.cos(CUT_CENTER), 0, Math.sin(CUT_CENTER));
  const t0 = useRef<number | null>(null);
  useFrame((st) => {
    if (t0.current === null) t0.current = st.clock.elapsedTime;
    const t = Math.min(1, (st.clock.elapsedTime - t0.current) / 1.6);
    const e = 1 - Math.pow(1 - t, 3);
    const off = dir.clone().multiplyScalar(out * e).add(new THREE.Vector3(0, Math.sin(t * Math.PI) * 0.25, 0));
    slice.current?.position.copy(off);
    slicePlanes.forEach((p, i) => p.copy(base[i]).negate().translate(off));
    if (plate.current) {
      plate.current.position.copy(dir.clone().multiplyScalar(out + 0.12)).setY(-0.06);
      plate.current.scale.setScalar(Math.min(1, t * 3));
    }
  });
  return (
    <>
      <ClipCtx.Provider value={keep}>
        <CakeModel doc={doc} friends={friends} lit={new Set()} melt={melt} />
      </ClipCtx.Provider>
      <CutFaces doc={doc} angles={[CUT_ANGLES[0] - 0.003, CUT_ANGLES[1] + 0.003]} tex={tex} />
      <group ref={slice}>
        <ClipCtx.Provider value={sliceClip}>
          <CakeModel doc={doc} showCandles={false} showBoard={false} />
        </ClipCtx.Provider>
        <CutFaces doc={doc} angles={CUT_ANGLES} tex={tex} />
      </group>
      <group ref={plate} scale={0}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[tiers[0].r * 0.75, tiers[0].r * 0.6, 0.04, 72]} />
          <Mat color="#FFFFFF" finish="gloss" />
        </mesh>
      </group>
    </>
  );
}

/* ------------------------------------------------------------------ editing */

interface Draw {
  kind: "pipe" | "spray" | "topper" | "writing";
  last?: THREE.Vector3;
  piping?: Piping;
  spray?: SprinkleSpray;
  at?: [number, number];
  topperId?: string;
}

function Cake({ props, spin, low, foot }: { props: Props; spin: React.RefObject<{ active: boolean; angle: number }>; low: boolean; foot: number }) {
  const reduced = useReducedMotion();
  const { doc, tool = { type: "orbit" }, onCommit, onSelectTopper, autoRotate, box, cut = "none" } = props;
  const group = useRef<THREE.Group>(null);
  const { controls } = useThree();
  const tiers = useMemo(() => tierLayout({ size: doc.size, tiers: doc.tiers, height: doc.height }), [doc.size, doc.tiers, doc.height]);
  const draw = useRef<Draw | null>(null);
  const [draft, setDraft] = useState<{ piping?: Piping | null; spray?: SprinkleSpray | null }>({});
  const sprayTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const setOrbit = (on: boolean) => {
    const c = controls as unknown as OrbitImpl | null;
    if (c) c.enabled = on;
  };

  const totalPipePts = () => doc.piping.reduce((a, p) => a + p.pts.length / 2, 0);
  const totalSprinkle = () => doc.sprinkles.reduce((a, s) => a + s.pts.length / 3, 0);

  // end of any gesture
  useEffect(() => {
    const up = () => {
      const d = draw.current;
      draw.current = null;
      if (sprayTimer.current) clearInterval(sprayTimer.current);
      sprayTimer.current = null;
      setOrbit(true);
      if (!d) return;
      if (d.kind === "pipe" && d.piping) {
        const p = d.piping;
        onCommit?.((x) => (x.piping.length >= LIMITS.piping ? x : { ...x, piping: [...x.piping, p] }), true);
      }
      if (d.kind === "spray" && d.spray && d.spray.pts.length) {
        const s = d.spray;
        onCommit?.((x) => (x.sprinkles.length >= LIMITS.sprinkles ? x : { ...x, sprinkles: [...x.sprinkles, s] }), true);
      }
      setDraft({});
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  });

  const toLocal = (e: ThreeEvent<PointerEvent>) => group.current!.worldToLocal(e.point.clone());

  const onSurface = (e: ThreeEvent<PointerEvent>, ti: number, kind: "down" | "move") => {
    if (tool.type === "orbit" || !onCommit) return;
    e.stopPropagation();
    const p = toLocal(e);
    const t = tiers[ti];
    const ly = p.y - t.y;
    const onTop = ly > t.h - 0.035 && insideTop(doc.shape, p.x / t.r, p.z / t.r, 0);
    const u = p.x / t.r, v = p.z / t.r;
    const isTopTier = ti === tiers.length - 1;
    const d = draw.current;

    if (kind === "down") setOrbit(false);
    if (kind === "move" && !d) return;

    switch (tool.type) {
      case "pipe": {
        const face: 0 | 1 = onTop ? 0 : 1;
        const [a, b] = face === 0 ? clampTop(doc.shape, u, v, 0.04) : [Math.atan2(p.z, p.x), Math.min(0.95, Math.max(0.06, ly / t.h))];
        if (kind === "down") {
          if (doc.piping.length >= LIMITS.piping || totalPipePts() >= LIMITS.pipingPoints) return;
          const piping: Piping = { tip: tool.tip, color: tool.color, tier: ti, face, pts: [q(a), q(b)] };
          draw.current = { kind: "pipe", last: p.clone(), piping };
          setDraft({ piping });
        } else if (d?.kind === "pipe" && d.piping && d.last && d.piping.tier === ti && d.piping.face === face) {
          if (p.distanceTo(d.last) < TIP_SPACING[tool.tip]) return;
          if (totalPipePts() + d.piping.pts.length / 2 >= LIMITS.pipingPoints) return;
          d.piping = { ...d.piping, pts: [...d.piping.pts, q(a), q(b)] };
          d.last = p.clone();
          setDraft({ piping: d.piping });
        }
        return;
      }
      case "sprinkle": {
        if (!onTop) return;
        if (kind === "down") {
          if (doc.sprinkles.length >= LIMITS.sprinkles) return;
          const spray: SprinkleSpray = { kind: tool.kind, tier: ti, pts: [] };
          draw.current = { kind: "spray", spray, at: [u, v] };
          const emit = () => {
            const dd = draw.current;
            if (!dd?.spray || !dd.at) return;
            if (totalSprinkle() + dd.spray.pts.length / 3 >= LIMITS.sprinklePoints) return;
            const add: number[] = [];
            const rad = 0.13 / t.r;
            for (let k = 0; k < 4; k++) {
              const ang = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * rad;
              const [su, sv] = clampTop(doc.shape, dd.at[0] + Math.cos(ang) * rr, dd.at[1] + Math.sin(ang) * rr, 0.03);
              add.push(q(su), q(sv), q(Math.random() * Math.PI));
            }
            dd.spray = { ...dd.spray, pts: [...dd.spray.pts, ...add] };
            setDraft({ spray: dd.spray });
          };
          emit();
          sprayTimer.current = setInterval(emit, 70);
        } else if (d?.kind === "spray" && d.spray?.tier === ti) {
          d.at = [u, v];
        }
        return;
      }
      case "topper": {
        if (!onTop) return;
        const [cu, cv] = clampTop(doc.shape, u, v, 0.06);
        if (kind === "down") {
          if (doc.toppers.length >= LIMITS.toppers) return;
          const id = uid();
          // faces, slices and cookies have a front: turn it to the viewer, a little off so rows look hand-placed
          const eye = group.current!.worldToLocal(e.camera.position.clone()).sub(p), rot = q((Math.PI * 4 - Math.atan2(eye.x, eye.z) + (Math.random() - 0.5) * 0.7) % (Math.PI * 2));
          onCommit((x) => ({ ...x, toppers: [...x.toppers, { id, kind: tool.kind, color: tool.color, tier: ti, u: q(cu), v: q(cv), rot, scale: 1 }] }), true);
          onSelectTopper?.(id);
          draw.current = { kind: "topper", topperId: id };
        } else if (d?.kind === "topper" && d.topperId) {
          const id = d.topperId;
          onCommit((x) => ({ ...x, toppers: x.toppers.map((tp) => (tp.id === id && tp.tier === ti ? { ...tp, u: q(cu), v: q(cv) } : tp)) }), false);
        }
        return;
      }
      case "writing": {
        if (!onTop || !isTopTier) return;
        const [cu, cv] = clampTop(doc.shape, u, v, 0.2);
        if (kind === "down") draw.current = { kind: "writing" };
        onCommit((x) => ({ ...x, writing: { ...x.writing, u: q(cu), v: q(cv) } }), kind === "down");
        return;
      }
      case "candle": {
        if (kind !== "down" || !onTop || !isTopTier) return;
        const [cu, cv] = clampTop(doc.shape, u, v, 0.1);
        onCommit((x) => {
          if (x.candles.kind === "number") return { ...x, candles: { ...x.candles, spots: [[q(cu), q(cv)]] } };
          if (x.candles.kind === "none") return x;
          const spots = [...(x.candles.spots ?? autoCandleSpots(x.candles.count, x.shape)), [q(cu), q(cv)] as [number, number]].slice(-LIMITS.candles);
          return { ...x, candles: { ...x.candles, spots, count: spots.length } };
        }, true);
        return;
      }
    }
  };

  const onTopperDown = (e: ThreeEvent<PointerEvent>, id: string) => {
    if (tool.type !== "topper" || !onCommit) return;
    e.stopPropagation();
    setOrbit(false);
    onSelectTopper?.(id);
    onCommit((x) => x, true); // undo checkpoint before dragging
    draw.current = { kind: "topper", topperId: id };
  };

    useFrame((_, dt) => {
    if (!group.current) return;
    if (spin.current.active) {
      spin.current.angle += dt * ((Math.PI * 2) / 4);
      group.current.rotation.y = spin.current.angle;
    } else if (cut !== "none") {
      group.current.rotation.y += (0 - group.current.rotation.y) * Math.min(1, dt * 5);
    } else if (!reduced && autoRotate && (!box || box === "gone")) {
      group.current.rotation.y += dt * 0.25;
    }
  });

  const editing = tool.type !== "orbit" && !!onCommit;
  return (
    <group ref={group}>
      {cut === "served" ? (
        <CutCake doc={doc} friends={props.friends} melt={props.melt} />
      ) : (
        <CakeModel
          doc={doc}
          friends={props.friends}
          lit={props.lit}
          melt={props.melt}
          blow={props.blow}
          showCandles={!box || box === "open" || box === "gone"}
          foot={foot > 0}
          selectedTopper={props.selectedTopper}
          draftPiping={draft.piping}
          draftSprinkles={draft.spray}
          onSurface={editing ? onSurface : undefined}
          onTopperDown={editing ? onTopperDown : undefined}
        />
      )}
      {(!box || box === "gone") && <Special type="cake" position={[0, tiers.at(-1)!.y + tiers.at(-1)!.h, -tiers.at(-1)!.r * 0.62]} scale={Math.min(1, Math.max(0.5, tiers.at(-1)!.r / 0.72))} />}
      {cut === "marked" && <CutMarker doc={doc} />}
      {box && box !== "gone" && <GiftBox doc={doc} stage={box} onTap={props.onBoxTap} />}
      {/* the plane must stay well wider than the footprint (box walls fall open flat) or its square edge shows */}
      <SoftShadow y={-0.07 - foot} scale={(box && box !== "gone" ? (tiers[0].r + 0.4) * 5 : tiers[0].r * 4.4) + (cut !== "none" ? 1.2 : 0)} far={0.8 + foot} blur={4.5} opacity={foot ? 0.4 : 0.6} low={low} />
    </group>
  );
}

export default function CakeScene(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spin = useRef({ active: false, angle: 0 });
  const [offscreen, setOffscreen] = useState(false);
  const [recording, setRecording] = useState(false);
  const { low, ref, dpr } = useSceneQuality();
  const editor = !!props.onCommit;
  useEffect(() => {
    const canvas = ref.current;
    if (!editor || !canvas || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [editor, ref]);

  useImperativeHandle(props.handle, () => ({
    canvas: () => canvasRef.current,
    snapshot: () =>
      new Promise((resolve) => {
        const c = canvasRef.current;
        if (!c) return resolve(null);
        requestAnimationFrame(() => c.toBlob((b) => resolve(b), "image/png"));
      }),
    recordSpin: (seconds = 4) => recordScene(canvasRef.current, seconds, (active) => {
      spin.current = { active, angle: 0 };
      setRecording(active);
    }),
  }));

  const box = props.box && props.box !== "gone";
  const { doc } = props, tiers = tierLayout(doc);
  // the pedestal would poke through the gift box, and a cut slice needs the table
  const foot = doc.boardStyle === "stand" && !box && (props.cut ?? "none") === "none" ? STAND_FOOT : 0;
  const scene = props.transparent ? undefined : doc.scene, reduced = useReducedMotion();
  // post-processing would flatten the alpha channel, so the see-through "photo with the cake" canvas skips it
  const fx = !low && !props.transparent;
  return (
    <Canvas
      className={props.className}
      ref={ref}
      frameloop={editor && offscreen && !recording ? "demand" : "always"}
      dpr={dpr}
      flat
      camera={{ position: [0, 2.4, 4.6], fov: 36 }}
      gl={canvasGl({ fx, alpha: !!props.transparent })}
      onCreated={({ gl, camera, raycaster }) => {
        camera.layers.enable(NO_SHADOW);
        raycaster.layers.enable(NO_SHADOW);
        canvasRef.current = gl.domElement;
        gl.localClippingEnabled = true;
      }}
      style={{ touchAction: "none" }}
    >
      {!props.transparent && <color attach="background" args={[doc.background]} />}
      <StudioLights mood={scene && MOODS[scene]} />
      <Cake props={props} spin={spin} low={low} foot={foot} />
      {scene && <Air behind scene={scene} background={doc.background} moving={!reduced && !props.tool} size={0.62 + tiers[0].r * 0.75} y={tiers.length * 0.3 - foot * 0.5} />}
      <OrbitControls makeDefault enablePan={false} enableRotate={!props.above} minDistance={2} maxDistance={14} minPolarAngle={0.2} maxPolarAngle={1.45} />
      <FitCamera doc={doc} box={!!box} cut={props.cut === "served"} above={!!props.above} foot={foot} />
      {/* small shapes sit close together: a short radius keeps the hearts of flowers from going grey */}
      {fx && <PostFX aoRadius={0.14} aoIntensity={1.5} />}
      <Precompile fx={fx} />
    </Canvas>
  );
}
