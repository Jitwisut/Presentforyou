"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import s from "./heroReel.module.css";

const STEP_MS = 720;
const move = { duration: STEP_MS, easing: "cubic-bezier(.65,0,.35,1)" };

// Read only the two endpoints. The browser can composite the whole move
// without laying out the grid or resampling the full-size WebPs every frame.
function animateTile(tile: HTMLElement, from: DOMRect, to: DOMRect) {
  const dx = from.left - to.left, dy = from.top - to.top;
  const sx = from.width / to.width, sy = from.height / to.height;
  const moving = [tile.animate([
    { transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` },
    { transform: "translate(0px,0px) scale(1,1)" },
  ], move)];
  if (sx === 1 && sy === 1) return moving;

  // Counter the frame's non-uniform scale. Drawings keep their aspect
  // ratio, labels and arrows keep their size at the bottom corners.
  for (const child of tile.children) {
    const picture = child instanceof HTMLImageElement;
    const aspect = picture && child.naturalHeight ? child.naturalWidth / child.naturalHeight : 1;
    const fit = (box: DOMRect) => Math.min(box.width * .88 / aspect, Math.max(1, box.height - 70));
    const ratio = picture ? fit(from) / fit(to) : 1;
    const frames = Array.from({ length: 17 }, (_, i) => {
      const t = 1 - i / 16;
      const size = 1 + (ratio - 1) * t;
      return { transform: `scale(${size / (1 + (sx - 1) * t)},${size / (1 + (sy - 1) * t)})` };
    });
    moving.push(child.animate(frames, move));
  }
  return moving;
}

/** Native scrolling selects a layout. A flick queues only its last destination. */
export default function HeroReel({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const stops = useRef<number[]>([]);

  useLayoutEffect(() => {
    const root = track.current!;
    const stage = root.querySelector<HTMLElement>(`.${s.stage}`)!;
    const canvas = root.querySelector<HTMLElement>(`.${s.window}`)!;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    let start = 0, distance = 0;
    let current = 0, target = 0;
    let timer = 0;
    const tiles = Array.from(canvas.querySelectorAll<HTMLElement>(`.${s.tile}`));
    let animations: Animation[] = [];
    function cancelMoves() {
      for (const animation of animations) animation.cancel();
      animations = [];
    }

    function show(next: number) {
      current = next;
      root.dataset.scene = String(next);
      root.querySelectorAll("button").forEach((button, i) => {
        button.setAttribute("aria-pressed", String(i === next));
      });
    }

    function advance() {
      timer = 0;
      if (current === target) return;
      cancelMoves();
      const from = tiles.map(tile => tile.getBoundingClientRect());
      show(current + Math.sign(target - current));
      const to = tiles.map(tile => tile.getBoundingClientRect());
      animations = tiles.flatMap((tile, i) => animateTile(tile, from[i], to[i]));
      timer = window.setTimeout(advance, STEP_MS);
    }

    function scroll() {
      if (!distance || (target === 2 && window.scrollY > start + distance)) return;
      const p = (window.scrollY - start) / distance;
      if (p <= 0.02) target = 0;
      else if (p >= 0.52) target = 2;
      else if (p > 0.09 && p < 0.44) target = 1;
      if (!timer) advance();
    }

    function measure() {
      const top = root.getBoundingClientRect().top + window.scrollY;
      // Keep the entire collection visible even when the intro needs more
      // height than the viewport (small phones and enlarged text).
      const pin = Math.min(top, window.innerHeight - stage.offsetHeight);
      stage.style.top = `${pin}px`;
      start = top - pin;
      canvas.style.setProperty("--safe", `${Math.min(start, canvas.offsetHeight * .6)}px`);
      distance = motion.matches ? root.offsetHeight - stage.offsetHeight : 0;
      stops.current = [0, start + distance * .3, start + distance * .8];
      cancelMoves();
      window.clearTimeout(timer);
      timer = 0;
      const p = distance ? (window.scrollY - start) / distance : 0;
      show(p >= 0.52 ? 2 : p > 0.09 ? 1 : 0);
      target = current;
    }

    const sizes = new ResizeObserver(measure);
    sizes.observe(root);
    sizes.observe(stage);
    sizes.observe(canvas);
    motion.addEventListener("change", measure);
    window.addEventListener("scroll", scroll, { passive: true });
    measure();
    return () => {
      sizes.disconnect();
      cancelMoves();
      window.clearTimeout(timer);
      motion.removeEventListener("change", measure);
      window.removeEventListener("scroll", scroll);
    };
  }, []);

  return (
    <div ref={track} className={s.track} data-scene="0">
      <section className={s.stage}>
        <div className={s.window}>{children}</div>
        <div className={s.steps} role="group" aria-label="ภาพตัวอย่างของขวัญ">
          {["ช่อดอกไม้", "ทุกความรู้สึกส่งถึงกันได้", "คอลเลกชันของขวัญ"].map((label, i) => (
            <button key={label} type="button" aria-label={label}
              onClick={() => window.scrollTo({ top: stops.current[i], behavior: "smooth" })} />
          ))}
        </div>
      </section>
    </div>
  );
}
