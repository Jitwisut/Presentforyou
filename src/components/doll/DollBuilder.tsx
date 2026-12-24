"use client";
import { confirmAction } from "@/components/ConfirmModal";
import { colorName } from "@/lib/colorName";
import { useStepHistory } from "@/lib/useStepHistory";

import { useCallback, useEffect, useRef, useState } from "react";
import { MusicPicker, VoiceRecorder } from "../MediaFields";
import type { DollSceneHandle } from "./DollScene";
import { Scene as DollScene } from "./LazyScene";
import SceneField from "../SceneField";
import Tabs from "../Tabs";
import AnimalPicker from "./AnimalPicker";
import { isDollPlan } from "@/lib/dollPlans";
import type { GiftRow } from "@/lib/gifts";
import DollSend from "./DollSend";
import {
  ANIMAL_BY_ID, BACKS, BASES, HEAD_GROUPS, HOLD_GROUPS, MARKS, PATTERNED, PATTERNS, POSES, SHOES, TOP_GROUPS, CHEEK_COLORS, DOLL_BGS, EYES, EYE_COLORS, GLASSES, HEADS, HOLDS, MOUTHS, NECKS, STUFFINGS, TEMPLATES, TOPS, YARN,
  newDoll, normalizeDoll, randomDoll, withAnimal,
  type BaseKind, type DollDoc, type ItemDef, type ItemGroups, type MarkKind, type PatternKind, type ShoeKind,
} from "@/lib/doll";
import { uploadMedia } from "@/lib/supabase";
import { settleMedia, trackMedia } from "@/lib/mediaBusy";
import { useGiftDraft } from "@/lib/useGiftDraft";
import { GiftEditorPending } from "../GiftSendControls";
import { resizeImage } from "@/lib/media";


const DRAFT_KEY = "pfy:doll-draft";
const STEPS = ["ถักตุ๊กตา", "การ์ดและเสียง", "ส่ง"] as const;
type Tab = "body" | "face" | "clothes" | "head" | "hold" | "scene";
const TABS: [Tab, string][] = [
  ["body", "ตัว"], ["face", "หน้า"], ["clothes", "เสื้อผ้า"], ["head", "หัว"], ["hold", "ถือ/หลัง"], ["scene", "ฉาก"],
];
const HINT: Record<Tab, string> = {
  body: "เลือกตัวและสีไหมพรม · ลากเพื่อหมุนดูรอบตัว",
  face: "ตา ปาก แก้ม — ปักด้วยไหมทีละเส้น",
  clothes: "เสื้อผ้า ลายผ้า รองเท้า และของที่คอ",
  head: "หมวก โบว์ มงกุฎ และแว่น",
  hold: "ของในอ้อมกอด และของบนหลัง",
  scene: "ที่นั่ง แสง และพื้นหลัง",
};

function restoreDoll(payload: DollDoc, row: GiftRow<DollDoc> | null) {
  const doc = normalizeDoll(payload);
  if (row?.doll_plan !== "duo") doc.partner = null;
  if (!isDollPlan(row?.doll_plan) && ANIMAL_BY_ID[doc.animal].feature) return withAnimal(doc, "bear");
  return doc;
}

export default function DollBuilder({ editId }: { editId?: string | null }) {
  const [preview, setPreview] = useState(false);
  const scene = useRef<DollSceneHandle | null>(null);
  const [step, setStep] = useState(0);
  const goStep = useStepHistory(step, setStep, STEPS.length);
  const [tab, setTab] = useState<Tab>("body");
  const [doc, setDocState] = useState<DollDoc>(newDoll);
  const docRef = useRef(doc);
  const past = useRef<DollDoc[]>([]);
  const future = useRef<DollDoc[]>([]);
  const [hist, setHist] = useState({ p: 0, f: 0 });

  /* ---------- history */
  const syncHist = () => setHist({ p: past.current.length, f: future.current.length });
  const setLive = useCallback((d: DollDoc) => {
    docRef.current = d;
    setDocState(d);
  }, []);
  const commit = useCallback((d: DollDoc) => {
    if (d === docRef.current) return;
    past.current.push(docRef.current);
    if (past.current.length > 80) past.current.shift();
    future.current = [];
    docRef.current = d;
    setDocState(d);
    setHist({ p: past.current.length, f: 0 });
  }, []);
  const checkpoint = () => {
    past.current.push(docRef.current);
    future.current = [];
    syncHist();
  };
  const undo = () => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(docRef.current);
    setLive(prev);
    syncHist();
  };
  const redo = () => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(docRef.current);
    setLive(next);
    syncHist();
  };
  const update = (fn: (d: DollDoc) => DollDoc) => commit(fn(docRef.current));

  const { gift, setGift, ready, loadError, save, startNew } = useGiftDraft({
    key: DRAFT_KEY, type: "crochet", path: "/crochet", editId, doc, step, sentStep: 2, restore: setLive, setStep,
    normalize: restoreDoll,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const persist = async (groupMode?: boolean) => {
    await settleMedia(); // a voice note / photo still uploading must make it into the gift
    const d = docRef.current;
    return save(d, {
      sender_name: d.card.from.trim().slice(0, 60),
      recipient_name: d.card.to.trim().slice(0, 60),
      group_mode: groupMode ?? gift?.group_mode ?? false,
    });
  };

  const reset = () => startNew(() => {
    past.current = [];
    future.current = [];
    syncHist();
    setLive(newDoll());
    setStep(0);
    setTab("body");
  });

  const keepWords = (d: DollDoc): DollDoc => ({ ...d, name: docRef.current.name, partner: docRef.current.partner, partnerName: docRef.current.partnerName, card: docRef.current.card, media: docRef.current.media, floating: docRef.current.floating, background: docRef.current.background, scene: docRef.current.scene });

  if (!ready || loadError) return <GiftEditorPending error={loadError} />;

  const stepNav = (
    <nav className="grid grid-cols-3 gap-2">
      {STEPS.map((label, i) => (
        <button key={label} aria-current={step === i ? "step" : undefined} onClick={() => goStep(i)} className={`rounded-2xl border-2 border-ink px-1 py-1.5 text-xs font-bold sm:text-sm ${step === i ? "bg-ink text-white" : i < step ? "bg-mint" : "bg-white"}`}>
          <span className="block text-xs opacity-70">ขั้น {i + 1}</span>
          {label}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="grid min-w-0 flex-1 grid-cols-1 overflow-x-hidden lg:grid-cols-[minmax(0,1fr)_440px]">
        <section className="relative flex h-[52dvh] min-h-[340px] flex-col lg:sticky lg:top-0 lg:h-[calc(100dvh-56px)]" style={{ background: doc.background }}>
          {ready && !(preview && step === 2) && <DollScene handle={scene} doc={doc} className="min-h-0 w-full flex-1" autoRotate={step === 2} />}
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <div className="pointer-events-auto flex gap-1">
              <button className="chip bg-white text-xs" onClick={undo} disabled={!hist.p}>เลิกทำ</button>
              <button className="chip bg-white text-xs" onClick={redo} disabled={!hist.f}>ทำซ้ำ</button>
            </div>
            <button className="chip btn-danger pointer-events-auto text-xs" onClick={async () => await confirmAction("เริ่มตุ๊กตาใหม่ทั้งหมด?") && commit(keepWords(newDoll()))}>ล้าง</button>
          </div>
          {step === 0 && (
            <div className="shrink-0 space-y-2 px-3 pb-2">
              <p className="sticker-sm pointer-events-none mx-auto w-fit max-w-full bg-white/90 px-3 py-1 text-center text-xs">{HINT[tab]}</p>
              {tab === "body" && (
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  <span className="shrink-0 self-center text-xs font-bold text-ink-soft">เริ่มจากแบบ:</span>
                  {TEMPLATES.map((t) => (
                    <button key={t.id} className="chip shrink-0 bg-white text-xs" onClick={() => commit(keepWords(t.make()))}>{t.th}</button>
                  ))}
                  <button className="chip shrink-0 bg-butter text-xs" onClick={() => commit(keepWords(randomDoll(isDollPlan(gift?.doll_plan))))}>สุ่มชุดและตัว</button>
                </div>
              )}
            </div>
          )}
        </section>

        <aside className="min-w-0 border-t-2 border-ink lg:border-l-2 lg:border-t-0">
          <div className="sticky top-0 z-10 space-y-3 border-b-2 border-dashed border-ink/20 bg-paper p-3">
            {stepNav}
            {step === 0 && (
              <div className="flex gap-1 overflow-x-auto">
                {TABS.map(([id, label]) => (
                  <button key={id} onClick={() => setTab(id)} className={`flex min-w-13 shrink-0 grow flex-col items-center whitespace-nowrap rounded-xl px-2 py-2 text-xs font-bold ${tab === id ? "bg-ink text-white" : "hover:bg-lilac"}`}>
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-5 p-4">
            {/* ======================================== body */}
            {step === 0 && tab === "body" && (
              <>
                <Title t="ถักตุ๊กตาของคุณ" d="ทุกตัวถักทีละห่วง ผู้รับจะได้ดูมันถูกถักขึ้นมาตอนเปิด" />
                <AnimalPicker doc={doc} update={update} gift={gift} setGift={setGift} persist={persist} />
                <Field label="ป้ายชื่อผ้า">
                  <div className="flex gap-2">
                    <label className="min-w-0 flex-1 text-sm">ชื่อตุ๊กตา<input className="field min-w-0" maxLength={20} placeholder="ชื่อตุ๊กตา" value={doc.name} onFocus={checkpoint} onChange={e => setLive({ ...docRef.current, name: e.target.value })} /></label>
                    {doc.partner && <label className="min-w-0 flex-1 text-sm">ชื่อตัวคู่<input className="field min-w-0" maxLength={20} placeholder="ชื่อตัวคู่" value={doc.partnerName} onFocus={checkpoint} onChange={e => setLive({ ...docRef.current, partnerName: e.target.value })} /></label>}
                  </div>
                </Field>
                <Field label="ท่าทาง">
                  <Chips items={POSES} value={doc.pose} onPick={pose => update(d => ({ ...d, pose }))} />
                </Field>
                <Field label="ยัดนุ่น">
                  <Chips items={STUFFINGS} value={doc.stuffing} onPick={(stuffing) => update((d) => ({ ...d, stuffing }))} />
                </Field>
                <Field label="สีไหมพรมหลัก">
                  <Swatches colors={YARN} value={doc.color} onChange={(color) => update((d) => ({ ...d, color }))} />
                </Field>
                <Field label={doc.animal === "sheep" ? "สีหน้า หู และขา" : "สีจุดเด่น (ปาก พุง ในหู อุ้งเท้า)"}>
                  <Swatches colors={YARN} value={doc.accent} onChange={(accent) => update((d) => ({ ...d, accent }))} />
                </Field>
              </>
            )}

            {/* ======================================== face */}
            {step === 0 && tab === "face" && (
              <>
                <Title t="หน้าตา" />
                <Field label="ตา">
                  <Pictures slot="eye" items={EYES} value={doc.face.eyes} onPick={(eyes) => update((d) => ({ ...d, face: { ...d.face, eyes } }))} />
                </Field>
                <Field label="สีตา">
                  <Swatches colors={EYE_COLORS} value={doc.face.eyeColor} onChange={(eyeColor) => update((d) => ({ ...d, face: { ...d.face, eyeColor } }))} />
                </Field>
                <Field label="ปาก">
                  <Pictures slot="mouth" items={MOUTHS} value={doc.face.mouth} onPick={(mouth) => update((d) => ({ ...d, face: { ...d.face, mouth } }))} />
                  {(["chick","penguin","duck"].includes(doc.animal)) && <p className="mt-1 text-xs text-ink-soft">ตัวนี้มีจะงอยปากแล้ว</p>}
                </Field>
                <Field label="แก้ม">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button className="chip text-sm" aria-pressed={!doc.face.cheeks} onClick={() => update((d) => ({ ...d, face: { ...d.face, cheeks: null } }))}>ไม่มี</button>
                    <Swatches colors={CHEEK_COLORS} value={doc.face.cheeks ?? ""} onChange={(cheeks) => update((d) => ({ ...d, face: { ...d.face, cheeks } }))} />
                  </div>
                </Field>
                <Field label="ลวดลายบนแก้ม">
                  <Pictures slot="mark" items={MARKS} value={doc.mark ?? "none"} onPick={(mark) => update((d) => ({ ...d, mark: mark === "none" ? undefined : mark as MarkKind }))} />
                </Field>
              </>
            )}

            {/* ======================================== clothes */}
            {step === 0 && tab === "clothes" && (
              <>
                <Title t="เสื้อผ้า" />
                <Slot slot="top" title="ตัวเสื้อ" items={TOPS} groups={TOP_GROUPS} value={doc.top.kind} color={doc.top.color}
                  onPick={(it) => update((d) => ({ ...d, top: { ...d.top, kind: it.id, color: d.top.kind === "none" || d.top.kind === it.id ? it.color : d.top.color, color2: it.color2 ?? d.top.color2 } }))}
                  onColor={(color) => update((d) => ({ ...d, top: { ...d.top, color } }))} />
                {doc.top.kind !== "none" && (
                  <>
                    {(doc.top.kind === "tee" || doc.top.kind === "sweater") && (
                      <label className="flex items-center gap-2 text-sm font-bold">
                        <input type="checkbox" className="h-5 w-5 accent-[#3B2F4A]" checked={doc.top.stripes} onChange={(e) => update((d) => ({ ...d, top: { ...d.top, stripes: e.target.checked } }))} />
                        ลายทาง
                      </label>
                    )}
                    {PATTERNED.includes(doc.top.kind) && (
                      <Field label="ลายผ้า">
                        <Chips items={[{ id: "none", th: "ไม่มีลาย" }, ...PATTERNS]} value={doc.top.pattern ?? "none"} onPick={(p) => update((d) => ({ ...d, top: { ...d.top, pattern: p === "none" ? undefined : p as PatternKind } }))} />
                      </Field>
                    )}
                    <Field label={doc.top.kind === "dress" ? "สีระบายและโบว์เอว" : doc.top.kind === "overalls" ? "สีกระดุมและกระเป๋า" : doc.top.stripes ? "สีลายที่สอง" : doc.top.pattern ? "สีลายผ้า" : doc.top.kind === "tee" ? "สีลายหัวใจ" : "สีที่สองของชุด"}>
                      <Swatches colors={YARN} value={doc.top.color2} onChange={(color2) => update((d) => ({ ...d, top: { ...d.top, color2 } }))} />
                    </Field>
                  </>
                )}
                <Slot slot="neck" title="ที่คอ" items={NECKS} value={doc.neck.kind} color={doc.neck.color}
                  onPick={(it) => update((d) => ({ ...d, neck: { kind: it.id, color: d.neck.kind === "none" ? it.color : d.neck.color } }))}
                  onColor={(color) => update((d) => ({ ...d, neck: { ...d.neck, color } }))} />
                {["seal", "whale", "octopus"].includes(doc.animal) ? <p className="text-sm text-ink-soft">ตัวนี้ไม่มีขา เลยไม่ต้องใส่รองเท้า</p> : (
                  <Slot slot="shoes" title="รองเท้า" items={SHOES} value={doc.shoes?.kind ?? "none"} color={doc.shoes?.color ?? ""}
                    onPick={(it) => update((d) => ({ ...d, shoes: it.id === "none" ? undefined : { kind: it.id as ShoeKind, color: d.shoes?.color ?? it.color } }))}
                    onColor={(color) => update((d) => ({ ...d, shoes: d.shoes && { ...d.shoes, color } }))} />
                )}
              </>
            )}

            {/* ======================================== head */}
            {step === 0 && tab === "head" && (
              <>
                <Title t="บนหัว" />
                <Slot slot="head" title="หมวก / ที่คาดผม" items={HEADS} groups={HEAD_GROUPS} value={doc.head.kind} color={doc.head.color}
                  onPick={(it) => update((d) => ({ ...d, head: { kind: it.id, color: it.noColor || d.head.kind === "none" ? it.color : d.head.color } }))}
                  onColor={(color) => update((d) => ({ ...d, head: { ...d.head, color } }))} />
                <Slot slot="glasses" title="แว่น" items={GLASSES} value={doc.glasses.kind} color={doc.glasses.color} palette={["#2B2233", "#FFFFFF", "#FF5C8A", "#FFD166", "#6E8FD8", "#C3A6FF", "#7FC8A9"]}
                  onPick={(it) => update((d) => ({ ...d, glasses: { kind: it.id, color: it.color } }))}
                  onColor={(color) => update((d) => ({ ...d, glasses: { ...d.glasses, color } }))} />
              </>
            )}

            {/* ======================================== hold + back */}
            {step === 0 && tab === "hold" && (
              <>
                <Title t="ของในอ้อมกอด" />
                <Slot slot="hold" title="ถืออะไร" items={HOLDS} groups={HOLD_GROUPS} value={doc.pose === "hug" ? "heart" : doc.hold.kind} color={doc.hold.color}
                  onPick={(it) => update((d) => ({ ...d, pose: d.pose === "hug" ? "sit" : d.pose, hold: { kind: it.id, color: it.noColor || d.hold.kind === "none" ? it.color : d.hold.color } }))}
                  onColor={(color) => update((d) => ({ ...d, hold: { ...d.hold, color } }))} />
                <Slot slot="back" title="บนหลัง" items={BACKS} value={doc.back.kind} color={doc.back.color}
                  onPick={(it) => update((d) => ({ ...d, back: { kind: it.id, color: d.back.kind === "none" ? it.color : d.back.color } }))}
                  onColor={(color) => update((d) => ({ ...d, back: { ...d.back, color } }))} />
              </>
            )}

            {/* ======================================== seat, light and background */}
            {step === 0 && tab === "scene" && (
              <>
                <Title t="ฉากของตุ๊กตา" />
                <Slot slot="base" title="ที่นั่ง" items={BASES} value={doc.base?.kind ?? "none"} color={doc.base?.color ?? ""}
                  onPick={(it) => update((d) => ({ ...d, base: it.id === "none" ? undefined : { kind: it.id as BaseKind, color: it.color } }))}
                  onColor={(color) => update((d) => ({ ...d, base: d.base && { ...d.base, color } }))} />
                <Field label="แสงและบรรยากาศ">
                  <SceneField scene={doc.scene} background={doc.background} onPick={(scene) => update((d) => ({ ...d, scene: scene === "studio" ? undefined : scene }))} />
                </Field>
                <Field label="สีพื้นหลัง">
                  <Swatches colors={DOLL_BGS} value={doc.background} onChange={(background) => update((d) => ({ ...d, background }))} />
                </Field>
              </>
            )}

            {step === 0 && (
              <button className="btn btn-primary w-full py-3 text-lg" onClick={() => goStep(1)}>ต่อไป: การ์ดและเสียง →</button>
            )}

            {step === 1 && <CardStep doc={doc} update={update} onFocusText={checkpoint} setLive={setLive} docRef={docRef} />}
            {step === 1 && (
              <div className="grid grid-cols-2 gap-2">
                <button className="btn btn-ghost whitespace-nowrap" onClick={() => goStep(0)}>← ย้อนกลับ</button>
                <button className="btn btn-primary" onClick={() => goStep(2)}>ต่อไป: ส่ง →</button>
              </div>
            )}
            {step === 2 && <DollSend preview={preview} setPreview={setPreview} doc={doc} gift={gift} setGift={setGift} persist={persist} reset={reset} scene={scene} />}
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ================================================================ step 2: card + voice */
function CardStep({ doc, update, onFocusText, setLive, docRef }: {
  doc: DollDoc; update: (fn: (d: DollDoc) => DollDoc) => void; onFocusText: () => void; setLive: (d: DollDoc) => void; docRef: React.RefObject<DollDoc>;
}) {
  const setCard = (patch: Partial<DollDoc["card"]>) => setLive({ ...docRef.current, card: { ...docRef.current.card, ...patch } });
  const [busy, setBusy] = useState(false);
  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    setBusy(true);
    const list = Array.from(files).slice(0, 4 - docRef.current.media.photos.length);
    try {
      await trackMedia(async () => {
        for (const f of list) {
          const url = await uploadMedia(await resizeImage(f, 1280), "jpg");
          update((d) => ({ ...d, media: { ...d.media, photos: [...d.media.photos, url].slice(0, 4) } }));
        }
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Title t="การ์ดและเสียงของตุ๊กตา" d="ทุกช่องไม่บังคับ" />
      <div className="sticker space-y-1 bg-peach p-4">
        <p className="font-bold">ให้ตุ๊กตาพูดด้วยเสียงคุณ</p>
        <p className="text-sm">ผู้รับบีบตุ๊กตาเมื่อไหร่ จะได้ยินเสียงที่คุณอัดไว้ตรงนี้ (ถ้าไม่อัด ตุ๊กตาจะส่งเสียงปิ๊บแทน)</p>
        <div className="pt-2">
          <VoiceRecorder value={doc.media.voice} onChange={(voice) => update((d) => ({ ...d, media: { ...d.media, voice } }))} />
        </div>
      </div>
      <div className="sticker space-y-3 bg-white p-4">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm font-semibold">ถึง<input className="field mt-1" maxLength={60} value={doc.card.to} onFocus={onFocusText} onChange={(e) => setCard({ to: e.target.value })} placeholder="ชื่อผู้รับ" /></label>
          <label className="text-sm font-semibold">จาก<input className="field mt-1" maxLength={60} value={doc.card.from} onFocus={onFocusText} onChange={(e) => setCard({ from: e.target.value })} placeholder="ชื่อคุณ" /></label>
        </div>
        <label className="block text-sm font-semibold">การ์ด
          <textarea className="field mt-1 min-h-28 font-display" maxLength={500} value={doc.card.text} onFocus={onFocusText} onChange={(e) => setCard({ text: e.target.value })} placeholder="ถักตัวนี้ให้เธอนะ…" />
        </label>
        <p className="text-right text-xs text-ink-soft">{doc.card.text.length}/500</p>
      </div>
      <label className="block text-sm font-bold">ข้อความลอยเหนือตุ๊กตา
        <input className="field mt-1" maxLength={28} value={doc.floating} onFocus={onFocusText} onChange={(e) => setLive({ ...docRef.current, floating: e.target.value })} placeholder="เช่น คิดถึงนะ" />
      </label>
      <MusicPicker value={doc.media.music} onChange={(music) => update((d) => ({ ...d, media: { ...d.media, music } }))} />
      <Field label={`รูปแนบในซอง (${doc.media.photos.length}/4)`}>
        <div className="flex flex-wrap gap-2">
          {doc.media.photos.map((u) => (
            <button key={u} className="relative" onClick={() => update((d) => ({ ...d, media: { ...d.media, photos: d.media.photos.filter((x) => x !== u) } }))} aria-label="เอารูปออก">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="h-16 w-16 rounded-xl border-2 border-ink object-cover" />
              <span aria-hidden className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-ink bg-white px-1 text-xs font-bold">✕</span>
            </button>
          ))}
          {doc.media.photos.length < 4 && (
            <label className="has-focus-visible:outline-2 has-focus-visible:outline-offset-2 grid h-16 w-16 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-ink text-xl">
              {busy ? "…" : "+"}
              <input type="file" aria-label="เพิ่มรูป" accept="image/*" multiple className="sr-only" onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
            </label>
          )}
        </div>
      </Field>
    </>
  );
}

/* ================================================================ bits */
function Title({ t, d }: { t: string; d?: string }) {
  return (
    <div>
      <h2 className="font-display text-2xl font-bold">{t}</h2>
      {d && <p className="text-sm text-ink-soft">{d}</p>}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-bold">{label}</h3>
      {children}
    </section>
  );
}

function Chips<T extends string>({ items, value, onPick }: { items: readonly { id: T; th: string }[]; value: T; onPick: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((it) => (
        <button key={it.id} className="chip text-sm" aria-pressed={value === it.id} onClick={() => onPick(it.id)}>{it.th}</button>
      ))}
    </div>
  );
}

function Swatches({ colors, value, onChange }: { colors: string[]; value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {colors.map((c) => (
        <button key={c} aria-label={`สี${colorName(c)}`} aria-pressed={value === c} className="swatch" style={{ background: c }} onClick={() => onChange(c)} />
      ))}
    </div>
  );
}

/** Things to pick from, each with a small picture (public/wardrobe). */
function Pictures<K extends string>({ slot, items, value, onPick }: { slot: string; items: readonly { id: K; th: string }[]; value: K; onPick: (id: K) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2 max-[359px]:grid-cols-3 sm:grid-cols-5">
      {items.map((it) => (
        <button key={it.id} aria-pressed={value === it.id} className={`sticker-sm flex min-h-20 flex-col items-center justify-end gap-0.5 px-0.5 py-1.5 text-xs font-bold leading-tight ${value === it.id ? "bg-pink" : "bg-white"}`} onClick={() => onPick(it.id)}>
          {it.id === "none" ? <span aria-hidden className="grid h-14 w-14 place-items-center text-2xl text-ink-soft">–</span> : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/wardrobe/${slot}-${it.id}.webp`} alt="" width={56} height={56} loading="lazy" className="h-14 w-14" />
          )}
          {it.th}
        </button>
      ))}
    </div>
  );
}

/** One wardrobe slot: the items (long lists in tabs), then the colour of the picked one. */
function Slot<K extends string>({ slot, title, items, groups, value, color, onPick, onColor, palette = YARN }: {
  slot: string; title: string; items: ItemDef<K>[]; groups?: ItemGroups<K>; value: K; color: string; onPick: (it: ItemDef<K>) => void; onColor: (c: string) => void; palette?: string[];
}) {
  const [group, setGroup] = useState(() => groups && (Object.keys(groups).find((g) => groups[g].ids.includes(value)) ?? Object.keys(groups)[0]));
  const cur = items.find((i) => i.id === value);
  const list = groups && group ? items.filter((i) => i.id === "none" || groups[group].ids.includes(i.id)) : items;
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-bold">{title}</h3>
      {groups && group && <Tabs label={title} items={Object.fromEntries(Object.entries(groups).map(([k, g]) => [k, g.th]))} value={group} onChange={setGroup} />}
      <Pictures slot={slot} items={list} value={value} onPick={(id) => onPick(items.find((i) => i.id === id)!)} />
      {cur && cur.id !== "none" && !cur.noColor && <Swatches colors={palette} value={color} onChange={onColor} />}
    </section>
  );
}
