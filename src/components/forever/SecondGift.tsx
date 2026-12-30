"use client";

import { useMemo, useState } from "react";
import { useForever } from "@/lib/forever";
import { secondBouquet, secondDoll, secondName, type Second } from "@/lib/second";
import { preload as preloadDoll, Scene as DollScene } from "../doll/LazyScene";
import { preload as preloadBouquet, Scene as BouquetScene } from "../bouquet/LazyScene";
import Modal from "../Modal";
import { Sparkle } from "../Doodles";

/** The second gift on a full page: turn it around and read the note. Also the sender's preview. */
export function SecondGiftView({ second, close, preview = false }: { second: Second; close: () => void; preview?: boolean }) {
  const doll = useMemo(() => (second.kind === "doll" ? secondDoll(second.pick) : null), [second.kind, second.pick]);
  const bouquet = useMemo(() => (second.kind === "bouquet" ? secondBouquet(second.pick) : null), [second.kind, second.pick]);
  const note = second.note.trim();
  return (
    <Modal title={preview ? "ตัวอย่างของขวัญซ่อน" : "ของขวัญซ่อน"} close={close}>
      <div className="fixed inset-0 z-[var(--z-overlay)] flex flex-col overflow-y-auto bg-paper text-ink" data-second-gift={second.kind}>
        <h2 className="font-display px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] text-center text-2xl font-bold">{preview ? "ผู้รับจะเจอแบบนี้" : "เจอแล้ว! ซ่อนอยู่ตรงนี้เอง"}</h2>
        <div className="relative min-h-[320px] flex-1">
          {doll && <DollScene doc={doll} autoRotate className="absolute inset-0 h-full w-full" />}
          {bouquet && <BouquetScene bouquet={bouquet} autoRotate bloomIn className="absolute inset-0 h-full w-full" />}
        </div>
        <div className="mx-auto w-full max-w-md space-y-3 px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] text-center">
          {note && <p className="sticker pop-in font-display whitespace-pre-wrap break-words bg-white p-4 text-lg leading-8">{note}</p>}
          <p className="text-xs text-ink-soft">{secondName(second)} · ลากเพื่อหมุน</p>
          <button type="button" className="btn btn-primary w-full" onClick={close}>{preview ? "ปิดตัวอย่าง" : "กลับไปที่ของขวัญชิ้นแรก"}</button>
        </div>
      </div>
    </Modal>
  );
}

/** Shown with the reply panel, which every kind of gift brings out once the first gift has been seen to the end. */
export default function SecondGift() {
  const { second } = useForever().extras;
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState(false);
  if (!second) return null;
  const warm = second.kind === "doll" ? preloadDoll : preloadBouquet;
  return (
    <section className="sticker pop-in relative bg-butter p-5 text-center" aria-label="ของขวัญซ่อน">
      <Sparkle className="absolute -right-2 -top-3 h-8 w-8" />
      <p className="font-display text-xl font-bold">{found ? "ของขวัญที่ซ่อนไว้ให้คุณ" : "เดี๋ยวก่อน ยังมีอีกชิ้นซ่อนอยู่"}</p>
      <button type="button" className="btn btn-primary mt-3" onPointerEnter={warm} onFocus={warm}
        onClick={(e) => { e.currentTarget.focus({ preventScroll: true }); setOpen(true); setFound(true); }}>
        {found ? "เปิดดูอีกครั้ง" : "แกะชิ้นที่สอง"}
      </button>
      {open && <SecondGiftView second={second} close={() => setOpen(false)} />}
    </section>
  );
}
