"use client";
/* eslint-disable react-hooks/immutability -- imperative three.js: per-frame page angles, pop-up folds, confetti */

// The pop-up book. Pages are bound along the x axis at the back: a turned page stands up as the "wall"
// (with the words), the next page lies flat as the "floor", and the pop-ups are parallel folds between the two,
// so they rise and fold exactly with the angle between those two pages (like real paper engineering).

import { recordScene } from "@/lib/video";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Component, useLayoutEffect, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitImpl } from "three-stdlib";
import { COVER_BY_ID, DRIFTS, LIMITS, spreadsOf, tintOf, type AskDoc, type PropId, type RainId, type Spread, type StageId } from "@/lib/ask";
import { useReducedMotion } from "@/lib/useReducedMotion";
import Air from "../three/Air";
import { clayMaterial } from "../three/clay";
import { heartPoints, petal, starPoints } from "../three/shapes";
import { canvasGl, noRaycast, useSceneQuality } from "../three/look";
import { COVER_D, COVER_T, COVER_W, LEAF_T, PAGE_D, PAGE_W, backBoard, frontBoard, leafGeometry, printGeometry } from "./coverModel";
import SimpleBook from "./SimpleBook";
import {
  POLAROID_W, TICKET_H, TICKET_W, cardGeometry, centeredLabel, coverTexture, floorTexture, loadFont, polaroidTexture,
  propSheet, stageSheet, ticketTexture, wallTexture, type WallContent,
} from "./paper";
import { STRIP_AT, STRIP_W } from "./stages";

const GAP = 0.012, OPEN = THREE.MathUtils.degToRad(98);
const TURN_S = 0.9;

export interface BookHandle {
  snapshot: () => Promise<Blob | null>;
  recordOpen: (seconds?: number) => Promise<{ blob: Blob; ext: string } | null>;
  canvas: () => HTMLCanvasElement | null;
}

export interface BookProps {
  doc: AskDoc;
  /** -1 = closed, 0.. = the spread that lies open */
  spread: number;
  className?: string;
  handle?: React.RefObject<BookHandle | null>;
  transparent?: boolean;
  /** quiz picks so far, per spread index */
  picks?: Record<number, number[]>;
  onPick?: (spread: number, choice: number) => void;
  onYes?: () => void;
  onNo?: () => void;
  onCover?: () => void;
  onPage?: () => void;
  /** bump to throw paper confetti */
  celebrate?: number;
  /** builder: show "add your photo" on empty polaroids */
  hints?: boolean;
}

/* ------------------------------------------------------------------ paper */

/** Printed card is not lit, so the ink stays clear at every angle; the cut edges are shaded in the geometry. */
function Card({ geo, map, still }: { geo: THREE.BufferGeometry; map: THREE.Texture; still?: boolean }) {
  return (
    <mesh geometry={geo} raycast={still ? noRaycast : undefined}>
      <meshBasicMaterial map={map} vertexColors />
    </mesh>
  );
}

let foot: THREE.CanvasTexture | null = null;
/** The glued tab and the soft shadow where a piece meets the page. */
function footTexture() {
  if (foot) return foot;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const x = c.getContext("2d")!;
  // the fold runs across at a third of the height; the camera is on the lower side
  x.filter = "blur(9px)";
  x.fillStyle = "rgba(66,36,70,0.42)";
  x.beginPath();
  x.ellipse(128, 48, 108, 24, 0, 0, Math.PI * 2);
  x.fill();
  x.filter = "none";
  const tab = x.createLinearGradient(0, 42, 0, 74);
  tab.addColorStop(0, "#E6DAE0");
  tab.addColorStop(0.35, "#FFFDF9");
  tab.addColorStop(1, "#F4ECEE");
  x.fillStyle = tab;
  x.beginPath();
  x.moveTo(62, 42); x.lineTo(194, 42); x.lineTo(180, 74); x.lineTo(76, 74);
  x.fill();
  foot = new THREE.CanvasTexture(c);
  foot.colorSpace = THREE.SRGBColorSpace;
  return foot;
}
const footPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/* ------------------------------------------------------------------ animation helpers */

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Spring stepped at ≤60 Hz; long frames snap (see DollScene). */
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

type Angles = React.RefObject<number[]>;

/* ------------------------------------------------------------------ a pop-up piece */

/** Parallel fold: stands on the floor page at depth d, always parallel to the wall page. */
function Piece({ i, theta, x, d, order = 0, tilt = 0, foot, children }: {
  i: number; theta: Angles; x: number; d: number; order?: number; tilt?: number; /** of its foot: how wide, and how far off the middle */ foot: [number, number]; children: React.ReactNode;
}) {
  const g = useRef<THREE.Group>(null), shade = useRef<THREE.Mesh>(null), map = useMemo(() => footTexture(), []);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const th = theta.current[i] ?? 0;
    o.visible = th > 0.02;
    o.rotation.x = Math.PI / 2 - th;
    if (shade.current) shade.current.visible = th > 0.7;
  });
  return (
    <group position={[x, LEAF_T / 2 + 0.0012 + order * 0.0005, d]}>
      <group ref={g}>
        <group rotation={[0, tilt, 0]}>{children}</group>
      </group>
      <group rotation={[0, tilt, 0]}>
        <mesh ref={shade} geometry={footPlane} position={[foot[1], 0.0004, 0.028]} scale={[foot[0] * 1.25, 1, 0.17]} raycast={noRaycast} visible={false}>
          <meshBasicMaterial map={map} transparent depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

const footOf = (id: PropId, size: number) => { const [w, x] = propSheet(id).foot; return [Math.max(0.22, w * 0.92) * size, x * size] as [number, number]; };
/** A pop-up that wiggles when tapped. */
function PropCut({ id, size }: { id: PropId; size: number }) {
  const { geo, map } = useMemo(() => propSheet(id), [id]);
  const g = useRef<THREE.Group>(null);
  const w = useRef({ s: 0, v: 0 });
  useFrame((_, dt) => {
    spring(w.current, 0, dt, 200, 7);
    if (g.current) g.current.rotation.z = w.current.s * 0.5;
  });
  return (
    <group
      ref={g}
      scale={size}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        w.current.v += 6;
      }}
    >
      <Card geo={geo} map={map} />
    </group>
  );
}

function Polaroid({ url, caption, font, tint, size, hint }: { url: string | null; caption: string; font: AskDoc["font"]; tint: string; size: number; hint: boolean }) {
  const map = useMemo(() => polaroidTexture(url, caption, font, tint, hint), [url, caption, font, tint, hint]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group scale={size}>
      <Card geo={cardGeometry(POLAROID_W, 1, 0.04)} map={map} />
    </group>
  );
}

/** A paper sign with a word on it (quiz choices, Yes/No). */
function Tag({ w, h, text, bg, color, font, border }: { w: number; h: number; text: string; bg: string; color: string; font: AskDoc["font"]; border?: string }) {
  const map = useMemo(() => centeredLabel(text, { bg, color, font, w, h, border }), [text, bg, color, font, w, h, border]);
  useEffect(() => () => map.dispose(), [map]);
  return <Card geo={cardGeometry(w, h)} map={map} />;
}

/* ------------------------------------------------------------------ quiz choices */

const TAG_TINTS = ["#FFEBB0", "#E3D6FF", "#FFD6E2"];

function Choices({ i, theta, page, picks, onPick, font }: {
  i: number; theta: Angles; page: Extract<Spread, { kind: "page" }>["page"]; picks: number[]; onPick?: (c: number) => void; font: AskDoc["font"];
}) {
  const quiz = page.quiz!;
  const list = quiz.choices.map((c, k) => ({ c, k }));
  const n = list.length;
  const w = n > 2 ? 0.42 : 0.5, h = 0.22;
  const xs = n > 2 ? [-0.48, 0, 0.48] : [-0.3, 0.3];
  const solved = picks.includes(quiz.answer);
  return (
    <>
      {list.map(({ c, k }, j) => {
        const picked = picks.includes(k);
        const right = picked && k === quiz.answer;
        const wrong = picked && !right;
        return (
          <Piece key={k} i={i} theta={theta} x={xs[j]} d={0.6 + (j % 2) * 0.12} order={j} foot={[w, 0]}>
            <Bouncer active={right} shake={wrong ? picks.length : 0}>
              <group
                onClick={(e: ThreeEvent<MouseEvent>) => {
                  if (e.delta > 6) return;
                  e.stopPropagation();
                  if (!solved) onPick?.(k);
                }}
              >
                <Tag w={w} h={h} text={c || `ข้อ ${k + 1}`} font={font}
                  bg={right ? "#9FDCC0" : wrong ? "#ECE7F1" : TAG_TINTS[j % TAG_TINTS.length]} color={wrong ? "#695C77" : "#3B2F4A"} border="#FFFFFF" />
              </group>
            </Bouncer>
          </Piece>
        );
      })}
    </>
  );
}

/** Bounces while `active`; shakes once each time `shake` changes. */
function Bouncer({ active, shake, children }: { active: boolean; shake: number; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const s = useRef({ s: 0, v: 0 });
  const last = useRef(shake);
  useFrame((st, dt) => {
    if (shake !== last.current) {
      last.current = shake;
      s.current.v += 10;
    }
    spring(s.current, 0, dt, 260, 8);
    const o = g.current;
    if (!o) return;
    o.rotation.z = s.current.s * 0.35;
    o.position.y = active ? Math.abs(Math.sin(st.clock.elapsedTime * 5)) * 0.05 : 0;
  });
  return <group ref={g}>{children}</group>;
}

/* ------------------------------------------------------------------ what stands on each spread */

function TicketCut({ doc }: { doc: AskDoc }) {
  const key = JSON.stringify([doc.ticket, doc.card, doc.font, doc.cover.color]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key covers what the ticket shows
  const map = useMemo(() => ticketTexture(doc), [key]);
  useEffect(() => () => map.dispose(), [map]);
  return <Card geo={cardGeometry(TICKET_W, TICKET_H, 0.05, 0.055)} map={map} />;
}

/** Where pop-ups stand: x, distance from the fold, size. The first three rows are as they have always been. */
export const PROP_SPOTS: Record<number, [number, number, number][]> = {
  1: [[0, 0.42, 0.58]],
  2: [[-0.36, 0.4, 0.52], [0.38, 0.62, 0.46]],
  3: [[-0.48, 0.5, 0.42], [0, 0.32, 0.5], [0.48, 0.62, 0.42]],
  4: [[-0.5, 0.36, 0.4], [-0.18, 0.68, 0.38], [0.18, 0.34, 0.42], [0.51, 0.66, 0.38]],
  5: [[-0.53, 0.42, 0.36], [-0.27, 0.74, 0.34], [0, 0.34, 0.4], [0.27, 0.74, 0.34], [0.53, 0.42, 0.36]],
};

/** Scenery behind and in front of the pop-ups; never in the way of a tap. */
function Scenery({ i, theta, stage }: { i: number; theta: Angles; stage: Exclude<StageId, "none"> }) {
  return (["back", "front"] as const).map((which, n) => {
    const { geo, map } = stageSheet(stage, which);
    return <Piece key={which} i={i} theta={theta} x={0} d={STRIP_AT[which]} order={n * 6 - 1} foot={[STRIP_W * 0.86, 0]}><Card geo={geo} map={map} still /></Piece>;
  });
}

function SpreadPieces({ i, spread, doc, theta, props }: { i: number; spread: Spread; doc: AskDoc; theta: Angles; props: BookProps }) {
  const tint = tintOf(COVER_BY_ID[doc.cover.color]);
  if (spread.kind === "question") {
    return (
      <>
        {doc.question.props.slice(0, 2).map((id, j) => (
          <Piece key={`${id}${j}`} i={i} theta={theta} x={j ? 0.56 : -0.56} d={0.18} order={j + 3} foot={footOf(id, 0.3)}>
            <PropCut id={id} size={0.3} />
          </Piece>
        ))}
        {[doc.question.yes || "ใช่", doc.question.no || "ไม่"].map((label, index) => (
          <Piece key={index} i={i} theta={theta} x={index ? 0.32 : -0.32} d={0.62} foot={[0.56, 0]}>
            <group onClick={(e) => {
              e.stopPropagation();
              if (e.delta <= 6) (index ? props.onNo : props.onYes)?.();
            }}>
              <Tag w={0.56} h={0.28} text={label} bg={index ? "#E3D6FF" : "#FF8FAB"} color="#3B2F4A" font={doc.font} />
            </group>
          </Piece>
        ))}
      </>
    );
  }
  if (spread.kind === "done") {
    return doc.ticket.on ? (
      <>
        <Piece i={i} theta={theta} x={0} d={0.34} foot={[TICKET_W, 0]}>
          <TicketCut doc={doc} />
        </Piece>
        <Piece i={i} theta={theta} x={-0.56} d={1.0} order={1} foot={footOf("hearts", 0.3)}><PropCut id="hearts" size={0.3} /></Piece>
        <Piece i={i} theta={theta} x={0.56} d={1.05} order={2} foot={footOf("sparkle", 0.28)}><PropCut id="sparkle" size={0.28} /></Piece>
      </>
    ) : (
      <>
        <Piece i={i} theta={theta} x={0} d={0.4} foot={footOf("heart", 0.62)}><PropCut id="heart" size={0.62} /></Piece>
        <Piece i={i} theta={theta} x={-0.5} d={0.62} order={1} foot={footOf("flower", 0.42)}><PropCut id="flower" size={0.42} /></Piece>
        <Piece i={i} theta={theta} x={0.5} d={0.66} order={2} foot={footOf("sparkle", 0.36)}><PropCut id="sparkle" size={0.36} /></Piece>
      </>
    );
  }
  const page = spread.page;
  if (page.kind === "quiz" && page.quiz) {
    return <Choices i={i} theta={theta} page={page} picks={props.picks?.[i] ?? []} onPick={(c) => props.onPick?.(i, c)} font={doc.font} />;
  }
  if (page.kind === "photo") {
    const photos: (string | null)[] = page.photos.length ? page.photos : [null];
    const m = photos.length;
    const spots: [number, number, number, number][] = m === 1 ? [[0, 0.42, 0.6, 0]] : m === 2 ? [[-0.34, 0.36, 0.54, -0.1], [0.34, 0.46, 0.54, 0.08]] : [[-0.48, 0.34, 0.46, -0.12], [0, 0.26, 0.5, 0.03], [0.48, 0.4, 0.46, 0.1]];
    return (
      <>
        {photos.map((u, j) => (
          <Piece key={`${u}${j}`} i={i} theta={theta} x={spots[j][0]} d={spots[j][1]} tilt={spots[j][3]} order={j} foot={[spots[j][2] * POLAROID_W, 0]}>
            <Polaroid url={u} caption="" font={doc.font} tint={tint} size={spots[j][2]} hint={!!props.hints} />
          </Piece>
        ))}
        {page.props.slice(0, LIMITS.besidePhotos).map((id, j) => (
          <Piece key={`${id}${j}`} i={i} theta={theta} x={j ? 0.56 : -0.56} d={staged(page.stage) ? 0.92 : 1.02} order={j + 3} foot={footOf(id, 0.3)}>
            <PropCut id={id} size={0.3} />
          </Piece>
        ))}
      </>
    );
  }
  const spots = PROP_SPOTS[Math.min(LIMITS.props, page.props.length)] ?? [];
  return (
    <>
      {page.props.slice(0, LIMITS.props).map((id, j) => (
        <Piece key={`${id}${j}`} i={i} theta={theta} x={spots[j][0]} d={spots[j][1]} order={j} foot={footOf(id, spots[j][2])}>
          <PropCut id={id} size={spots[j][2]} />
        </Piece>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ pages */

/** The page after Yes keeps the scenery of the question. */
const stageOf = (doc: AskDoc, s: Spread) => (s.kind === "page" ? s.page.stage : doc.question.stage);

function wallContent(spreads: Spread[], i: number): WallContent | null {
  const s = spreads[i];
  if (!s) return null;
  if (s.kind === "page") return { kind: "page", page: s.page, num: s.index + 1, total: spreads.length - 2 };
  return { kind: s.kind };
}

/** The words of spread `i`, printed on the back of the page that stands up for it. */
function WallPrint({ doc, spreads, i, fontsReady }: { doc: AskDoc; spreads: Spread[]; i: number; fontsReady: boolean }) {
  const content = wallContent(spreads, i);
  const stage = spreads[i] && stageOf(doc, spreads[i]);
  const key = JSON.stringify([content, stage, doc.font, doc.paper, doc.frame, doc.print, doc.cover.color, content?.kind === "question" ? doc.question.text : 0, content?.kind === "done" ? doc.done : 0, fontsReady]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key covers everything the print shows
  const map = useMemo(() => (content ? wallTexture(doc, content, stage) : null), [key]);
  useEffect(() => () => map?.dispose(), [map]);
  if (!map) return null;
  return (
    <mesh geometry={printGeometry(PAGE_W, PAGE_D, 0.05, true)} position={[0, -LEAF_T / 2 - 0.0006, 0]} raycast={noRaycast}>
      <meshBasicMaterial map={map} />
    </mesh>
  );
}

function FloorPrint({ doc, stage }: { doc: AskDoc; stage?: StageId }) {
  const map = useMemo(() => floorTexture(doc, stage), [doc, stage]);
  return (
    <mesh geometry={printGeometry(PAGE_W, PAGE_D, 0.05, false)} position={[0, LEAF_T / 2 + 0.0006, 0]} raycast={noRaycast}>
      <meshBasicMaterial map={map} />
    </mesh>
  );
}

const staged = (s?: StageId) => (s && s !== "none" ? s : null);
/** Ornaments sit along the top of the cover, over the edge of the title label. */
const CHARM_SPOTS = [[0], [-0.42, 0.42], [-0.5, 0, 0.5]];
let glow: THREE.CanvasTexture | null = null;
const halo = () => {
  if (!glow) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 8, 32, 32, 32);
    g.addColorStop(0, "rgba(66,36,70,0.4)");
    g.addColorStop(1, "rgba(66,36,70,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    glow = new THREE.CanvasTexture(c);
    glow.colorSpace = THREE.SRGBColorSpace;
  }
  return glow;
};
const hingeOf = (s: number): [number, number, number] => [0, COVER_T + s, -s];

/* ------------------------------------------------------------------ camera */

function FitCamera({ open }: { open: boolean }) {
  const { camera, size, controls } = useThree();
  const goal = useRef<{ target: THREE.Vector3; d: number; dir: THREE.Vector3 } | null>(null);
  const framed = useRef("");
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const tan = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2));
    const hFit = (PAGE_W * 0.64) / (tan * aspect);
    const vFit = (open ? PAGE_D * 0.92 : PAGE_D * 0.66) / tan;
    const d = Math.max(hFit, vFit) + 0.25;
    // open: aim between the standing page's top and the lying page's front edge so the spread sits mid-screen
    const target = open ? new THREE.Vector3(0, PAGE_D * 0.4, PAGE_D * 0.4) : new THREE.Vector3(0, 0.05, PAGE_D * 0.5);
    const dir = (open ? new THREE.Vector3(0, 0.5, 1) : new THREE.Vector3(0, 1.25, 1)).normalize();
    const key = `${size.width}x${size.height}`;
    const c = controls as unknown as OrbitImpl | null;
    if (framed.current !== key) {
      framed.current = key;
      goal.current = null;
      camera.position.copy(target).add(dir.clone().multiplyScalar(d));
      camera.lookAt(target);
      if (c) {
        c.target.copy(target);
        c.update();
      }
      return;
    }
    goal.current = { target, d, dir };
  }, [camera, size.width, size.height, open, controls]);
  useFrame((_, dt) => {
    const c = controls as unknown as OrbitImpl | null;
    const g = goal.current;
    if (!g || !c) return;
    const k = 1 - Math.exp(-dt * 2.6);
    c.target.lerp(g.target, k);
    const off = camera.position.clone().sub(c.target);
    const len = off.length() + (g.d - off.length()) * k;
    off.normalize().lerp(g.dir, k).normalize();
    camera.position.copy(c.target).add(off.multiplyScalar(len));
    c.update();
    if (c.target.distanceTo(g.target) < 0.002 && Math.abs(len - g.d) < 0.005) goal.current = null;
  });
  return null;
}

/* ------------------------------------------------------------------ confetti + background */

const RAIN: Record<RainId | "hearts", { shape: () => THREE.BufferGeometry; colors: string[]; size: number; fall: number; n: number }> = {
  hearts: { shape: () => new THREE.ShapeGeometry(new THREE.Shape(heartPoints(0.5, 22).map(([x, y]) => new THREE.Vector2(x, y)))), colors: ["#FF8FAB", "#FFD166", "#9FDCC0", "#9CCBF0", "#C3A6FF", "#FFFFFF", "#F06B8B"], size: 1, fall: 1, n: 90 },
  petals: { shape: () => petal({ w: 0.62, len: 1.1, cup: 0.6, curl: 0.6, tip: "notch", segU: 4, segV: 4, shadeBase: 0.85 }), colors: ["#FF9DBB", "#FFC4D5", "#FFE1E9", "#FFB3C7"], size: 0.9, fall: 0.75, n: 110 },
  stars: { shape: () => new THREE.ShapeGeometry(new THREE.Shape(starPoints(0.55).map(([x, y]) => new THREE.Vector2(x, y)))), colors: ["#FFD45E", "#FFE9A8", "#FFFFFF", "#C6AEF2"], size: 1, fall: 1, n: 90 },
  paper: { shape: () => new THREE.PlaneGeometry(0.42, 0.9), colors: ["#FF7FA3", "#FFD34D", "#7FB6FF", "#7FD4BE", "#B99CF2", "#FF9A6B"], size: 0.8, fall: 1.15, n: 130 },
  gold: { shape: () => new THREE.CircleGeometry(0.36, 5), colors: ["#F6CC62", "#FFE9A8", "#D9A441", "#FFF6D6"], size: 0.75, fall: 0.9, n: 130 },
  snow: { shape: () => new THREE.CircleGeometry(0.3, 12), colors: ["#FFFFFF", "#EAF4FF", "#D5E6FA"], size: 0.7, fall: 0.6, n: 130 },
  bubbles: { shape: () => new THREE.RingGeometry(0.44, 0.52, 24), colors: ["#FFFFFF", "#BFE6F5", "#FFD3E3", "#D9CCFA"], size: 1.5, fall: -0.7, n: 60 },
};
function Confetti({ burst, rain }: { burst: number; rain: RainId | "hearts" }) {
  const { shape, colors, size, fall, n } = RAIN[rain];
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => shape(), [shape]);
  useEffect(() => () => geo.dispose(), [geo]);
  const parts = useMemo(() => Array.from({ length: n }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), s: 0.06 })), [n]);
  const live = useRef(0);
  useEffect(() => {
    const m = mesh.current;
    if (!m || !burst) return;
    parts.forEach((q, i) => {
      q.p.set((Math.random() - 0.5) * 2.4, fall < 0 ? -Math.random() * 1.2 : 1.8 + Math.random() * 1.4, (Math.random() - 0.2) * 1.6);
      q.v.set((Math.random() - 0.5) * 0.3, (-0.5 - Math.random() * 0.5) * fall, (Math.random() - 0.5) * 0.2);
      q.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      q.w.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4);
      if (fall < 0) { q.r.set(0, 0, 0); q.w.set(0, 0, 0); }
      q.s = (0.05 + Math.random() * 0.06) * size;
      m.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    live.current = 6;
  }, [burst, parts, colors, size, fall]);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  useFrame((st, dt) => {
    const m = mesh.current;
    if (!m) return;
    m.visible = live.current > 0;
    if (live.current <= 0) return;
    live.current -= dt;
    const t = st.clock.elapsedTime, end = Math.min(1, live.current / 0.6);
    parts.forEach((q, i) => {
      q.p.addScaledVector(q.v, dt);
      q.p.x += Math.sin(t * 2 + i) * dt * 0.15;
      q.r.x += q.w.x * dt;
      q.r.y += q.w.y * dt;
      q.r.z += q.w.z * dt;
      tmp.position.copy(q.p);
      if (fall < 0) tmp.quaternion.copy(st.camera.quaternion);
      else tmp.rotation.copy(q.r);
      tmp.scale.setScalar(q.p.y < 0.02 && fall > 0 ? 0 : q.s * end);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh key={rain} ref={mesh} args={[geo, undefined, n]} visible={false} raycast={noRaycast} frustumCulled={false}>
      <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
    </instancedMesh>
  );
}

/** A few paper cut-outs floating far behind the book for depth. */
const FLOATING: { p: [number, number, number]; s: number }[] = [
  { p: [-2.1, 1.9, -2.6], s: 0.7 }, { p: [2.0, 1.4, -2.2], s: 0.45 }, { p: [1.4, 2.4, -3.0], s: 0.4 },
  { p: [2.4, 0.5, -3.2], s: 0.6 }, { p: [-1.6, 0.6, -2.4], s: 0.35 }, { p: [-2.6, 1.0, -3.4], s: 0.5 },
];
/** Cut one floating shape per frame once the book is on screen, so they never hold it up. */
function useShown(all: number) {
  const [n, set] = useState(0), frame = useRef(0);
  useFrame(() => { if (n < all && ++frame.current > 12) set(n + 1); });
  return n;
}
const CLASSIC: PropId[] = ["cloud", "heart", "star", "cloud", "sparkle", "heart"];
function Backdrop({ moving }: { moving: boolean }) {
  const g = useRef<THREE.Group>(null), n = useShown(CLASSIC.length);
  useFrame((st) => {
    if (moving) g.current?.children.forEach((c, i) => {
      c.position.y = FLOATING[i].p[1] + Math.sin(st.clock.elapsedTime * 0.6 + i) * 0.06;
      c.rotation.z = Math.sin(st.clock.elapsedTime * 0.4 + i * 2) * 0.08;
    });
  });
  return <group ref={g}>{CLASSIC.slice(0, n).map((id, i) => <group key={i} position={FLOATING[i].p} scale={FLOATING[i].s}><Card {...propSheet(id)} still /></group>)}</group>;
}

/** Where chosen shapes float, as shares of the picture, so a narrow phone shows them all: x, y, size. */
const DRIFTING: [number, number, number][] = [[-0.72, 0.7, 1], [0.74, 0.76, 0.86], [0.06, 0.82, 0.7], [-0.8, -0.62, 0.8], [0.78, -0.56, 0.72], [-0.36, 0.88, 0.56]];
const ray = new THREE.Vector3();
/** With the book closed they come down a little, clear of the heading over the page. */
function Drift({ items, moving, open }: { items: PropId[]; moving: boolean; open: boolean }) {
  const drop = useRef(open ? 1 : 0.6);
  const g = useRef<THREE.Group>(null), n = useShown(items.length);
  useFrame(({ camera, clock }, dt) => {
    drop.current += ((open ? 1 : 0.6) - drop.current) * (moving ? 1 - Math.exp(-dt * 4) : 1);
    const t = moving ? clock.elapsedTime : 0, cam = camera as THREE.PerspectiveCamera, far = 9, h = 2 * far * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), size = Math.min(h * 0.12, h * cam.aspect * 0.19);
    g.current?.children.forEach((c, i) => {
      const [x, y, s] = DRIFTING[i];
      ray.set((x * h * cam.aspect) / 2, ((y > 0 ? y * drop.current : y) * h) / 2 + Math.sin(t * 0.6 + i) * size * 0.12, -far);
      c.position.copy(cam.localToWorld(ray));
      c.quaternion.copy(cam.quaternion);
      c.rotateZ(Math.sin(t * 0.4 + i * 2) * 0.12);
      c.scale.setScalar(size * s);
    });
  });
  return <group ref={g}>{items.slice(0, n).map((id, i) => <group key={i}><group position={[0, -0.5, 0]}><Card {...propSheet(id)} still /></group></group>)}</group>;
}

/** The soft shadow the closed book leaves on the table, painted once instead of rendered from below every frame. */
function TableShadow() {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d")!;
    for (const [blur, inset, alpha] of [[21, 66, 0.32], [8, 62, 0.2]]) { x.filter = `blur(${blur}px)`; x.fillStyle = `rgba(66,36,70,${alpha})`; x.beginPath(); x.roundRect(inset, inset, 256 - inset * 2, 256 - inset * 2, 12); x.fill(); }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh geometry={footPlane} position={[0, -0.002, PAGE_D / 2 + 0.03]} scale={[3.2, 1, 3.2]} raycast={noRaycast}>
      <meshBasicMaterial map={map} transparent depthWrite={false} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ the book */

function Book({ props, demo }: { props: BookProps; demo: React.RefObject<{ active: boolean; t0: number; steps: number[] }> }) {
  const { doc } = props;
  const spreads = useMemo(() => spreadsOf(doc), [doc]);
  const N = spreads.length;

  // fonts must be in before text is baked into textures
  const [fontLoaded, setFontLoaded] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    loadFont(doc.font).then(() => on && setFontLoaded(doc.font));
    return () => {
      on = false;
    };
  }, [doc.font]);
  const fontsReady = fontLoaded === doc.font;

  // angles: [cover, leaf 0, leaf 1, …]; theta[i] = angle between the wall and floor of spread i
  const angles = useRef<number[]>([]);
  const tweens = useRef<{ from: number; to: number; t0: number }[]>([]);
  const theta = useRef<number[]>([]);
  const leafRefs = useRef<(THREE.Group | null)[]>([]);
  const coverRef = useRef<THREE.Group | null>(null);
  const [demoSpread, setDemoSpread] = useState<number | null>(null);

  useFrame((st) => {
    const now = st.clock.elapsedTime;
    let eff = props.spread;
    const dm = demo.current;
    if (dm.active) {
      const k = Math.min(dm.steps.length - 1, Math.floor((now - (dm.t0 || (dm.t0 = now))) / 1.25));
      eff = dm.steps[k];
    }
    const currentDemo = dm.active ? eff : null;
    if (demoSpread !== currentDemo) setDemoSpread(currentDemo);

    // targets: cover open once spread ≥ 0; leaf k stands once we're past spread k
    const want = [eff >= 0 ? OPEN : 0, ...Array.from({ length: N }, (_, k) => (k < eff ? OPEN : 0))];
    if (angles.current.length !== want.length) {
      angles.current = want.slice();
      tweens.current = want.map((w) => ({ from: w, to: w, t0: -10 }));
    }
    let order = 0;
    want.forEach((w, j) => {
      const tw = tweens.current[j];
      if (tw.to !== w) {
        // a page that has to travel goes in turn, so skipping ahead fans the pages
        tweens.current[j] = { from: angles.current[j], to: w, t0: now + order++ * 0.08 };
      }
      const t = tweens.current[j];
      const p = Math.min(1, Math.max(0, (now - t.t0) / TURN_S));
      angles.current[j] = t.from + (t.to - t.from) * ease(p);
    });
    if (coverRef.current) coverRef.current.rotation.x = -angles.current[0];
    leafRefs.current.forEach((g, k) => {
      if (g) g.rotation.x = -angles.current[k + 1];
    });
    theta.current = spreads.map((_, i) => Math.max(0, angles.current[i] - (angles.current[i + 1] ?? 0)));
  });

  const cur = demoSpread ?? props.spread;
  const near = (i: number) => Math.abs(i - cur) <= 1;
  const coverKey = JSON.stringify([{ ...doc.cover, charms: 0 }, doc.card.to, doc.font, fontsReady]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key covers what the cover shows
  const coverMap = useMemo(() => coverTexture(doc), [coverKey]);
  useEffect(() => () => coverMap.dispose(), [coverMap]);

  const sC = N * GAP + 0.012;
  const { color, tie, charms } = doc.cover;
  const boards = useMemo(() => ({ back: backBoard(color, sC), front: frontBoard(color, tie) }), [color, tie, sC]);
  useEffect(() => () => { boards.back.dispose(); boards.front.dispose(); }, [boards]);
  const clay = useMemo(() => clayMaterial({ ground: "#d3b6c8", side: THREE.DoubleSide }), []);
  useEffect(() => () => clay.dispose(), [clay]);
  const tapPage = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    if (props.spread < 0) props.onCover?.();
    else props.onPage?.();
  };

  return (
    <group onClick={tapPage}>
      <mesh geometry={boards.back} material={clay} />

      {/* front cover */}
      <group position={hingeOf(sC)} ref={coverRef}>
        <mesh geometry={boards.front} material={clay} />
        <mesh geometry={printGeometry(COVER_W - 0.03, COVER_D - 0.03, 0.06, false)} position={[0, COVER_T + 0.0008, 0.005]}>
          <meshBasicMaterial map={coverMap} />
        </mesh>
        {charms?.map((id, i) => {
          const at = CHARM_SPOTS[charms.length - 1][i], s = propSheet(id);
          return (
            <group key={i} position={[at, COVER_T + 0.004, 0.45]}>
              <mesh geometry={footPlane} position={[0, 0, -0.13]} scale={[0.36, 1, 0.42]} raycast={noRaycast}>
                <meshBasicMaterial map={halo()} transparent depthWrite={false} />
              </mesh>
              <group position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, (i - (charms.length - 1) / 2) * -0.16]} scale={0.33}><Card {...s} still /></group>
            </group>
          );
        })}
        {/* inside of the cover = the wall of the first spread */}
        <group position={[0, LEAF_T / 2 - 0.0012, 0.005]}>
          {near(0) ? <WallPrint doc={doc} spreads={spreads} i={0} fontsReady={fontsReady} /> : null}
        </group>
      </group>

      {spreads.map((sp, k) => {
        const s = (N - 1 - k) * GAP + 0.004;
        return (
          <group key={k} position={hingeOf(s)} ref={(g) => { leafRefs.current[k] = g; }}>
            <mesh geometry={leafGeometry()}>
              <meshBasicMaterial color={doc.paper} vertexColors />
            </mesh>
            {near(k) && <FloorPrint doc={doc} stage={stageOf(doc, sp)} />}
            {near(k) && staged(stageOf(doc, sp)) && <Scenery i={k} theta={theta} stage={staged(stageOf(doc, sp))!} />}
            {near(k + 1) && k + 1 < N && <WallPrint doc={doc} spreads={spreads} i={k + 1} fontsReady={fontsReady} />}
            {near(k) && fontsReady && <SpreadPieces i={k} spread={sp} doc={doc} theta={theta} props={props} />}
          </group>
        );
      })}
      <TableShadow />
    </group>
  );
}

// Keep navigation, quiz progress and the answer outside the WebGL lifecycle.
export default class BookScene extends Component<BookProps & { onFallback?: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidUpdate(_: BookProps, prev: { failed: boolean }) {
    if (this.state.failed && !prev.failed) this.props.onFallback?.();
  }
  loseContext = () => this.setState({ failed: true });
  render() {
    return this.state.failed ? <SimpleBook {...this.props} /> : <CanvasBook {...this.props} onLost={this.loseContext} />;
  }
}

function CanvasBook(props: BookProps & { onLost: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const demo = useRef({ active: false, t0: 0, steps: [] as number[] });

  useImperativeHandle(props.handle, () => ({
    canvas: () => canvasRef.current,
    snapshot: () =>
      new Promise((resolve) => {
        const c = canvasRef.current;
        if (!c) return resolve(null);
        requestAnimationFrame(() => c.toBlob((b) => resolve(b), "image/png"));
      }),
    recordOpen: async (seconds) => {
      // closed → open → each story page → the question
      const steps = [-1, ...Array.from({ length: props.doc.pages.length + 1 }, (_, i) => i)].slice(0, 7);
      const secs = seconds ?? Math.min(9, 1 + steps.length * 1.25);
      return recordScene(canvasRef.current, secs, (active) => {
        demo.current = { active, t0: 0, steps: active ? steps : [] };
      });
    },
  }));

  const { ref, dpr } = useSceneQuality();
  const moving = !useReducedMotion(), { scene, background, drift } = props.doc;
  const { onLost } = props;
  useLayoutEffect(() => {
    const canvas = ref.current;
    canvas?.addEventListener("webglcontextlost", onLost);
    return () => canvas?.removeEventListener("webglcontextlost", onLost);
  }, [ref, onLost]);
  const open = props.spread >= 0;
  return (
    <Canvas
      className={props.className}
      ref={ref}
      dpr={dpr}
      flat
      camera={{ position: [0, 2.2, 4.2], fov: 34 }}
      gl={canvasGl({ fx: false, alpha: !!props.transparent })}
      onCreated={({ gl }) => {
        canvasRef.current = gl.domElement;
      }}
      style={{ touchAction: "none" }}
    >
      {!props.transparent && <color attach="background" args={[background]} />}
      {!props.transparent && scene && <Air scene={scene} background={background} moving={moving} size={1.15} y={0.5} behind />}
      {!props.transparent && !drift && !scene && <Backdrop moving={moving} />}
      {!props.transparent && drift && <Drift key={drift} items={DRIFTS.find((d) => d.id === drift)?.items ?? []} moving={moving} open={props.spread >= 0} />}
      <Book props={props} demo={demo} />
      <Confetti burst={props.celebrate ?? 0} rain={props.doc.rain ?? "hearts"} />
      <FitCamera open={open} />
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={2.2}
        maxDistance={9}
        minPolarAngle={0.35}
        maxPolarAngle={1.42}
        minAzimuthAngle={-0.75}
        maxAzimuthAngle={0.75}
      />
    </Canvas>
  );
}

export { TICKET_H, TICKET_W };
