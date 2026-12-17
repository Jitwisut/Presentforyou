"use client";

import { PreviewMusic } from "../MediaFields";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
import GiftCheckout from "../GiftCheckout";
import { ASK_PLANS, DATE_OPTIONS, isPaidPlan, type AskPlan } from "@/lib/askPlans";
import type { BookHandle } from "./BookScene";
import type { AskDoc } from "@/lib/ask";
import { giftUrl, type GiftRow } from "@/lib/gifts";
import { composeStory, shareOrDownload } from "@/lib/media";
import { GiftSchedule, GiftShare, useGiftSend } from "../GiftSendControls";

const AskReveal = dynamic(() => import("./AskReveal"), { ssr: false });

interface Props {
  simple: boolean;
  preview: "book" | "extras" | null;
  setPreview: (value: Props["preview"]) => void;
  paymentsEnabled: boolean;
  setDates: (dates: AskDoc["dateOptions"]) => void;
  doc: AskDoc;
  gift: GiftRow<AskDoc> | null;
  setGift: (g: GiftRow<AskDoc>) => void;
  persist: () => Promise<GiftRow<AskDoc>>;
  reset: () => void;
  scene: React.RefObject<BookHandle | null>;
}

export default function AskSend({ simple, preview, setPreview, paymentsEnabled, setDates, doc, gift, setGift, persist, reset, scene }: Props) {
  const { when, setWhen, unlockField, busy, error, run, send } = useGiftSend(persist, setGift);
  const [selection, choose] = useState<AskPlan>("free");
  const paid = isPaidPlan(gift?.ask_plan) ? gift.ask_plan : null;
  const plan = paid ?? (gift?.status === "sent" ? "free" : selection);
  const product = ASK_PLANS[plan];
  const dates = DATE_OPTIONS.map((o, i) => doc.dateOptions?.[i] ?? { title: o.title, note: o.note });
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


      {!paid && !sent && <section className="space-y-2">
        <h3 className="font-bold">เลือกแพ็กเกจสำหรับเล่มนี้</h3>
        <p className="text-xs text-ink-soft">จ่ายครั้งเดียวต่อเล่ม · คนรับเปิดฟรี · เริ่มนับเมื่อถึงเวลาเปิด</p>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(ASK_PLANS) as AskPlan[]).map(id => {
            const item = ASK_PLANS[id];
            return <button key={id} aria-pressed={id === plan} disabled={!!busy} onClick={() => choose(id)}
              className={`rounded-2xl border-2 p-3 text-left transition ${id === plan ? "border-ink bg-mint shadow-[2px_3px_0_var(--color-ink)]" : "border-ink/25 bg-white hover:border-ink"}`}>
              <span className="block font-display font-bold">{item.name} {id === plan && "✓"}</span>
              <span className="block text-sm font-bold">{item.price ? item.price + " ฿" : "ฟรี"} · {item.duration}</span>
              <span className="mt-1 block text-xs leading-5 text-ink-soft">{item.details}</span>
            </button>;
          })}
        </div>
      </section>}
      {paid && <p className="sticker-sm bg-mint p-3 text-sm font-bold">✓ ชำระแล้ว · {product.name}{!sent && ` · ${product.duration} · พร้อมสร้างลิงก์`}</p>}
      {plan !== "free" && !gift?.opened_at && <details className="sticker-sm bg-white p-3">
        <summary className="cursor-pointer text-sm font-bold">🎟 แต่งตัวเลือกเดต 3 แบบ</summary>
        <p className="mt-2 text-xs text-ink-soft">ใช้วัน เวลา และสถานที่จากตั๋วในขั้นคำถาม เว้นว่างเพื่อใช้ข้อความเริ่มต้น</p>
        {dates.map((o,i) => <div key={i} className="mt-3 space-y-1">
          <label className="text-xs font-bold">{DATE_OPTIONS[i].icon} กิจกรรมที่ {i+1}
            <input className="field" value={o.title} placeholder={DATE_OPTIONS[i].title} maxLength={24} onChange={e => setDates(dates.map((d,j) => i === j ? {...d,title:e.target.value} : d))} />
          </label>
          <input className="field" aria-label={`ข้อความเซอร์ไพรส์ที่ ${i+1}`} value={o.note} placeholder={DATE_OPTIONS[i].note} maxLength={80} onChange={e => setDates(dates.map((d,j) => i === j ? {...d,note:e.target.value} : d))} />
        </div>)}
      </details>}
      {plan === "ultimate" && <p className="text-xs text-ink-soft">ตู้ใช้รูปจากฉากในเล่มสูงสุด 4 รูป ถ้าไม่มีรูป ผู้รับเลือกรูปในเครื่องเองได้</p>}
      {(plan === "forever" || plan === "ultimate") && !doc.media.voice && <p className="text-xs text-ink-soft">เพิ่มเสียงพูดให้สมุดความทรงจำได้ในขั้นเพลง</p>}
      <button className="btn btn-ghost w-full" onClick={() => setPreview("book")}>👀 ดูแบบที่ผู้รับจะเห็น</button>
      {plan !== "free" && <button className="btn btn-ghost w-full" onClick={() => setPreview("extras")}>✨ ลองของแถม {product.name}</button>}

      {missing && !sent && <p className="sticker-sm bg-pink p-3 text-sm">ยังไม่ได้ใส่คำถาม — กลับไปขั้น “คำถาม” ก่อนนะ</p>}

      {!sent && <GiftSchedule when={when} setWhen={setWhen} unlockField={unlockField} disabled={!!busy} />}

      {!sent && plan !== "free" && !paid && <GiftCheckout key={plan} plan={plan} enabled={paymentsEnabled} disabled={missing} busy={busy} run={run} persist={persist} setGift={setGift} />}
      {!sent && (paid || plan === "free") && (
        <button className="btn btn-primary w-full py-3 text-lg" disabled={!!busy || missing} onClick={send}>
          {busy === "send" ? "กำลังส่ง…" : when === "later" ? "สร้างลิงก์ตั้งเวลา" : paid ? "สร้างลิงก์ " + product.name : "สร้างลิงก์ของขวัญ (ฟรี 24 ชม.)"}
        </button>
      )}

      {sent && link && gift && (
        <div className="sticker pop-in space-y-3 bg-white p-4 text-center">
          <GiftShare link={link} text="มีหนังสือเล่มเล็ก ๆ มาให้ 📖" lineText="มีหนังสือเล่มเล็ก ๆ มาให้ 📖 เปิดอ่านทีละหน้านะ" />
          {gift.unlock_at && new Date(gift.unlock_at) > new Date() && <p className="text-sm">เปิดได้ตั้งแต่ <b>{new Date(gift.unlock_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</b></p>}
          {gift.expires_at && <p className="text-xs text-ink-soft">ลิงก์เปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p>}
          <p className="text-xs text-ink-soft">แก้ไขได้จนกว่าผู้รับจะเปิด · ดูคำตอบที่ <Link href="/my" className="underline">ของขวัญของฉัน</Link></p>
          {!gift.opened_at && <button className="btn btn-ghost w-full" disabled={!!busy} onClick={() => run("save", async () => void (await persist()))}>{busy === "save" ? "กำลังบันทึก…" : "บันทึกการแก้ไขล่าสุด"}</button>}
          <button className="text-sm underline" disabled={!!busy} onClick={reset}>ทำเล่มใหม่</button>
        </div>
      )}

      {!simple && <section>
        <h3 className="mb-2 text-sm font-bold">เซฟเก็บไว้ / ลง IG Story</h3>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn btn-ghost" disabled={!!busy} onClick={saveImage}>{busy === "image" ? "กำลังเซฟ…" : "เซฟเป็นรูป"}</button>
          <button className="btn btn-ghost" disabled={!!busy} onClick={saveVideo}>{busy === "video" ? "กำลังอัด…" : "วิดีโอเปิดหนังสือ"}</button>
        </div>
      </section>}

      {error && <p className="sticker-sm bg-pink p-3 text-sm">{error}</p>}


      {preview && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-paper">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b-2 border-ink bg-white px-4 py-2">
            <div>
              <p className="text-sm font-bold">ตัวอย่างที่ผู้รับจะเห็น</p>
              <p className="text-xs text-ink-soft">เห็นแค่คุณ ยังไม่ได้ส่ง · ไม่บันทึกคำตอบ ไม่เปิดกล้อง</p>
            </div>
            <button className="btn btn-primary shrink-0 whitespace-nowrap" onClick={() => setPreview(null)}>✕ แต่งต่อ</button>
          </div>
          <PreviewMusic id={doc.media.music} />
          <AskReveal plan={plan} previewEnd={preview === "extras"} doc={doc} senderName={doc.card.from || null} preview />
        </div>
      )}
    </>
  );
}
