"use client";

import { useEffect, useRef, type ReactNode } from "react";

export const START_EVENT = "pm:start-gifts";

const FRAMES: Keyframe[] = [
  { opacity: 0, transform: "translateY(-170px) rotate(-7deg) scale(0.92)", offset: 0 },
  { opacity: 1, transform: "translateY(0) rotate(2deg) scale(1.02, 0.97)", offset: 0.45 },
  { transform: "translateY(-26px) rotate(-1.5deg) scale(0.99, 1.01)", offset: 0.62 },
  { transform: "translateY(0) rotate(0.8deg) scale(1.01, 0.99)", offset: 0.78 },
  { transform: "translateY(-8px) rotate(0)", offset: 0.89 },
  { transform: "translateY(0) rotate(0) scale(1)", offset: 1 },
];

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Cards fall in from above and bounce. Played by Web Animations (no React state to get out of sync):
 *  - when the grid scrolls into view from below (once per arrival), and
 *  - every time a "start" button is pressed: the cards hide, the page scrolls down, and they drop as it arrives.
 * Children set their own `--i`-free order: the stagger follows DOM order.
 */
export default function DropGrid({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = ref.current;
    if (!grid || reduced()) return;
    const cards = () => Array.from(grid.children) as HTMLElement[];
    let armed = false; // hidden and waiting for the grid to arrive
    let playing = false; // a start press or drop is in flight: scroll observer stays out of the way
    let token = 0;

    const hide = () => cards().forEach((el) => { el.getAnimations().forEach((a) => a.cancel()); el.style.opacity = "0"; });
    const play = () => {
      const my = ++token;
      playing = true;
      armed = false;
      const done = cards().map((el, i) => {
        el.getAnimations().forEach((a) => a.cancel());
        el.style.opacity = "";
        return el.animate(FRAMES, { duration: 950, delay: i * 110, easing: "cubic-bezier(0.33, 0.7, 0.4, 1)", fill: "backwards" }).finished.catch(() => {});
      });
      Promise.all(done).then(() => { if (my === token) playing = false; });
    };

    if (grid.getBoundingClientRect().top > window.innerHeight) { hide(); armed = true; }

    const io = new IntersectionObserver(([entry]) => {
      if (playing) return;
      if (entry.isIntersecting) { if (armed) play(); }
      else if (entry.boundingClientRect.top > 0) { hide(); armed = true; } // left below: re-arm for next arrival
    }, { threshold: 0.12 });
    io.observe(grid);

    // Start button: hide now, then drop once the smooth scroll has brought the grid near the middle of the screen.
    const onStart = () => {
      const my = ++token;
      playing = true;
      armed = false;
      hide();
      const t0 = performance.now();
      const tick = () => {
        if (my !== token) return;
        const top = grid.getBoundingClientRect().top;
        if (top < window.innerHeight * 0.7 || performance.now() - t0 > 1500) play();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    window.addEventListener(START_EVENT, onStart);
    return () => { io.disconnect(); window.removeEventListener(START_EVENT, onStart); token++; cards().forEach((el) => { el.style.opacity = ""; }); };
  }, []);

  return <div ref={ref} className={className}>{children}</div>;
}
