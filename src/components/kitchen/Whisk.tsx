"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  bowlFor, bowlOf, creamLevel, MARK_LEVELS, MARK_NAMES, OVER, pressWhisk, releaseWhisk, tidyWhisk, whiskedFor, whiskStart,
  type Bowl, type KitchenState, type Seat, type Whisked,
} from "@/lib/kitchen";
import HoldPad from "./HoldPad";
import { LidPicture } from "./JarPicture";

interface Props {
  room: string;
  state: KitchenState;
  seat: Seat;
  /** the server's clock: both phones must agree on when a hand let go */
  now: () => number;
  /** false while either phone is away or the clock is unknown */
  open: boolean;
  update: (fn: (s: KitchenState) => KitchenState) => void;
}

/** Stage 2: both hold the button, the cream rises, both let go at the mark. */
export default function Whisk({ room, state, seat, now, open, update }: Props) {
  const b = bowlOf(state);
  const bowl = useMemo(() => bowlFor(room, state.game, b), [room, state.game, b]);
  const mine = state.whisk[seat][b], theirs = state.whisk[1 - seat][b];
  const start = whiskStart(mine, theirs);
  const holding = useRef(false);
  const [time, setTime] = useState(0);

  const press = () => {
    if (!open || holding.current) return;
    holding.current = true;
    const at = now();
    update((s) => pressWhisk(s, seat, b, at));
  };
  const [release] = useState(() => (seatNow: Seat, bowlNow: number, fill: number) => {
    if (!holding.current) return;
    holding.current = false;
    const at = now();
    update((s) => releaseWhisk(s, seatNow, bowlNow, at, fill));
  });
  const letGo = () => release(seat, b, bowl.fill);

  // the cream moves every frame, but only while somebody is whisking
  const moving = start !== null;
  useEffect(() => {
    if (!moving) return;
    let frame = requestAnimationFrame(function draw() {
      setTime(now());
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, [moving, now]);

  useEffect(() => {
    const drop = () => release(seat, b, bowl.fill);
    const hidden = () => { if (document.hidden) drop(); };
    const timer = setInterval(() => {
      const at = now();
      if (start !== null && at > start + bowl.fill * OVER) drop();
      update((s) => tidyWhisk(s, seat, b, holding.current, at, bowl.fill));
    }, 200);
    window.addEventListener("blur", drop);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearInterval(timer);
      window.removeEventListener("blur", drop);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [seat, b, bowl.fill, start, now, update, release]);

  const seesCream = bowl.knows !== seat, seesMark = bowl.knows === null || bowl.knows === seat;
  const rising = start !== null && time >= start;
  const status = !open ? "รออีกคนกลับมาก่อนนะ"
    : mine.up ? "คุณปล่อยแล้ว รออีกคน…"
    : theirs.up ? "อีกคนปล่อยแล้ว!"
    : rising ? (seesCream && seesMark ? "ปล่อยพร้อมกันตอนครีมถึงเครื่องหมาย" : seesCream ? "ครีมขึ้นแล้ว บอกอีกคนว่าถึงไหน" : "ฟังอีกคน แล้วนับให้ปล่อยพร้อมกัน")
    : start !== null ? "เตรียมตัว…"
    : mine.down ? "จับไว้ รออีกคนกด…"
    : theirs.down ? "อีกคนจับแล้ว กดเลย"
    : "กดค้างพร้อมกัน แล้วปล่อยพร้อมกัน";

  return (
    <>
      <section aria-label="ชามครีม" className="sticker bg-white p-4 text-center">
        {seesMark ? (
          <h1 className="font-display flex items-center justify-center gap-2 text-2xl font-bold">
            ตีครีมให้ถึง{MARK_NAMES[bowl.marks[bowl.target]]}<LidPicture lid={bowl.marks[bowl.target]} className="w-11" />
          </h1>
        ) : <h1 className="font-display text-2xl font-bold">ถามอีกคนว่าต้องถึงไหน</h1>}
        <p className="text-sm text-ink-soft">{bowl.knows === null ? "ชามซ้อมมือ เห็นเหมือนกันทั้งคู่" : seesCream ? "คุณเห็นครีมคนเดียว" : "ฝาปิดอยู่ มีแค่อีกคนที่เห็นครีม"}</p>
        <BowlPicture bowl={bowl} level={start === null || !seesCream ? 0 : creamLevel(start, bowl.fill, time)} open={seesCream} target={seesMark} busy={rising && !mine.up} />
        <p role="status" className="min-h-7 font-bold">{status}</p>
        <HoldPad held={!!mine.down && !mine.up} open={open} idle="กดค้างไว้" busy="กำลังจับอยู่…" onPress={press} onRelease={letGo} />
      </section>
      {b > 0 && <WhiskNote result={whiskedFor(room, state, b - 1)} b={b - 1} />}
    </>
  );
}

const INK = "#3B2F4A";
const BOTTOM = 172, TOP = 34, HEIGHT = BOTTOM - TOP;
const GLASS = "M38 28h164c0 78-22 148-54 148H92C60 176 38 106 38 28Z";

function BowlPicture({ bowl, level, open, target, busy }: { bowl: Bowl; level: number; open: boolean; target: boolean; busy: boolean }) {
  const y = BOTTOM - Math.min(level, 1.03) * HEIGHT;
  return (
    <svg viewBox="0 0 280 190" className="mx-auto w-full max-w-72" aria-hidden>
      <defs><clipPath id="glass"><path d={GLASS} /></clipPath></defs>
      <path d={GLASS} fill={open ? "#EAF4FF" : "#FFD9E2"} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      {open && level > 0 && (
        <g clipPath="url(#glass)">
          <path d={`M30 ${y}q15-9 30 0t30 0 30 0 30 0 30 0 30 0V190H30Z`} fill="#FFF6E5" stroke="#E9C98F" strokeWidth="2.5" />
          <path d={GLASS} fill="none" stroke={INK} strokeWidth="3.5" />
        </g>
      )}
      {open ? bowl.marks.map((lid, i) => {
        const at = BOTTOM - MARK_LEVELS[i] * HEIGHT, on = target && i === bowl.target;
        return (
          <g key={lid}>
            <path d={`M44 ${at}H206`} stroke={INK} strokeWidth={on ? 3 : 1.5} strokeDasharray={on ? "9 5" : "3 7"} opacity={on ? 1 : 0.4} />
            <svg x={on ? 210 : 214} y={at - (on ? 15 : 11)} width={on ? 41 : 30} height={on ? 30 : 22}><LidPicture lid={lid} /></svg>
          </g>
        );
      }) : (
        <g stroke={INK} strokeWidth="3.5" strokeLinejoin="round">
          <rect x="26" y="20" width="188" height="16" rx="8" fill="#F48FB1" /><circle cx="120" cy="12" r="8" fill="#fff" />
          <g fill="none" strokeLinecap="round" strokeWidth="3"><path d="M92 92c3 5 11 5 14 0M134 92c3 5 11 5 14 0M114 106c3 4 9 4 12 0" /></g>
        </g>
      )}
      {open && (
        <g className={busy ? "whisking" : undefined} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round">
          <path d="M120 4v48" strokeWidth="8" /><path d="M120 50c-20 22-20 58 0 66 20-8 20-44 0-66ZM120 50v66" stroke="#8B7BA0" />
        </g>
      )}
    </svg>
  );
}

const HEIGHT_TH: Record<Whisked["height"], string> = { good: "ครีมกำลังดี", low: "ครีมเหลวไป", high: "ครีมข้นไป", over: "ครีมล้นชาม" };
export function WhiskNote({ result, b }: { result: Whisked; b: number }) {
  return (
    <div role="status" className={`sticker-sm p-3 text-center ${result.good ? "bg-mint" : "bg-butter"}`}>
      <p className="font-bold">ชามที่ {b + 1} · {HEIGHT_TH[result.height]}</p>
      <p className="text-sm">{result.together ? "ปล่อยพร้อมกัน" : "ปล่อยคนละจังหวะ"} ห่างกัน {(result.gap / 1000).toFixed(1)} วินาที</p>
    </div>
  );
}
