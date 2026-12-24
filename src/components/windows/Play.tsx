"use client";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { distance, finishSky, hangStar, KINDS, puzzleFor, takeStar, TEXT, viewFor, type PlayProps, type Spot, type Star } from "@/lib/windows";
import SkyWindow, { STAR } from "./SkyWindow";
import StarShape, { StarGlyph } from "./StarShape";

/** how close (in sky widths) a touch still means a star that hangs already */
const GRAB = 0.085;
/** pixels a finger may tremble and still be a tap */
const SLOP = 8;
const ARROWS: Record<string, Spot> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const FULL = "ดาวครบแล้ว เก็บลงสักดวงก่อนนะ";

interface Press { id: number; x: number; y: number; star: number | null; off: Spot; moved: boolean; frame: number; to: Spot | null }

export default function Play({ room, state, seat, round, update }: PlayProps) {
  const view = viewFor(room, state, seat, round);
  // only the scenery of the puzzle may be used here: its stars are the secret
  const { moon, clouds } = useMemo(() => {
    const { moon, clouds } = puzzleFor(room, state.game, round);
    return { moon, clouds };
  }, [room, state.game, round]);
  const [selected, setSelected] = useState<number | null>(null);
  const press = useRef<Press | null>(null);
  const hanger = view.box.length > 0, open = hanger && !view.done;
  const placed = view.spots.flatMap((at, kind): Star[] => (at ? [{ kind, at }] : []));
  const hungSelected = selected !== null && view.spots[selected] !== null;
  const blocked = selected !== null && !hungSelected && view.hung >= view.need;

  useEffect(() => () => cancelAnimationFrame(press.current?.frame ?? 0), []);

  const hang = (kind: number, at: Spot) => update((s) => hangStar(room, s, seat, round, kind, at));
  const spotOf = (e: PointerEvent): Spot => {
    const box = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
  };
  const down = (e: PointerEvent) => {
    if (!open || press.current || e.button > 0) return;
    const at = spotOf(e);
    // stars being described are not touchable: a star may be hung right on top of one
    const near = placed.map((s) => ({ s, gap: distance(at, s.at) })).filter((n) => n.gap < GRAB).sort((a, b) => a.gap - b.gap)[0]?.s;
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, star: near?.kind ?? null, off: near ? [near.at[0] - at[0], near.at[1] - at[1]] : [0, 0], moved: false, frame: 0, to: null };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (near) setSelected(near.kind);
  };
  const flush = (p: Press) => {
    cancelAnimationFrame(p.frame);
    p.frame = 0;
    if (p.to && p.star !== null) hang(p.star, p.to);
    p.to = null;
  };
  const move = (e: PointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < SLOP) return;
    p.moved = true;
    if (p.star === null) return;
    const at = spotOf(e);
    p.to = [at[0] + p.off[0], at[1] + p.off[1]];
    p.frame ||= requestAnimationFrame(() => flush(p));
  };
  const up = (e: PointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    if (p.star !== null) flush(p);
    // the rules refuse one star too many; the hint below already says why
    else if (selected !== null) hang(selected, spotOf(e));
  };
  const cancel = (e: PointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    flush(p);
  };
  const keys = (e: KeyboardEvent<HTMLElement>) => {
    if (!open || selected === null) return;
    const step = ARROWS[e.key], at = view.spots[selected];
    if (step && at) {
      e.preventDefault();
      hang(selected, [at[0] + step[0] * 0.02, at[1] + step[1] * 0.02]);
    } else if (!at && (e.key === "Enter" || e.key === " ") && (e.target as HTMLElement).hasAttribute("data-sky")) {
      // without a pointer a star starts in the middle and the arrows take it from there
      e.preventDefault();
      hang(selected, [0.5, 0.5]);
    }
  };

  const title = round === 3 ? TEXT.together : hanger ? TEXT.youHang : TEXT.youTell;
  const hint = blocked ? FULL : selected === null ? "เลือกดาวจากกล่อง แล้วแตะบนฟ้า" : hungSelected ? "ลากหรือแตะที่ใหม่เพื่อย้าย" : `แตะบนฟ้าเพื่อแขวน${KINDS[selected]}`;
  const theirs = view.other.done ? "อีกคนแขวนครบแล้ว" : `อีกคนแขวนแล้ว ${view.other.hung} จาก ${view.other.need} ดวง`;
  // as large as the phone allows while the box and the buttons stay on screen
  const width = !hanger ? "max-w-[max(15rem,calc(100dvh-22rem))]" : round === 3 ? "max-w-[max(14rem,calc(100dvh-27rem))]" : "max-w-[max(14rem,calc(100dvh-25.5rem))]";

  return (
    <section className="flex flex-col gap-2 text-center" onKeyDown={keys}>
      <header>
        <h1 className="font-display text-xl font-bold leading-7">{title}</h1>
        <p className="text-[13px] leading-5 text-ink-soft">
          {round === 3 ? "ดาวเรืองแสง บอกอีกคน · ดาวมีเชือก คุณแขวน" : hanger ? "ฟังอีกคนบอก แล้วแขวนให้ตรงที่สุด" : "บอกอีกคนว่าดาวแต่ละดวงอยู่ตรงไหน"}
        </p>
      </header>

      <div className={`mx-auto w-full ${width}`}>
        <SkyWindow seat={seat} city={state.cities[seat]} moon={moon} clouds={clouds} sky={{
          role: "group", "aria-label": TEXT.sky, tabIndex: open ? 0 : undefined,
          className: open ? "cursor-crosshair touch-none select-none" : "",
          onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: cancel, onLostPointerCapture: cancel,
        }}>
          {view.tell.map((s) => (
            <g key={`t${s.kind}`} data-star={s.kind} data-x={s.at[0]} data-y={s.at[1]} data-side="told" transform={`translate(${s.at[0] * 100} ${s.at[1] * 100})`}>
              <title>{KINDS[s.kind]}</title>
              <circle r={Math.min(10.5, (1 - s.at[1]) * 100)} fill="#FFF2C6" opacity=".16" />
              <circle r={Math.min(8, (1 - s.at[1]) * 100)} fill="#FFF2C6" opacity=".22" />
              <StarGlyph kind={s.kind} size={STAR} />
            </g>
          ))}
          {placed.map((s) => (
            <g key={`h${s.kind}`} data-star={s.kind} data-x={s.at[0]} data-y={s.at[1]} data-side="hung" transform={`translate(${s.at[0] * 100} ${s.at[1] * 100})`}>
              <title>{KINDS[s.kind]}</title>
              {selected === s.kind && open && <circle r="9.5" fill="#fff" fillOpacity=".14" stroke="#fff" strokeWidth=".9" strokeDasharray="2.6 2" />}
              {/* the thread it hangs by */}
              <g fill="none" stroke="#FFF9F4" strokeWidth=".8" strokeLinecap="round"><path d="M0-6V-8.8" /><circle cy="-10.4" r="1.6" /></g>
              <StarGlyph kind={s.kind} size={STAR} />
            </g>
          ))}
        </SkyWindow>
      </div>

      {view.tell.length > 0 && (
        <ul aria-label="ดาวที่ต้องบอก" className={`flex flex-wrap justify-center ${hanger ? "gap-0.5" : "gap-1.5"}`}>
          {view.tell.map((s) => (
            <li key={s.kind} className={`inline-flex items-center rounded-full border-2 border-ink bg-white ${hanger ? "gap-0.5 px-1 text-[10px] leading-5" : "gap-1 px-2 py-0.5 text-sm"}`}>
              <StarShape kind={s.kind} className={hanger ? "size-4" : "size-6"} />{KINDS[s.kind]}
            </li>
          ))}
        </ul>
      )}

      {!hanger && <p role="status" className="sticker-sm mx-auto bg-butter px-4 py-2 font-bold">{theirs}</p>}

      {hanger && view.done && (
        <div role="status" className="sticker-sm bg-butter px-4 py-2">
          <p className="font-bold">{view.other.done ? "ครบกันทั้งคู่แล้ว" : TEXT.waiting}</p>
          {!view.other.done && <p className="text-sm">{theirs} · ช่วยบอกต่อได้เลย</p>}
        </div>
      )}

      {open && (
        <>
          <p role="status" className="text-[13px] leading-5">
            <span className={blocked ? "font-bold" : ""}>{hint}</span>
            {round === 3 && <span className="block text-ink-soft">{theirs}</span>}
          </p>
          <div role="group" aria-label={TEXT.box} className="grid grid-cols-4 gap-1.5">
            {view.box.map((kind) => {
              const hung = view.spots[kind] !== null, on = selected === kind;
              return (
                <button key={kind} type="button" aria-pressed={on} aria-label={hung ? `${KINDS[kind]} แขวนแล้ว` : KINDS[kind]} onClick={() => setSelected(kind)}
                  className={`relative flex min-h-13 flex-col items-center justify-center rounded-xl border-2 border-ink ${on ? "bg-ink text-white ring-3 ring-butter-deep" : hung ? "bg-lilac" : "bg-white"}`}>
                  <StarShape kind={kind} className="size-7" />
                  <span className="w-full truncate text-[10px] font-bold leading-4">{KINDS[kind]}</span>
                  {hung && (
                    <svg viewBox="0 0 16 16" aria-hidden className="absolute -right-1 -top-1 size-4">
                      <circle cx="8" cy="8" r="7" fill="#7FC8A9" stroke="#3B2F4A" strokeWidth="1.5" />
                      <path d="M4.5 8.5 7 11l4.5-5.5" fill="none" stroke="#3B2F4A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2">
            {hungSelected && <button type="button" className="btn btn-ghost flex-1 px-2" onClick={() => update((s) => takeStar(room, s, seat, round, selected))}>{TEXT.takeDown}</button>}
            <button type="button" className="btn btn-primary flex-1 px-2" disabled={view.hung !== view.need} onClick={() => update((s) => finishSky(room, s, seat, round))}>
              {TEXT.finish}{view.hung !== view.need && <span aria-hidden className="text-sm">{view.hung}/{view.need}</span>}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
