"use client";

import Image from "next/image";
import { useState } from "react";
import { FREE_ANIMALS } from "@/lib/doll";
import { changeExtras, useForever } from "@/lib/forever";
import { hidesSecond } from "@/lib/packages";
import { DEFAULT_SECOND, SECOND_BOUQUETS, SECOND_NOTE_MAX, secondName, type Second } from "@/lib/second";
import { SecondGiftView } from "./SecondGift";

const tile = (on: boolean) =>
  `flex flex-col items-center gap-1 rounded-2xl border-2 p-2 text-center transition ${on ? "border-ink bg-pink shadow-[2px_3px_0_var(--color-ink)]" : "border-ink/25 bg-white hover:border-ink"}`;

/** The gift hidden after the first one. Anyone can try it; sending it needs Darling or Forever. */
export default function SecondPicker({ unlocked, busy }: { unlocked: boolean; busy: boolean }) {
  const { extras: { second }, type } = useForever();
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  if (!type || !hidesSecond(type)) return null;
  const set = (next: Second | null) => changeExtras({ second: next });
  const note = second?.note ?? "";
  return (
    <details className="sticker-sm @container mb-4 bg-lilac" open={open} onToggle={(e) => setOpen(e.currentTarget.open)} data-second-picker>
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-3xl">🎁</span>
        <span className="min-w-0 flex-1">
          <b className="block">ของขวัญซ่อนอีกชิ้น</b>
          <span className="block text-xs leading-5 text-ink-soft">{second ? secondName(second) : unlocked ? "แพ็กนี้ใส่ได้ เลือกก่อนกดส่ง" : "ลองเล่นได้ฟรี ส่งได้กับแพ็ก Darling และ Forever"}</span>
        </span>
        <span aria-hidden className={`text-lg transition ${open ? "rotate-180" : ""}`}>▾</span>
      </summary>
      <fieldset disabled={busy} className="space-y-4 border-t-2 border-ink/15 p-3">
        <p className="text-xs leading-5 text-ink-soft">ผู้รับจะเจอชิ้นนี้หลังดูของขวัญชิ้นแรกจบ หน้าซองจะไม่บอกว่ามี</p>
        <div className="space-y-2">
          <p id="second-doll" className="text-sm font-bold">ตุ๊กตาถือจดหมาย</p>
          <div role="group" aria-labelledby="second-doll" className="grid grid-cols-4 gap-2 @[420px]:grid-cols-5">
            {FREE_ANIMALS.map((a) => {
              const on = second?.kind === "doll" && second.pick === a.id;
              return (
                <button key={a.id} type="button" aria-pressed={on} onClick={() => set({ kind: "doll", pick: a.id, note })} className={tile(on)}>
                  <Image src={`/dolls/${a.id}.webp`} width={44} height={44} alt="" unoptimized />
                  <span className="text-xs font-bold leading-5">{a.th}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="space-y-2">
          <p id="second-bouquet" className="text-sm font-bold">ช่อดอกไม้เล็ก</p>
          <div role="group" aria-labelledby="second-bouquet" className="grid grid-cols-2 gap-2 @[420px]:grid-cols-4">
            {SECOND_BOUQUETS.map((b) => {
              const on = second?.kind === "bouquet" && second.pick === b.id;
              return (
                <button key={b.id} type="button" aria-pressed={on} onClick={() => set({ kind: "bouquet", pick: b.id, note })} className={tile(on)}>
                  <span aria-hidden className="text-2xl">{b.icon}</span>
                  <span className="text-xs font-bold leading-5">{b.name}</span>
                </button>
              );
            })}
          </div>
        </div>
        {second && (
          <>
            <label className="block text-sm font-bold">ข้อความที่ซ่อนไว้ (ไม่ใส่ก็ได้)
              <textarea rows={3} className="field mt-1 font-normal" value={second.note} placeholder="เช่น ชิ้นแรกให้ทุกคนดูได้ แต่ชิ้นนี้ของเธอคนเดียว" aria-describedby="second-note"
                onChange={(e) => set({ ...second, note: Array.from(e.target.value).slice(0, SECOND_NOTE_MAX).join("") })} />
              <span id="second-note" className="mt-1 block text-xs font-normal text-ink-soft">{Array.from(second.note).length}/{SECOND_NOTE_MAX} ตัวอักษร</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-ghost bg-white" onClick={(e) => { e.currentTarget.focus({ preventScroll: true }); setPreview(true); }}>ดูตัวอย่าง</button>
              <button type="button" className="btn btn-ghost bg-white" onClick={() => set(null)}>ไม่ใส่แล้ว</button>
            </div>
          </>
        )}
        {!second && <button type="button" className="btn btn-ghost w-full bg-white" onClick={() => set(DEFAULT_SECOND)}>เลือกหมีให้เลย</button>}
      </fieldset>
      {preview && second && <SecondGiftView second={second} preview close={() => setPreview(false)} />}
    </details>
  );
}
