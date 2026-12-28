"use client";

import { useEffect } from "react";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Runs the tile's own animation once, start to finish, however soon the pointer leaves. */
function play(tile: Element) {
  if (calm() || tile.hasAttribute("data-live")) return;
  tile.setAttribute("data-live", "");
  void Promise.allSettled(tile.getAnimations({ subtree: true }).map((a) => a.finished))
    .then(() => { if (!tile.hasAttribute("data-scrub")) tile.removeAttribute("data-live"); });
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
    let hovered: Element | null = null;
    const leave = () => { hovered = null; };
    const enter = (e: Event) => {
      const tile = e.currentTarget as Element;
      // A scroll can move several cards under a stationary pointer.
      if (e.type === "pointermove") {
        if (hovered === tile || (e as PointerEvent).pointerType !== "mouse") return;
        hovered = tile;
      }
      if (e.type === "focus" && !tile.matches(":focus-visible")) return;
      play(tile);
    };
    for (const tile of tiles) {
      tile.addEventListener("pointermove", enter);
      tile.addEventListener("pointerleave", leave);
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
        tile.removeEventListener("pointermove", enter);
        tile.removeEventListener("pointerleave", leave);
        tile.removeEventListener("focus", enter);
      }
    };
  }, [within]);
  return null;
}
