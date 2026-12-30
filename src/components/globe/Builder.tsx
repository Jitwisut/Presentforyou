"use client";
import { useEffect, useRef, useState } from "react";
import PaidOnlyNotice from "@/components/PaidOnlyNotice";
import { Tray, Choices, Parts, Swatches, stripes, useDecor } from "../christmas/Decor";
import studio from "../christmas/studio.module.css";
import { GiftEditorPending, GiftSchedule, GiftShare, useGiftSend } from "../GiftSendControls";
import { useGiftDraft } from "@/lib/useGiftDraft";
import { giftUrl } from "@/lib/gifts";
import { uploadMedia } from "@/lib/supabase";
import { resizeImage } from "@/lib/media";
import { newGlobe, normalizeGlobe, options, skies, type GlobeDoc, type Option } from "@/lib/globe";
import { lights, lightNames } from "@/lib/ornaments";
import { preload } from "./LazyGlobe";
import Tabs from "../Tabs";
import { paidPackage, unlockedWord } from "@/lib/packages";
import { minimumPackage } from "@/lib/packages";
import { PaidExtras } from "../forever/ForeverPicker";
import PlanSection, { usePackage } from "../PlanSection";
import StickyPreview from "../StickyPreview";
import Globe from "./Globe";
import Reveal from "./Reveal";

const PANES = { scene: "จัดฉาก 3D", decor: "ของตกแต่ง", words: "รูป/ข้อความ" };
const PARTS = { friend: "เพื่อน", scene: "ฉาก", snow: "หิมะและไฟ", stand: "ฐาน" };
/** Where each choice lives, so no part is longer than a phone screen. */
const FIELDS: Record<keyof typeof PARTS, [Option, string][]> = {
  friend: [["friend", "เพื่อนในลูกแก้ว"], ["layout", "ตำแหน่งเพื่อน"], ["toy", "ของข้างตัว"]],
  scene: [["place", "ฉากกลาง"], ["pine", "ทรงต้นสน"]],
  snow: [["snow", "สิ่งที่โปรยลงมา"]],
  stand: [["stand", "ฐานลูกแก้ว"]],
};
export default function Builder({ editId }: { editId: string | null }) {
  const [doc, setDoc] = useState(newGlobe);
  const [pane, setPane] = useState<keyof typeof PANES>("scene");
  const decorating = pane === "decor", dressing = pane !== "words";
  const controls = useRef<HTMLFieldSetElement>(null);
  const [part, setPart] = useState<keyof typeof PARTS>("friend");
  useEffect(preload, []);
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
  if (!ready || loadError) return <GiftEditorPending error={loadError} tool="snowglobe" />;
  if (preview) return <Reveal doc={doc} close={() => setPreview(false)} />;
  const valid = !!doc.message.trim() && !loading;
  return (
    <>
      <section className="mx-auto max-w-5xl px-4 pb-16 pt-4">
        <p className="mb-5 mt-2 text-center text-sm">
          {paid ? `${unlockedWord(paidPackage(gift))} · ${paidPackage(gift)!.name} · ผู้รับเปิดได้ ${paidPackage(gift)!.duration}` : `แต่งและดูตัวอย่างฟรี · ผู้รับเปิดฟรี`}
        </p>
        <PaidOnlyNotice unlocked={paid} what="ลูกแก้วหิมะ" />
        <div className={`${studio.studio} grid items-start gap-5 md:grid-cols-2`}>
          <StickyPreview dressing={dressing} controls={controls}>
            <div className={`${studio.square} mx-auto w-full md:max-w-full ${dressing ? "max-w-[min(100%,35svh)]" : "max-w-[min(100%,44svh)]"}`}>
              <Globe doc={doc} pinned={dressing} editor={decorating && !busy && !loading ? editor : undefined} />
            </div>
          </StickyPreview>
          <section className="sticker min-w-0 space-y-4 bg-white p-4 sm:p-6">
            <fieldset ref={controls} className="min-w-0 space-y-4" disabled={!!busy || loading}>
              <legend className="mb-2 font-display text-xl font-bold">แต่งโลกใบเล็ก</legend>
              <Tabs label="ส่วนที่แต่ง" items={PANES} value={pane} onChange={setPane} />
              {decorating ? (
                <>
                  <Tray editor={editor} />
                  <button className="btn btn-ghost w-full" onClick={() => setPane("scene")}>
                    แต่งเสร็จแล้ว
                  </button>
                </>
              ) : pane === "scene" ? (
                <>
                  <Parts label="ส่วนของลูกแก้ว" items={PARTS} value={part} change={setPart} />
                  {part === "scene" && (
                    <Choices label="ท้องฟ้า" names={skies.map((s) => s.name)} swatches={skies.map((s) => `linear-gradient(135deg, ${s.glow} 50%, ${s.sky} 50%)`)} value={doc.theme} change={(theme) => setDoc({ ...doc, theme })} />
                  )}
                  {FIELDS[part].map(([key, label]) => (
                    <Choices key={key} label={label} names={options[key]} value={doc[key]} change={(value) => setDoc({ ...doc, [key]: value })} />
                  ))}
                  {part === "scene" && doc.photo && <p className="text-xs text-ink-soft">ตอนนี้รูปคู่อยู่แทนฉากกลาง เอารูปออกแล้วฉากกลางจะกลับมา</p>}
                  {part === "friend" && (
                    <div>
                      <button type="button" className="min-h-11 text-sm font-bold" onClick={() => setDoc({ ...doc, accent: 0 })}>
                        สีผ้าพันคอและของข้างตัว · คืนสีตามธีม
                      </button>
                      <Swatches value={doc.accent - 1} change={(i) => setDoc({ ...doc, accent: i + 1 })} />
                    </div>
                  )}
                  {part === "snow" && <Choices label="ไฟประดับ" names={lightNames} swatches={lights.map(stripes)} value={doc.lights} change={(value) => setDoc({ ...doc, lights: value })} />}
                </>
              ) : (
                <>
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
                    {warning && <p role="alert" className="alert-error">{warning}</p>}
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
                </>
              )}
              {!doc.message.trim() && pane !== "words" && (
                <button type="button" className="min-h-11 underline" onClick={() => setPane("words")}>
                  เติมข้อความเมื่อหิมะโปรย
                </button>
              )}
              <button className="btn btn-ghost w-full" disabled={!valid} onClick={() => setPreview(true)}>
                ดูแบบที่ผู้รับจะเห็น
              </button>
              {paid && !sent && (
                <GiftSchedule schedule={scheduleChoice} disabled={!!busy} />
              )}
            </fieldset>
            {paid && !sent && <PaidExtras gift={gift} busy={!!busy} />}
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
            {error && <p role="alert" className="alert-error">{error}</p>}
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
                      setPane("scene");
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
