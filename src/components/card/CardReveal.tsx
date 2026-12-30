"use client";
import { useState } from "react";
import { FACE_ASPECT, OCCASIONS, cardSong, normalizeSignature, type CardDoc } from "@/lib/card";
import { trimFace } from "@/lib/cardCut";
import { drawExtras, preloadFace, preloadImages, renderFace } from "@/lib/cardRender";
import { shareOrDownload } from "@/lib/media";
import { fontFamily } from "@/lib/stripRender";
import { sceneOf, skyCss, skyStops } from "@/lib/skies";
import { drawMark, loadMark } from "@/lib/watermark";
import Link from "@/components/FeedbackLink";
import ReplyPanel from "../ReplyPanel";
import Watermark from "../Watermark";
import { Scene as CardScene } from "./LazyCard";


/** The site's own paper colour, behind cards that have none of their own. */
const PAGE = "#FFF9F4";

export interface Signed { name: string; message?: string; flower: Record<string, unknown> }

async function exportImage(doc: CardDoc) {
  const W = 720, H = W * FACE_ASPECT, gap = 24, foot = 88;
  const c = document.createElement("canvas");
  c.width = W * 3 + gap * 4;
  c.height = H + gap + foot;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#FFF9F4";
  ctx.fillRect(0, 0, c.width, c.height);
  if (doc.background || doc.scene) {
    const page = doc.background ?? PAGE, sky = ctx.createLinearGradient(0, 0, 0, c.height), stops = skyStops(sceneOf(doc), page);
    stops.forEach(([at, color]) => sky.addColorStop(at, color));
    ctx.fillStyle = stops.length ? sky : page;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  for (const [n, key] of (["cover", "left", "right"] as const).entries()) {
    await Promise.all([preloadFace(doc.faces[key]), preloadImages(doc.faces[key])]);
    const face = document.createElement("canvas");
    face.width = W;
    face.height = H;
    const x = face.getContext("2d")!;
    renderFace(x, W, doc.faces[key]);
    await drawExtras(x, doc, key, W);
    trimFace(x, W, doc.cut, key === "left");
    // a pop-up stands across both pages, so they are shown joined at the fold
    const joined = doc.pop && n ? (n === 1 ? gap / 2 : -gap / 2) : 0;
    if (doc.cut) { ctx.shadowColor = "rgba(59,47,74,0.25)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5; }
    ctx.drawImage(face, gap + n * (W + gap) + joined, gap);
    ctx.shadowColor = "transparent";
  }
  await loadMark();
  drawMark(ctx, c.width / 2, c.height - foot / 2, 300);
  return new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("export failed"))), "image/png"));
}

export default function CardReveal({ doc, slug, close, signatures = [], expiresAt }: {
  doc: CardDoc; slug?: string; close?: () => void; signatures?: Signed[]; expiresAt?: string;
}) {
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(false);
  const toggle = () => {
    setOpen((o) => !o);
    setRead(true);
  };
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const occasion = OCCASIONS.find((o) => o.id === doc.occasion);
  const signed = signatures.filter((s) => s.flower?.kind === "sign");
  // On the real gift page GiftView owns the audio element; the builder preview plays its own.
  const song = close ? cardSong(doc.song) : null;
  const page = doc.background ?? PAGE, dressed = !!(doc.background || doc.scene), dark = sceneOf(doc).dark;
  const Container = close ? "section" : "main";
  const Title = close ? "h2" : "h1";
  return (
    <div style={dressed ? { backgroundColor: page, backgroundImage: skyCss(doc.scene, page), backgroundSize: "100% 100dvh", backgroundRepeat: "no-repeat" } : undefined}>
    <Container id={close ? undefined : "main-content"} tabIndex={close ? undefined : -1} className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-4 px-4 pt-5 pb-20 text-center">
      {close && <button className="chip self-center" onClick={close}>กลับไปแต่งต่อ</button>}
      <Title className={`font-display break-words text-2xl font-bold ${dark ? "text-white [text-shadow:0_1px_6px_rgba(20,16,46,.6)]" : ""}`}>
        {occasion?.emoji} {doc.to ? `ถึง ${doc.to}` : "มีการ์ดมาถึงคุณ"}
      </Title>
      <div className="relative">
        <CardScene doc={doc} open={open} onToggle={toggle} className="h-[62dvh] min-h-[380px] w-full" />
        <Watermark className="bottom-0 right-0 w-24" />
      </div>
      <button className="btn btn-primary mx-auto px-8" onClick={toggle}>
        {open ? "ปิดการ์ด" : "แตะเพื่อเปิดการ์ด"}
      </button>
      {song && <audio aria-label={song.title} className="mx-auto h-10 max-w-full" controls loop src={song.src} />}
      {doc.from && <p className="font-bold">จาก {doc.from}</p>}
      {doc.voice && (
        <div className="sticker-sm mx-auto w-full max-w-md bg-white p-3">
          <p className="mb-2 text-sm font-bold">ข้อความเสียง</p>
          <audio src={doc.voice} controls className="w-full" />
        </div>
      )}
      {signed.length > 0 && (
        <section className="mx-auto w-full max-w-md space-y-2 text-left">
          <h2 className="font-display text-xl font-bold">เพื่อน ๆ เซ็นการ์ดไว้</h2>
          {signed.map((s, i) => {
            const sig = normalizeSignature(s.flower);
            return (
              <div key={i} className="sticker-sm bg-butter p-3" style={{ rotate: `${((i % 3) - 1) * 1.5}deg` }}>
                <p className="whitespace-pre-wrap break-words" style={{ color: sig.color, fontFamily: fontFamily(sig.font).family }}>{s.message}</p>
                <p className="mt-1 text-right text-sm font-bold">— {s.name}</p>
              </div>
            );
          })}
        </section>
      )}
      {saveError && <p className="alert-error col-span-full w-full text-sm" role="alert">{saveError}</p>}
      <button
        className="btn btn-ghost mx-auto"
        disabled={saving}
        onClick={async () => {
          setSaveError("");
          setSaving(true);
          try {
            await shareOrDownload(await exportImage(doc), "my-card.png");
          } catch {
            setSaveError("บันทึกไฟล์ไม่ได้ ลองอีกครั้งหรือเปิดในเบราว์เซอร์อื่น");
          } finally {
            setSaving(false);
          }
        }}
      >
        {saving ? "กำลังบันทึก…" : "ดาวน์โหลดรูป"}
      </button>
      {slug && <ReplyPanel slug={slug} senderName={doc.from || null} seen={read} />}
      {slug && <Link href="/card?from=gift" className="btn btn-primary mx-auto w-full max-w-md">ทำการ์ดให้คนอื่นบ้าง</Link>}
      {expiresAt && <p className="text-xs text-ink-soft">เปิดดูได้ถึง {new Date(expiresAt).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p>}
    </Container>
    </div>
  );
}
