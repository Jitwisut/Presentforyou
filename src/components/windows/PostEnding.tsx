"use client";
import { useState } from "react";
import { postResults, TEXT, type PostEndingProps, type Seat } from "@/lib/windows";
import { Polaroid } from "./Photo";
import { Dots, INK, Moon, Skyline } from "./SkyWindow";

function Mailbox({ x, color }: { x: number; color: string }) {
  return (
    <g transform={`translate(${x} 0)`} stroke={INK} strokeWidth=".7" strokeLinejoin="round">
      <path d="M-1.200 25h2.400v9h-2.400Z" fill="#B9824F" />
      <path d="M-7 26v-7q0-6 7-6t7 6v7Z" fill={color} />
      <path d="M-3.500 19h7" strokeWidth="1.200" strokeLinecap="round" />
      <path d="M6 20v-10h5l-1.500 2.500 1.500 2.500H6" fill="#E5484D" />
    </g>
  );
}

export default function PostEnding({ room, state, onNext }: PostEndingProps) {
  const results = ([4, 5, 6] as const).flatMap((round) => postResults(room, state, round));
  const score = results.reduce((n, r) => n + r.score, 0), total = results.reduce((n, r) => n + r.lines.length, 0);
  const [open, setOpen] = useState<number | null>(null);
  const picture = (i: number) => (
    <button key={i} type="button" aria-expanded={open === i} aria-label={`รูปตามจดหมายใบที่ ${i + 1}`} onClick={() => setOpen(open === i ? null : i)}
      className={`relative block w-full ${open === null ? (i % 2 ? "rotate-3" : "-rotate-3") : ""}`}>
      <Polaroid photo={results[i].told} />
      {/* the peg */}
      <span aria-hidden className="absolute -top-2 left-1/2 h-5 w-2.5 -translate-x-1/2 rounded-sm border-2 border-ink bg-butter-deep" />
    </button>
  );
  return (
    <section className="flex flex-col gap-2 text-center">
      <header>
        <h1 className="font-display text-3xl font-bold">{TEXT.postEnding}</h1>
        <p className="text-sm text-ink-soft">วันนั้นฉบับที่เราช่วยกันเขียน</p>
      </header>
      {/* sized so the score and the button stay on a small phone */}
      <div className="mx-auto w-full max-w-[max(17rem,calc((100dvh-18rem)*0.8))] overflow-hidden rounded-t-[34px] rounded-b-lg border-2 border-ink bg-[linear-gradient(#2b2154,#5a4894_70%,#8f78ce)]">
        <div className="relative px-3 pt-4">
          <svg viewBox="0 0 100 100" aria-hidden preserveAspectRatio="none" className="absolute inset-0 h-full w-full"><Dots /></svg>
          {open === null ? [0, 2].map((row) => (
            <div key={row} className="relative pb-1 pt-2">
              {/* the line the pictures are pegged on */}
              <svg viewBox="0 0 100 10" aria-hidden preserveAspectRatio="none" className="absolute -left-3 -right-3 top-0 h-4 w-[calc(100%+1.5rem)]"><path d="M0 2Q50 11 100 2" fill="none" stroke="#FFF2C6" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /></svg>
              <div className="relative grid grid-cols-2 gap-3 px-1">{[row, row + 1].map(picture)}</div>
            </div>
          )) : <div className="relative py-3">{picture(open)}</div>}
        </div>
        {/* two towns, two mailboxes, one letter on its way */}
        <svg viewBox="0 0 100 34" aria-hidden className="relative block w-full">
          {([0, 1] as Seat[]).map((seat) => <g key={seat} transform={`translate(${seat * 50} 14) scale(.5 1)`}><Skyline seat={seat} /></g>)}
          <path d="M20 12Q50-4 80 12" fill="none" stroke="#FFD9E2" strokeWidth=".8" strokeDasharray=".1 2.4" strokeLinecap="round" />
          <g transform="translate(50 4) rotate(-6)" stroke={INK} strokeWidth=".7" strokeLinejoin="round">
            <path d="M-7-4.500h14v9h-14Z" fill="#fff" /><path d="M-7-4.500 0 1l7-5.500" fill="none" />
            <path d="M0 3.500C-3 1.500-2.500-.5-1.2-.5-.5-.5-.2 0 0 .5.2 0 .5-.5 1.2-.5 2.500-.5 3 1.500 0 3.500Z" fill="#F48FB1" strokeWidth=".4" />
          </g>
          <Moon x={8} y={6} r={4.5} />
          <Mailbox x={14} color="#FF9DB8" />
          <Mailbox x={84} color="#AFD8FF" />
        </svg>
        <div className="grid grid-cols-2 divide-x-2 divide-ink border-t-2 border-ink bg-butter text-xs font-bold leading-5">
          {state.cities.map((city, i) => <p key={i} className="truncate px-2">{city || <span aria-hidden>✦</span>}</p>)}
        </div>
      </div>
      <p className="font-display text-xl font-bold">ตรงกับรูปทั้งหมด {score} จาก {total} คำ</p>
      <button type="button" className="btn btn-primary w-full" onClick={onNext}>{TEXT.onward}</button>
    </section>
  );
}
