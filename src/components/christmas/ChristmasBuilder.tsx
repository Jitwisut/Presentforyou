"use client";
import { useState } from "react";
import Header from "../Header";
import { GiftEditorPending, GiftSchedule, GiftShare, useGiftSend } from "../GiftSendControls";
import { useGiftDraft } from "@/lib/useGiftDraft";
import { giftUrl } from "@/lib/gifts";
import { newTree, normalizeTree, ornaments, colors, themes, type TreeDoc } from "@/lib/christmas";
import ChristmasReveal from "./ChristmasReveal";
import Tree from "./Tree";

export default function ChristmasBuilder({ editId }: { editId: string | null }) {
  const [doc, setDoc] = useState(newTree);
  const [step, setStep] = useState(0);
  const [active, select] = useState(0);
  const [preview, setPreview] = useState(false);
  const { ready, loadError, gift, setGift, save, startNew } = useGiftDraft<TreeDoc>({
    key: "pfy:christmas",
    type: "christmas",
    path: "/christmas",
    editId,
    doc,
    step,
    sentStep: 1,
    normalize: normalizeTree,
    restore: setDoc,
    setStep,
  });
  const persist = () =>
    save(doc, { sender_name: doc.from.trim(), recipient_name: doc.to.trim(), group_mode: false });
  const { busy, error, when, setWhen, unlockField, send } = useGiftSend(persist, setGift);
  const unsaved =
    gift?.status === "sent" && JSON.stringify(normalizeTree(gift.payload)) !== JSON.stringify(doc);
  const sent = gift?.status === "sent";
  const wish = doc.wishes[active];
  const missing = doc.wishes.findIndex((w) => !w.text.trim());
  const valid = missing < 0 && !!doc.finale.trim();
  const change = (patch: Partial<typeof wish>) =>
    setDoc((d) => ({ ...d, wishes: d.wishes.map((w, i) => (i === active ? { ...w, ...patch } : w)) }));
  if (!ready || loadError) return <GiftEditorPending error={loadError} />;
  if (preview) return <ChristmasReveal doc={doc} close={() => setPreview(false)} />;
  return (
    <>
      <Header compact />
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-5">
        <h1 className="font-display text-center text-2xl sm:text-3xl font-bold">ต้นคริสต์มาสซ่อนคำอวยพร</h1>
        <p className="mb-5 mt-2 text-center text-sm text-ink-soft">
          ซ่อนคำอวยพรไว้ 6 ชิ้น เมื่ออ่านครบ ไฟจะสว่างพร้อมข้อความพิเศษ
        </p>
        <div className="grid items-start gap-5 md:grid-cols-2">
          <div className="md:sticky md:top-5">
            <Tree
              className="mx-auto w-full max-w-[min(100%,40svh)] md:max-w-full"
              doc={doc}
              active={step === 0 ? active : -1}
              onPick={
                busy
                  ? undefined
                  : (i) => {
                      select(i);
                      setStep(0);
                    }
              }
            />
          </div>
          <fieldset disabled={!!busy} className="sticker min-w-0 space-y-4 bg-white p-4 sm:p-6">
            {step === 0 ? (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold">ชิ้นที่ {active + 1} จาก 6</h2>
                  <button className="chip text-sm" onClick={() => select((active + 1) % doc.wishes.length)}>
                    ชิ้นถัดไป →
                  </button>
                </div>
                <label className="block text-sm font-bold">
                  คำอวยพรในชิ้นนี้
                  <textarea
                    className="field mt-1 block w-full font-normal"
                    rows={2}
                    maxLength={160}
                    value={wish.text}
                    onChange={(e) => change({ text: e.target.value })}
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ornaments.map((name, kind) => (
                    <button
                      key={name}
                      className="chip text-sm"
                      aria-pressed={wish.kind === kind}
                      onClick={() => change({ kind })}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3">
                  {colors.map((hex, color) => (
                    <button
                      key={hex}
                      className="size-10 rounded-full border-2 border-ink"
                      style={{ background: hex }}
                      aria-label={["แดง", "ทอง", "ฟ้า", "ชมพู", "ม่วง"][color]}
                      aria-pressed={wish.color === color}
                      onClick={() => change({ color })}
                    >
                      {wish.color === color ? "✓" : ""}
                    </button>
                  ))}
                </div>
                <h3 className="border-t border-dashed pt-3 font-bold">เลือกบรรยากาศ</h3>
                <div className="flex flex-wrap gap-2">
                  {themes.map(({ name }, theme) => (
                    <button
                      key={name}
                      className="chip text-sm"
                      aria-pressed={doc.theme === theme}
                      onClick={() => setDoc({ ...doc, theme })}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                {missing >= 0 && (
                  <button className="underline" onClick={() => select(missing)}>
                    เติมคำอวยพรชิ้นที่ {missing + 1}
                  </button>
                )}
                <button className="btn btn-primary w-full" disabled={missing >= 0} onClick={() => setStep(1)}>
                  เขียนข้อความพิเศษและส่ง →
                </button>
              </>
            ) : (
              <>
                <button className="chip" onClick={() => setStep(0)}>
                  ← แต่งต้นไม้
                </button>
                <div className="flex gap-3">
                  {(["to", "from"] as const).map((k) => (
                    <label key={k} className="min-w-0 flex-1 font-bold">
                      {k === "to" ? "ถึง" : "จาก"}
                      <input
                        className="field mt-1 w-full"
                        placeholder="ไม่บังคับ"
                        maxLength={60}
                        value={doc[k]}
                        onChange={(e) => setDoc({ ...doc, [k]: e.target.value })}
                      />
                    </label>
                  ))}
                </div>
                <label className="block font-bold">
                  ข้อความเมื่อไฟสว่าง
                  <textarea
                    className="field mt-1 block w-full font-normal"
                    rows={3}
                    maxLength={300}
                    value={doc.finale}
                    onChange={(e) => setDoc({ ...doc, finale: e.target.value })}
                  />
                </label>
                <button className="btn btn-ghost w-full" disabled={!valid} onClick={() => setPreview(true)}>
                  ดูแบบที่ผู้รับจะเห็น
                </button>
                {!sent && (
                  <GiftSchedule when={when} setWhen={setWhen} unlockField={unlockField} disabled={!!busy} />
                )}
                <button
                  className="btn btn-primary w-full"
                  disabled={!valid || !!gift?.opened_at}
                  onClick={send}
                >
                  {busy ? "กำลังบันทึก…" : sent ? "บันทึกการแก้ไข" : "สร้างลิงก์ฟรี · 24 ชม."}
                </button>
                {error && <p role="alert">{error}</p>}
                {sent && gift && (
                  <>
                    {unsaved ? (
                      <p role="status">บันทึกการแก้ไขก่อนแชร์ลิงก์ฉบับล่าสุด</p>
                    ) : (
                      <GiftShare
                        link={giftUrl(gift.slug)}
                        text="ต้นคริสต์มาสของคุณ"
                        lineText="มีคำอวยพรซ่อนอยู่บนต้นคริสต์มาส ลองเปิดดูนะ"
                      />
                    )}
                    {gift.expires_at && (
                      <p className="text-sm">
                        เปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH")}
                      </p>
                    )}
                    <button
                      className="underline"
                      onClick={() =>
                        startNew(() => {
                          setDoc(newTree());
                          select(0);
                          setStep(0);
                          setWhen("now");
                        })
                      }
                    >
                      ทำต้นใหม่
                    </button>
                  </>
                )}
              </>
            )}
          </fieldset>
        </div>
      </main>
    </>
  );
}
