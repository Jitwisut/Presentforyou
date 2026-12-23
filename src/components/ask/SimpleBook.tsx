"use client";
// The book without 3D: for people who ask for less motion, and for browsers that cannot draw it. Same words, same
// pictures, same scenery, lying still.
import { useEffect, useState } from "react";
import { COVER_BY_ID, LIMITS, daysSince, type PropId, type StageId } from "@/lib/ask";
import { skyCss } from "@/lib/skies";
import type { BookProps } from "./BookScene";
import { cutThumb, stageThumb } from "./thumbs";

function Pictures({ stage, ids }: { stage?: StageId; ids: PropId[] }) {
  const [src, set] = useState<{ stage?: string; ids: string[] } | null>(null), key = ids.join();
  useEffect(() => {
    const id = requestAnimationFrame(() => set({ stage: stage && stage !== "none" ? stageThumb(stage, 640) : undefined, ids: key ? (key.split(",") as PropId[]).map((p) => cutThumb(p, 200)) : [] }));
    return () => cancelAnimationFrame(id);
  }, [stage, key]);
  if (!ids.length && (!stage || stage === "none")) return null;
  return (
    <div aria-hidden className={`relative mx-auto flex items-end justify-center gap-2 overflow-hidden rounded-xl ${stage && stage !== "none" ? "aspect-[5/3] w-full pb-[13%]" : "h-24"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn on this device */}
      {src?.stage && <img src={src.stage} alt="" className="absolute inset-0 size-full" />}
      {src?.ids.map((s, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- drawn on this device
        <img key={i} src={s} alt="" className={`relative drop-shadow-sm ${stage && stage !== "none" ? "w-[17%]" : "h-20"}`} />
      ))}
    </div>
  );
}

export default function SimpleBook({ doc, spread, onPick, onYes, onNo, onCover, picks }: BookProps) {
  const page = doc.pages[spread], q = doc.question, cover = COVER_BY_ID[doc.cover.color];
  const days = page?.kind === "count" ? daysSince(page.since) : null;
  const title = spread < 0 ? doc.cover.title : page ? page.title : spread === doc.pages.length ? q.text : doc.done.title;
  const ids = spread < 0 ? doc.cover.charms ?? [] : page ? (page.kind === "quiz" ? [] : page.props.slice(0, page.kind === "photo" ? LIMITS.besidePhotos : LIMITS.props)) : spread === doc.pages.length ? q.props : [];
  return (
    <div className="flex h-full items-center justify-center px-5 pb-16 pt-24" style={{ background: skyCss(doc.scene, doc.background) ?? doc.background }}>
      <article key={spread} className="sticker max-h-full w-full max-w-md space-y-3 overflow-y-auto whitespace-pre-wrap break-words p-4 text-center"
        style={spread < 0 ? { background: cover.color, color: cover.ink } : { background: doc.paper }}>
        <p className={`text-xs ${spread < 0 ? "" : "text-ink-soft"}`}>โหมดอ่านแบบเรียบง่าย</p>
        <Pictures stage={spread < 0 ? undefined : page ? page.stage : q.stage} ids={ids} />
        <h2 className="font-display text-xl font-bold">{title}</h2>
        {spread < 0 ? (
          <button className="btn btn-ghost" onClick={onCover}>{doc.card.to ? `ถึง ${doc.card.to}` : "เปิดอ่าน"}</button>
        ) : page ? (
          <>
            {days !== null && <strong>{days} วัน</strong>}
            <p>{page.body}</p>
            {page.kind === "photo" && page.photos.map((url, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- external gift photos
              <img key={i} src={url} alt={page.title} className="mx-auto max-h-48 rounded-lg" />
            ))}
            {page.kind === "quiz" && page.quiz?.choices.map((label, i) => (
              <button key={i} className="chip m-1" aria-pressed={!!picks?.[spread]?.includes(i)} onClick={() => onPick?.(spread, i)}>{label}</button>
            ))}
          </>
        ) : spread === doc.pages.length ? (
          <div className="flex flex-wrap justify-center gap-3">
            <button className="btn btn-primary" onClick={onYes}>{q.yes || "ใช่"}</button>
            <button className="btn btn-ghost" onClick={onNo}>{q.no || "ไม่"}</button>
          </div>
        ) : <p>{doc.done.body}</p>}
      </article>
    </div>
  );
}
