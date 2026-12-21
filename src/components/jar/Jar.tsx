"use client";
import dynamic from "next/dynamic";
import SceneLoading from "@/components/three/SceneLoading";
import { useCallback, useEffect, useRef, useState } from "react";
import Boundary from "../christmas/SceneBoundary";
import Backdrop, { useResolvedScene } from "../Backdrop";
import { glasses, letterColors } from "@/lib/jar";
import { sceneBackground } from "@/lib/scenes";
import type { JarStar, StarPositions } from "./JarScene";

const Scene = dynamic(() => import("./JarScene"), {
  ssr: false,
  loading: () => <SceneLoading label="กำลังเตรียมขวดโหล…" />,
});

/** The 3D jar. Tap a star to open its letter, drag sideways to turn the jar. */
export default function Jar({ positions, stars, glass, lid, ribbon = 0, tag = "", scene = 0, selected, onPick }: {
  positions?: StarPositions;
  stars: JarStar[];
  glass: number;
  lid: number;
  ribbon?: number;
  tag?: string;
  scene?: number;
  selected: string | null;
  onPick?: (id: string) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const drag = useRef<number | null>(null);
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reduced, setReduced] = useState(false);
  const lost = useCallback(() => setFailed(true), []);
  const theme = glasses[glass];
  const resolved = useResolvedScene(scene);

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
      className="relative mx-auto aspect-[4/5] w-full overflow-hidden rounded-3xl border-2 border-ink shadow-[3px_4px_0_var(--color-ink)]"
      style={{ background: sceneBackground(resolved, `linear-gradient(180deg, ${theme.sky} 0%, ${theme.sky} 58%, ${theme.ground} 58%)`) }}
      role="group"
      aria-label="ขวดโหลใส่จดหมาย ลากซ้ายขวาเพื่อหมุน แตะดาวเพื่อเปิดจดหมาย"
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
              <circle key={s.id} cx={78 + (i % 4) * 15} cy={186 - Math.floor(i / 4) * 22} r="9" fill={s.locked ? "#cfc7dd" : letterColors[s.color]} stroke="#3B2F4A" strokeWidth="2" />
            ))}
          </svg>
        </div>
      ) : (
        <div className="absolute inset-0 touch-pan-y">
          <Boundary lost={lost}>
            <Scene positions={positions} stars={stars} glass={glass} lid={lid} ribbon={ribbon} dim={resolved === 2} selected={selected} onPick={onPick} angle={angle} active={active} reduced={reduced} lost={lost} />
          </Boundary>
        </div>
      )}
      {tag.trim() && (
        <p className="pointer-events-none absolute bottom-3 left-1/2 max-w-[80%] -translate-x-1/2 -rotate-2 break-words rounded-lg border-2 border-ink bg-[#fff7e6] px-3 py-1 text-center text-sm font-bold shadow-[2px_2px_0_var(--color-ink)]">
          {tag}
        </p>
      )}
    </div>
  );
}
