"use client";
import { useEffect, useRef } from "react";
import { drawSky, makeBackdrop, type Burst } from "@/lib/fireworks";
import type { FireworkSound } from "@/lib/fireworkSound";
import type { Lantern } from "@/lib/countdown";
import { useReducedMotion } from "@/lib/useReducedMotion";

/** The night sky. `clock` gives the show time in seconds; everything on the canvas follows from it. */
export default function Stage({ scene, bursts, lanterns, clock, sound }: {
  scene: number;
  bursts: Burst[];
  lanterns?: Lantern[];
  clock: () => number;
  sound?: FireworkSound | null;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const live = useRef({ bursts, lanterns, clock, sound, reduced });
  useEffect(() => {
    live.current = { bursts, lanterns, clock, sound, reduced };
  });

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext("2d");
    if (!g) return;
    let backdrop: HTMLCanvasElement | null = null;
    let frame = 0, seen = true, last = live.current.clock();
    const size = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      backdrop = makeBackdrop(scene, canvas.width, canvas.height);
      draw();
    };
    const draw = () => {
      if (!backdrop) return;
      const { bursts, lanterns, clock, sound, reduced } = live.current;
      const t = clock();
      drawSky(g, { backdrop, bursts, lanterns, reduced }, t);
      // a gap means the page was in the background: do not play everything that was missed at once
      if (sound && t > last && t - last < 1) for (const b of bursts) if (b.at > last && b.at <= t) sound.boom(b.size);
      last = t;
    };
    const loop = () => {
      draw();
      frame = seen ? requestAnimationFrame(loop) : 0;
    };
    const resize = new ResizeObserver(size);
    resize.observe(canvas);
    const visible = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen && !frame) loop();
    });
    visible.observe(canvas);
    size();
    loop();
    return () => {
      cancelAnimationFrame(frame);
      seen = false;
      resize.disconnect();
      visible.disconnect();
    };
  }, [scene]);

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}
