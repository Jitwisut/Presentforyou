"use client";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { OPENING, buildShow, random, type Burst, type Show as Timeline } from "@/lib/fireworks";
import type { FireworkSound } from "@/lib/fireworkSound";
import { colors, type Lantern, type Wish } from "@/lib/countdown";
import { useForeverItem } from "@/lib/forever";
import Stage from "./Stage";

export type View =
  | { k: "wait"; d: number; h: number; m: number; s: number }
  | { k: "ten"; n: number }
  | { k: "headline" }
  | { k: "wish"; i: number }
  | { k: "gap" }
  | { k: "end" };

function viewAt(t: number, show: Timeline | null): View {
  if (t < -10) {
    const left = Math.ceil(-t);
    return { k: "wait", d: Math.floor(left / 86_400), h: Math.floor(left / 3600) % 24, m: Math.floor(left / 60) % 60, s: left % 60 };
  }
  if (t < 0) return { k: "ten", n: Math.ceil(-t) };
  if (t < OPENING) return { k: "headline" };
  if (!show) return { k: "gap" };
  if (t >= show.end) return { k: "end" };
  if (t >= show.finale) return { k: "headline" };
  const cue = show.cues.find((c) => t >= c.from && t < c.to);
  return cue ? { k: "wish", i: cue.wish } : { k: "gap" };
}

/** A calm sky for after the show: one firework every few seconds, on a one-minute loop. */
const AMBIENT_LOOP = 60;
const AMBIENT: Burst[] = (() => {
  const r = random(99);
  return Array.from({ length: 18 }, (_, i) => ({
    at: 1.5 + i * 3.1, x: 0.16 + r() * 0.68, y: 0.16 + r() * 0.26, size: 0.17 + r() * 0.12, shape: Math.floor(r() * 5), color: Math.floor(r() * colors.length), seed: 300 + i,
  }));
})();
const opening = (gold: boolean) => buildShow([], gold).bursts.filter((b) => b.at < OPENING);
const NO_WISHES = opening(false), NO_WISHES_GOLD = opening(true);
const AMBIENT_GOLD = AMBIENT.map((b, i) => (i % 3 ? b : { ...b, shape: 1, color: 1 }));

/**
 * Countdown → opening → every wish as its own firework → finale, on the clock everybody shares.
 * `t0` and `now()` are both server-clock milliseconds. `wishes` is null until the server hands them over.
 */
export default function Show({ preview, title, headline, scene, lanterns, wishes, t0, now, sound, onView, children }: {
  preview?: boolean;
  title: string;
  headline: string;
  scene: number;
  lanterns: Lantern[];
  wishes: Wish[] | null;
  t0: number;
  now: () => number;
  sound?: FireworkSound | null;
  onView?: (k: View["k"]) => void;
  children?: ReactNode;
}) {
  const gold = useForeverItem("countdown");
  const show = useMemo(() => (wishes ? buildShow(wishes, gold) : null), [wishes, gold]);
  const [view, setView] = useState<View>(() => viewAt((now() - t0) / 1000, show));

  useEffect(() => {
    let shown = "";
    const update = () => {
      const next = viewAt((now() - t0) / 1000, show);
      const key = JSON.stringify(next);
      if (key === shown) return;
      if (shown && next.k === "ten") sound?.tick();
      if (shown.includes('"ten"') && next.k === "headline") sound?.bell();
      shown = key;
      setView(next);
      onView?.(next.k);
    };
    update();
    const timer = setInterval(update, 50);
    return () => clearInterval(timer);
  }, [now, t0, show, sound, onView]);

  const ended = view.k === "end";
  const clock = useCallback(() => (ended ? (now() / 1000) % AMBIENT_LOOP : (now() - t0) / 1000), [ended, now, t0]);
  const wish = view.k === "wish" ? wishes?.[view.i] : null;
  const two = (n: number) => String(n).padStart(2, "0");

  const Heading = preview ? "h2" : "h1";
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0e1433] text-white">
      <Stage scene={scene} bursts={ended ? (gold ? AMBIENT_GOLD : AMBIENT) : (show?.bursts ?? (gold ? NO_WISHES_GOLD : NO_WISHES))} lanterns={lanterns} clock={clock} sound={ended ? null : sound} />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex h-[72%] flex-col items-center px-5 pt-[max(1.25rem,env(safe-area-inset-top))] text-center [text-shadow:0_2px_10px_#0e1433]">
        {(view.k === "wait" || view.k === "ten") && <Heading className="font-display text-2xl font-bold sm:text-3xl">{title}</Heading>}
        {view.k === "wait" && (
          <div role="timer" className="font-display mt-6 flex items-end gap-3 font-bold tabular-nums sm:gap-5">
            {([["วัน", view.d], ["ชม.", view.h], ["นาที", view.m], ["วินาที", view.s]] as const).filter(([unit, n]) => unit !== "วัน" || n > 0).map(([unit, n]) => (
              <span key={unit} className="flex min-w-[1.25em] flex-col items-center text-5xl sm:text-7xl">
                {unit === "วัน" ? n : two(n)}
                <small className="font-sans text-sm font-semibold text-white/85">{unit}</small>
              </span>
            ))}
          </div>
        )}
        {view.k === "ten" && <p key={view.n} role="timer" className="font-display pop-in m-auto text-[min(48vw,16rem)] font-bold leading-none tabular-nums">{view.n}</p>}
        {view.k === "headline" && <p className="font-display pop-in m-auto translate-y-[60%] text-4xl font-bold leading-tight sm:text-6xl">{headline}</p>}
        <div aria-live="polite" className="contents">
          {wish && (
            <div key={view.k === "wish" ? view.i : ""} className="pop-in mt-auto max-w-xl">
              <p className="whitespace-pre-wrap text-xl font-bold leading-8 sm:text-2xl">{wish.text}</p>
              <p className="font-display mt-2 text-lg font-bold" style={{ color: colors[wish.color].spark }}>— {wish.name}</p>
            </div>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
