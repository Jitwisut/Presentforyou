"use client";
/* eslint-disable react-hooks/immutability -- imperative three.js: per-frame animation, shared clip plane, rebuilt yarn strand */

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Sparkles } from "@react-three/drei";
import { useContext, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitImpl } from "three-stdlib";
import { heartPoints } from "../cake/parts";
import { ANIMAL_BY_ID, withAnimal, miniDoc, type DollDoc, type DollFriend } from "@/lib/doll";
import { ClipCtx, PostFX, SoftShadow, StudioLights, canvasGl, noRaycast, useSceneQuality, type Clip } from "../three/look";
import { buildDoll, disposeBuild, stitchTextures, type DollBuild, type Geos, type MatKind } from "./parts";

export interface DollSceneHandle {
  snapshot: () => Promise<Blob | null>;
  recordSpin: (seconds?: number) => Promise<{ blob: Blob; ext: string } | null>;
  canvas: () => HTMLCanvasElement | null;
}

interface Props {
  doc: DollDoc;
  className?: string;
  handle?: React.RefObject<DollSceneHandle | null>;
  /** transparent canvas (for "photo with the doll") */
  transparent?: boolean;
  autoRotate?: boolean;
  friends?: DollFriend[];
  /** reveal: knitting progress 0..1, read every frame (≥ 1 or absent = finished) */
  knit?: React.RefObject<number>;
  /** reveal: how many accessories have popped on so far (default: all) */
  extrasShown?: number;
  /** reveal: show the friends' minis (default true) */
  showFriends?: boolean;
  /** tap (not drag) on the doll */
  onSqueeze?: () => void;
  onFriendTap?: (i: number) => void;
}

/* ------------------------------------------------------------------ materials */

function DollMat({ kind }: { kind: MatKind }) {
  const clip = useContext(ClipCtx);
  const tex = useMemo(() => stitchTextures(), []);
  const common = {
    vertexColors: true,
    clippingPlanes: clip?.planes ?? null,
    clipIntersection: clip?.intersection ?? false,
  };
  switch (kind) {
    case "yarn":
      // double sided: while it is being knitted you look into the open (hollow) top, like real amigurumi
      return <meshPhysicalMaterial {...common} map={tex.map} normalMap={tex.normal} normalScale={[1, 1]} roughness={0.9} sheen={0.4} sheenRoughness={0.8} sheenColor="#ffffff" side={THREE.DoubleSide} />;
    case "felt":
      return <meshPhysicalMaterial {...common} roughness={0.95} sheen={0.5} sheenRoughness={0.9} sheenColor="#ffffff" />;
    case "gloss":
      return <meshPhysicalMaterial {...common} roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} />;
    case "metal":
      return <meshPhysicalMaterial {...common} metalness={0.85} roughness={0.28} clearcoat={0.4} clearcoatRoughness={0.2} />;
    case "satin":
      return <meshPhysicalMaterial {...common} roughness={0.38} sheen={0.8} sheenRoughness={0.3} sheenColor="#ffffff" side={THREE.DoubleSide} />;
    case "plastic":
      return <meshPhysicalMaterial {...common} roughness={0.3} clearcoat={0.5} clearcoatRoughness={0.2} />;
    case "clear":
      return <meshPhysicalMaterial {...common} transparent opacity={0.32} roughness={0.05} clearcoat={1} depthWrite={false} side={THREE.DoubleSide} />;
  }
}

function GeoMeshes({ geos, onDown }: { geos: Geos; onDown?: boolean }) {
  return (
    <>
      {(Object.keys(geos) as MatKind[]).map((k) => (
        <mesh key={k} geometry={geos[k]} raycast={onDown ? undefined : noRaycast} renderOrder={k === "clear" ? 2 : 0}>
          <DollMat kind={k} />
        </mesh>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ pieces */

/** An accessory that pops on (scale from its own anchor) once `shown`. */
/**
 * Damped spring stepped at ≤60 Hz. A long frame (throttled or backgrounded tab) snaps to the target
 * instead of stalling or blowing up, so the final pose is always right.
 */
function spring(S: { s: number; v: number }, target: number, dt: number, k: number, damp: number) {
  if (dt > 0.1 || !Number.isFinite(S.s) || !Number.isFinite(S.v)) {
    S.s = target;
    S.v = 0;
    return;
  }
  for (let left = dt; left > 1e-6; left -= 1 / 60) {
    const h = Math.min(left, 1 / 60);
    S.v += (target - S.s) * h * k;
    S.v *= Math.exp(-h * damp);
    S.s += S.v * h;
  }
}

function Extra({ geos, at, shown, delay }: { geos: Geos; at: THREE.Vector3; shown: boolean; delay: number }) {
  const g = useRef<THREE.Group>(null);
  const st = useRef({ s: shown ? 1 : 0, v: 0, t: 0 });
  useFrame((_, dt) => {
    const o = g.current;
    if (!o) return;
    const S = st.current;
    S.t = shown ? S.t + dt : 0;
    const target = shown && S.t > delay ? 1 : 0;
    // springy pop
    spring(S, target, dt, 140, 12);
    if (!shown) S.s = 0;
    const s = Math.max(0, S.s);
    o.scale.setScalar(s);
    o.visible = s > 0.01;
  });
  return (
    <group position={at}>
      <group ref={g}>
        <group position={[-at.x, -at.y, -at.z]}>
          <GeoMeshes geos={geos} />
        </group>
      </group>
    </group>
  );
}

const miniCache = new Map<string, DollBuild>();
function miniBuild(f: DollFriend) {
  const key = `${f.animal}|${f.color}|${f.accent}|${f.hat}`;
  let b = miniCache.get(key);
  if (!b) {
    b = buildDoll(miniDoc(f), true);
    miniCache.set(key, b);
  }
  return b;
}

/** Friends sit in two arcs on either side of the main doll (closer in on a portrait screen). */
function friendSpots(n: number, R: number, tight: boolean) {
  const out: { x: number; z: number; ry: number }[] = [];
  let ring = 0, placed = 0;
  while (placed < n) {
    const radius = R + (tight ? 0.72 : 0.95) + ring * (tight ? 0.5 : 0.62);
    const per = 6 + ring * 4;
    const here = Math.min(per, n - placed);
    for (let i = 0; i < here; i++) {
      const side = i % 2 ? 1 : -1;
      const k = Math.floor(i / 2);
      const half = Math.ceil(here / 2);
      const a = side * (0.95 + (half > 1 ? (k / (half - 1)) : 0.5) * 1.25) + (ring % 2 ? 0.18 : 0);
      out.push({ x: Math.sin(a) * radius, z: Math.cos(a) * radius, ry: a * 0.35 });
    }
    placed += here;
    ring++;
  }
  return out;
}

function Mini({ f, spot, shown, delay, onTap }: { f: DollFriend; spot: { x: number; z: number; ry: number }; shown: boolean; delay: number; onTap?: () => void }) {
  const b = useMemo(() => miniBuild(f), [f]);
  const g = useRef<THREE.Group>(null);
  const st = useRef({ s: 0, v: 0, t: 0, hop: 0 });
  useFrame((state, dt) => {
    const o = g.current;
    if (!o) return;
    const S = st.current;
    S.t = shown ? S.t + dt : 0;
    const target = shown && S.t > delay ? 1 : 0;
    spring(S, target, dt, 120, 11);
    if (!shown) S.s = 0;
    S.hop = Math.max(0, S.hop - dt * 2.2);
    const s = Math.max(0, S.s) * 0.42;
    o.scale.setScalar(s);
    o.visible = s > 0.005;
    o.position.y = Math.sin(S.hop * Math.PI) * 0.25 + Math.max(0, Math.sin(state.clock.elapsedTime * 2 + delay * 9)) * 0.015;
  });
  return (
    <group position={[spot.x, 0, spot.z]} rotation={[0, spot.ry, 0]}>
      <group
        ref={g}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          st.current.hop = 1;
          onTap?.();
        }}
      >
        <GeoMeshes geos={b.body} onDown />
      </group>
    </group>
  );
}

/** Yarn ball + crochet hook + the strand between them, while the doll is being knitted. */
function Knitting({ build, knit, color, tight }: { build: DollBuild; knit: React.RefObject<number>; color: string; tight: boolean }) {
  const tex = useMemo(() => stitchTextures(), []);
  const ball = useRef<THREE.Mesh>(null);
  const hook = useRef<THREE.Group>(null);
  const strand = useRef<THREE.Mesh>(null);
  const top = build.height;
  // on a tall screen the ball rolls in closer, in front, so it stays in frame
  const ballAt = useMemo(() => (tight ? new THREE.Vector3(build.rig.R + 0.42, 0, 0.8) : new THREE.Vector3(build.rig.R + 0.75, 0, 0.55)), [build.rig.R, tight]);
  useEffect(() => () => strand.current?.geometry.dispose(), []);
  useFrame((state) => {
    const p = Math.min(1, knit.current ?? 1);
    const done = p >= 1;
    const r = 0.26 * (1 - 0.6 * p) + 0.04;
    if (ball.current) {
      ball.current.visible = !done;
      ball.current.scale.setScalar(r);
      ball.current.position.set(ballAt.x, r, ballAt.z);
      ball.current.rotation.y = state.clock.elapsedTime * 1.5;
      ball.current.rotation.x = state.clock.elapsedTime * 0.7;
    }
    const y = Math.max(0.02, p * top);
    const a = state.clock.elapsedTime * 7;
    const rr = build.rig.outline(y) + 0.02;
    const work = new THREE.Vector3(Math.sin(a) * rr, y, Math.cos(a) * rr);
    if (hook.current) {
      hook.current.visible = !done && p > 0;
      // hook stays in front, bobbing toward the working stitch
      const front = new THREE.Vector3(0.22, y + 0.05, Math.max(rr, 0.2) + 0.22);
      hook.current.position.copy(front);
      hook.current.lookAt(new THREE.Vector3(0, y, 0));
      hook.current.rotateX(Math.sin(state.clock.elapsedTime * 14) * 0.15);
    }
    if (strand.current) {
      strand.current.visible = !done && p > 0;
      if (!done && p > 0) {
        const from = new THREE.Vector3(ballAt.x, r * 2 - 0.02, ballAt.z);
        const mid = from.clone().lerp(work, 0.5).add(new THREE.Vector3(0, 0.15, 0));
        const g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, mid, work), 20, 0.008, 4, false);
        strand.current.geometry.dispose();
        strand.current.geometry = g;
      }
    }
  });
  return (
    <>
      <mesh ref={ball} raycast={noRaycast}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshPhysicalMaterial color={color} map={tex.wound} roughness={0.9} sheen={0.7} sheenRoughness={0.8} sheenColor="#ffffff" />
      </mesh>
      <group ref={hook}>
        <mesh position={[0, 0, -0.2]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.014, 0.014, 0.38, 10]} />
          <meshPhysicalMaterial color="#C3A6FF" roughness={0.3} clearcoat={0.6} />
        </mesh>
        <mesh position={[0, 0.012, -0.005]} raycast={noRaycast}>
          <sphereGeometry args={[0.016, 10, 8]} />
          <meshPhysicalMaterial color="#B8B8C8" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
      <mesh ref={strand} raycast={noRaycast}>
        <bufferGeometry />
        <meshPhysicalMaterial color={color} roughness={0.9} sheen={0.6} sheenColor="#ffffff" />
      </mesh>
    </>
  );
}

/* ------------------------------------------------------------------ camera */

/**
 * Frames the doll (and the friends, once they are shown). A new size or doll snaps the camera;
 * a change in width alone (friends hopping in) eases the camera back along its current direction.
 */
function FitCamera({ height, width }: { height: number; width: number }) {
  const { camera, size, controls } = useThree();
  const goal = useRef<{ d: number; y: number } | null>(null);
  const framed = useRef("");
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const tan = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2));
    const vFit = (height * 0.62) / tan;
    const hFit = (width * 0.62) / (tan * aspect);
    const d = Math.min(16, Math.max(vFit, hFit) + 0.6);
    // on a tall screen the width decides the distance: aim a bit higher so the doll sits lower, under the title
    const y = height * 0.46 + Math.max(0, hFit - vFit) * tan * 0.22;
    const key = `${size.width}x${size.height}:${height}`;
    if (framed.current === key) {
      goal.current = { d, y };
      return;
    }
    framed.current = key;
    goal.current = null;
    const target = new THREE.Vector3(0, y, 0);
    camera.position.copy(target.clone().add(new THREE.Vector3(0, 0.32, 1).normalize().multiplyScalar(d)));
    camera.lookAt(target);
    const c = controls as unknown as OrbitImpl | null;
    if (c) {
      c.target.copy(target);
      c.update();
    }
  }, [camera, size.width, size.height, height, width, controls]);
  useFrame((_, dt) => {
    const c = controls as unknown as OrbitImpl | null;
    const g = goal.current;
    if (!g || !c) return;
    const k = 1 - Math.exp(-dt * 3.5);
    const off = camera.position.clone().sub(c.target);
    const cur = off.length();
    const close = Math.abs(g.d - cur) < 0.01 && Math.abs(g.y - c.target.y) < 0.005;
    const d = close ? g.d : cur + (g.d - cur) * k;
    c.target.y = close ? g.y : c.target.y + (g.y - c.target.y) * k;
    if (close) goal.current = null;
    camera.position.copy(c.target).add(off.setLength(d));
    c.update();
  });
  return null;
}

/* ------------------------------------------------------------------ the doll */

function ClothTag({ name }: { name: string }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff7e7";
    ctx.beginPath();
    ctx.roundRect(2, 2, 508, 124, 30);
    ctx.fill();
    ctx.strokeStyle = "#ba755c";
    ctx.lineWidth = 4;
    ctx.setLineDash([11, 8]);
    ctx.beginPath();
    ctx.roundRect(12, 12, 488, 104, 22);
    ctx.stroke();
    ctx.fillStyle = "#583341";
    ctx.font = "bold 63px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name, 256, 68, 456);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, [name]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <sprite position={[0, .088, .79]} scale={[.86, .215, 1]}>
    <spriteMaterial map={texture} transparent />
  </sprite>;
}

function Figure({ build, doc, shown, side, finished }: {
  build: DollBuild; doc: DollDoc; shown: number; side: number; finished: boolean;
}) {
  const eyes = useRef<THREE.Group>(null), ears = useRef<THREE.Group>(null);
  const sway = useRef<THREE.Group>(null);
  const moving = useRef<THREE.Group>(null);
  const { rig } = build;
  const eyeY = rig.head.c.y + (doc.animal === "frog" ? .24 : rig.head.r.y * rig.shape.eyes.th);
  const nap = doc.pose === "nap";
  const special = !!ANIMAL_BY_ID[doc.animal].feature;
  const pivot = doc.animal === "elephant" ? rig.head.c.y :
    ["whale", "capybara"].includes(doc.animal) ? rig.head.c.y + rig.head.r.y : .29;
  const lift = doc.pose === "stand" && rig.shape.feet === "leg" && !["whale","seal","octopus"].includes(doc.animal) ? rig.legL + rig.legR - .1 : 0;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + side * .7;
    const blink = Math.max(0, 1 - Math.abs(t % 3.9 - 2.4) / .115);
    if (eyes.current && !nap && doc.face.eyes !== "sleepy") eyes.current.scale.y = 1 - .94 * blink;
    if (ears.current) ears.current.rotation.z = Math.sin(t * 5) * (.025 + .065 * blink);
    if (moving.current && !nap) {
      moving.current.rotation.z = Math.sin(t * 2.75) * (doc.animal === "elephant" ? .22 : .096);
      if (doc.animal === "whale") moving.current.scale.y = .83 + .23 * Math.sin(t * 3);
    }
    if (sway.current && special && finished && !nap) {
      sway.current.rotation.z = Math.sin(t * 1.9) * .037;
      sway.current.position.y = Math.pow(Math.max(0, Math.sin(t * 2.1)), 6) * .055;
    }
  });
  return (
    <group position={[side * (nap ? 1.08 : .7), 0, 0]} rotation={[0, -side * .13, 0]}>
      <group ref={sway}>
        <group position={nap ? [-build.height * .46, rig.head.r.x + .035, 0] : [0, lift, 0]} rotation={[0, 0, nap ? -Math.PI / 2 : 0]}>
          <GeoMeshes geos={build.body} onDown />
          <group ref={moving} position-y={pivot}><group position-y={-pivot}><GeoMeshes geos={build.moving} /></group></group>
          <group ref={eyes} position-y={eyeY}><group position-y={-eyeY}><GeoMeshes geos={build.eyelids} /></group></group>
          <group ref={ears} position-y={rig.head.c.y}><group position-y={-rig.head.c.y}><GeoMeshes geos={build.earParts} /></group></group>
          {build.extras.map((x, i) => <Extra key={x.key} geos={x.geos} at={x.at} shown={i < shown} delay={0} />)}
        </group>
      </group>
      {special && finished && <Sparkles position={[0, .96, 0]} count={14} size={3.2} speed={.65} scale={[1.94, 1.9, 1.3]} color="#FFAF40" />}
      {finished && doc.name && <ClothTag name={doc.name} />}
    </group>
  );
}

function SqueezeHearts({ start, special }: { start: React.RefObject<number>; special: boolean }) {
  const group = useRef<THREE.Group>(null);
  const shape = useMemo(() => new THREE.Shape(heartPoints(.063).map(([x,y]) => new THREE.Vector2(x,y))), []);
  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.elapsedTime - start.current;
    group.current.visible = t >= 0 && t < 1.2;
    if (!group.current.visible) return;
    group.current.children.forEach((mesh, i) => {
      const s = i % 2 ? 1 : -1;
      mesh.position.set(s * (.32 + t * (.4 + .16 * (i % 4))), .7 + t * (1.25 + i * .12), .83);
      mesh.rotation.z = s * t * .45;
      mesh.scale.setScalar(Math.sin(t * Math.PI / 1.2) * (1 + i % 3 * .28));
    });
  });
  return <group ref={group} visible={false}>{Array.from({length: special ? 9 : 4}, (_, i) =>
    <mesh key={i} raycast={noRaycast}><shapeGeometry args={[shape]} /><meshBasicMaterial side={THREE.DoubleSide} color={["#FF6086","#FFACB9","#FFD172"][i%3]} /></mesh>
  )}</group>;
}

function Doll({ props, spin, low }: { props: Props; spin: React.RefObject<{ active: boolean; angle: number }>; low: boolean }) {
  const { doc } = props;
  // only what changes the 3D doll (not the card, media or background) triggers a rebuild
  const shapeKey = JSON.stringify({ ...doc, name: "", partnerName: "", partner: null, card: 0, media: 0, floating: 0, background: 0 });
  const paired = !!doc.partner;
  const build = useMemo(() => buildDoll(JSON.parse(shapeKey) as DollDoc, false, paired ? -1 : 0), [shapeKey, paired]);
  useEffect(() => () => disposeBuild(build), [build]);

  const partner = useMemo(() => doc.partner ? withAnimal(JSON.parse(shapeKey) as DollDoc, doc.partner) : null, [shapeKey, doc.partner]);
  const second = useMemo(() => partner && buildDoll(partner, false, 1), [partner]);
  useEffect(() => () => { if (second) disposeBuild(second); }, [second]);
  const burst = useRef(-10);
  const clock = useThree(st => st.clock);
  const root = useRef<THREE.Group>(null);
  const squash = useRef<THREE.Group>(null);
  const sq = useRef({ s: 0, v: 0 });
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 10), []);
  const clip: Clip = useMemo(() => ({ planes: [plane], intersection: false }), [plane]);
  const knitting = !!props.knit;
  const shown = props.extrasShown ?? Infinity;
  const friends = props.friends ?? [];
  const tight = useThree((st) => st.size.width < st.size.height * 0.9);
  const radius = build.rig.R + (paired ? .76 : 0);
  const spots = useMemo(() => friendSpots(friends.length, radius, tight), [friends.length, radius, tight]);

  const nap = doc.pose === "nap";
  const height = nap ? 1.66 : Math.max(build.height, second?.height ?? 0) + (doc.pose === "stand" ? .46 : .12);
  useFrame((state, dt) => {
    // knitting: reveal the doll round by round from the bottom (snapped to stitch rows)
    if (props.knit) {
      const p = Math.min(1, props.knit.current ?? 1);
      const row = 0.046;
      plane.constant = p >= 1 ? 100 : p <= 0 ? -1 : Math.ceil((p * height) / row) * row;
    }
    // squeeze spring
    const S = sq.current;
    spring(S, 0, dt, 260, 9);
    if (squash.current) {
      const breathe = Math.sin(state.clock.elapsedTime * 1.6) * 0.008;
      const k = S.s;
      squash.current.scale.set(1 + k * 0.13 - breathe * 0.5, 1 - k * 0.18 + breathe, 1 + k * 0.13 - breathe * 0.5);
    }
    if (root.current) {
      if (spin.current.active) {
        spin.current.angle += dt * ((Math.PI * 2) / 4);
        root.current.rotation.y = spin.current.angle;
      } else if (props.autoRotate) root.current.rotation.y += dt * 0.25;
    }
  });

  const tap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6 || (props.knit && props.knit.current < 1)) return;
    e.stopPropagation();
    sq.current.v += 9;
    burst.current = clock.elapsedTime;
    props.onSqueeze?.();
  };

  // frame the friends only once they are on stage, so the doll is big while it is being knitted
  const showFriends = props.showFriends !== false && friends.length > 0;
  const base = (nap ? 2.65 : Math.max(1.7, build.rig.head.r.x * 2 + .9)) + (second ? (nap ? 2.12 : 1.4) : 0);
  const width = showFriends ? Math.max(base, 2 * Math.max(...spots.map((p) => Math.abs(p.x))) + 0.75) : base;
  const finished = !knitting || props.showFriends !== false;

  return (
    <>
      <FitCamera height={height} width={width} />
      <group ref={root}>
        <group ref={squash} onClick={tap}>
          <ClipCtx.Provider value={knitting ? clip : null}>
            <Figure doc={doc} build={build} side={second ? -1 : 0} shown={shown} finished={finished} />
            {second && partner && <Figure doc={{...partner, name: doc.partnerName}} build={second} side={1} shown={shown} finished={finished} />}
          </ClipCtx.Provider>
          <SqueezeHearts start={burst} special={!!ANIMAL_BY_ID[doc.animal].feature || !!second} />
        </group>
        {friends.map((f, i) => (
          <Mini key={i} f={f} spot={spots[i]} shown={props.showFriends !== false} delay={0.12 * i} onTap={() => props.onFriendTap?.(i)} />
        ))}
        {knitting && <Knitting build={build} knit={props.knit!} color={doc.color} tight={tight} />}
      </group>
      <SoftShadow y={-0.005} scale={Math.max(4, width * 1.6)} far={1.2} blur={4} opacity={0.5} low={low} />
    </>
  );
}

export default function DollScene(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spin = useRef({ active: false, angle: 0 });

  useImperativeHandle(props.handle, () => ({
    canvas: () => canvasRef.current,
    snapshot: () =>
      new Promise((resolve) => {
        const c = canvasRef.current;
        if (!c) return resolve(null);
        requestAnimationFrame(() => c.toBlob((b) => resolve(b), "image/png"));
      }),
    recordSpin: async (seconds = 4) => {
      const c = canvasRef.current;
      if (!c || typeof MediaRecorder === "undefined" || !c.captureStream) return null;
      const types = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
      const mime = types.find((t) => MediaRecorder.isTypeSupported(t));
      if (!mime) return null;
      const stream = c.captureStream(30);
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const done = new Promise<void>((res) => (rec.onstop = () => res()));
      spin.current = { active: true, angle: 0 };
      rec.start(250);
      await new Promise((r) => setTimeout(r, seconds * 1000));
      rec.stop();
      await done;
      spin.current.active = false;
      stream.getTracks().forEach((t) => t.stop());
      return { blob: new Blob(chunks, { type: mime.split(";")[0] }), ext: mime.startsWith("video/mp4") ? "mp4" : "webm" };
    },
  }));

  const { low, ref, dpr } = useSceneQuality();
  // post-processing would flatten the alpha channel, so the see-through "photo with the doll" canvas skips it
  const fx = !low && !props.transparent;
  return (
    <Canvas
      className={props.className}
      ref={ref}
      dpr={low ? [1, 1.5] : dpr}
      flat
      camera={{ position: [0, 1.4, 5], fov: 34 }}
      gl={{ ...canvasGl({ fx, alpha: !!props.transparent }), antialias: !low && !fx }}
      onCreated={({ gl }) => {
        canvasRef.current = gl.domElement;
        gl.localClippingEnabled = true;
      }}
      style={{ touchAction: "none" }}
    >
      {!props.transparent && <color attach="background" args={[props.doc.background]} />}
      <StudioLights />
      <Doll props={props} spin={spin} low={low} />
      <OrbitControls makeDefault enablePan={false} minDistance={2} maxDistance={16} minPolarAngle={0.25} maxPolarAngle={1.5} />
      {fx && <PostFX aoRadius={0.22} aoIntensity={1.6} />}
    </Canvas>
  );
}
