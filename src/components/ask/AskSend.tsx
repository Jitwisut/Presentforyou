"use client";
import Modal from "@/components/Modal";

import { PreviewMusic } from "../MediaFields";
import Link from "@/components/FeedbackLink";
import dynamic from "next/dynamic";
import PlanSection, { usePackage } from "../PlanSection";
import { DATE_OPTIONS, isPaidPlan, type AskPlan } from "@/lib/askPlans";
import type { BookHandle } from "./BookScene";
import type { AskDoc } from "@/lib/ask";
import { giftUrl, type GiftRow } from "@/lib/gifts";
import { composeStory, shareOrDownload } from "@/lib/media";
import { storySky } from "@/lib/skies";
import { GiftSchedule, GiftShare, useGiftSend } from "../GiftSendControls";

const AskReveal = dynamic(() => import("./AskReveal"), { ssr: false });

interface Props {
  simple: boolean;
  preview: "book" | "extras" | null;
  setPreview: (value: Props["preview"]) => void;
  setDates: (dates: AskDoc["dateOptions"]) => void;
  doc: AskDoc;
  gift: GiftRow<AskDoc> | null;
  setGift: (g: GiftRow<AskDoc>) => void;
  persist: () => Promise<GiftRow<AskDoc>>;
  reset: () => void;
  scene: React.RefObject<BookHandle | null>;
}

export default function AskSend({ simple, preview, setPreview, setDates, doc, gift, setGift, persist, reset, scene }: Props) {
  const { schedule: scheduleChoice, when, busy, error, run, send } = useGiftSend(persist, setGift);
  const pkg = usePackage(gift);
  // Forever unlocks every book extra (the legacy "ultimate" feature set); Starter and Lover share the free book.
  const plan: AskPlan = isPaidPlan(gift?.ask_plan) ? gift.ask_plan : !pkg.paid && pkg.picked === "forever" ? "ultimate" : "free";
  const premium = plan !== "free";
  const dates = DATE_OPTIONS.map((o, i) => doc.dateOptions?.[i] ?? { title: o.title, note: o.note });
  const sent = gift?.status === "sent";
  const link = sent && gift ? giftUrl(gift.slug) : null;
  const missing = !doc.question.text.trim();

  const saveImage = () => run("image", async () => {
    const png = await scene.current?.snapshot();
    if (!png) throw new Error("หนังสือยังไม่พร้อม");
    await shareOrDownload(await composeStory(png, doc.background, doc.cover.title || "presentmellow", storySky(doc)), "presentmellow-book.png");
  });
  const saveVideo = () => run("video", async () => {
    const v = await scene.current?.recordOpen();
    if (!v) throw new Error("เบราว์เซอร์นี้อัดวิดีโอไม่ได้ ลองดาวน์โหลดรูปแทน");
    await shareOrDownload(v.blob, `presentmellow-book.${v.ext}`);
  });

  return (
    <>
      <div>
        <h2 className="font-display text-2xl font-bold">{sent ? "ส่งแล้ว!" : "พร้อมส่ง"}</h2>
        {!sent && <p className="text-sm text-ink-soft">ผู้รับจะเปิดหนังสือทีละหน้า ป๊อปอัพเด้งขึ้นมา แล้วเจอคำถามของคุณในหน้าสุดท้าย</p>}
      </div>


      <PlanSection gift={gift} plan={pkg} persist={persist} setGift={setGift} run={run} busy={busy} disabled={missing} />
      {premium && !gift?.opened_at && <details className="sticker-sm bg-white p-3">
        <summary className="cursor-pointer text-sm font-bold">แต่งตัวเลือกเดต 3 แบบ</summary>
        <p className="mt-2 text-xs text-ink-soft">ใช้วัน เวลา และสถานที่จากตั๋วในขั้นคำถาม เว้นว่างเพื่อใช้ข้อความเริ่มต้น</p>
        {dates.map((o,i) => <div key={i} className="mt-3 space-y-1">
          <label className="text-xs font-bold">กิจกรรมที่ {i+1}
            <input className="field" value={o.title} placeholder={DATE_OPTIONS[i].title} maxLength={24} onChange={e => setDates(dates.map((d,j) => i === j ? {...d,title:e.target.value} : d))} />
          </label>
          <input className="field" aria-label={`ข้อความเซอร์ไพรส์ที่ ${i+1}`} value={o.note} placeholder={DATE_OPTIONS[i].note} maxLength={80} onChange={e => setDates(dates.map((d,j) => i === j ? {...d,note:e.target.value} : d))} />
        </div>)}
      </details>}
      {plan === "ultimate" && <p className="text-xs text-ink-soft">ตู้ใช้รูปจากฉากในเล่มสูงสุด 4 รูป ถ้าไม่มีรูป ผู้รับเลือกรูปในเครื่องเองได้</p>}
      {(plan === "forever" || plan === "ultimate") && !doc.media.voice && <p className="text-xs text-ink-soft">เพิ่มเสียงพูดให้สมุดความทรงจำได้ในขั้นเพลง</p>}
      <button className="btn btn-ghost w-full" onClick={() => setPreview("book")}>ดูแบบที่ผู้รับจะเห็น</button>
      {premium && <button className="btn btn-ghost w-full" onClick={() => setPreview("extras")}>ลองของแถม Forever</button>}

      {missing && !sent && <p className="sticker-sm bg-pink p-3 text-sm">ยังไม่ได้ใส่คำถาม — กลับไปขั้น “คำถาม” ก่อนนะ</p>}

      {!sent && <GiftSchedule schedule={scheduleChoice} disabled={!!busy} />}

      {!sent && !pkg.needsPayment && (
        <button className="btn btn-primary w-full py-3 text-lg" disabled={!!busy || missing} onClick={send}>
          {busy === "send" ? "กำลังส่ง…" : when === "later" ? "สร้างลิงก์ตั้งเวลา" : `สร้างลิงก์ของขวัญ (${pkg.paid ? pkg.paid.name + " " : "ฟรี "}${pkg.duration})`}
        </button>
      )}

      {sent && link && gift && (
        <div className="sticker pop-in space-y-3 bg-white p-4 text-center">
          <GiftShare link={link} text="มีหนังสือเล่มเล็ก ๆ มาให้" lineText="มีหนังสือเล่มเล็ก ๆ มาให้ เปิดอ่านทีละหน้านะ" />
          {gift.unlock_at && new Date(gift.unlock_at) > new Date() && <p className="text-sm">เปิดได้ตั้งแต่ <b>{new Date(gift.unlock_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</b></p>}
          {gift.expires_at && <p className="text-xs text-ink-soft">ลิงก์เปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p>}
          <p className="text-xs text-ink-soft">แก้ไขได้จนกว่าผู้รับจะเปิด · ดูคำตอบที่ <Link href="/my" className="underline">ของขวัญของฉัน</Link></p>
          {!gift.opened_at && <button className="btn btn-ghost w-full" disabled={!!busy} onClick={() => run("save", async () => void (await persist()))}>{busy === "save" ? "กำลังบันทึก…" : "บันทึกการแก้ไขล่าสุด"}</button>}
          <button className="min-h-11 text-sm underline" disabled={!!busy} onClick={reset}>ทำเล่มใหม่</button>
        </div>
      )}

      {!simple && <section>
        <h3 className="mb-2 text-sm font-bold">บันทึกเก็บไว้ / ลง IG Story</h3>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn btn-ghost" disabled={!!busy} onClick={saveImage}>{busy === "image" ? "กำลังบันทึก…" : "ดาวน์โหลดรูป"}</button>
          <button className="btn btn-ghost" disabled={!!busy} onClick={saveVideo}>{busy === "video" ? "กำลังอัด…" : "วิดีโอเปิดหนังสือ"}</button>
        </div>
      </section>}

      {error && <p role="alert" className="alert-error text-sm">{error}</p>}


      {preview && (
        <Modal title="ตัวอย่างหนังสือ" close={() => setPreview(null)}><div className="fixed inset-0 z-50 overflow-y-auto bg-paper">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b-2 border-ink bg-white px-4 py-2">
            <div>
              <p className="text-sm font-bold">ตัวอย่างที่ผู้รับจะเห็น</p>
              <p className="text-xs text-ink-soft">เห็นแค่คุณ ยังไม่ได้ส่ง · ไม่บันทึกคำตอบ ไม่เปิดกล้อง</p>
            </div>
            <button className="btn btn-primary shrink-0 whitespace-nowrap" onClick={() => setPreview(null)}>✕ แต่งต่อ</button>
          </div>
          <PreviewMusic id={doc.media.music} />
          <AskReveal plan={plan} previewEnd={preview === "extras"} doc={doc} senderName={doc.card.from || null} preview />
        </div></Modal>
      )}
    </>
  );
}
