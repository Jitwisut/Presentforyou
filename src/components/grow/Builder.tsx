"use client";
import { useEffect, useRef, useState } from "react";
import PaidOnlyNotice from "@/components/PaidOnlyNotice";
import { GiftEditorPending, GiftSchedule, GiftShare, useGiftSend } from "../GiftSendControls";
import { minimumPackage } from "@/lib/packages";
import { PaidExtras } from "../forever/ForeverPicker";
import PlanSection, { usePackage } from "../PlanSection";
import StickyPreview from "../StickyPreview";
import studio from "../christmas/studio.module.css";
import Plant from "./Plant";
import PlantLook from "./PlantLook";
import { preload } from "./LazyPlant";
import Tabs from "../Tabs";
import Reveal from "./Reveal";
import { useGiftDraft } from "@/lib/useGiftDraft";
import { giftUrl } from "@/lib/gifts";
import { uploadMedia } from "@/lib/supabase";
import { resizeImage } from "@/lib/media";
import { settleMedia, trackMedia } from "@/lib/mediaBusy";
import { paidPackage, unlockedWord } from "@/lib/packages";
import { GROW_NEED, MESSAGE_MAX, NAME_MAX, decorOf, decorSets, grownOfStage, newGrow, normalizeGrow, stageNames, type GrowDoc } from "@/lib/grow";

export default function Builder({ editId }: { editId: string | null }) {
  const [doc, setDoc] = useState(newGrow);
  const docRef = useRef(doc);
  useEffect(() => {
    docRef.current = doc;
  });
  const [preview, setPreview] = useState(false);
  const [pane, setPane] = useState<"look" | "words">("look");
  useEffect(preload, []);
  const dressing = pane === "look";
  const controls = useRef<HTMLFieldSetElement>(null);
  const [step, setStep] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [warning, setWarning] = useState("");
  const [shownStage, setShownStage] = useState(4);
  const burst = useRef(0);
  const { ready, gift, setGift, loadError, save, startNew } = useGiftDraft<GrowDoc>({
    type: "grow",
    key: "pfy:grow",
    path: "/grow",
    editId,
    doc,
    step,
    setStep,
    sentStep: 1,
    restore: setDoc,
    normalize: normalizeGrow,
  });
  const paid = paidPackage(gift),
    sent = gift?.status === "sent";
  const plan = usePackage(gift, minimumPackage("grow")); // a plant needs days, so Lover (15 days) or Forever (1 year)

  async function persist() {
    await settleMedia(); // a photo still uploading must make it into the gift
    const d = docRef.current;
    return save(d, { sender_name: d.from.trim(), recipient_name: d.to.trim(), group_mode: false });
  }
  const { busy, error, schedule: scheduleChoice, setWhen, send, run } = useGiftSend(persist, setGift);

  async function photo(file: File) {
    setUploading(true);
    setWarning("");
    try {
      if (file.size > 15_000_000) throw Error();
      await trackMedia(async () => {
        const blob = await resizeImage(file, 1280, "#fff1e4");
        const url = await uploadMedia(blob, "jpg");
        setDoc((d) => ({ ...d, photo: url }));
      });
    } catch {
      setWarning("อัปโหลดรูปไม่ได้ ลองเลือกรูป JPG หรือ PNG ขนาดไม่เกิน 15 MB");
    } finally {
      setUploading(false);
    }
  }

  if (!ready || loadError) return <GiftEditorPending error={loadError} tool="grow" />;
  if (preview) return <Reveal doc={doc} close={() => setPreview(false)} />;
  const valid = !!doc.message.trim() && !uploading;

  return (
    <>
      <section className="mx-auto max-w-5xl px-4 pb-16 pt-4">
        <p className="mb-5 mt-2 text-center text-sm">
          {paid ? `${unlockedWord(paid)} · ${paid.name} · ผู้รับเปิดได้ ${paid.duration}` : `แต่งและดูตัวอย่างฟรี · ผู้รับเปิดฟรี`}
        </p>
        <PaidOnlyNotice unlocked={!!paid} what="ต้นไม้" />
        <div className={`${studio.studio} grid items-start gap-5 md:grid-cols-2`}>
          <StickyPreview dressing={dressing} controls={controls}>
            <div className={`${studio.square} relative mx-auto w-full md:max-w-full ${dressing ? "max-w-[min(100%,max(260px,36svh))]" : "max-w-[min(100%,max(260px,44svh))]"}`}>
              <Plant look={doc} pinned={dressing} stage={shownStage} burst={burst} decor={decorOf(grownOfStage(shownStage))} />
              <label className={dressing ? "absolute inset-x-0 bottom-1.5 mx-auto flex min-h-11 w-60 max-w-[92%] items-center gap-2 rounded-full bg-white/85 px-3 text-xs font-bold text-ink md:bottom-3" : "mx-auto mt-2 block w-full text-center text-sm font-bold"}>
                <span className={dressing ? "w-20 shrink-0 truncate" : ""}>{!dressing && "ลองดูการเติบโต · "}{stageNames[shownStage]}</span>
                <input type="range" aria-label="ลองดูการเติบโต" aria-valuetext={`ตัวอย่างระยะที่ ${shownStage + 1} จาก 5 ${stageNames[shownStage]}`} min={0} max={4} step={1} value={shownStage} onChange={(e) => setShownStage(Number(e.target.value))} className="block h-11 w-full min-w-0" />
              </label>
            </div>
          </StickyPreview>
          <section className="sticker min-w-0 space-y-4 bg-white p-4 sm:p-6">
            <fieldset ref={controls} className="min-w-0 space-y-4" disabled={!!busy}>
              <legend className="mb-2 font-display text-xl font-bold">แต่งต้นไม้</legend>
              <Tabs label="ส่วนที่แต่ง" items={{ look: "หน้าตาต้นไม้", words: `ข้อความ${doc.message.trim() ? " ✓" : ""}` }} value={pane} onChange={setPane} />
              {pane === "look" ? (
                <>
                  <PlantLook doc={doc} set={(p) => setDoc((d) => ({ ...d, ...p }))} />
                  {!doc.message.trim() && <button type="button" className="btn btn-ghost w-full" onClick={() => setPane("words")}>เขียนข้อความที่จะซ่อนไว้</button>}
                </>
              ) : (<>
              <label className="block font-bold">
                ชื่อต้นไม้ (ไม่บังคับ)
                <input className="field mt-1 font-normal" maxLength={NAME_MAX} value={doc.name} onChange={(e) => setDoc({ ...doc, name: e.target.value })} placeholder="เช่น ต้นรักของเรา" />
              </label>
              <div className="flex gap-3">
                {(["to", "from"] as const).map((k) => (
                  <label key={k} className="min-w-0 flex-1 font-bold">
                    {k === "to" ? "ถึง" : "จาก"}
                    <input className="field mt-1" maxLength={60} value={doc[k]} onChange={(e) => setDoc({ ...doc, [k]: e.target.value })} placeholder="ไม่บังคับ" />
                  </label>
                ))}
              </div>
              <label className="block font-bold">
                ข้อความที่ซ่อนไว้จนต้นไม้ออกดอก
                <textarea className="field mt-1 block font-normal" rows={4} maxLength={MESSAGE_MAX} value={doc.message} onChange={(e) => setDoc({ ...doc, message: e.target.value })} />
              </label>
              <div className="rounded-2xl bg-paper p-3">
                <p className="text-sm font-bold">รูปที่ซ่อนไว้ด้วย (ไม่บังคับ)</p>
                <label className="has-focus-visible:outline-2 has-focus-visible:outline-offset-2 btn btn-ghost mt-2 w-full cursor-pointer border-dashed">
                  {uploading ? "กำลังอัปโหลด…" : doc.photo ? "เปลี่ยนรูป" : "เลือกรูป"}
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) void photo(f);
                    }}
                  />
                </label>
                {doc.photo && (
                  <div className="mt-2 flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={doc.photo} alt="รูปที่ซ่อนไว้" className="size-16 rounded-xl border-2 border-ink object-cover" />
                    <button type="button" className="min-h-11 text-sm underline" onClick={() => setDoc({ ...doc, photo: "" })}>เอารูปออก</button>
                  </div>
                )}
                <p className="mt-2 text-xs text-ink-soft">รูปอัปโหลดไปยังพื้นที่สาธารณะ ผู้ที่มี URL เปิดดูได้ แต่ลิงก์รูปจะไม่ถูกส่งให้ผู้รับจนกว่าต้นไม้จะออกดอก</p>
                {warning && <p role="alert" className="alert-error text-sm">{warning}</p>}
              </div>
              </>)}
              <div className="rounded-2xl bg-butter p-3 text-sm">
                ต้นไม้โตเมื่อ <b>คุณและผู้รับรดน้ำในวันเดียวกัน</b> หลังรดน้ำแต่ละครั้งฝากข้อความสั้น ๆ ในใบไม้ได้ ครบ {GROW_NEED} วันจึงออกดอก ทุกวันที่โตจะปลดล็อกของตกแต่งใหม่ ({decorSets[doc.set].items.join(" · ")}) และตอนออกดอกกลีบดอกไม้จะโปรยลงมา ลิงก์ต้องอยู่นานพอ แพ็ก Lover อยู่ 15 วัน Darling 30 วัน Forever อยู่ 1 ปี
              </div>
              <button className="btn btn-ghost w-full" disabled={!valid} onClick={() => {
                setPreview(true);
                window.scrollTo(0, 0);
              }}>
                ดูแบบที่ผู้รับจะเห็น
              </button>
              {paid && !sent && <GiftSchedule schedule={scheduleChoice} disabled={!!busy} />}
            </fieldset>
            {paid && !sent && <PaidExtras gift={gift} busy={!!busy} />}
            {!paid ? (
              <PlanSection gift={gift} plan={plan} disabled={!valid} persist={persist} setGift={setGift} run={run} busy={busy} />
            ) : (
              <button className="btn btn-primary w-full" disabled={!!busy || !valid || !!gift?.opened_at} onClick={send}>
                {busy ? "กำลังบันทึก…" : sent ? "บันทึกการแก้ไข" : "สร้างลิงก์ของขวัญ"}
              </button>
            )}
            {error && <p role="alert" className="alert-error">{error}</p>}
            {sent && gift && (
              <>
                {JSON.stringify(normalizeGrow(gift.payload)) === JSON.stringify(doc) ? (
                  <GiftShare link={giftUrl(gift.slug)} text="ต้นไม้ที่เราจะช่วยกันดูแล" lineText="มาช่วยกันรดน้ำต้นไม้ต้นนี้ทุกวันนะ ครบ 7 วันจะออกดอกพร้อมข้อความ" />
                ) : (
                  <p>บันทึกการแก้ไขก่อนแชร์</p>
                )}
                <p className="text-sm">คุณรดน้ำได้ที่ลิงก์เดียวกัน (เปิดในเบราว์เซอร์เดิมที่สร้างของขวัญ) ทุกวัน</p>
                {gift.expires_at && <p className="text-sm">เปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH")}</p>}
                <button
                  disabled={!!busy || uploading}
                  className="underline"
                  onClick={() =>
                    startNew(() => {
                      setDoc(newGrow());
                      setWhen("now");
                      setStep(0);
                    })
                  }
                >
                  ทำต้นไม้ต้นใหม่
                </button>
              </>
            )}
          </section>
        </div>
      </section>
    </>
  );
}
