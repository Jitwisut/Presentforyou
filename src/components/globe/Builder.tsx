"use client";
import { useState } from "react";
import PaidOnlyNotice from "@/components/PaidOnlyNotice";
import { Tray, Choices, Swatches, useDecor } from "../christmas/Decor";
import studio from "../christmas/studio.module.css";
import Header from "../Header";
import { GiftEditorPending, GiftSchedule, GiftShare, useGiftSend } from "../GiftSendControls";
import { useGiftDraft } from "@/lib/useGiftDraft";
import { giftUrl } from "@/lib/gifts";
import { uploadMedia } from "@/lib/supabase";
import { resizeImage } from "@/lib/media";
import { newGlobe, normalizeGlobe, skies, type GlobeDoc } from "@/lib/globe";
import { paidPackage, unlockedWord } from "@/lib/packages";
import { PACKAGES, minimumPackage } from "@/lib/packages";
import PlanSection, { usePackage } from "../PlanSection";
import Globe from "./Globe";
import Reveal from "./Reveal";

export default function Builder({ editId }: { editId: string | null }) {
  const [doc, setDoc] = useState(newGlobe);
  const [decorating, toggle] = useState(false);
  const editor = useDecor(doc.decor, (decor) => setDoc((d) => ({ ...d, decor })), true);
  const [preview, setPreview] = useState(false);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [warning, setWarning] = useState("");
  const { ready, gift, setGift, loadError, save, startNew } = useGiftDraft<GlobeDoc>({
    type: "snowglobe",
    key: "pfy:globe",
    path: "/snowglobe",
    editId,
    doc,
    step,
    setStep,
    sentStep: 1,
    restore: setDoc,
    normalize: normalizeGlobe,
  });
  const paid = !!paidPackage(gift),
    sent = gift?.status === "sent";
  async function persist() {
    let payload = doc;
    if (doc.photo.startsWith("data:image/jpeg;base64,")) {
      const blob = await (await fetch(doc.photo)).blob();
      payload = { ...doc, photo: await uploadMedia(blob, "jpg") };
      setDoc(payload);
    }
    return save(payload, { sender_name: doc.from.trim(), recipient_name: doc.to.trim(), group_mode: false });
  }
  const { busy, error, schedule: scheduleChoice, setWhen, send, run } = useGiftSend(persist, setGift);
  const pkg = usePackage(gift, minimumPackage("snowglobe")); // the snow globe is sent with Lover or Forever
  async function photo(file: File) {
    setLoading(true);
    setWarning("");
    try {
      if (file.size > 15_000_000) return setWarning("รูปใหญ่เกิน 15 MB กรุณาเลือกรูปที่เล็กลง");
      let blob = await resizeImage(file, 960, "#fff1e4");
      if (blob.size > 1_120_000) blob = await resizeImage(file, 640, "#fff1e4");
      const reader = new FileReader();
      const data = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      if (data.length > 1500000) return setWarning("ย่อรูปแล้วยังใหญ่เกินไป ลองครอปรูปก่อนเลือกใหม่");
      setDoc((d) => ({ ...d, photo: data }));
    } catch {
      setWarning("อ่านรูปไม่ได้ ลองเลือกรูป JPG หรือ PNG ขนาดไม่เกิน 15 MB");
    } finally {
      setLoading(false);
    }
  }
  if (!ready || loadError) return <GiftEditorPending error={loadError} />;
  if (preview) return <Reveal doc={doc} close={() => setPreview(false)} />;
  const valid = !!doc.message.trim() && !loading;
  return (
    <>
      <Header compact container="max-w-5xl px-4" />
      <section className="mx-auto max-w-5xl px-4 pb-16 pt-4">
        <h2 className="text-center font-display text-3xl font-bold">ลูกแก้วหิมะ 3D</h2>
        <p className="mb-5 mt-2 text-center text-sm">
          {paid ? `${unlockedWord(paidPackage(gift))} · ${paidPackage(gift)!.name} · ผู้รับเปิดได้ ${paidPackage(gift)!.duration}` : `แต่งฟรี · ส่งได้ตั้งแต่แพ็ก Lover ${PACKAGES.lover.price} บาท · ผู้รับเปิดฟรี`}
        </p>
        <PaidOnlyNotice unlocked={paid} what="ลูกแก้วหิมะ" />
        <div className={`${studio.studio} grid items-start gap-5 md:grid-cols-2`}>
          <div
            className={`${studio.globe} ${decorating ? studio.editing : ""} mx-auto w-full md:sticky md:top-4 md:max-w-full ${decorating ? "sticky top-1 z-10 max-w-[min(100%,35svh)]" : "max-w-[min(100%,44svh)]"}`}
          >
            <Globe doc={doc} editor={decorating && !busy && !loading ? editor : undefined} />
          </div>
          <section className="sticker min-w-0 space-y-4 bg-white p-4 sm:p-6">
            <fieldset className="min-w-0 space-y-4" disabled={!!busy || loading}>
              <legend className="mb-2 font-display text-xl font-bold">แต่งโลกใบเล็ก</legend>
              <div className="grid grid-cols-2 gap-1 rounded-2xl bg-paper p-1">
                {["จัดฉาก 3D", "ของตกแต่ง"].map((title, i) => (
                  <button
                    type="button"
                    className="chip min-h-11 text-sm"
                    key={title}
                    aria-pressed={decorating === !!i}
                    onClick={() => toggle(!!i)}
                  >
                    {title}
                  </button>
                ))}
              </div>
              {decorating ? (
                <>
                  <Tray editor={editor} />
                  <button className="btn btn-ghost w-full" onClick={() => toggle(false)}>
                    แต่งเสร็จแล้ว
                  </button>
                </>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {skies.map((s, i) => (
                      <button
                        className="chip inline-flex min-h-11 items-center gap-1 text-sm"
                        key={s.name}
                        aria-pressed={doc.theme === i}
                        onClick={() => setDoc({ ...doc, theme: i })}
                      >
                        <span
                          className="size-4 rounded-full border border-white"
                          style={{ background: s.glow }}
                        />
                        {s.name}
                      </button>
                    ))}
                  </div>
                  <Choices
                    label="เพื่อนในลูกแก้ว"
                    names={["มนุษย์หิมะ", "หมีน้ำผึ้ง", "กระต่ายหิมะ"]}
                    value={doc.friend}
                    change={(friend) => setDoc({ ...doc, friend })}
                  />
                  <div>
                    <button className="min-h-11 text-sm font-bold" onClick={() => setDoc({ ...doc, accent: 0 })}>
                      สีผ้าพันคอและกล่อง · คืนสีตามธีม
                    </button>
                    <Swatches value={doc.accent - 1} change={(i) => setDoc({ ...doc, accent: i + 1 })} />
                  </div>
                  <Choices
                    label="ตำแหน่งเพื่อน"
                    names={["ซ้าย", "ขวา", "ตรงกลาง"]}
                    value={doc.layout}
                    change={(layout) => setDoc({ ...doc, layout })}
                  />{" "}
                  <Choices
                    label="ไฟประดับ"
                    names={["ทองอุ่น", "ชมพู", "น้ำแข็ง", "หลากสี"]}
                    value={doc.lights}
                    change={(lights) => setDoc({ ...doc, lights })}
                  />
                  <Choices
                    label="หิมะ"
                    names={["พอดี", "บางเบา", "ฟูฟ่อง"]}
                    value={doc.snow}
                    change={(snow) => setDoc({ ...doc, snow })}
                  />
                  <Choices
                    label="ฐานลูกแก้ว"
                    names={["ไม้", "ทับทิม", "มรกต", "อเมทิสต์"]}
                    value={doc.stand}
                    change={(stand) => setDoc({ ...doc, stand })}
                  />
                </>
              )}
              <div className="rounded-2xl bg-paper p-3">
                <p className="text-sm font-bold">ใส่รูปคู่ในลูกแก้ว (ไม่บังคับ) · JPG หรือ PNG ไม่เกิน 15 MB</p>
                <label className="has-focus-visible:outline-2 has-focus-visible:outline-offset-2 btn btn-ghost mt-2 w-full cursor-pointer border-dashed">
                  {loading ? "กำลังเตรียมรูป…" : doc.photo ? "เปลี่ยนรูป" : "เลือกรูป"}
                  <input
                    className="sr-only"
                    disabled={loading}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) void photo(f);
                    }}
                  />
                </label>
                {doc.photo && (
                  <button className="min-h-11 mt-2 text-sm underline" onClick={() => setDoc({ ...doc, photo: "" })}>
                    เอารูปออก
                  </button>
                )}
                <p className="mt-2 text-xs text-ink-soft">
                  กรอบรูปจะแสดงส่วนกลางภาพแบบจัตุรัส เมื่อเริ่มชำระเงินหรือบันทึก
                  รูปจะอัปโหลดไปยังพื้นที่สาธารณะ ผู้ที่มี URL รูปเปิดดูได้
                </p>
                {warning && <p role="alert">{warning}</p>}
              </div>
              <div className="flex gap-3">
                {(["to", "from"] as const).map((k) => (
                  <label key={k} className="min-w-0 flex-1 font-bold">
                    {k === "to" ? "ถึง" : "จาก"}
                    <input
                      className="field mt-1"
                      maxLength={60}
                      value={doc[k]}
                      onChange={(e) => setDoc({ ...doc, [k]: e.target.value })}
                      placeholder="ไม่บังคับ"
                    />
                  </label>
                ))}
              </div>
              <label className="block font-bold">
                ข้อความเมื่อหิมะโปรย
                <textarea
                  className="field mt-1 block font-normal"
                  rows={3}
                  maxLength={400}
                  value={doc.message}
                  onChange={(e) => setDoc({ ...doc, message: e.target.value })}
                />
              </label>
              <button className="btn btn-ghost w-full" disabled={!valid} onClick={() => setPreview(true)}>
                ดูแบบที่ผู้รับจะเห็น
              </button>
              {paid && !sent && (
                <GiftSchedule schedule={scheduleChoice} disabled={!!busy} />
              )}
            </fieldset>
            {!paid ? (
              <PlanSection gift={gift} plan={pkg} disabled={!valid} persist={persist} setGift={setGift} run={run} busy={busy} />
            ) : (
              <button
                className="btn btn-primary w-full"
                disabled={!!busy || !valid || !!gift?.opened_at}
                onClick={send}
              >
                {busy ? "กำลังบันทึก…" : sent ? "บันทึกการแก้ไข" : "สร้างลิงก์ของขวัญ"}
              </button>
            )}
            {error && <p role="alert">{error}</p>}
            {sent && gift && (
              <>
                {JSON.stringify(normalizeGlobe(gift.payload)) === JSON.stringify(doc) ? (
                  <GiftShare
                    link={giftUrl(gift.slug)}
                    text="ลูกแก้วหิมะของคุณ"
                    lineText="ลองเขย่าลูกแก้วหิมะดูนะ มีข้อความซ่อนอยู่"
                  />
                ) : (
                  <p>บันทึกการแก้ไขก่อนแชร์</p>
                )}
                {gift.expires_at && (
                  <p className="text-sm">เปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH")}</p>
                )}
                <button
                  disabled={!!busy || loading}
                  className="underline"
                  onClick={() =>
                    startNew(() => {
                      editor.reset();
                      toggle(false);
                      setDoc(newGlobe());
                      setWhen("now");
                      setStep(0);
                    })
                  }
                >
                  ทำลูกแก้วใหม่
                </button>
              </>
            )}
          </section>
        </div>
      </section>
    </>
  );
}
