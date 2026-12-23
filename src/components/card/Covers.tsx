"use client";
// The ready-made designs, shown as their true covers.
import { useEffect, useRef } from "react";
import { newCard, templatesOf } from "@/lib/card";
import { trimFace } from "@/lib/cardCut";
import { drawExtras, preloadFace, renderFace } from "@/lib/cardRender";

const W = 200, H = Math.round((W * 4) / 3);
const drawn = new Map<number, HTMLCanvasElement>();
/** One cover at a time, each in a quiet moment, so the page keeps answering while they appear. */
let line: Promise<unknown> = Promise.resolve();
const quiet = () => new Promise<void>((go) => ("requestIdleCallback" in window ? requestIdleCallback(() => go(), { timeout: 500 }) : setTimeout(go, 30)));

function cover(index: number, wanted: () => boolean) {
  return (line = line.catch(() => {}).then(async () => {
    if (drawn.has(index) || !wanted()) return;
    await quiet();
    const doc = newCard(index), face = doc.faces.cover, page = document.createElement("canvas"), x = page.getContext("2d")!;
    await preloadFace(face);
    page.width = W;
    page.height = H;
    renderFace(x, W, face);
    if (doc.tie) await quiet();
    await drawExtras(x, doc, "cover", W);
    trimFace(x, W, doc.cut, false);
    drawn.set(index, page);
  }));
}

function Cover({ index }: { index: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    const show = () => { if (live && drawn.has(index)) ref.current?.getContext("2d")?.drawImage(drawn.get(index)!, 0, 0); };
    show();
    if (!drawn.has(index)) void cover(index, () => live).then(show, () => {});
    return () => { live = false; };
  }, [index]);
  return <canvas ref={ref} width={W} height={H} aria-hidden className="block w-full drop-shadow-sm" />;
}

export default function Covers({ occasion, value, onPick }: { occasion: string; value: number; onPick: (i: number) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {templatesOf(occasion).map(({ t, i }) => (
        <button key={i} className={`min-w-0 rounded-2xl border-2 p-1.5 text-center text-xs font-bold ${value === i ? "border-ink bg-pink" : "border-transparent bg-paper"}`} aria-pressed={value === i} onClick={() => onPick(i)}>
          <Cover index={i} />
          <span className="mt-1.5 block leading-4">{t.name}</span>
        </button>
      ))}
    </div>
  );
}
