"use client";
/* eslint-disable react-hooks/immutability -- imperative three.js: per-frame page angles, pop-up folds, confetti */

// The pop-up book. Pages are bound along the x axis at the back: a turned page stands up as the "wall"
// (with the words), the next page lies flat as the "floor", and the pop-ups are parallel folds between the two,
// so they rise and fold exactly with the angle between those two pages (like real paper engineering).

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Component, useLayoutEffect, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitImpl } from "three-stdlib";
import { COVER_BY_ID, daysSince, spreadsOf, type AskDoc, type PropId, type Spread } from "@/lib/ask";
import { SoftShadow, StudioLights, canvasGl, noRaycast, useSceneQuality } from "../three/look";
import {
  POLAROID_W, TICKET_H, TICKET_W, centeredLabel, coverTexture, floorTexture, loadFont, outlineGeometry, polaroidTexture,
  propGeometry, propTexture, tagOutline, ticketOutline, ticketTexture, wallTexture, type WallContent,
} from "./paper";

export const PAGE_W = 1.5, PAGE_D = 1.5;
const LEAF_T = 0.005, GAP = 0.012, COVER_T = 0.03, OPEN = THREE.MathUtils.degToRad(98);
const COVER_W = PAGE_W + 0.08, COVER_D = PAGE_D + 0.05;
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
  /** every time they try for the No button (tap or mouse-over) */
  onNo?: (attempts: number) => void;
  onCover?: () => void;
  onPage?: () => void;
  /** bump to throw paper confetti */
  celebrate?: number;
  /** builder: show "add your photo" on empty polaroids */
  hints?: boolean;
}

/* ------------------------------------------------------------------ materials */

const PAPER = { roughness: 0.82, sheen: 0.25, sheenRoughness: 0.8, sheenColor: "#ffffff" } as const;
const EDGE = "#FFFDF8";

function PaperMat({ map, color = "#FFFFFF", attach, side = THREE.FrontSide }: { map?: THREE.Texture | null; color?: string; attach?: string; side?: THREE.Side }) {
  // Keep the printed ink clear under the studio lights, including at grazing angles.
  if (map) return <meshBasicMaterial attach={attach} map={map} color={color} side={side} />;
  return <meshPhysicalMaterial attach={attach} color={color} side={side} {...PAPER} />;
}

/** A cut-out: extruded outline, printed face (both caps), white paper edge. */
function Cut({ geo, map, color = "#FFFFFF" }: { geo: THREE.BufferGeometry; map: THREE.Texture | null; color?: string }) {
  return (
    <mesh geometry={geo}>
      <PaperMat attach="material-0" map={map} color={color} />
      <PaperMat attach="material-1" color={EDGE} />
    </mesh>
  );
}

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
function Piece({ i, theta, x, d, order = 0, tilt = 0, children }: {
  i: number; theta: Angles; x: number; d: number; order?: number; tilt?: number; children: React.ReactNode;
}) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const th = theta.current[i] ?? 0;
    o.visible = th > 0.02;
    o.rotation.x = Math.PI / 2 - th;
  });
  return (
    <group position={[x, LEAF_T / 2 + 0.0012 + order * 0.0005, d]}>
      <group ref={g}>
        <group rotation={[0, tilt, 0]}>{children}</group>
      </group>
    </group>
  );
}

/** A pop-up that wiggles when tapped. */
function PropCut({ id, size }: { id: PropId; size: number }) {
  const geo = useMemo(() => propGeometry(id), [id]);
  const map = useMemo(() => propTexture(id), [id]);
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
      <Cut geo={geo} map={map} />
    </group>
  );
}

function Polaroid({ url, caption, font, tint, size, hint }: { url: string | null; caption: string; font: AskDoc["font"]; tint: string; size: number; hint: boolean }) {
  const geo = useMemo(() => outlineGeometry(`polaroid`, tagOutline(POLAROID_W, 1, 0.04)), []);
  const map = useMemo(() => polaroidTexture(url, caption, font, tint, hint), [url, caption, font, tint, hint]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group scale={size}>
      <Cut geo={geo} map={map} />
    </group>
  );
}

/** A paper sign with a word on it (quiz choices, Yes/No). */
function Tag({ w, h, text, bg, color, font, border }: { w: number; h: number; text: string; bg: string; color: string; font: AskDoc["font"]; border?: string }) {
  const geo = useMemo(() => outlineGeometry(`tag:${w}x${h}`, tagOutline(w, h)), [w, h]);
  const map = useMemo(() => centeredLabel(text, { bg, color, font, w, h, border }), [text, bg, color, font, w, h, border]);
  useEffect(() => () => map.dispose(), [map]);
  return <Cut geo={geo} map={map} />;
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
          <Piece key={k} i={i} theta={theta} x={xs[j]} d={0.6 + (j % 2) * 0.12} order={j}>
            <Bouncer active={right} shake={wrong ? picks.length : 0}>
              <group
                onClick={(e: ThreeEvent<MouseEvent>) => {
                  if (e.delta > 6) return;
                  e.stopPropagation();
                  if (!solved) onPick?.(k);
                }}
              >
                <Tag w={w} h={h} text={c || `ข้อ ${k + 1}`} font={font}
                  bg={right ? "#9FDCC0" : wrong ? "#ECE7F1" : TAG_TINTS[j % TAG_TINTS.length]} color={wrong ? "#A69CB3" : "#3B2F4A"} border="#FFFFFF" />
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

/* ------------------------------------------------------------------ the question: Yes + the No that can't be pressed */

type Trick = "run" | "shrink" | "words" | "flip";
const TAG_W = 0.56, TAG_H = 0.28, YES_D = 0.62, YES_X = -0.32, NO_X = 0.32, BASE_Y = LEAF_T / 2 + 0.0015;
// where the No sign may hop to (x, distance from the hinge); all inside the page at full size
const SPOTS: [number, number][] = [[0.38, 0.95], [0.1, 1.14], [-0.4, 1.1], [-0.05, 0.9], [0.38, 1.16], [-0.38, 1.16], [0.42, 0.66], [0.05, 0.34]];

function Answer({ i, theta, doc, onYes, onNo }: { i: number; theta: Angles; doc: AskDoc; onYes?: () => void; onNo?: (n: number) => void }) {
  const q = doc.question;
  const yesG = useRef<THREE.Group>(null);
  const noG = useRef<THREE.Group>(null);
  const flipG = useRef<THREE.Group>(null);
  const [label, setLabel] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const S = useRef({
    attempts: 0, x: NO_X, d: YES_D, fx: NO_X, fd: YES_D, tx: NO_X, td: YES_D, hop: 1,
    noScale: { s: 1, v: 0 }, yesScale: { s: 1, v: 0 }, noTarget: 1, yesTarget: 1, flip: 0, flipped: false, lastHover: 0,
  });
  // the No gives up and becomes a Yes somewhere between the 5th and 7th try
  const [flipAt] = useState(() => 5 + Math.floor(Math.random() * 3));

  const yesX = () => YES_X + (S.current.yesScale.s - 1) * 0.1;

  const pickTricks = (n: number): Trick[] => {
    const st = S.current;
    if (n >= flipAt || (n >= 3 && Math.random() < 0.15)) return ["flip"];
    const r = Math.random();
    const canShrink = st.noTarget > 0.6;
    const first: Trick = canShrink ? (r < 0.45 ? "run" : r < 0.75 ? "shrink" : "words") : r < 0.7 ? "run" : "words";
    const out: Trick[] = [first];
    // mix: often a second trick rides along (moving + pleading, shrinking + pleading)
    if (first !== "words" && Math.random() < 0.5) out.push("words");
    if (first === "words" && Math.random() < 0.6) out.push(canShrink && Math.random() < 0.5 ? "shrink" : "run");
    return out;
  };

  const run = () => {
    const st = S.current;
    const yx = yesX(), yw = TAG_W * st.yesTarget, nw = TAG_W * st.noTarget;
    const ok = SPOTS.filter(([x, d]) => {
      if (Math.hypot(x - st.tx, d - st.td) < 0.28) return false;
      if (Math.abs(x) + nw / 2 > PAGE_W / 2 - 0.04) return false;
      // folded flat (when the page turns) it must not stick out past the front edge
      if (d + TAG_H * st.noTarget > PAGE_D - 0.04) return false;
      return !(Math.abs(x - yx) < (yw + nw) / 2 + 0.04 && Math.abs(d - YES_D) < 0.3);
    });
    const [x, d] = ok.length ? ok[Math.floor(Math.random() * ok.length)] : [0.38, 1.1];
    st.fx = st.x;
    st.fd = st.d;
    st.tx = x;
    st.td = d;
    st.hop = 0;
  };

  const attempt = (kind: "tap" | "hover") => {
    const st = S.current;
    if (st.flipped) return;
    const now = performance.now();
    if (kind === "hover") {
      if (now - st.lastHover < 450) return;
      st.lastHover = now;
    }
    st.attempts++;
    onNo?.(st.attempts);
    const tricks: Trick[] = kind === "hover" ? ["run"] : pickTricks(st.attempts);
    for (const t of tricks) {
      if (t === "run") run();
      if (t === "shrink") {
        st.noTarget = Math.max(0.55, st.noTarget * 0.75);
        st.yesTarget = Math.min(1.6, st.yesTarget * 1.16);
      }
      if (t === "words") setLabel((l) => l + 1);
      if (t === "flip") {
        st.flipped = true;
        setFlipped(true);
      }
    }
  };

  const yesFold = useRef<THREE.Group>(null);
  const noFold = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const st = S.current;
    st.hop = Math.min(1, st.hop + dt / 0.4);
    const k = ease(st.hop);
    st.x = st.fx + (st.tx - st.fx) * k;
    st.d = st.fd + (st.td - st.fd) * k;
    spring(st.noScale, st.noTarget, dt, 160, 12);
    spring(st.yesScale, st.yesTarget, dt, 160, 12);
    if (st.flipped) st.flip = Math.min(1, st.flip + dt / 0.6);
    // fold with the page, around each sign's own base (parallel to the wall)
    const th = theta.current[i] ?? 0;
    for (const f of [yesFold.current, noFold.current]) {
      if (!f) continue;
      f.visible = th > 0.02;
      f.rotation.x = Math.PI / 2 - th;
    }
    if (noG.current) {
      noG.current.position.set(st.x, BASE_Y + 0.001 + Math.sin(Math.PI * st.hop) * 0.16, st.d);
      noG.current.scale.setScalar(st.noScale.s);
    }
    if (flipG.current) flipG.current.rotation.y = ease(st.flip) * Math.PI;
    if (yesG.current) {
      yesG.current.position.set(yesX(), BASE_Y, YES_D);
      yesG.current.scale.setScalar(st.yesScale.s);
    }
  });

  const pleas = q.pleas.length ? q.pleas : ["แน่ใจเหรอ?"];
  const noText = label === 0 ? q.no || "ไม่" : pleas[(label - 1) % pleas.length];
  const yes = q.yes || "ใช่";
  const tapYes = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    onYes?.();
  };

  return (
    <>
      <group ref={yesG}>
        <group ref={yesFold}>
          <group onClick={tapYes}>
            <Tag w={TAG_W} h={TAG_H} text={yes} bg="#FF8FAB" color="#FFFFFF" border="#FFFFFF" font={doc.font} />
          </group>
        </group>
      </group>
      <group ref={noG}>
        <group ref={noFold}>
          <group
            ref={flipG}
            onPointerDown={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              if (!S.current.flipped) attempt("tap");
            }}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              if (e.pointerType === "mouse" && !S.current.flipped) attempt("hover");
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              // only once it has turned into a Yes
              if (S.current.flipped && S.current.flip > 0.6) onYes?.();
            }}
          >
            <Tag w={TAG_W} h={TAG_H} text={noText} bg="#E3D6FF" color="#3B2F4A" border="#FFFFFF" font={doc.font} />
            {flipped && (
              <group rotation={[0, Math.PI, 0]}>
                <Tag w={TAG_W} h={TAG_H} text={yes} bg="#FF8FAB" color="#FFFFFF" border="#FFFFFF" font={doc.font} />
              </group>
            )}
          </group>
        </group>
      </group>
    </>
  );
}

/* ------------------------------------------------------------------ what stands on each spread */

function TicketCut({ doc }: { doc: AskDoc }) {
  const geo = useMemo(() => outlineGeometry("ticket", ticketOutline), []);
  const key = JSON.stringify([doc.ticket, doc.card, doc.font, doc.cover.color]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key covers what the ticket shows
  const map = useMemo(() => ticketTexture(doc), [key]);
  useEffect(() => () => map.dispose(), [map]);
  return <Cut geo={geo} map={map} />;
}

const PROP_SPOTS: Record<number, [number, number, number][]> = {
  1: [[0, 0.42, 0.58]],
  2: [[-0.36, 0.4, 0.52], [0.38, 0.62, 0.46]],
  3: [[-0.48, 0.5, 0.42], [0, 0.32, 0.5], [0.48, 0.62, 0.42]],
};

function SpreadPieces({ i, spread, doc, theta, props }: { i: number; spread: Spread; doc: AskDoc; theta: Angles; props: BookProps }) {
  const tint = COVER_BY_ID[doc.cover.color].color;
  if (spread.kind === "question") {
    return (
      <>
        {doc.question.props.slice(0, 2).map((id, j) => (
          <Piece key={`${id}${j}`} i={i} theta={theta} x={j ? 0.56 : -0.56} d={0.18} order={j + 3}>
            <PropCut id={id} size={0.3} />
          </Piece>
        ))}
        <Answer key={`${doc.question.no}|${doc.question.yes}`} i={i} theta={theta} doc={doc} onYes={props.onYes} onNo={props.onNo} />
      </>
    );
  }
  if (spread.kind === "done") {
    return doc.ticket.on ? (
      <>
        <Piece i={i} theta={theta} x={0} d={0.34} tilt={0}>
          <TicketCut doc={doc} />
        </Piece>
        <Piece i={i} theta={theta} x={-0.56} d={1.0} order={1}><PropCut id="hearts" size={0.3} /></Piece>
        <Piece i={i} theta={theta} x={0.56} d={1.05} order={2}><PropCut id="sparkle" size={0.28} /></Piece>
      </>
    ) : (
      <>
        <Piece i={i} theta={theta} x={0} d={0.4}><PropCut id="heart" size={0.62} /></Piece>
        <Piece i={i} theta={theta} x={-0.5} d={0.62} order={1}><PropCut id="flower" size={0.42} /></Piece>
        <Piece i={i} theta={theta} x={0.5} d={0.66} order={2}><PropCut id="sparkle" size={0.36} /></Piece>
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
          <Piece key={`${u}${j}`} i={i} theta={theta} x={spots[j][0]} d={spots[j][1]} tilt={spots[j][3]} order={j}>
            <Polaroid url={u} caption="" font={doc.font} tint={tint} size={spots[j][2]} hint={!!props.hints} />
          </Piece>
        ))}
        {page.props.slice(0, 2).map((id, j) => (
          <Piece key={`${id}${j}`} i={i} theta={theta} x={j ? 0.56 : -0.56} d={1.02} order={j + 3}>
            <PropCut id={id} size={0.3} />
          </Piece>
        ))}
      </>
    );
  }
  const spots = PROP_SPOTS[Math.min(3, page.props.length)] ?? [];
  return (
    <>
      {page.props.slice(0, 3).map((id, j) => (
        <Piece key={`${id}${j}`} i={i} theta={theta} x={spots[j][0]} d={spots[j][1]} order={j}>
          <PropCut id={id} size={spots[j][2]} />
        </Piece>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ pages */

function wallContent(spreads: Spread[], i: number): WallContent | null {
  const s = spreads[i];
  if (!s) return null;
  if (s.kind === "page") return { kind: "page", page: s.page, num: s.index + 1, total: spreads.length - 2 };
  return { kind: s.kind };
}

/** The words of spread `i`, printed on the back of the page that stands up for it. */
function WallPrint({ doc, spreads, i, fontsReady }: { doc: AskDoc; spreads: Spread[]; i: number; fontsReady: boolean }) {
  const content = wallContent(spreads, i);
  const key = JSON.stringify([content, doc.font, doc.paper, doc.cover.color, content?.kind === "question" ? doc.question.text : 0, content?.kind === "done" ? doc.done : 0, fontsReady]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key covers everything the print shows
  const map = useMemo(() => (content ? wallTexture(doc, content) : null), [key]);
  useEffect(() => () => map?.dispose(), [map]);
  if (!map) return null;
  return (
    <mesh position={[0, -LEAF_T / 2 - 0.0006, PAGE_D / 2]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
      <planeGeometry args={[PAGE_W, PAGE_D]} />
      <PaperMat map={map} />
    </mesh>
  );
}

function FloorPrint({ doc }: { doc: AskDoc }) {
  const map = useMemo(() => floorTexture(doc), [doc]);
  return (
    <mesh position={[0, LEAF_T / 2 + 0.0006, PAGE_D / 2]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
      <planeGeometry args={[PAGE_W, PAGE_D]} />
      <PaperMat map={map} />
    </mesh>
  );
}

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

function Confetti({ burst }: { burst: number }) {
  const N = 70;
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => propGeometry("heart"), []);
  const parts = useMemo(() => Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), s: 0.06 })), []);
  const live = useRef(0);
  useEffect(() => {
    const m = mesh.current;
    if (!m || !burst) return;
    const colors = ["#FF8FAB", "#FFD166", "#9FDCC0", "#9CCBF0", "#C3A6FF", "#FFFFFF", "#F06B8B"];
    parts.forEach((q, i) => {
      q.p.set((Math.random() - 0.5) * 2.4, 1.8 + Math.random() * 1.4, (Math.random() - 0.2) * 1.6);
      q.v.set((Math.random() - 0.5) * 0.3, -0.5 - Math.random() * 0.5, (Math.random() - 0.5) * 0.2);
      q.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      q.w.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4);
      q.s = 0.05 + Math.random() * 0.06;
      m.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    live.current = 6;
  }, [burst, parts]);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  useFrame((st, dt) => {
    const m = mesh.current;
    if (!m) return;
    m.visible = live.current > 0;
    if (live.current <= 0) return;
    live.current -= dt;
    const t = st.clock.elapsedTime;
    parts.forEach((q, i) => {
      q.p.addScaledVector(q.v, dt);
      q.p.x += Math.sin(t * 2 + i) * dt * 0.15;
      q.r.x += q.w.x * dt;
      q.r.y += q.w.y * dt;
      q.r.z += q.w.z * dt;
      tmp.position.copy(q.p);
      tmp.rotation.copy(q.r);
      tmp.scale.setScalar(q.p.y < 0.02 ? 0 : q.s);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[geo, undefined, N]} visible={false} raycast={noRaycast} frustumCulled={false}>
      <meshPhysicalMaterial side={THREE.DoubleSide} {...PAPER} />
    </instancedMesh>
  );
}

/** A few paper cut-outs floating far behind the book for depth. */
function Backdrop() {
  const items: { id: PropId; p: [number, number, number]; s: number }[] = [
    { id: "cloud", p: [-2.1, 1.9, -2.6], s: 0.7 }, { id: "heart", p: [2.0, 1.4, -2.2], s: 0.45 },
    { id: "star", p: [1.4, 2.4, -3.0], s: 0.4 }, { id: "cloud", p: [2.4, 0.5, -3.2], s: 0.6 },
    { id: "sparkle", p: [-1.6, 0.6, -2.4], s: 0.35 }, { id: "heart", p: [-2.6, 1.0, -3.4], s: 0.5 },
  ];
  const g = useRef<THREE.Group>(null);
  useFrame((st) => {
    g.current?.children.forEach((c, i) => {
      c.position.y = items[i].p[1] + Math.sin(st.clock.elapsedTime * 0.6 + i) * 0.06;
      c.rotation.z = Math.sin(st.clock.elapsedTime * 0.4 + i * 2) * 0.08;
    });
  });
  return (
    <group ref={g}>
      {items.map((it, i) => (
        <group key={i} position={it.p} scale={it.s}>
          <Cut geo={propGeometry(it.id)} map={propTexture(it.id)} />
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ the book */

function Book({ props, demo, low }: { props: BookProps; demo: React.RefObject<{ active: boolean; t0: number; steps: number[] }>; low: boolean }) {
  const { doc } = props;
  const spreads = useMemo(() => spreadsOf(doc), [doc]);
  const N = spreads.length;
  const cover = COVER_BY_ID[doc.cover.color];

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
  const coverKey = JSON.stringify([doc.cover, doc.card.to, doc.font, fontsReady]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key covers what the cover shows
  const coverMap = useMemo(() => coverTexture(doc), [coverKey]);
  useEffect(() => () => coverMap.dispose(), [coverMap]);

  const sC = N * GAP + 0.012;
  const tapPage = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    if (props.spread < 0) props.onCover?.();
    else props.onPage?.();
  };

  return (
    <group onClick={tapPage}>
      {/* back cover + spine */}
      <mesh position={[0, COVER_T / 2, COVER_D / 2 - 0.03]}>
        <boxGeometry args={[COVER_W, COVER_T, COVER_D]} />
        <meshPhysicalMaterial color={cover.color} roughness={0.55} clearcoat={0.3} clearcoatRoughness={0.4} />
      </mesh>
      <mesh position={[0, (COVER_T * 2 + sC) / 2, -sC - COVER_T / 2 + 0.002]}>
        <boxGeometry args={[COVER_W, COVER_T * 2 + sC, COVER_T]} />
        <meshPhysicalMaterial color={cover.color} roughness={0.55} clearcoat={0.3} clearcoatRoughness={0.4} />
      </mesh>

      {/* front cover */}
      <group position={hingeOf(sC)} ref={coverRef}>
        <mesh position={[0, COVER_T / 2, COVER_D / 2 - 0.01]}>
          <boxGeometry args={[COVER_W, COVER_T, COVER_D]} />
          <meshPhysicalMaterial color={cover.color} roughness={0.55} clearcoat={0.3} clearcoatRoughness={0.4} />
        </mesh>
        <mesh position={[0, COVER_T + 0.0008, COVER_D / 2 - 0.01]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[COVER_W - 0.02, COVER_D - 0.02]} />
          <PaperMat map={coverMap} />
        </mesh>
        {/* inside of the cover = the wall of the first spread */}
        <group position={[0, LEAF_T / 2 - 0.0002, 0.005]}>
          {near(0) ? <WallPrint doc={doc} spreads={spreads} i={0} fontsReady={fontsReady} /> : null}
        </group>
      </group>

      {spreads.map((sp, k) => {
        const s = (N - 1 - k) * GAP + 0.004;
        return (
          <group key={k} position={hingeOf(s)} ref={(g) => { leafRefs.current[k] = g; }}>
            <mesh position={[0, 0, PAGE_D / 2]}>
              <boxGeometry args={[PAGE_W, LEAF_T, PAGE_D]} />
              <PaperMat color={doc.paper} />
            </mesh>
            {near(k) && <FloorPrint doc={doc} />}
            {near(k + 1) && k + 1 < N && <WallPrint doc={doc} spreads={spreads} i={k + 1} fontsReady={fontsReady} />}
            {near(k) && fontsReady && <SpreadPieces i={k} spread={sp} doc={doc} theta={theta} props={props} />}
          </group>
        );
      })}
      {!low && <SoftShadow y={0.001} scale={4.2} far={2.2} blur={3.4} opacity={0.42} low={low} />}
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

function SimpleBook({ doc, spread, onPick, onYes, onNo, onCover, picks }: BookProps) {
  const [tries, setTries] = useState(0);
  const page = doc.pages[spread];
  const q = doc.question;
  const days = page?.kind === "count" ? daysSince(page.since) : null;
  const title = spread < 0 ? doc.cover.title : page ? page.title : spread === doc.pages.length ? q.text : doc.done.title;
  return (
    <div className="flex h-full items-center justify-center px-5 pb-16 pt-24">
      <article key={spread} className="sticker max-h-full w-full max-w-md space-y-3 overflow-y-auto whitespace-pre-wrap break-words p-4 text-center" style={{ background: doc.paper }}>
        <p className="text-xs text-ink-soft">โหมดอ่านแบบประหยัดหน่วยความจำ</p>
        <h2 className="font-display text-xl font-bold">{title}</h2>
        {spread < 0 ? (
          <button className="btn btn-ghost" onClick={onCover}>{doc.card.to ? `ถึง ${doc.card.to}` : "เปิดอ่าน"} 💌</button>
        ) : page ? (
          <>
            {days !== null && <strong>{days} วัน</strong>}
            <p>{page.body}</p>
            {page.kind === "photo" && page.photos.map((url, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- external gift photos
              <img key={i} src={url} alt={page.title} className="mx-auto max-h-48 rounded-lg" />
            ))}
            {page.kind === "quiz" && page.quiz?.choices.map((label, i) => (
              <button key={i} className="chip m-1" aria-pressed={!!picks?.[spread]?.includes(i)} onClick={() => onPick?.(spread, i)}>{label}</button>
            ))}
          </>
        ) : spread === doc.pages.length ? (
          <div className="flex flex-wrap justify-center gap-3">
            <button className="btn btn-primary" onClick={onYes}>{q.yes || "ใช่"}</button>
            <button className="btn btn-ghost" onClick={() => { setTries(tries + 1); onNo?.(tries + 1); }}>
              {(tries && q.pleas[(tries - 1) % q.pleas.length]) || q.no || "ไม่"}
            </button>
          </div>
        ) : <p>{doc.done.body}</p>}
      </article>
    </div>
  );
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
      const c = canvasRef.current;
      if (!c || typeof MediaRecorder === "undefined" || !c.captureStream) return null;
      const types = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
      const mime = types.find((t) => MediaRecorder.isTypeSupported(t));
      if (!mime) return null;
      // closed → open → each story page → the question
      const steps = [-1, ...Array.from({ length: props.doc.pages.length + 1 }, (_, i) => i)].slice(0, 7);
      const secs = seconds ?? Math.min(9, 1 + steps.length * 1.25);
      const stream = c.captureStream(30);
      try {
        const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
        const chunks: Blob[] = [];
        rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        const done = new Promise<void>((res) => (rec.onstop = () => res()));
        demo.current = { active: true, t0: 0, steps };
        rec.start(250);
        await new Promise((r) => setTimeout(r, secs * 1000));
        if (rec.state !== "inactive") rec.stop();
        await done;
        if (!chunks.length) return null;
        return { blob: new Blob(chunks, { type: mime.split(";")[0] }), ext: mime.startsWith("video/mp4") ? "mp4" : "webm" };
      } finally {
        demo.current = { active: false, t0: 0, steps: [] };
        stream.getTracks().forEach((t) => t.stop());
      }
    },
  }));

  const { low, ref, dpr } = useSceneQuality();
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
      dpr={low ? [1, 1.5] : dpr}
      flat
      camera={{ position: [0, 2.2, 4.2], fov: 34 }}
      gl={{ ...canvasGl({ fx: false, alpha: !!props.transparent }), antialias: !low }}
      onCreated={({ gl }) => {
        canvasRef.current = gl.domElement;
      }}
      style={{ touchAction: "none" }}
    >
      {!props.transparent && <color attach="background" args={[props.doc.background]} />}
      <StudioLights strength={0.83} />
      {!props.transparent && <Backdrop />}
      <Book props={props} demo={demo} low={low} />
      <Confetti burst={props.celebrate ?? 0} />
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
