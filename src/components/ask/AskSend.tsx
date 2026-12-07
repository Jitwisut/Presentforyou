"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { BookHandle } from "./BookScene";
import type { AskDoc } from "@/lib/ask";
import { giftUrl, sendGift, type GiftRow } from "@/lib/gifts";
import { composeStory, shareOrDownload } from "@/lib/media";

const AskReveal = dynamic(() => import("./AskReveal"), { ssr: false });

interface Props {
  doc: AskDoc;
  gift: GiftRow<AskDoc> | null;
  setGift: (g: GiftRow<AskDoc>) => void;
  persist: () => Promise<GiftRow<AskDoc>>;
  reset: () => void;
  scene: React.RefObject<BookHandle | null>;
}

export default function AskSend({ doc, gift, setGift, persist, reset, scene }: Props) {
  const [when, setWhen] = useState<"now" | "later">("now");
  const [at, setAt] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [minLocal] = useState(() => {
    const d = new Date(Date.now() + 5 * 60_000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  });
  const sent = gift?.status === "sent";
  const link = sent && gift ? giftUrl(gift.slug) : null;
  const missing = !doc.question.text.trim();

  useEffect(() => {
    if (link) QRCode.toDataURL(link, { margin: 1, width: 360, color: { dark: "#3B2F4A", light: "#FFFFFF" } }).then(setQr);
  }, [link]);

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    setError(null);
    try {
      await fn();
    } catch (e) {
      console.error(e);
      setError("มีบางอย่างผิดพลาด ลองใหม่อีกครั้งนะ" + (e instanceof Error && e.message ? ` (${e.message})` : ""));
    } finally {
      setBusy(null);
    }
  };
  const copy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  const send = () => run("send", async () => {
    const row = await persist();
    setGift(await sendGift<AskDoc>(row.id, when === "later" && at ? new Date(at) : null));
  });

  const saveImage = () => run("image", async () => {
    const png = await scene.current?.snapshot();
    if (!png) throw new Error("หนังสือยังไม่พร้อม");
    await shareOrDownload(await composeStory(png, doc.background, doc.cover.title || "presentforyou"), "presentforyou-book.png");
  });
  const saveVideo = () => run("video", async () => {
    const v = await scene.current?.recordOpen();
    if (!v) throw new Error("เบราว์เซอร์นี้อัดวิดีโอไม่ได้ ลองเซฟเป็นรูปแทน");
    await shareOrDownload(v.blob, `presentforyou-book.${v.ext}`);
  });

  const lineShare = link ? `https://line.me/R/msg/text/?${encodeURIComponent(`มีหนังสือเล่มเล็ก ๆ มาให้ 📖 เปิดอ่านทีละหน้านะ ${link}`)}` : "#";

  return (
    <>
      <div>
        <h2 className="font-display text-2xl font-bold">{sent ? "ส่งแล้ว!" : "พร้อมส่ง"}</h2>
        {!sent && <p className="text-sm text-ink-soft">ผู้รับจะเปิดหนังสือทีละหน้า ป๊อปอัพเด้งขึ้นมา แล้วเจอคำถามของคุณในหน้าสุดท้าย</p>}
      </div>

      <button className="btn btn-ghost w-full" onClick={() => setPreview(true)}>👀 ดูแบบที่ผู้รับจะเห็น</button>

      {missing && !sent && <p className="sticker-sm bg-pink p-3 text-sm">ยังไม่ได้ใส่คำถาม — กลับไปขั้น “คำถาม” ก่อนนะ</p>}

      {!sent && (
        <section>
          <h3 className="mb-2 text-sm font-bold">ส่งเมื่อไหร่</h3>
          <div className="flex gap-2">
            <button className="chip" aria-pressed={when === "now"} onClick={() => setWhen("now")}>ส่งเลย</button>
            <button className="chip" aria-pressed={when === "later"} onClick={() => setWhen("later")}>ตั้งเวลาเปิด</button>
          </div>
          {when === "later" && (
            <>
              <input type="datetime-local" className="field mt-2" min={minLocal} value={at} onChange={(e) => setAt(e.target.value)} />
              <p className="mt-1 text-xs text-ink-soft">ผู้รับเปิดก่อนเวลาจะเห็นนับถอยหลัง</p>
            </>
          )}
        </section>
      )}

      {!sent && (
        <button className="btn btn-primary w-full py-3 text-lg" disabled={!!busy || missing || (when === "later" && !at)} onClick={send}>
          {busy === "send" ? "กำลังส่ง…" : when === "later" ? "สร้างลิงก์ตั้งเวลา" : "สร้างลิงก์ของขวัญ (ฟรี 24 ชม.)"}
        </button>
      )}

      {sent && link && gift && (
        <div className="sticker pop-in space-y-3 bg-white p-4 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr && <img src={qr} alt="QR ของขวัญ" className="mx-auto w-44 rounded-xl border-2 border-ink" />}
          <div className="flex gap-2">
            <input readOnly className="field text-sm" value={link} />
            <button className="btn btn-primary shrink-0" onClick={() => copy(link, "link")}>{copied === "link" ? "คัดลอกแล้ว" : "คัดลอก"}</button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <a className="btn bg-[#06C755] text-white" href={lineShare} target="_blank" rel="noreferrer">ส่งทาง LINE</a>
            <button className="btn btn-ghost" onClick={() => navigator.share?.({ url: link, text: "มีหนังสือเล่มเล็ก ๆ มาให้ 📖" }).catch(() => {})}>แชร์…</button>
          </div>
          {gift.unlock_at && new Date(gift.unlock_at) > new Date() && <p className="text-sm">เปิดได้ตั้งแต่ <b>{new Date(gift.unlock_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</b></p>}
          {gift.expires_at && <p className="text-xs text-ink-soft">ลิงก์ฟรีเปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p>}
          <p className="text-xs text-ink-soft">แก้ไขได้จนกว่าผู้รับจะเปิด · ดูคำตอบที่ <Link href="/my" className="underline">ของขวัญของฉัน</Link></p>
          {!gift.opened_at && <button className="btn btn-ghost w-full" disabled={!!busy} onClick={() => run("save", async () => void (await persist()))}>{busy === "save" ? "กำลังบันทึก…" : "บันทึกการแก้ไขล่าสุด"}</button>}
          <button className="text-sm underline" onClick={reset}>ทำเล่มใหม่</button>
        </div>
      )}

      <section>
        <h3 className="mb-2 text-sm font-bold">เซฟเก็บไว้ / ลง IG Story</h3>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn btn-ghost" disabled={!!busy} onClick={saveImage}>{busy === "image" ? "กำลังเซฟ…" : "เซฟเป็นรูป"}</button>
          <button className="btn btn-ghost" disabled={!!busy} onClick={saveVideo}>{busy === "video" ? "กำลังอัด…" : "วิดีโอเปิดหนังสือ"}</button>
        </div>
      </section>

      {error && <p className="sticker-sm bg-pink p-3 text-sm">{error}</p>}
      <div className="sticker-sm bg-butter p-3 text-sm"><b>ลิงก์ยาวขึ้น 30 วัน / 1 ปี</b> — เร็ว ๆ นี้</div>

      {preview && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-paper">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b-2 border-ink bg-white px-4 py-2">
            <div>
              <p className="text-sm font-bold">ตัวอย่างที่ผู้รับจะเห็น</p>
              <p className="text-xs text-ink-soft">เห็นแค่คุณ ยังไม่ได้ส่ง · ไม่บันทึกคำตอบ ไม่เปิดกล้อง</p>
            </div>
            <button className="btn btn-primary shrink-0 whitespace-nowrap" onClick={() => setPreview(false)}>✕ แต่งต่อ</button>
          </div>
          <AskReveal doc={doc} senderName={doc.card.from || null} preview />
        </div>
      )}
    </>
  );
}
