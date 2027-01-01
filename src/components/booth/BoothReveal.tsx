"use client";

import Link from "@/components/FeedbackLink";
import BoothPreview, { PRINT_MS } from "./BoothPreview";
import { useEffect, useMemo, useState } from "react";
import ReplyPanel, { useFloaters } from "../ReplyPanel";
import type { Opened } from "../GiftView";
import { BOOTH_BY_ID, mergeShots, sentStrip, type StripDoc } from "@/lib/strip";
import { readyDoc, renderStrip } from "@/lib/stripRender";
import { exportPNG, exportStory, exportVideo, exportWallpaper } from "@/lib/stripExport";
import { shareOrDownload } from "@/lib/media";
import { isScene, sceneOf, skyCss } from "@/lib/skies";

const PAGE = "#FFF9F4";
const SKY_PAD: [number, number] = [80, 96];

export default function BoothReveal({ slug, gift }: { slug: string; gift: Opened<StripDoc> }) {
  const doc = useMemo(() => {
    const strip = mergeShots(sentStrip(gift.payload), gift.contributions);
    return isScene(strip.scene) ? strip : { ...strip, scene: undefined };
  }, [gift]);
  const booth = BOOTH_BY_ID[doc.booth] ?? BOOTH_BY_ID.candy;
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [printStarted, setPrintStarted] = useState<number | null>(null);
  const [printed, setPrinted] = useState(false);
  const stage = printed ? "strip" : printStarted !== null ? "printing" : "booth";
  const print = () => {
    if (canvas && printStarted === null) setPrintStarted(performance.now());
  };

  // A slow or lost GPU must never block the actual gift.
  useEffect(() => {
    if (printStarted === null) return;
    const timer = window.setTimeout(() => setPrinted(true), PRINT_MS + 600);
    return () => window.clearTimeout(timer);
  }, [printStarted]);

  const [flipped, setFlipped] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const floaters = useFloaters();
  const friends = [...new Set(doc.slots.map((s) => s.by).filter(Boolean))] as string[];

  useEffect(() => {
    let alive = true;
    readyDoc(doc).then(() => {
      if (!alive) return;
      const c = document.createElement("canvas");
      renderStrip(c, doc, { scale: 1 });
      setCanvas(c);
    });
    return () => {
      alive = false;
    };
  }, [doc]);

  const save = async (kind: "png" | "story" | "video" | "wall") => {
    setSaveError("");
    setBusy(kind);
    try {
      if (kind === "png") await shareOrDownload(await exportPNG(doc), "photostrip.png");
      if (kind === "story") await shareOrDownload(await exportStory(doc), "photostrip-story.png");
      if (kind === "wall") await shareOrDownload(await exportWallpaper(doc), "photostrip-wallpaper.png");
      if (kind === "video") {
        const v = await exportVideo(doc);
        if (!v) throw new Error("capture");
        await shareOrDownload(v.blob, `photostrip.${v.ext}`);
      }
    } catch {
      setSaveError("บันทึกไฟล์ไม่ได้ ลองอีกครั้งหรือเปิดในเบราว์เซอร์อื่น");
    } finally {
      setBusy(null);
    }
  };

  // With a scene the sky fills the whole first screen and the booth keeps its place between the words and the button.
  const sky = skyCss(doc.scene, PAGE), soft = sceneOf(doc).dark ? "text-white" : "";
  return (
    <main id="main-content" tabIndex={-1} className="min-h-dvh" style={{ background: sky ? `${sky} 0 0 / 100% max(78dvh, 420px) no-repeat ${PAGE}` : `linear-gradient(${booth.curtain}33, ${PAGE} 60%)` }}>
      {stage !== "strip" ? (
        <section className="relative h-[78dvh] min-h-[420px]">
          <div className={`absolute inset-x-0 ${sky ? "inset-y-0" : "top-20 bottom-24"}`}>
            <BoothPreview booth={booth.id} stripCanvas={canvas} printStarted={printStarted} onTap={print} {...(sky && { scene: doc.scene, background: PAGE, pad: SKY_PAD })} />
          </div>
          <div className={`pointer-events-none absolute inset-x-0 top-6 text-center ${soft}`}>
            <p className={`text-sm ${soft || "text-ink-soft"}`}>{gift.sender_name ? `${gift.sender_name} ถ่ายรูปไว้ให้คุณ` : "มีคนถ่ายรูปไว้ให้คุณ"}</p>
            <h1 className="font-display text-2xl font-bold">{booth.th}</h1>
          </div>
          {stage === "booth" && (
            <button className="btn btn-primary absolute bottom-8 left-1/2 -translate-x-1/2 px-8 py-3 text-lg" disabled={!canvas} onClick={print}>
              {canvas ? "กดพิมพ์รูป" : "กำลังเตรียมรูป…"}
            </button>
          )}
          {stage === "printing" && <p className="absolute bottom-10 w-full text-center font-bold">กำลังพิมพ์…</p>}
        </section>
      ) : (
        <section className="relative flex flex-col items-center px-4 pb-6 pt-8">
          <div className="pop-in relative w-full max-w-sm cursor-pointer [perspective:1200px]" onClick={() => setFlipped((f) => !f)}>
            <div className={`relative transition-transform duration-700 [transform-style:preserve-3d] ${flipped ? "[transform:rotateY(180deg)]" : ""}`}>
              {canvas && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={canvas.toDataURL("image/png")} alt="แถบรูป" className="mx-auto max-h-[78dvh] w-auto drop-shadow-[0_18px_24px_rgba(59,47,74,0.3)] [backface-visibility:hidden]" />
              )}
              <div className="absolute inset-0 flex flex-col justify-center rounded-2xl border-2 border-ink bg-white p-6 [backface-visibility:hidden] [transform:rotateY(180deg)]" style={{ backgroundImage: "repeating-linear-gradient(transparent 0 31px, #E7DEFF 31px 33px)" }}>
                {doc.card.to && <p className="font-display text-lg font-bold">ถึง {doc.card.to}</p>}
                <p className="font-display mt-2 whitespace-pre-wrap text-lg leading-8">{doc.card.text || "ด้านหลังว่างไว้… แต่ใจเต็ม"}</p>
                {doc.card.from && <p className="font-display mt-3 text-right font-bold">— {doc.card.from}</p>}
              </div>
            </div>
            {floaters.layer}
          </div>
          <button className="btn btn-ghost mt-4" onClick={() => setFlipped((f) => !f)}>{flipped ? "ดูด้านหน้า" : doc.card.text ? "พลิกอ่านจดหมายด้านหลัง" : "พลิกดูด้านหลัง"}</button>
        </section>
      )}

      {stage === "strip" && (
        <div className="mx-auto max-w-lg space-y-5 px-4 pb-16">
          {friends.length > 0 && <p className="text-center text-sm">ถ่ายร่วมกับ <b>{friends.join(", ")}</b></p>}
          <ReplyPanel slug={slug} senderName={gift.sender_name} onFloat={floaters.add} />
          {doc.media.voice && (
            <div className="sticker-sm bg-white p-3">
              <p className="mb-2 text-sm font-bold">ข้อความเสียง</p>
              <audio src={doc.media.voice} controls className="w-full" />
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            {saveError && <p className="alert-error col-span-full w-full text-sm" role="alert">{saveError}</p>}
            <button className="btn btn-ghost" disabled={!!busy} onClick={() => save("png")}>{busy === "png" ? "…" : "บันทึกแถบรูป"}</button>
            <button className="btn btn-ghost" disabled={!!busy} onClick={() => save("story")}>{busy === "story" ? "…" : "ลง IG Story"}</button>
            <button className="btn btn-ghost" disabled={!!busy} onClick={() => save("video")}>{busy === "video" ? "กำลังอัด…" : "วิดีโอสั้น"}</button>
            <button className="btn btn-ghost" disabled={!!busy} onClick={() => save("wall")}>{busy === "wall" ? "…" : "วอลเปเปอร์"}</button>
          </div>
          <Link href="/photobooth?from=gift" className="btn btn-primary w-full">ถ่ายแถบรูปตอบกลับ</Link>
          <p className="text-center text-xs text-ink-soft">
            เปิดดูได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}
          </p>
        </div>
      )}
    </main>
  );
}
