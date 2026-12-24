"use client";
import { useId } from "react";
import { resultFor, TEXT, type EndingProps, type Star } from "@/lib/windows";
import { Dots, DrawStyle, Figure, INK, Moon, Skyline } from "./SkyWindow";

/** Where each round's figure goes in the shared sky (100 wide): each one over the city of who hung it, the joint one above both. */
const PLACE = [
  { x: 52, y: 61, size: 47, star: 14, delay: 0.3 },
  { x: 1, y: 61, size: 47, star: 14, delay: 1.2 },
  { x: 18, y: 1, size: 66, star: 11, delay: 2.1 },
];

export default function Ending({ room, state, onNext }: EndingProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const results = ([1, 2, 3] as const).map((round) => resultFor(room, state, round));
  const score = results.reduce((n, r) => n + r.score, 0), total = results.reduce((n, r) => n + r.puzzle.stars.length, 0);
  return (
    <section className="flex flex-col gap-3 text-center">
      <DrawStyle />
      <header>
        <h1 className="font-display text-3xl font-bold">{TEXT.ending}</h1>
        <p className="text-sm text-ink-soft">สองเมือง แต่แหงนมองฟ้าผืนเดียวกัน</p>
      </header>
      {/* sized so the city names, score and button stay on a small phone */}
      <div className="mx-auto w-full max-w-[max(15rem,calc((100dvh-19rem)*100/132))]">
        <div className="rounded-t-[34px] rounded-b-lg border-2 border-ink bg-peach p-1.5">
          <svg viewBox="0 0 100 132" className="block w-full rounded-t-[28px] rounded-b-sm border-2 border-ink" role="img"
            aria-label={`ท้องฟ้าของสองเมือง มี${results.map((r) => r.puzzle.name).join(" ")}`}>
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#221A47" /><stop offset=".65" stopColor="#4B3B84" /><stop offset="1" stopColor="#B08BD0" />
              </linearGradient>
            </defs>
            <rect width="100" height="132" fill={`url(#${id})`} />
            <Dots height={115} />
            <Moon x={11} y={13} r={7} />
            {results.map((r, i) => {
              const hung = r.put.map((at, k): Star | null => (at ? { kind: r.puzzle.stars[k].kind, at } : null));
              const { x, y, size, star, delay } = PLACE[i];
              return (
                <g key={i} transform={`translate(${x} ${y}) scale(${size / 100})`}>
                  <Figure stars={hung} lines={r.puzzle.lines} size={star} draw delay={delay} />
                  <Figure stars={r.strays} size={star} />
                </g>
              );
            })}
            {/* one thread from roof to roof */}
            <path d="M22 118Q50 100 78 118" fill="none" stroke="#FFD9E2" strokeWidth=".8" strokeDasharray=".1 2.4" strokeLinecap="round" />
            <path d="M50 112c-5-3-4-6.500-1.8-6.500.9 0 1.5.6 1.8 1.4.3-.8.9-1.4 1.8-1.4 2.2 0 3.2 3.500-1.8 6.500Z" fill="#F48FB1" stroke={INK} strokeWidth=".6" />
            {([0, 1] as const).map((seat) => (
              // each city keeps its whole skyline, squeezed into its half
              <g key={seat} transform={`translate(${seat * 50} 112) scale(.5 1)`}><Skyline seat={seat} /></g>
            ))}
          </svg>
        </div>
        <div className="-mx-1 grid grid-cols-2 divide-x-2 divide-ink rounded-md border-2 border-ink bg-butter text-xs font-bold leading-5">
          {state.cities.map((city, i) => <p key={i} className="truncate px-2">{city || <span aria-hidden>✦</span>}</p>)}
        </div>
      </div>
      <p className="font-display text-xl font-bold">ตรงกันทั้งหมด {score} จาก {total} ดวง</p>
      <button type="button" className="btn btn-primary w-full" onClick={onNext}>{TEXT.onward}</button>
    </section>
  );
}
