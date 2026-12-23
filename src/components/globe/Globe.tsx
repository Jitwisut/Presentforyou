"use client";
import Boundary from "../christmas/SceneBoundary";
import SceneLoading from "@/components/three/SceneLoading";
import { Decals, type Editor } from "../christmas/Decor";
import Watermark from "../Watermark";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useState, useRef, useEffect, useCallback, type CSSProperties } from "react";
import { skies, type GlobeDoc } from "@/lib/globe";
import css from "./globe.module.css";
const Scene = dynamic(() => import("./Scene"), {
  ssr: false,
  loading: () => <SceneLoading label="กำลังเป่าลูกแก้ว…" />,
});
export default function Globe({
  doc,
  onShake,
  editor,
}: {
  doc: GlobeDoc;
  editor?: Editor;
  onShake?: () => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const angle = useRef(0),
    burst = useRef(0),
    drag = useRef(0);
  const [active, setActive] = useState(false),
    [failed, setFailed] = useState(false),
    [reduced, setReduced] = useState(false);
  const [motion, setMotion] = useState<"off" | "on" | "blocked">("off");
  const [pulse, setPulse] = useState(0);
  const lost = useCallback(() => setFailed(true), []);
  const theme = skies[doc.theme];
  const label = doc.to.trim() || "Merry Christmas";
  const shake = useCallback(() => {
    burst.current = reduced ? 0.22 : 1;
    setPulse((p) => p + 1);
    onShake?.();
  }, [reduced, onShake]);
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
  async function enable() {
    if (motion === "on") {
      setMotion("off");
      return;
    }
    try {
      const api = window.DeviceMotionEvent as typeof DeviceMotionEvent & {
        requestPermission?: () => Promise<string>;
      };
      if (!api || (api.requestPermission && (await api.requestPermission()) !== "granted")) throw Error();
      setMotion("on");
    } catch {
      setMotion("blocked");
    }
  }
  useEffect(() => {
    if (motion !== "on" || !active) return;
    let last = 0,
      previous: number | null = null;
    function move(e: DeviceMotionEvent) {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const value = Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0);
      if (previous !== null && Math.abs(value - previous) > 7 && Date.now() - last > 1200) {
        last = Date.now();
        shake();
      }
      previous = value;
    }
    window.addEventListener("devicemotion", move);
    return () => window.removeEventListener("devicemotion", move);
  }, [active, motion, shake]);
  return (
    <div className="text-center">
      <div
        ref={wrap}
        className={css.stage}
        style={{ background: `radial-gradient(ellipse at 50% 54%, ${theme.glow}, ${theme.sky} 76%)` }}
      >
        <div aria-hidden="true" className={css.stars} />
        {!editor && <Watermark className="bottom-px right-6 w-[4.75rem]" />}
        <div
          className={css.orb}
          role="group"
          aria-label="ลูกแก้วหิมะ สามารถลากซ้ายขวาเพื่อหมุนดู"
          onPointerDown={(e) => {
            if (!e.isPrimary || failed) return;
            drag.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            angle.current = Math.max(
              -1.15,
              Math.min(1.15, angle.current + (e.clientX - drag.current) * 0.011),
            );
            drag.current = e.clientX;
          }}
        >
          {failed ? (
            <div className={css.still}>
              {doc.photo ? (
                <Image unoptimized width={320} height={320} src={doc.photo} alt="รูปในลูกแก้ว" />
              ) : (
                <svg viewBox="0 0 200 200">
                  <path
                    fill="#207964"
                    stroke="#fff"
                    strokeWidth="4"
                    d="M100 20L54 93H73L35 143H57L23 179H177L143 143H165L127 93H146Z"
                  />
                  <path
                    fill="#ffd35e"
                    d="M100 4L107 19L125 21L111 33L116 51L100 40L84 51L89 33L75 21L93 19Z"
                  />
                </svg>
              )}
            </div>
          ) : (
            <Boundary lost={lost}>
              <Scene doc={doc} active={active} lost={lost} angle={angle} burst={burst} reduced={reduced} />
            </Boundary>
          )}
          <Decals items={doc.decor} editor={editor} />
          {pulse > 0 && <div aria-hidden="true" key={pulse} className={css.flurry} />}
        </div>
        <div
          className={css.base}
          style={{
            background: [
              undefined,
              "linear-gradient(90deg,#511425,#dc5365,#811c37)",
              "linear-gradient(90deg,#103c41,#419688,#14504b)",
              "linear-gradient(90deg,#302345,#ac8aca,#4a3268)",
            ][doc.stand],
          }}
        >
          <span style={{ "--fit": Math.min(1, 15 / [...label].length) } as CSSProperties}>{label}</span>
        </div>
      </div>
      {!editor && (
        <>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button type="button" className={css.primary} onClick={shake}>
              โปรยหิมะ
            </button>
            {!failed && (
              <button type="button" className="chip min-h-11 text-sm" onClick={() => (angle.current = 0)}>
                หันกลับ
              </button>
            )}
            <button
              type="button"
              className="chip min-h-11 text-sm lg:pointer-fine:hidden"
              aria-pressed={motion === "on"}
              onClick={enable}
            >
              {motion === "on" ? "ปิดการเขย่า" : "เปิดการเขย่า"}
            </button>
          </div>
          <p className="mt-2 text-xs text-ink-soft" role="status">
            {motion === "blocked"
              ? "ใช้เซ็นเซอร์ไม่ได้ แตะโปรยหิมะได้เลย"
              : failed
                ? "แสดงภาพแบบเบา · แตะโปรยหิมะได้"
                : motion === "on"
                  ? "ลองเขย่ามือถือเบา ๆ"
                  : "ลากซ้ายขวาเพื่อหมุนดู"}
          </p>
        </>
      )}
    </div>
  );
}
