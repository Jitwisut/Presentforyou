"use client";
import { useEffect, useRef, useState } from "react";
import { Catalog, Tray, Choices, Parts, Swatches, stripes, useDecor } from "../christmas/Decor";
import studio from "../christmas/studio.module.css";
import Header from "../Header";
import PlanSection, { usePackage } from "../PlanSection";
import { GiftEditorPending, GiftSchedule, GiftShare, useGiftSend } from "../GiftSendControls";
import { useGiftDraft } from "@/lib/useGiftDraft";
import { giftUrl } from "@/lib/gifts";
import { newTree, normalizeTree, options, ornaments, themes, toppers, type Option, type TreeDoc } from "@/lib/christmas";
import ChristmasReveal from "./ChristmasReveal";
import Tree from "./Tree";
import { preload } from "./LazyTree";
import Tabs from "../Tabs";
import { lights, lightNames } from "@/lib/ornaments";

const PANES = { wishes: "คำอวยพร", tree: "ต้นไม้", decor: "ของตกแต่ง" };
const PARTS = { tree: "ต้นและไฟ", hang: "ของประดับ", ground: "ใต้ต้น", scene: "ฉาก" };
/** Where each choice lives, so no part is longer than a phone screen. */
const FIELDS: Record<keyof typeof PARTS, [Option, string][]> = {
  tree: [["style", "ทรงต้น"], ["frost", "หิมะบนกิ่ง"]],
  hang: [["garland", "สายประดับ"], ["balls", "ลูกประดับรอบต้น"]],
  ground: [["pot", "กระถาง"], ["floor", "ใต้ต้นไม้"]],
  scene: [["view", "ฉากหลัง"], ["weather", "บรรยากาศ"]],
};
export default function ChristmasBuilder({ editId }: { editId: string | null }) {
  const [doc, setDoc] = useState(newTree);
  const [step, setStep] = useState(0);
  const wishField = useRef<HTMLTextAreaElement>(null);
  const [active, select] = useState(0);
  const [pane, setPane] = useState<keyof typeof PANES>("wishes");
  const [part, setPart] = useState<keyof typeof PARTS>("tree");
  const decorating = pane === "decor";
  useEffect(preload, []);
  const editor = useDecor(doc.decor, (decor) => setDoc((d) => ({ ...d, decor })), false);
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
  const { busy, error, schedule: scheduleChoice, setWhen, send, run } = useGiftSend(persist, setGift);
  const pkg = usePackage(gift);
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
      <Header compact container="max-w-5xl px-4" />
      <section className="mx-auto max-w-5xl px-4 pb-16 pt-5">
        <h2 className="font-display text-center text-2xl sm:text-3xl font-bold">ต้นคริสต์มาสซ่อนคำอวยพร</h2>
        <p className="mb-5 mt-2 text-center text-sm text-ink-soft">
          ซ่อนคำอวยพรไว้ 6 ชิ้น เมื่ออ่านครบ ไฟจะสว่างพร้อมข้อความพิเศษ
        </p>
        <div className={`${studio.studio} grid items-start gap-5 md:grid-cols-2`}>
          <div className={step === 0 && pane !== "wishes" ? "sticky top-1 z-10 md:top-5" : "md:sticky md:top-5"}>
            <Tree
              className={`${studio.pine} mx-auto w-full max-w-[min(100%,40svh)] md:max-w-full`}
              doc={doc}
              pinned={step === 0 && pane !== "wishes"}
              editor={decorating && !busy ? editor : undefined}
              active={step === 0 && pane === "wishes" ? active : -1}
              onPick={
                busy || decorating
                  ? undefined
                  : (i) => {
                      select(i);
                      setPane("wishes");
                      setStep(0);
                    }
              }
            />
          </div>
          <fieldset disabled={!!busy} className="sticker min-w-0 space-y-4 bg-white p-4 sm:p-6">
            {step === 0 ? (
              <>
                <Tabs label="ส่วนที่แต่ง" items={PANES} value={pane} onChange={setPane} />
                {decorating ? (
                  <>
                    <Tray editor={editor} />
                    <button className="btn btn-ghost w-full" onClick={() => setPane("wishes")}>
                      แต่งเสร็จแล้ว
                    </button>
                  </>
                ) : pane === "tree" ? (
                  <>
                    <Parts label="ส่วนของต้นไม้" items={PARTS} value={part} change={setPart} />
                    {part === "scene" && (
                      <Choices label="สีของต้นและท้องฟ้า" names={themes.map((t) => t.name)} swatches={themes.map((t) => `linear-gradient(135deg, ${t.tree} 50%, ${t.sky} 50%)`)} value={doc.theme} change={(theme) => setDoc({ ...doc, theme })} />
                    )}
                    {part === "hang" && (
                      <Choices label="ยอดต้นไม้" names={toppers.map((t) => t.name)} value={doc.topper} change={(topper) => setDoc({ ...doc, topper })} />
                    )}
                    {FIELDS[part].map(([key, label]) => (
                      <Choices key={key} label={label} names={options[key]} value={doc[key]} change={(value) => setDoc({ ...doc, [key]: value })} />
                    ))}
                    {part === "tree" && (
                      <Choices label="ไฟประดับ" names={lightNames} swatches={lights.map(stripes)} value={doc.lights} change={(value) => setDoc({ ...doc, lights: value })} />
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <h2 aria-live="polite" className="font-display text-xl font-bold">ชิ้นที่ {active + 1} จาก 6</h2>
                      <button
                        className="chip text-sm"
                        onClick={() => { select((active + 1) % doc.wishes.length); wishField.current?.focus(); }}
                      >
                        ชิ้นถัดไป →
                      </button>
                    </div>
                    <label className="block text-sm font-bold">
                      คำอวยพรในชิ้นนี้
                      <textarea ref={wishField}
                        className="field mt-1 block w-full font-normal"
                        rows={2}
                        maxLength={160}
                        value={wish.text}
                        onChange={(e) => change({ text: e.target.value })}
                      />
                    </label>
                    <p className="font-bold text-sm">รูปทรงคำอวยพร · {ornaments[wish.kind]}</p>
                    <Catalog key={active} value={wish.kind} choose={(kind) => change({ kind })} />
                    <Swatches value={wish.color} change={(color) => change({ color })} />
                  </>
                )}
                {missing >= 0 && (
                  <button
                    className="underline"
                    onClick={() => {
                      setPane("wishes");
                      select(missing);
                      requestAnimationFrame(() => wishField.current?.focus());
                    }}
                  >
                    เติมคำอวยพรชิ้นที่ {missing + 1}
                  </button>
                )}
                <button
                  className="btn btn-primary w-full"
                  disabled={missing >= 0}
                  onClick={() => {
                    setPane("wishes");
                    setStep(1);
                  }}
                >
                  {"เขียนข้อความพิเศษและส่ง\u00a0→"}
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
                  <GiftSchedule schedule={scheduleChoice} disabled={!!busy} />
                )}
                <PlanSection gift={gift} plan={pkg} persist={persist} setGift={setGift} run={run} busy={busy} disabled={!valid} />
                {!pkg.needsPayment && (
                  <button
                    className="btn btn-primary w-full"
                    disabled={!valid || !!gift?.opened_at}
                    onClick={send}
                  >
                    {busy ? "กำลังบันทึก…" : sent ? "บันทึกการแก้ไข" : `สร้างลิงก์ (${pkg.paid ? pkg.paid.name + " " : "ฟรี "}${pkg.duration})`}
                  </button>
                )}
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
                          editor.reset();
                          setPane("wishes");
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
      </section>
    </>
  );
}
