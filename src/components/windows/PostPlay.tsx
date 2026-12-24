"use client";
import { useRef, useState } from "react";
import { fillWord, postView, sendLetter, TEXT, wordOf, type PostPlayProps } from "@/lib/windows";
import { Paper, Polaroid } from "./Photo";

export default function PostPlay({ room, state, seat, round, update }: PostPlayProps) {
  // the view holds only what this phone may show
  const view = postView(room, state, seat, round);
  const { letter, photo, words, done } = view;
  const [open, setOpen] = useState(() => Math.max(0, words.indexOf(null)));
  const both = !!letter && !!photo, writing = !!letter && !done;

  /** where and when the last word was picked */
  const last = useRef({ at: -Infinity, spot: -1 });
  const choose = (word: number, spot: number, at: number) => {
    // the second half of a double tap would land on the next blank's words, which sit in the same places
    if (spot === last.current.spot && at - last.current.at < 350) return;
    last.current = { at, spot };
    update((s) => fillWord(s, seat, round, open, word));
    // on to the next empty blank, wrapping round; stay when there is none
    const next = words.map((_, i) => (open + 1 + i) % words.length).find((i) => i !== open && words[i] === null);
    if (next !== undefined) setOpen(next);
  };
  const reopen = (i: number) => {
    // whoever taps a blank first means the word that follows, however fast
    last.current.spot = -1;
    setOpen(i);
  };
  const said = (i: number) => (words[i] === null ? null : wordOf(letter!.blanks[i].fact, words[i]!));
  const sentence = (i: number) => {
    const { before, after } = letter!.blanks[i], word = said(i);
    return (
      <>
        {before}
        <span className={`mx-0.5 inline-block rounded-md border-b-2 border-ink px-1.5 font-bold ${open === i && writing ? "bg-butter-deep" : word ? "bg-butter" : "bg-lilac"} ${word ? "" : "min-w-14"}`}>{word ?? "\u00a0"}</span>
        {after}
      </>
    );
  };
  const label = (i: number) => `${letter!.blanks[i].before} ${said(i) ?? "ยังว่าง"} ${letter!.blanks[i].after}`.trim();

  const send = (
    <button type="button" className={`btn btn-primary px-3 ${both ? "ml-auto" : "w-full"}`} disabled={view.filled !== view.need} onClick={() => update((s) => sendLetter(s, seat, round))}>
      {TEXT.send}{!both && view.filled !== view.need && <span aria-hidden className="text-sm">{view.filled}/{view.need}</span>}
    </button>
  );
  const choices = writing && (
    <div role="group" aria-label={TEXT.words} className="grid grid-cols-2 gap-1.5">
      {letter.blanks[open].options.map((word, spot) => (
        <button key={word} type="button" data-word={word} aria-pressed={words[open] === word} onClick={(e) => choose(word, spot, e.timeStamp)}
          className={`min-h-11 rounded-xl border-2 border-ink px-2 font-bold leading-5 ${words[open] === word ? "bg-ink text-white" : "bg-white"}`}>
          {wordOf(letter.blanks[open].fact, word)}
        </button>
      ))}
    </div>
  );
  const theirs = `อีกคนเติมแล้ว ${view.other.filled} จาก ${view.other.need} คำ`;

  return (
    <section className="flex flex-col gap-2 text-center">
      <header>
        <h1 className="font-display text-xl font-bold leading-7">{both ? TEXT.swap : letter ? TEXT.youWrite : TEXT.youLook}</h1>
        {!both && <p className="text-[13px] leading-5 text-ink-soft">{letter ? "อีกคนถือรูปอยู่ ถามกันได้เลย แล้วเติมคำให้ตรง" : "อีกคนกำลังเติมจดหมาย ช่วยเล่าว่าในรูปมีอะไร"}</p>}
        {photo && view.other.need > 0 && <p role="status" className={both ? "text-[13px] leading-5 text-ink-soft" : "sr-only"}>{view.other.done ? "อีกคนส่งจดหมายแล้ว" : theirs}</p>}
      </header>

      {photo && (
        // with a letter underneath, the photo takes what the phone has left over
        <div className={`mx-auto w-full ${writing ? "max-w-[max(15rem,calc(100dvh-23rem))]" : "max-w-[max(17rem,calc(100dvh-17rem))]"}`}>
          <Polaroid photo={photo} hooks />
        </div>
      )}
      {/* big and in the open for whoever only has the photo */}
      {!letter && <p aria-hidden className="sticker-sm mx-auto bg-butter px-4 py-2 font-bold">{theirs}</p>}

      {letter && done && (
        <p role="status" className="sticker-sm bg-butter px-4 py-2 font-bold">{view.other.done ? "ส่งครบทั้งคู่แล้ว" : TEXT.waitingLetter}
          <span className="block text-sm font-normal">ช่วยเล่ารูปให้อีกคนต่อได้เลย</span>
        </p>
      )}

      {writing && !both && (
        <>
          <Paper role="group" aria-label={TEXT.letter} className="px-2 py-2">
            <p className="min-h-8 pl-1 pr-11 font-display text-base font-bold leading-6">{letter.hello}</p>
            {letter.blanks.map((_, i) => (
              <button key={i} type="button" data-blank={i} aria-label={label(i)} aria-current={open === i || undefined} onClick={() => reopen(i)}
                className={`block min-h-11 w-full rounded-lg border-2 px-1 text-left text-[15px] leading-6 ${open === i ? "border-ink bg-white" : "border-transparent"}`}>
                {sentence(i)}
              </button>
            ))}
            <p className="pr-1 text-right text-sm leading-6 text-ink-soft">{letter.bye}</p>
          </Paper>
          {choices}
          {send}
        </>
      )}

      {writing && both && (
        <>
          <Paper stamp={false} role="group" aria-label={TEXT.letter} className="p-1.5">
            <div className="flex items-center gap-1.5">
              {letter.blanks.map((_, i) => (
                <button key={i} type="button" data-blank={i} aria-label={label(i)} aria-current={open === i || undefined} onClick={() => reopen(i)}
                  className={`size-11 rounded-full border-2 border-ink font-bold ${open === i ? "bg-ink text-white" : words[i] === null ? "bg-white" : "bg-mint"}`}>
                  {words[i] === null || open === i ? i + 1 : "✓"}
                </button>
              ))}
              {send}
            </div>
            <p className="flex min-h-12 items-center justify-center px-1 pt-1 text-center text-[15px] leading-6"><span>{sentence(open)}</span></p>
          </Paper>
          {choices}
        </>
      )}
    </section>
  );
}
