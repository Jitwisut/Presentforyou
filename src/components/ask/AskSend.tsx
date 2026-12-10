"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { BookHandle } from "./BookScene";
import type { AskDoc } from "@/lib/ask";
import { giftUrl, type GiftRow } from "@/lib/gifts";
import { composeStory, shareOrDownload } from "@/lib/media";
import { GiftSchedule, GiftShare, useGiftSend } from "../GiftSendControls";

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
  const { when, setWhen, unlockField, busy, error, run, send } = useGiftSend(persist, setGift);
  const [preview, setPreview] = useState(false);
  const sent = gift?.status === "sent";
  const link = sent && gift ? giftUrl(gift.slug) : null;
  const missing = !doc.question.text.trim();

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

  return (
    <>
      <div>
        <h2 className="font-display text-2xl font-bold">{sent ? "ส่งแล้ว!" : "พร้อมส่ง"}</h2>
        {!sent && <p className="text-sm text-ink-soft">ผู้รับจะเปิดหนังสือทีละหน้า ป๊อปอัพเด้งขึ้นมา แล้วเจอคำถามของคุณในหน้าสุดท้าย</p>}
      </div>

      <button className="btn btn-ghost w-full" onClick={() => setPreview(true)}>👀 ดูแบบที่ผู้รับจะเห็น</button>

      {missing && !sent && <p className="sticker-sm bg-pink p-3 text-sm">ยังไม่ได้ใส่คำถาม — กลับไปขั้น “คำถาม” ก่อนนะ</p>}

      {!sent && <GiftSchedule when={when} setWhen={setWhen} unlockField={unlockField} disabled={!!busy} />}

      {!sent && (
        <button className="btn btn-primary w-full py-3 text-lg" disabled={!!busy || missing} onClick={send}>
          {busy === "send" ? "กำลังส่ง…" : when === "later" ? "สร้างลิงก์ตั้งเวลา" : "สร้างลิงก์ของขวัญ (ฟรี 24 ชม.)"}
        </button>
      )}

      {sent && link && gift && (
        <div className="sticker pop-in space-y-3 bg-white p-4 text-center">
          <GiftShare link={link} text="มีหนังสือเล่มเล็ก ๆ มาให้ 📖" lineText="มีหนังสือเล่มเล็ก ๆ มาให้ 📖 เปิดอ่านทีละหน้านะ" />
          {gift.unlock_at && new Date(gift.unlock_at) > new Date() && <p className="text-sm">เปิดได้ตั้งแต่ <b>{new Date(gift.unlock_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</b></p>}
          {gift.expires_at && <p className="text-xs text-ink-soft">ลิงก์ฟรีเปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p>}
          <p className="text-xs text-ink-soft">แก้ไขได้จนกว่าผู้รับจะเปิด · ดูคำตอบที่ <Link href="/my" className="underline">ของขวัญของฉัน</Link></p>
          {!gift.opened_at && <button className="btn btn-ghost w-full" disabled={!!busy} onClick={() => run("save", async () => void (await persist()))}>{busy === "save" ? "กำลังบันทึก…" : "บันทึกการแก้ไขล่าสุด"}</button>}
          <button className="text-sm underline" disabled={!!busy} onClick={reset}>ทำเล่มใหม่</button>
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
