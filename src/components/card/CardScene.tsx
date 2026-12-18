"use client";
/* eslint-disable react-hooks/immutability -- update Three.js objects inside the frame loop */
// The folded card in 3D: a hinged cover that swings open over the inside-right page.
// Each face is a canvas (see cardRender.ts) used as a texture, so text and stickers stay crisp.
import { shadeFold } from "../three/paperFold";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as T from "three";
import type { CardDoc } from "@/lib/card";
import { FACE_ASPECT } from "@/lib/card";
import { preloadFace, preloadImages, renderFace } from "@/lib/cardRender";

const W = 1.5, H = W * FACE_ASPECT, TH = 0.02;
const TEX_W = 768;
export type FaceCanvases = Record<"cover" | "left" | "right" | "back", HTMLCanvasElement>;

/** Draws the card's four faces into canvases and says when they have changed. */
export function useCardCanvases(doc: CardDoc) {
  const [state, setState] = useState<{ canvases: FaceCanvases; version: number } | null>(null);
  const run = useRef(0);
  useEffect(() => {
    const id = ++run.current;
    void (async () => {
      const back = {
        c1: doc.faces.cover.c1, c2: doc.faces.cover.c2, pattern: doc.faces.cover.pattern, ink: [],
        layers: [{ t: "text" as const, text: "presentmellow", font: "mali" as const, color: "#FFFFFF", x: 50, y: 92, size: 5, w: 80, turn: 0 }],
      };
      const faces = { cover: doc.faces.cover, left: doc.faces.left, right: doc.faces.right, back };
      await Promise.all(Object.values(faces).flatMap((f) => [preloadFace(f), preloadImages(f)]));
      if (id !== run.current) return;
      setState((prev) => {
        const canvases = prev?.canvases ?? (Object.fromEntries(Object.keys(faces).map((k) => {
          const c = document.createElement("canvas");
          c.width = TEX_W;
          c.height = Math.round(TEX_W * FACE_ASPECT);
          return [k, c];
        })) as FaceCanvases);
        for (const [k, f] of Object.entries(faces)) {
          const c = canvases[k as keyof FaceCanvases];
          const ctx = c.getContext("2d")!;
          renderFace(ctx, TEX_W, f);
          shadeFold(ctx, c.width, c.height, k === "left" || k === "back" ? "right" : "left", k === "left" || k === "right");
        }
        return { canvases, version: (prev?.version ?? 0) + 1 };
      });
    })();
  }, [doc.faces]);
  return state;
}

function useTexture(canvas: HTMLCanvasElement, version: number) {
  const tex = useMemo(() => {
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [canvas]);
  useEffect(() => {
    tex.needsUpdate = true;
  }, [tex, version]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

const paper = new T.MeshBasicMaterial({ color: "#EFE6DA" });

function Card({ canvases, version, open, onToggle }: { canvases: FaceCanvases; version: number; open: boolean; onToggle: () => void }) {
  const cover = useTexture(canvases.cover, version), left = useTexture(canvases.left, version);
  const right = useTexture(canvases.right, version), back = useTexture(canvases.back, version);
  const group = useRef<T.Group>(null), hinge = useRef<T.Group>(null);
  const amount = useRef(0);
  const mats = useMemo(() => {
    const face = (map: T.Texture) => new T.MeshBasicMaterial({ map, toneMapped: false });
    return {
      front: [paper, paper, paper, paper, face(cover), face(left)],
      page: [paper, paper, paper, paper, face(right), face(back)],
    };
  }, [cover, left, right, back]);

  useFrame(({ camera, size, clock }, dt) => {
    const to = open ? 1 : 0;
    amount.current += (to - amount.current) * Math.min(1, dt * 4.5);
    if (Math.abs(to - amount.current) < 0.001) amount.current = to;
    const a = amount.current, ease = a * a * (3 - 2 * a);
    if (hinge.current) hinge.current.rotation.y = -ease * (Math.PI - 0.085);
    if (group.current) {
      const t = clock.elapsedTime;
      group.current.position.x = ease * (W / 2);
      group.current.rotation.y = (1 - ease) * (-0.32 + Math.sin(t * 0.8) * 0.06) - ease * 0.0425;
      group.current.rotation.x = Math.sin(t * 0.6) * 0.02 - ease * 0.05;
      group.current.position.y = Math.sin(t * 1.1) * 0.015;
    }
    const cam = camera as T.PerspectiveCamera;
    const tan = Math.tan((cam.fov * Math.PI) / 360), aspect = size.width / size.height;
    const needW = W * (1.35 + ease * 0.95), needH = H * 1.12;
    cam.position.z = Math.max(needH / 2 / tan, needW / 2 / (tan * aspect)) + 0.05;
  });

  return (
    <group ref={group} onClick={(e) => { e.stopPropagation(); onToggle(); }} onPointerOver={() => (document.body.style.cursor = "pointer")} onPointerOut={() => (document.body.style.cursor = "")}>
      <mesh material={mats.page}>
        <boxGeometry args={[W, H, TH]} />
      </mesh>
      <group ref={hinge} position={[-W / 2, 0, TH + 0.002]}>
        <mesh position={[W / 2, 0, 0]} material={mats.front}>
          <boxGeometry args={[W, H, TH]} />
        </mesh>
      </group>
    </group>
  );
}

export default function CardScene({ doc, open, onToggle, className = "" }: { doc: CardDoc; open: boolean; onToggle: () => void; className?: string }) {
  const ready = useCardCanvases(doc);
  return (
    <div className={`${className} touch-manipulation`} style={{ filter: "drop-shadow(0 14px 14px rgba(59,47,74,.22))" }}>
      {ready ? (
        <Canvas dpr={[1, 2]} camera={{ fov: 35, position: [0, 0, 6] }} gl={{ alpha: true, antialias: true }}>
          <Card canvases={ready.canvases} version={ready.version} open={open} onToggle={onToggle} />
        </Canvas>
      ) : (
        <p className="grid h-full place-items-center text-sm text-ink-soft">กำลังเตรียมการ์ด…</p>
      )}
    </div>
  );
}
