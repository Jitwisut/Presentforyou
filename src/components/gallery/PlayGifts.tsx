"use client";

import { useEffect } from "react";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Runs the tile's own animation once, start to finish, however soon the pointer leaves. */
function play(tile: Element) {
  if (calm() || tile.hasAttribute("data-live")) return;
  tile.setAttribute("data-live", "");
  void Promise.allSettled(tile.getAnimations({ subtree: true }).map((a) => a.finished))
    .then(() => tile.removeAttribute("data-live"));
}

/**
 * Brings the gifts to life: under a mouse, on keyboard focus, and on a touch screen the first time a gift
 * reaches the middle of the screen. The drawings are complete without it.
 */
export default function PlayGifts({ within }: { within: string }) {
  useEffect(() => {
    const root = document.getElementById(within);
    if (!root) return;
    const tiles = Array.from(root.querySelectorAll("[data-gift]"));
    const enter = (e: Event) => {
      if (e.type === "pointerenter" && (e as PointerEvent).pointerType !== "mouse") return;
      const tile = e.currentTarget as Element;
      if (e.type === "focus" && !tile.matches(":focus-visible")) return;
      play(tile);
    };
    for (const tile of tiles) {
      tile.addEventListener("pointerenter", enter);
      tile.addEventListener("focus", enter);
    }
    let observer: IntersectionObserver | undefined;
    if (window.matchMedia("(hover: none)").matches && "IntersectionObserver" in window) {
      observer = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          observer?.unobserve(target);
          play(target);
        }
      }, { rootMargin: "-42% 0px -42% 0px" });
      tiles.forEach((tile) => observer?.observe(tile));
    }
    return () => {
      observer?.disconnect();
      for (const tile of tiles) {
        tile.removeEventListener("pointerenter", enter);
        tile.removeEventListener("focus", enter);
      }
    };
  }, [within]);
  return null;
}
