"use client";

import { useEffect, useRef, useState } from "react";
import { INK } from "./scenes/parts";
import s from "./gallery.module.css";

/** The width where gallery.module.css switches to the ribbon layout. */
export const PHONE = "(max-width: 44.99rem)";
const CALM = "(prefers-reduced-motion: reduce)";

/** Satin with a woven line along each edge: flat strokes laid over each other. */
const RIBBON = [[INK, 21], ["#f9a9bf", 16], ["#ffd9e3", 11], ["#f9a9bf", 8.5]] as const;

type Piece = { d: string; x: number; y: number; w: number; h: number; from: number; to: number };
type Scrub = { animation: Animation; start: number; end: number };
type Spot = { art: HTMLElement; top: number; middle: number; animations: Scrub[]; end: number; at: number };
type Segment = { node: SVGSVGElement; start: number; end: number; at: number };

const between = (v: number) => Math.min(1, Math.max(0, v));

/** One piece of ribbon per gap, from under one frame to under the next. Every number is relative to `root`. */
function measure(root: HTMLElement, tiles: HTMLElement[]): { pieces: Piece[]; bow: { x: number; y: number } } {
  const base = root.getBoundingClientRect();
  const box = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { left: r.left - base.left, right: r.right - base.left, top: r.top - base.top, bottom: r.bottom - base.top, width: r.width };
  };
  const pieces: Piece[] = [];
  const add = (d: string, x0: number, y0: number, x1: number, y1: number) =>
    pieces.push({ d, x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.max(1, Math.abs(x1 - x0)), h: Math.max(1, Math.abs(y1 - y0)), from: y0, to: y1 });
  /** straight down past the words, across the gap, straight down again */
  const down = (x0: number, y0: number, x1: number, y1: number, gapTop: number, gapEnd: number) => {
    const a = Math.max(y0, gapTop), b = Math.min(y1, Math.max(a + 24, gapEnd));
    const bend = (b - a) * 0.8;
    add(`M${x0} ${y0}V${a}C${x0} ${a + bend} ${x1} ${b - bend} ${x1} ${b}V${y1}`, x0, y0, x1, y1);
  };

  const knot = root.previousElementSibling?.querySelector("svg")?.getBoundingClientRect();
  let x = base.width / 2, y = knot ? knot.top + knot.height * 0.6 - base.top : 0, rowEnd = y, last: ReturnType<typeof box> | undefined;
  for (const tile of tiles) {
    const outer = box(tile), frame = box(tile.firstElementChild!), css = getComputedStyle(tile);
    const along = (name: string) => frame.left + frame.width * (parseFloat(css.getPropertyValue(name)) || 0.5);
    if (last && outer.left > last.right) { // the second of a pair: the ribbon hangs between the two
      const h = Math.max(last.top, frame.top) + 44, x0 = last.right - 8, x1 = frame.left + 12;
      add(`M${x0} ${h}Q${(x0 + x1) / 2} ${h + 14} ${x1} ${h}`, x0, h, x1, h);
    } else {
      const inX = along("--in");
      down(x, y, inX, frame.top + 16, rowEnd, outer.top);
      rowEnd = 0;
    }
    x = along("--out");
    y = frame.bottom - 10;
    rowEnd = Math.max(rowEnd, outer.bottom);
    last = frame;
  }
  const bow = { x: base.width / 2, y: base.height - 22 };
  down(x, y, bow.x, bow.y, rowEnd, bow.y);
  return { pieces, bow };
}

/**
 * Phones only. Draws the ribbon the gifts hang on, and ties both the ribbon and the drawings to the scroll
 * position: they move with the finger, forwards and back, and stand finished by the time a gift is mid-screen.
 * Only drawings move, never words or buttons. Without it, or with reduced motion, everything is simply finished.
 */
export default function Trail({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [ribbon, setRibbon] = useState<ReturnType<typeof measure>>();
  const redraw = useRef<() => void>(undefined);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const phone = window.matchMedia(PHONE), calm = window.matchMedia(CALM);
    const tiles = Array.from(el.querySelectorAll<HTMLElement>("[data-gift]"));
    let spots: Spot[] = [], segments: Segment[] = [];
    let screen = 0, width = 0, frame = 0, origin = 0;

    const draw = () => {
      frame = 0;
      const top = origin - window.scrollY;
      for (const spot of spots) {
        // 0 as the drawing comes in at the bottom of the screen, 1 a little above the middle
        const at = between((screen - top - spot.top) / (screen * 0.56 + spot.middle - spot.top));
        if (at === spot.at) continue;
        // Isolate only the illustrations passing through the reveal zone.
        const moving = at > 0 && at < 1;
        if (spot.at < 0 || moving !== (spot.at > 0 && spot.at < 1)) {
          spot.art.style.willChange = moving ? "transform" : "";
        }
        const time = at * spot.end, previous = spot.at * spot.end;
        for (const { animation, start, end } of spot.animations) {
          if (spot.at >= 0 && ((time < start && previous < start) || (time >= end && previous >= end))) continue;
          animation.currentTime = time;
        }
        spot.at = at;
      }
      for (const piece of segments) {
        const at = calm.matches ? 1 : between((-top - piece.start) / (piece.end - piece.start));
        if (piece.at === at) continue;
        piece.at = at;
        piece.node.style.setProperty("--left", String(1 - at));
      }
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    redraw.current = () => {
      let ready = -Infinity;
      segments = Array.from(layer.current?.querySelectorAll("svg") ?? [], node => {
        const start = Math.max(ready, Number(node.dataset.from) - screen * .94);
        const end = Math.max(start + 90, Number(node.dataset.to) - screen * .68);
        ready = end;
        return { node, start, end, at: -1 };
      });
      ask();
    };

    const layout = () => {
      if (!phone.matches) return;
      // the address bar of a phone changes the height while scrolling; only a new width is a new screen
      if (width !== window.innerWidth) { width = window.innerWidth; screen = window.innerHeight; }
      origin = el.getBoundingClientRect().top + window.scrollY;
      spots.forEach((spot, i) => {
        const art = spot.art; // offsets, because the drawing may be mid-slide
        spot.top = tiles[i].offsetTop + art.offsetTop;
        spot.middle = spot.top + art.offsetHeight / 2;
        spot.at = -1;
      });
      setRibbon(measure(el, tiles));
      ask();
    };
    const start = () => {
      stop();
      if (!phone.matches) return;
      if (!calm.matches) {
        for (const tile of tiles) {
          tile.setAttribute("data-live", "");
          tile.setAttribute("data-scrub", "");
        }
        spots = tiles.map((tile) => {
          const animations = tile.getAnimations({ subtree: true }).filter(a => a instanceof CSSAnimation).map(animation => {
            const timing = animation.effect!.getComputedTiming();
            animation.pause();
            return { animation, start: timing.delay ?? 0, end: Number(timing.endTime) };
          });
          return { art: tile.children[1] as HTMLElement, animations, end: Math.max(0, ...animations.map(a => a.end)), top: 0, middle: 0, at: -1 };
        });
        window.addEventListener("scroll", ask, { passive: true });
      }
      layout();
    };
    const stop = () => {
      window.removeEventListener("scroll", ask);
      for (const spot of spots) spot.art.style.willChange = "";
      if (spots.length) for (const tile of tiles) { tile.removeAttribute("data-live"); tile.removeAttribute("data-scrub"); }
      spots = [];
      segments = [];
      width = 0;
      setRibbon(undefined);
    };

    start();
    const sizes = new ResizeObserver(layout);
    sizes.observe(el);
    const hero = document.querySelector("[data-scene]");
    if (hero) sizes.observe(hero);
    phone.addEventListener("change", start);
    calm.addEventListener("change", start);
    return () => {
      stop();
      cancelAnimationFrame(frame);
      sizes.disconnect();
      phone.removeEventListener("change", start);
      calm.removeEventListener("change", start);
    };
  }, []);

  useEffect(() => redraw.current?.(), [ribbon]);

  return (
    <div ref={root} className={s.path}>
      <div ref={layer} className={s.trail} aria-hidden>
        {ribbon?.pieces.map(({ d, x, y, w, h, from, to }, i) => (
          <svg key={i} data-from={from} data-to={to} viewBox={`${x} ${y} ${w} ${h}`} style={{ left: x, top: y, width: w, height: h }} fill="none">
            {RIBBON.map(([color, size]) => (
              <path key={size} className={s.strip} pathLength={1} d={d} stroke={color} strokeWidth={size} />
            ))}
          </svg>
        ))}
        {ribbon && (
          <svg data-from={ribbon.bow.y} data-to={ribbon.bow.y} className={s.knot} viewBox="126 -4 68 42" style={{ left: ribbon.bow.x - 51, top: ribbon.bow.y - 32, width: 102, height: 63 }} fill="none">
            <path d="M160 17Q134-4 132 11 131 26 160 17 186-4 188 11 189 26 160 17Q150 24 144 33M160 17Q170 24 176 33" fill="#ffc3d4" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="160" cy="17" r="4.5" fill="#f79ab8" stroke={INK} strokeWidth="2" />
          </svg>
        )}
      </div>
      {children}
    </div>
  );
}
