"use client";
import dynamic from "next/dynamic";
import SceneLoading from "@/components/three/SceneLoading";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import Boundary from "../christmas/SceneBoundary";
import Backdrop, { useResolvedScene } from "../Backdrop";
import { pots, species } from "@/lib/grow";
import { sceneBackground, scenes } from "@/lib/scenes";

const Scene = dynamic(() => import("./PlantScene"), {
  ssr: false,
  loading: () => <SceneLoading label="กำลังปลูกต้นไม้…" />,
});

/** The 3D plant. Drag sideways to turn the pot; `burst` is set to 1 to play the watering drops. */
export default function Plant({ capture, species: sp, pot, stage, burst, scene = 0, decor = 0 }: {
  capture?: RefObject<(() => HTMLCanvasElement) | null>;
  species: number;
  pot: number;
  stage: number;
  scene?: number;
  decor?: number;
  burst: RefObject<number>;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const drag = useRef<number | null>(null);
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reduced, setReduced] = useState(false);
  const lost = useCallback(() => setFailed(true), []);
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
      style={{ background: sceneBackground(resolved, "linear-gradient(180deg, #e6f4ff 0%, #f6efff 58%, #fff3df 58%)") }}
      role="group"
      aria-label={`${species[sp].name} ในกระถาง ลากซ้ายขวาเพื่อหมุนดู`}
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
          <svg viewBox="0 0 200 240" className="w-2/3" role="img" aria-label={species[sp].name}>
            <path d="M60 170H140L128 222H72Z" fill={pots[pot].color} stroke="#3B2F4A" strokeWidth="4" />
            <rect x="96" y={170 - 20 - stage * 22} width="8" height={20 + stage * 22} fill="#5fa84f" stroke="#3B2F4A" strokeWidth="3" />
            <circle cx="100" cy={160 - stage * 24} r={8 + stage * 9} fill={stage >= 4 ? species[sp].bloom : species[sp].leaf} stroke="#3B2F4A" strokeWidth="3" />
          </svg>
        </div>
      ) : (
        <div className="absolute inset-0 touch-pan-y">
          <Boundary lost={lost}>
            <Scene capture={capture} species={sp} pot={pot} stage={stage} burst={burst} decor={decor} dim={!!scenes[resolved]?.dark} angle={angle} active={active} reduced={reduced} lost={lost} />
          </Boundary>
        </div>
      )}
    </div>
  );
}
