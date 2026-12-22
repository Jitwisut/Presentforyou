"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Header from "../Header";
import Link from "../FeedbackLink";
import { GiftEditorPending, GiftShare, useGiftSend } from "../GiftSendControls";
import PlanSection, { usePackage } from "../PlanSection";
import FireworkPicker from "./Pickers";
import Show, { type View } from "./Show";
import { useGiftDraft } from "@/lib/useGiftDraft";
import { giftUrl, joinUrl } from "@/lib/gifts";
import { paidPackage } from "@/lib/packages";
import { createSound, type FireworkSound } from "@/lib/fireworkSound";
import {
  HEADLINE_MAX, TITLE_MAX, WISH_MAX, countdownScenes, newCountdown, nextNewYear, normalizeCountdown, occasions, thaiTime,
  type CountdownDoc, type Lantern, type Wish,
} from "@/lib/countdown";

/** The value a datetime-local field needs for this instant, in the creator's own time zone. */
const localInput = (ms: number) => new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export default function Builder({ editId }: { editId: string | null }) {
  const [doc, setDoc] = useState(newCountdown);
  const [step, setStep] = useState(0);
  const [preview, setPreview] = useState(false);
  const { ready, gift, setGift, loadError, save, startNew } = useGiftDraft<CountdownDoc>({
    type: "countdown", key: "pfy:countdown", path: "/countdown", editId, doc, step, setStep, sentStep: 1,
    restore: setDoc, normalize: normalizeCountdown,
  });
  const plan = usePackage(gift, "starter");
  const paid = paidPackage(gift);
  const sent = gift?.status === "sent";
  const locked = !!gift?.opened_at;
  const persist = () => save(doc, { sender_name: doc.from.trim(), recipient_name: "", group_mode: true });
  const { busy, error, schedule, send, run } = useGiftSend(persist, setGift);
  const { when, value, setTime, unlockField } = schedule;
  const set = (patch: Partial<CountdownDoc>) => setDoc((d) => ({ ...d, ...patch }));

  // a countdown always has a time: start with the next New Year in Thailand
  const untimed = ready && schedule.ready && !sent && when === "now";
  useEffect(() => {
    if (untimed) setTime(localInput(Date.parse(nextNewYear().at)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [untimed]);
  const [minTime] = useState(() => localInput(Date.now() + 120_000));

  if (!ready || loadError) return <GiftEditorPending error={loadError} />;
  if (preview) return <Preview doc={doc} close={() => setPreview(false)} />;

  const missing = !doc.title.trim() ? "ตั้งชื่อห้อง" : !doc.headline.trim() ? "ใส่คำที่ขึ้นตอนถึงเวลา" : !doc.from.trim() ? "ใส่ชื่อของคุณ" : !doc.wish.trim() ? "เขียนคำอวยพรของคุณ" : !value && !sent ? "เลือกวันและเวลา" : "";
  const saved = sent && JSON.stringify(normalizeCountdown(gift.payload)) === JSON.stringify(normalizeCountdown(doc));

  return (
    <>
      <Header compact container="max-w-5xl px-4" />
      <section className="mx-auto max-w-5xl px-4 pb-16 pt-4">
        <h2 className="text-center font-display text-3xl font-bold">นับถอยหลังด้วยกัน</h2>
        <p className="mb-5 mt-2 text-center text-sm">ชวนเพื่อนเข้าห้องเดียวกัน คำอวยพรของแต่ละคนจะกลายเป็นพลุพร้อมกันตอนถึงเวลา · เริ่มฟรี</p>
        <div className="grid items-start gap-5 md:grid-cols-2">
          <fieldset className="sticker min-w-0 space-y-4 bg-white p-4 sm:p-6" disabled={!!busy || locked}>
            <legend className="sr-only">พลุและคำอวยพรของคุณ</legend>
            <h3 className="font-display text-xl font-bold">พลุของคุณ</h3>
            <FireworkPicker shape={doc.shape} color={doc.color} scene={doc.scene} onShape={(shape) => set({ shape })} onColor={(color) => set({ color })} />
            <label className="block font-bold">ชื่อของคุณ
              <input className="field mt-1 font-normal" maxLength={40} value={doc.from} onChange={(e) => set({ from: e.target.value })} />
            </label>
            <label className="block font-bold">คำอวยพรของคุณ
              <textarea className="field mt-1 block font-normal" rows={3} maxLength={WISH_MAX} value={doc.wish} onChange={(e) => set({ wish: e.target.value })} />
              <span className="text-xs font-normal text-ink-soft">{doc.wish.length}/{WISH_MAX} · ทุกคนในห้องจะเห็นตอนถึงเวลา</span>
            </label>
          </fieldset>

          <section className="sticker min-w-0 space-y-4 bg-white p-4 sm:p-6">
            <fieldset className="min-w-0 space-y-4" disabled={!!busy || locked}>
              <legend className="mb-2 font-display text-xl font-bold">ห้องของเรา</legend>
              {!sent && (
                <div role="group" aria-label="โอกาส" className="flex flex-wrap gap-2">
                  {occasions().map((o) => (
                    <button key={o.name} type="button" className="chip" aria-pressed={doc.title === o.title && doc.headline === o.headline}
                      onClick={() => {
                        set({ title: o.title, headline: o.headline });
                        // a birthday must not silently keep the New Year time: a sent room's time is final
                        if (o.at) setTime(localInput(Date.parse(o.at)));
                        else if (value === localInput(Date.parse(nextNewYear().at))) setTime("");
                      }}>{o.name}</button>
                  ))}
                </div>
              )}
              <label className="block font-bold">ชื่อห้อง
                <input className="field mt-1 font-normal" maxLength={TITLE_MAX} value={doc.title} onChange={(e) => set({ title: e.target.value })} />
              </label>
              <label className="block font-bold">คำที่ขึ้นตอนถึงเวลา
                <input className="field mt-1 font-normal" maxLength={HEADLINE_MAX} value={doc.headline} onChange={(e) => set({ headline: e.target.value })} />
              </label>
              <div>
                <p className="mb-2 font-bold">ฉาก</p>
                <div role="group" aria-label="ฉาก" className="flex flex-wrap gap-2">
                  {countdownScenes.map((name, i) => (
                    <button key={name} type="button" className="chip" aria-pressed={doc.scene === i} onClick={() => set({ scene: i })}>{name}</button>
                  ))}
                </div>
              </div>
              {sent ? (
                <p className="font-bold">เริ่ม {thaiTime(gift.unlock_at!)}</p>
              ) : (
                <label className="block font-bold">ถึงเวลาเมื่อไหร่
                  <input ref={unlockField} type="datetime-local" className="field mt-1 font-normal" min={minTime} value={value} onChange={(e) => setTime(e.target.value)} />
                  {value && <span role="status" className="mt-1 block text-sm font-normal">{thaiTime(new Date(value).getTime())}</span>}
                </label>
              )}
              <button type="button" className="btn btn-ghost w-full" onClick={() => setPreview(true)}>ดูตัวอย่างพลุ</button>
            </fieldset>

            <PlanSection gift={gift} plan={plan} persist={persist} setGift={setGift} run={run} busy={busy} disabled={!!missing} />
            {!plan.needsPayment && !locked && !(sent && saved) && (
              <button className="btn btn-primary w-full" disabled={!!busy || !!missing} onClick={send}>
                {busy ? "กำลังบันทึก…" : sent ? "บันทึกการแก้ไข" : `เปิดห้อง (${plan.paid ? plan.paid.name + " " : "ฟรี "}ดูย้อนหลังได้ ${plan.duration})`}
              </button>
            )}
            {missing && !sent && <p className="text-sm text-ink-soft">เหลืออีกนิด: {missing}</p>}
            {error && <p role="alert">{error}</p>}
            {sent && !saved && <p>บันทึกการแก้ไขก่อนแชร์</p>}
            {sent && saved && (
              <div className="space-y-3">
                <h3 className="font-display text-xl font-bold">ห้องพร้อมแล้ว ชวนเพื่อนได้เลย</h3>
                <p className="text-sm">ส่งลิงก์นี้ลิงก์เดียว เพื่อนเขียนคำอวยพรแล้วเข้าห้องรอต่อได้ทันที รับได้ 40 คน</p>
                <GiftShare link={joinUrl(gift.group_token)} label="ลิงก์ชวนเพื่อน" text={doc.title} lineText={`มา${doc.title}ด้วยกันนะ`} />
                <Link href={giftUrl(gift.slug)} className="btn btn-primary w-full">เข้าห้องรอ</Link>
                {gift.expires_at && <p className="text-sm">ดูย้อนหลังได้ถึง {thaiTime(gift.expires_at)}{!paid && " · อยากเก็บไว้นานกว่านี้ เลือก Lover หรือ Forever ตอนเปิดห้อง"}</p>}
                <button className="min-h-11 underline" onClick={() => startNew(() => { setDoc(newCountdown()); setStep(0); })}>เปิดห้องใหม่</button>
              </div>
            )}
          </section>
        </div>
      </section>
    </>
  );
}

const SAMPLE: Wish[] = [
  { name: "มายด์", text: "ปีหน้าไปเที่ยวด้วยกันให้ได้นะ", shape: 2, color: 1 },
  { name: "ต้น", text: "ขอให้เป็นปีที่ใจดีกับทุกคน", shape: 4, color: 2 },
];

/** The last eight seconds and the show, with two sample friends. */
function Preview({ doc, close }: { doc: CountdownDoc; close: () => void }) {
  const [t0, setT0] = useState(() => Date.now() + 8000);
  const [view, setView] = useState<View["k"]>("ten");
  // opened by a tap, so the browser allows sound
  const [sound, setSound] = useState<FireworkSound | null>(null);
  useEffect(() => () => sound?.close(), [sound]);
  const now = useCallback(() => Date.now(), []);
  const wishes = useMemo<Wish[]>(() => [{ name: doc.from || "คุณ", text: doc.wish || "คำอวยพรของคุณจะขึ้นตรงนี้", shape: doc.shape, color: doc.color }, ...SAMPLE], [doc]);
  const lanterns = useMemo<Lantern[]>(() => wishes.map(({ name, color }) => ({ name, color })), [wishes]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [close]);
  return (
    <div role="dialog" aria-modal="true" aria-label="ตัวอย่างพลุ" className="fixed inset-0 z-50">
      <Show title={doc.title} headline={doc.headline} scene={doc.scene} lanterns={lanterns} wishes={wishes} t0={t0} now={now} sound={sound} onView={setView}>
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-lg gap-2 px-4 text-ink pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button autoFocus className="btn btn-primary flex-1" onClick={close}>กลับไปแต่งต่อ</button>
          {view === "end"
            ? <button className="btn btn-ghost flex-1" onClick={() => setT0(Date.now() + 5000)}>ดูอีกครั้ง</button>
            : <button className="btn btn-ghost flex-1" aria-pressed={!!sound} onClick={() => setSound(sound ? null : createSound())}>{sound ? "ปิดเสียง" : "เปิดเสียง"}</button>}
        </div>
      </Show>
    </div>
  );
}
