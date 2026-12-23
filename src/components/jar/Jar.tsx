"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Boundary from "../christmas/SceneBoundary";
import Backdrop, { useResolvedScene } from "../Backdrop";
import { foldNoun, glasses, letterColors, ribbons, type JarLook } from "@/lib/jar";
import { sceneBackground, scenes } from "@/lib/scenes";
import type { JarStar, StarPositions } from "./JarScene";
import { foldPoints } from "./folds";
import { Scene } from "./LazyJar";
import tags from "./tag.module.css";

/** The 3D jar. Tap a letter to open it, drag sideways to turn the jar. */
export default function Jar({ doc, positions, stars, selected, onPick, pinned }: {
  doc: JarLook & { tag: string };
  positions?: StarPositions;
  stars: JarStar[];
  selected: string | null;
  onPick?: (id: string) => void;
  /** kept on screen while choosing: a wider, shorter frame */
  pinned?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const drag = useRef<number | null>(null);
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reduced, setReduced] = useState(false);
  const lost = useCallback(() => setFailed(true), []);
  const theme = glasses[doc.glass];
  const resolved = useResolvedScene(doc.scene), noun = foldNoun(doc.fold), tag = doc.tag;

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    let visible = false;
    const update = () => setActive(visible && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(wrap.current!);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      media.removeEventListener("change", sync);
    };
  }, []);

  return (
    <div
      ref={wrap}
      className={`relative mx-auto ${pinned ? "aspect-square" : "aspect-[4/5]"} w-full overflow-hidden rounded-3xl border-2 border-ink shadow-[3px_4px_0_var(--color-ink)]`}
      style={{ background: sceneBackground(resolved, `linear-gradient(180deg, ${theme.sky} 0%, ${theme.sky} 58%, ${theme.ground} 58%)`) }}
      role="group"
      aria-label={`ขวดโหลใส่จดหมาย ลากซ้ายขวาเพื่อหมุน แตะ${noun}เพื่อเปิดจดหมาย`}
      onPointerDown={(e) => {
        if (e.isPrimary) drag.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (drag.current === null || !e.isPrimary || (e.pointerType === "mouse" && e.buttons === 0)) return;
        angle.current = Math.max(-1.6, Math.min(1.6, angle.current + (e.clientX - drag.current) * 0.011));
        drag.current = e.clientX;
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerLeave={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      <Backdrop resolved={resolved} />
      {failed ? (
        <div className="grid h-full place-items-center p-6">
          <svg viewBox="0 0 200 240" className="w-2/3" role="img" aria-label="ขวดโหล">
            <rect x="52" y="52" width="96" height="160" rx="30" fill={theme.tint} stroke="#3B2F4A" strokeWidth="4" />
            <rect x="64" y="26" width="72" height="30" rx="8" fill="#d9a86c" stroke="#3B2F4A" strokeWidth="4" />
            {stars.slice(0, 8).map((s, i) => (
              <polygon key={s.id} points={foldPoints(doc.fold, i, 78 + (i % 4) * 15, 186 - Math.floor(i / 4) * 24, 23)} fill={s.locked ? "#cfc7dd" : letterColors[s.color]} stroke="#3B2F4A" strokeWidth="2" strokeLinejoin="round" />
            ))}
            {ribbons[doc.ribbon].color && <rect x="66" y="54" width="68" height="9" rx="3" fill={ribbons[doc.ribbon].color} stroke="#3B2F4A" strokeWidth="3" />}
          </svg>
        </div>
      ) : (
        <div className="absolute inset-0 touch-pan-y">
          <Boundary lost={lost}>
            <Scene positions={positions} stars={stars} look={doc} dim={!!scenes[resolved]?.dark} selected={selected} onPick={onPick} angle={angle} active={active} reduced={reduced} lost={lost} />
          </Boundary>
        </div>
      )}
      {tag.trim() && (
        <p className={`${tags.tag} ${tags[`t${doc.tagStyle}`] ?? ""} pointer-events-none absolute bottom-3 left-1/2 max-w-[80%] -translate-x-1/2 -rotate-2 break-words px-3 py-1 text-center text-sm font-bold`}>
          {tag}
        </p>
      )}
    </div>
  );
}
