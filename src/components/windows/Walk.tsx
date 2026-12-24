"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { arrive, letGo, planksOf, stepOn, TEXT, tendWalk, WARN, walkView, type BridgePlayProps, type Seat, type WindowsState } from "@/lib/windows";
import HoldPad from "../kitchen/HoldPad";
import BridgeScene, { type Walker } from "./BridgeScene";
import Face from "./Face";

/**
 * A hold button and the clock that goes with it, for the walk and the hug. `frame` runs on every frame;
 * the finger counts only while the page is there to see it: a closed room, a hidden page or leaving the screen lets go.
 */
export function useHold({ open, now, frame, release }: { open: boolean; now: () => number; frame: (holding: boolean) => void; release: () => void }) {
  const holding = useRef(false);
  const [held, setHeld] = useState(false);
  const [time, setTime] = useState(now);
  const latest = useRef({ open, frame, release });
  useEffect(() => { latest.current = { open, frame, release }; });
  const up = useCallback(() => {
    if (!holding.current) return;
    holding.current = false;
    setHeld(false);
    latest.current.release();
  }, []);
  const down = () => {
    if (!open || holding.current) return;
    holding.current = true;
    setHeld(true);
  };
  useEffect(() => {
    let frameId = 0, drawn = 0;
    const tick = (stamp: number) => {
      frameId = requestAnimationFrame(tick);
      if (!latest.current.open) return up();
      latest.current.frame(holding.current);
      // thirty pictures a second is smooth enough, and easy on the phone
      if (stamp - drawn > 30) {
        drawn = stamp;
        setTime(now());
      }
    };
    frameId = requestAnimationFrame(tick);
    const hidden = () => { if (document.hidden) up(); };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("blur", up);
    window.addEventListener("pagehide", up);
    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("blur", up);
      window.removeEventListener("pagehide", up);
      up();
    };
  }, [now, up]);
  return { held, time, down, up };
}

/** How close the wave is to the other bear: the wave slides across and arrives when it hits. */
function WaveTrack({ left, seat }: { left: number; seat: Seat }) {
  const coming = Math.min(1, Math.max(0, 1 - left / WARN));
  return (
    <div aria-hidden className="relative h-11 w-full overflow-hidden rounded-full border-2 border-ink bg-white">
      <div className="absolute inset-y-0 left-0 bg-[#4fb3e8]" style={{ width: `calc(${coming} * (100% - 2.75rem) + 0.5rem)` }} />
      <svg viewBox="0 0 40 36" className="absolute top-0 h-10 w-11" style={{ left: `calc(${coming} * (100% - 5.75rem))` }}>
        <path d="M0 36C8 34 10 6 24 6c10 0 12 14 4 15 2-6-6-8-7 0 0 10 10 15 19 15Z" fill="#4fb3e8" stroke="#3b2f4a" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      {/* seconds to go, as marks on the way */}
      {[1, 2].map((n) => <span key={n} className="absolute top-1 bottom-1 w-0.5 bg-ink/30" style={{ left: `calc(${n / 3} * (100% - 2.75rem) + 0.5rem)` }} />)}
      <Face face={5} seat={seat} className="absolute right-0 top-0 size-10" />
    </div>
  );
}

export default function Walk({ room, state, seat, now, open, update }: BridgePlayProps) {
  const latest = useRef<WindowsState>(state);
  useEffect(() => { latest.current = state; });
  /** how often the walker had been hit when the finger went down: after another wave it takes a new press */
  const pressed = useRef(-1);
  const change = (fn: (s: WindowsState) => WindowsState) => { if (fn(latest.current) !== latest.current) update(fn); };
  const step = (holding: boolean) => {
    const at = now(), hits = pressed.current;
    change((s) => arrive(s, seat, 8, at));
    if (holding) change((s) => (s.bridge[seat].hits === hits ? stepOn(s, seat, at) : s));
    change((s) => tendWalk(room, s, seat, holding, at));
  };
  const hold = useHold({ open, now, frame: step, release: () => { const at = now(); update((s) => tendWalk(room, s, seat, false, at)); } });
  // a hold left over from a page that was closed
  useEffect(() => { update((s) => letGo(s, seat)); }, [seat, update]);

  const view = walkView(room, state, seat, hold.time), other = (1 - seat) as Seat;
  // the next one can come into sight while the last still washes over: warn about what can still be stopped for
  const wave = view.waves.find((w) => w.left > 0) ?? view.waves[0];
  const [seen, setSeen] = useState({ me: view.me.hits, other: view.other.hits, meTill: 0, otherTill: 0 });
  if (view.me.hits !== seen.me || view.other.hits !== seen.other) {
    setSeen({
      me: view.me.hits, other: view.other.hits,
      meTill: view.me.hits > seen.me ? hold.time + 1800 : seen.meTill,
      otherTill: view.other.hits > seen.other ? hold.time + 1200 : seen.otherTill,
    });
  }
  const splashed = hold.time < seen.meTill;
  const walkers: Walker[] = [];
  walkers[seat] = { ...view.me, me: true, splash: splashed };
  walkers[other] = { ...view.other, splash: hold.time < seen.otherTill, wave: view.waves[0]?.left ?? null };
  const counting = view.wait !== null && view.wait > 0;
  const announce = splashed ? TEXT.splash : wave ? TEXT.shout : view.me.home ? TEXT.middle : view.wait === null ? TEXT.waitingOther : "";

  return (
    <section className="flex flex-col gap-2 text-center">
      <header>
        <h1 className="font-display text-xl font-bold leading-7">{TEXT.walk}</h1>
        <p className="text-[13px] leading-5 text-ink-soft">คุณเห็นแต่คลื่นของอีกคน เตือนกันด้วยนะ</p>
      </header>
      <div className="relative mx-auto w-full max-w-[max(17rem,calc((100dvh-24rem)*1.5))] overflow-hidden rounded-2xl border-2 border-ink">
        <BridgeScene planks={planksOf(room, state)} walkers={[walkers[0], walkers[1]]} hooks label={`คุณเดินมาได้ ${Math.round(view.me.at * 100)} ส่วนในร้อย อีกคน ${Math.round(view.other.at * 100)}`} />
        {splashed && (
          <p aria-hidden className={`pop-in absolute top-2 rounded-2xl border-2 border-ink bg-[#4fb3e8] px-3 py-1 font-display text-xl font-bold ${seat ? "right-2" : "left-2"}`}>
            {TEXT.splash}<span className="block text-xs">กดค้างใหม่อีกที</span>
          </p>
        )}
      </div>

      {/* the warning to pass on: right above the thumb, never under it */}
      <div {...(wave && { "data-wave": "", "data-left": Math.round(wave.left) })}
        className={`sticker-sm flex h-26 flex-col items-center justify-center gap-1 px-3 ${wave ? (wave.left > 1000 ? "bg-butter" : "bg-pink-deep") : "bg-white"}`}>
        {wave ? (
          <>
            <p className="font-display text-2xl font-bold leading-8">{TEXT.shout} <span aria-hidden className="tabular-nums">{wave.left > 0 ? Math.ceil(wave.left / 1000) : "ซัด!"}</span></p>
            <WaveTrack left={wave.left} seat={other} />
          </>
        ) : counting ? (
          <p className="font-display text-2xl font-bold">ออกเดินใน {Math.ceil(view.wait! / 1000)}</p>
        ) : view.wait === null ? (
          <p className="font-bold"><span className="spinner" aria-hidden /> {TEXT.waitingOther}</p>
        ) : (
          <p className="text-sm text-ink-soft">{view.other.home ? "อีกคนถึงกลางสะพานแล้ว" : "ตอนนี้ทางของอีกคนยังโล่ง"}</p>
        )}
      </div>

      {view.me.home ? (
        <p className="sticker-sm mt-2 bg-mint px-4 py-5 font-bold">{TEXT.middle}<span className="block text-sm font-normal">ช่วยดูคลื่นให้อีกคนต่อ</span></p>
      ) : (
        <HoldPad held={view.me.walking} open={open} idle={TEXT.hold} busy={TEXT.walking} onPress={() => { pressed.current = latest.current.bridge[seat].hits; hold.down(); }} onRelease={hold.up} />
      )}
      {view.me.hits > 0 && <p className="text-xs text-ink-soft">โดนซัดแล้ว {view.me.hits} ครั้ง</p>}
      <p role="status" className="sr-only">{announce}</p>
    </section>
  );
}
