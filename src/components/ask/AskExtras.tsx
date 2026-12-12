"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { AskDoc } from "@/lib/ask";
import { bouquetSample, emptyBouquet } from "@/lib/bouquet";
import { TEMPLATES } from "@/lib/doll";
import { applyLayout, newStrip } from "@/lib/strip";
import { readyDoc, renderStrip } from "@/lib/stripRender";
import { shareOrDownload } from "@/lib/media";
import BoothPreview, { PRINT_MS } from "../booth/BoothPreview";

const Bouquet = dynamic(() => import("../bouquet/BouquetScene"), { ssr: false });
const Doll = dynamic(() => import("../doll/DollScene"), { ssr: false });

function MemoryBooth({ doc }: { doc: AskDoc }) {
  const [local, setLocal] = useState<string[]>([]);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [start, setStart] = useState<number | null>(null);
  const [printed, setPrinted] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => local.forEach(url => URL.revokeObjectURL(url)), [local]);
  useEffect(() => {
    let active = true;
    const photos = local.length ? local : doc.pages.flatMap(p => p.photos).slice(0, 4);
    if (!photos.length) return;
    const strip = applyLayout(newStrip("candy"), photos.length === 1 ? "solo" : photos.length === 2 ? "duo" : photos.length === 3 ? "strip3" : "strip4");
    strip.slots.forEach((s, i) => { s.photo = photos[i]; });
    strip.caption.text = doc.cover.title;
    readyDoc(strip).then(() => {
      if (!active) return;
      const c = document.createElement("canvas");
      renderStrip(c, strip, { scale: 1 });
      setCanvas(c);
    }).catch(() => { if (active) setError("เตรียมรูปไม่ได้ ลองเลือกรูปใหม่"); });
    return () => { active = false; };
  }, [doc, local]);
  useEffect(() => {
    if (start === null) return;
    const id = setTimeout(() => setPrinted(true), PRINT_MS + 400);
    return () => clearTimeout(id);
  }, [start]);
  const print = () => { if (canvas && start === null) setStart(performance.now()); };
  return (
    <div className="space-y-3">
      {printed && canvas ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="mx-auto max-h-96" src={canvas.toDataURL()} alt="แถบรูปความทรงจำ" />
          <button className="btn btn-primary w-full" onClick={() => canvas.toBlob(b => b && shareOrDownload(b, "memories.png"))}>เซฟแถบรูป</button>
        </>
      ) : (
        <>
          <div className="h-72"><BoothPreview booth="candy" stripCanvas={canvas} printStarted={start} onTap={print} /></div>
          <button className="btn btn-primary w-full" disabled={!canvas || start !== null} onClick={print}>
            {start !== null ? "กำลังพิมพ์…" : canvas ? "พิมพ์รูป" : "เลือกรูปเพื่อพิมพ์"}
          </button>
        </>
      )}
      {(start === null || printed) && <label className="block text-sm">เลือกรูปจากเครื่อง 1–4 รูป · เก็บไว้ในเครื่องเท่านั้น
        <input className="field" type="file" multiple accept="image/*" onChange={e => {
          const files = Array.from(e.target.files ?? []).slice(0,4);
          if (!files.length) return;
          setError(""); setCanvas(null); setStart(null); setPrinted(false);
          setLocal(files.map(file => URL.createObjectURL(file)));
        }} />
      </label>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

function SurpriseBox({ doc }: { doc: AskDoc }) {
  const [gift, choose] = useState(-1);
  const bouquet = useMemo(() => {
    const b = emptyBouquet();
    b.wrap.style = "heart";
    b.background = doc.background;
    b.stems = bouquetSample("m", "heart");
    return b;
  }, [doc.background]);
  const doll = useMemo(() => TEMPLATES.find(t => t.id === "sweet-bunny")!.make(), []);
  return (
    <section className="sticker space-y-3 bg-white p-4 text-center">
      <h3 className="font-display text-xl font-bold">กล่องเซอร์ไพรส์{doc.card.to && "ของ" + doc.card.to}</h3>
      <div className="flex flex-wrap justify-center gap-2">
        {["💐 ช่อดอกไม้","🐰 ตุ๊กตา","📸 Photo Booth"].map((label,i) => (
          <button key={label} className="chip text-sm" aria-pressed={gift === i} onClick={() => choose(gift === i ? -1 : i)}>{label}</button>
        ))}
      </div>
      {gift === 0 && <div className="h-72 overflow-hidden rounded-xl"><Bouquet bouquet={bouquet} bloomIn autoRotate /></div>}
      {gift === 1 && <div className="h-72 overflow-hidden rounded-xl"><Doll doc={doll} autoRotate /></div>}
      {gift === 2 && <MemoryBooth doc={doc} />}
    </section>
  );
}

export default function AskExtras({ doc, ultimate, voice }: { doc: AskDoc; ultimate: boolean; voice: ReactNode }) {
  const [index, setIndex] = useState(0);
  const memories = doc.pages.flatMap(p => (p.photos.length ? p.photos : [""]).map(photo => ({ photo, title: p.title, body: p.body })));
  const current = memories[index];
  return (
    <>
      {ultimate && <SurpriseBox doc={doc} />}
      {current && <section className="sticker space-y-3 bg-lilac p-4 text-center">
        <h3 className="font-display text-xl font-bold">สมุดความทรงจำ</h3>
        <div key={index} className="pop-in rounded-xl bg-white p-4 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {current.photo ? <img src={current.photo} alt={current.title} className="mx-auto mb-3 max-h-64 rounded-lg" /> : <p className="my-3 text-4xl">💌</p>}
          <p className="font-display text-lg font-bold">{current.title}</p>
          <p className="whitespace-pre-line text-sm">{current.body}</p>
        </div>
        <div className="flex items-center justify-between">
          <button className="btn btn-ghost" disabled={index === 0} onClick={() => setIndex(index - 1)}>ก่อนหน้า</button>
          <span aria-live="polite">{index+1} / {memories.length}</span>
          <button className="btn btn-ghost" disabled={index === memories.length - 1} onClick={() => setIndex(index + 1)}>ถัดไป</button>
        </div>
        {voice}
      </section>}
    </>
  );
}
