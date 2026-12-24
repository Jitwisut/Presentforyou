"use client";

import { useEffect, useRef, type ReactNode } from "react";

export const START_EVENT = "pm:start-gifts";

const FRAMES: Keyframe[] = [
  { opacity: 0.8, transform: "translateY(-24px) rotate(-7deg) scale(0.92)", offset: 0 },
  { opacity: 1, transform: "translateY(0) rotate(2deg) scale(1.02, 0.97)", offset: 0.45 },
  { transform: "translateY(-26px) rotate(-1.5deg) scale(0.99, 1.01)", offset: 0.62 },
  { transform: "translateY(0) rotate(0.8deg) scale(1.01, 0.99)", offset: 0.78 },
  { transform: "translateY(-8px) rotate(0)", offset: 0.89 },
  { transform: "translateY(0) rotate(0) scale(1)", offset: 1 },
];

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function DropGrid({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = ref.current;
    if (!grid || reduced()) return;
    if (!("IntersectionObserver" in window)) return;
    const animations = new Map<Element, Animation>();
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        animations.get(target)?.cancel();
        if (!reduced()) animations.set(target, target.animate(FRAMES, { duration: 420, easing: "ease-out" }));
      }
    }, { rootMargin: "60px 0px" });
    // Keep the server-rendered cards visible even if scrolling or animation is interrupted.
    const observe = () => Array.from(grid.children).forEach(card => observer.observe(card));
    observe();
    window.addEventListener(START_EVENT, observe);
    return () => {
      observer.disconnect();
      animations.forEach(animation => animation.cancel());
      window.removeEventListener(START_EVENT, observe);
    };
  }, []);

  return <div ref={ref} className={className}>{children}</div>;
}
