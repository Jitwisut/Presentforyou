"use client";

import { useEffect, useRef } from "react";
import type { EffectId } from "@/lib/forever";

const TAU = Math.PI * 2;
interface Bit { x: number; y: number; r: number; v: number; sway: number; phase: number; spin: number; turn: number; tone: number }
const COLORS: Record<EffectId, string[]> = {
  petals: ["#F48FB1", "#E2557F", "#FFC8D6"], stars: ["#FFC93C", "#FFE08A", "#FFF2C6"], snow: ["#FFFFFF", "#EAF4FF", "#DCEBFF"],
  hearts: ["#FF8FAB", "#F48FB1", "#E7DEFF"], bubbles: ["#BFE3FF", "#FFD9E2", "#E7DEFF"],
};

function draw(g: CanvasRenderingContext2D, kind: EffectId, color: string, r: number) {
  g.fillStyle = color;
  g.strokeStyle = "rgba(59,47,74,.35)";
  g.lineWidth = Math.max(0.8, r * 0.1);
  g.beginPath();
  if (kind === "petals") {
    g.moveTo(0, -r);
    g.bezierCurveTo(r, -r * 0.8, r * 0.9, r * 0.6, 0, r);
    g.bezierCurveTo(-r * 0.9, r * 0.6, -r, -r * 0.8, 0, -r);
  } else if (kind === "stars") {
    for (let i = 0; i < 10; i++) g.lineTo(Math.sin((i * TAU) / 10) * (i % 2 ? r * 0.46 : r), -Math.cos((i * TAU) / 10) * (i % 2 ? r * 0.46 : r));
    g.closePath();
  } else if (kind === "hearts") {
    g.moveTo(0, r * 0.9);
    g.bezierCurveTo(-r * 1.6, -r * 0.15, -r * 0.7, -r * 1.15, 0, -r * 0.4);
    g.bezierCurveTo(r * 0.7, -r * 1.15, r * 1.6, -r * 0.15, 0, r * 0.9);
  } else g.arc(0, 0, r, 0, TAU);
  if (kind === "bubbles") {
    g.globalAlpha *= 0.4;
    g.fill();
    g.globalAlpha /= 0.4;
    g.strokeStyle = color;
    g.lineWidth = Math.max(1.2, r * 0.13);
    g.stroke();
    g.beginPath();
    g.arc(0, 0, r * 0.66, Math.PI * 1.08, Math.PI * 1.42);
    g.strokeStyle = "#fff";
    g.stroke();
    return;
  }
  g.fill();
  g.stroke();
}

/**
 * Petals, stars, snow, hearts or bubbles over the whole gift. A shower at first, then only a few, so the gift stays in view.
 * It never takes taps, rests while the page is hidden, and does not show at all when motion is reduced.
 */
export default function Falling({ effect, className = "fixed z-20" }: { effect: EffectId; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, g = canvas.getContext("2d");
    if (!g || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const colors = COLORS[effect], up = effect === "bubbles";
    let w = 0, h = 0, frame = 0, last = 0, age = 0;
    const size = () => {
      const box = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      [w, h] = [box.width, box.height];
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const few = Math.min(16, Math.max(8, Math.round(w / 45))), many = few * 3;
    const bits: Bit[] = Array.from({ length: many }, (_, i) => ({
      x: Math.random(), y: -Math.random() * (i < few ? 1.1 : 0.7), r: 5 + Math.random() * 6, v: 0.09 + Math.random() * 0.08, sway: 0.012 + Math.random() * 0.03,
      phase: Math.random() * TAU, spin: (Math.random() - 0.5) * 2.4, turn: Math.random() * TAU, tone: i % colors.length,
    }));
    const step = (t: number) => {
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      age += dt;
      g.clearRect(0, 0, w, h);
      bits.forEach((b, i) => {
        b.y += b.v * dt * (age < 3 ? 1.7 : 1);
        b.turn += b.spin * dt;
        if (b.y > 1.05) {
          if (i >= few) return; // the shower is over
          b.y = -0.06;
          b.x = Math.random();
        }
        if (b.y < -0.05) return;
        g.save();
        // calmer once people are looking at the gift
        g.globalAlpha = 0.9 - Math.min(0.3, Math.max(0, age - 4) * 0.1);
        g.translate((b.x + Math.sin(age * 1.2 + b.phase) * b.sway) * w, (up ? 1 - b.y : b.y) * h);
        if (!up) g.rotate(effect === "hearts" ? Math.sin(b.turn) * 0.4 : b.turn);
        if (effect === "petals") g.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(b.turn * 0.8)));
        draw(g, effect, colors[b.tone], effect === "snow" ? b.r * 0.55 : b.r);
        g.restore();
      });
      frame = requestAnimationFrame(step);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (!document.hidden) frame = requestAnimationFrame(step);
    };
    run();
    const watch = new ResizeObserver(size);
    watch.observe(canvas);
    document.addEventListener("visibilitychange", run);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      document.removeEventListener("visibilitychange", run);
    };
  }, [effect]);
  return <canvas ref={ref} aria-hidden data-falling={effect} className={`pointer-events-none inset-0 size-full ${className}`} />;
}
