"use client";
import { confirmAction } from "@/components/ConfirmModal";
import { colorName } from "@/lib/colorName";
import { useStepHistory } from "@/lib/useStepHistory";

import { useCallback, useEffect, useRef, useState } from "react";
import { MusicPicker, VoiceRecorder } from "../MediaFields";
import type { CakeSceneHandle, Tool } from "./CakeScene";
import CakeSend from "./CakeSend";
import { Scene as CakeScene, preload } from "./LazyScene";
import SceneField from "../SceneField";
import Tabs from "../Tabs";
import {
  BOARD_COLORS, BOARD_STYLES, BORDERS, CAKE_BGS, CAKE_FONTS, CANDLES, COOKIE_SHAPES, CREAM_COLORS, DRIP_COLORS, FILLINGS, FLAVORS,
  FROST_STYLES, LIMITS, PIPE_COLORS, SHAPES, SIDES, SIZES, SPRINKLES, TEMPLATES, TIPS, TOPPERS, TOPPER_BY_ID, TOPPER_GROUPS,
  normalizeCake, newCake, outlineCache, q, randomCake, tierLayout,
  type CakeDoc, type CakeShape, type SprinkleKind, type TipKind, type TopperGroup, type TopperKind,
} from "@/lib/cake";
import { uploadMedia } from "@/lib/supabase";
import { settleMedia, trackMedia } from "@/lib/mediaBusy";
import { useGiftDraft } from "@/lib/useGiftDraft";
import { GiftEditorPending } from "../GiftSendControls";
import { resizeImage } from "@/lib/media";

const DRAFT_KEY = "pfy:cake-draft";
const STEPS = ["แต่ง", "รูป", "การ์ด", "ส่ง"] as const;
type Tab = "cake" | "cream" | "pipe" | "sprinkle" | "topper" | "write" | "candle";
const TABS: [Tab, string][] = [
  ["cake", "เค้ก"], ["cream", "ครีม"], ["pipe", "บีบ"], ["sprinkle", "โรย"],
  ["topper", "ท็อปปิ้ง"], ["write", "เขียน"], ["candle", "เทียน"],
];
const CREAM_TABS = { spread: "ปาดครีม", drip: "ซอส", border: "ขอบ", side: "ด้านข้าง" } as const;
const GROUPS = Object.fromEntries(TOPPER_GROUPS.map(({ id, th }) => [id, th])) as Record<TopperGroup, string>;
/** What the second cream colour does in the styles that use one. */
const SECOND: Partial<Record<CakeDoc["frost"]["style"], string>> = { ombre: "สีด้านล่าง", stripes: "สีที่สอง", ruffles: "สีด้านล่าง", bands: "สีด้านล่าง", candy: "สีลายเฉียง", marble: "สีลายหิน" };
const HINT: Record<Tab, string> = {
  cake: "เลือกทรง ขนาด และรสก่อน แล้วค่อยแต่ง · ลากเพื่อหมุนเค้ก",
  cream: "ปาดครีม ขอบ และลายด้านข้าง",
  pipe: "แตะบนเค้กได้ดอกครีม ลากได้เป็นเส้น (ทั้งด้านบนและด้านข้าง)",
  sprinkle: "กดค้างตรงไหน โรยตรงนั้น",
  topper: "เลือกของ แล้วแตะบนหน้าเค้ก · แตะชิ้นที่วางแล้วเพื่อลากย้าย",
  write: "แตะบนหน้าเค้กเพื่อย้ายตัวหนังสือ",
  candle: "ปักเทียนให้อัตโนมัติ หรือเลือก “ปักเอง” แล้วแตะบนเค้ก",
};

export default function CakeBuilder({ editId }: { editId?: string | null }) {
  const scene = useRef<CakeSceneHandle | null>(null);
  // fetch the 3D code while the draft is still loading instead of after it
  useEffect(preload, []);
  const [step, setStep] = useState(0);
  const goStep = useStepHistory(step, setStep, STEPS.length);
  const [tab, setTab] = useState<Tab>("cake");
  const [doc, setDocState] = useState<CakeDoc>(newCake);
  const docRef = useRef(doc);
  const past = useRef<CakeDoc[]>([]);
  const future = useRef<CakeDoc[]>([]);
  const [hist, setHist] = useState({ p: 0, f: 0 });
  const [tip, setTip] = useState<{ tip: TipKind; color: string }>({ tip: "star", color: "#FFFFFF" });
  const [sprinkle, setSprinkle] = useState<SprinkleKind>("jimmies");
  const [topper, setTopper] = useState<{ kind: TopperKind; color?: string }>({ kind: "strawberry" });
  const [group, setGroup] = useState<TopperGroup>("fruit");
  const [creamTab, setCreamTab] = useState<keyof typeof CREAM_TABS>("spread");
  const [selTopper, setSelTopper] = useState<string | null>(null);
  const [manualCandles, setManualCandles] = useState(false);

  /* ---------- history */
  const syncHist = () => setHist({ p: past.current.length, f: future.current.length });
  const setLive = useCallback((d: CakeDoc) => {
    docRef.current = d;
    setDocState(d);
  }, []);
  const commit = useCallback((d: CakeDoc) => {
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
  const update = (fn: (d: CakeDoc) => CakeDoc) => commit(fn(docRef.current));
  const onSceneCommit = useCallback((fn: (d: CakeDoc) => CakeDoc, push: boolean) => {
    if (push) {
      // checkpoint even when the change is a no-op (start of a drag)
      past.current.push(docRef.current);
      future.current = [];
      setHist({ p: past.current.length, f: 0 });
    }
    const d = fn(docRef.current);
    docRef.current = d;
    setDocState(d);
  }, []);

  const { gift, setGift, ready, loadError, save, startNew } = useGiftDraft({
    key: DRAFT_KEY, type: "cake", path: "/cake", editId, doc, step, sentStep: 3, restore: setLive, setStep,
    normalize: normalizeCake,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if ((e.key === "Delete" || e.key === "Backspace") && selTopper) {
        update((d) => ({ ...d, toppers: d.toppers.filter((t) => t.id !== selTopper) }));
        setSelTopper(null);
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
    setLive(newCake());
    setStep(0);
    setTab("cake");
  });

  const tool: Tool =
    step !== 0 ? { type: "orbit" }
      : tab === "pipe" ? { type: "pipe", tip: tip.tip, color: tip.color }
      : tab === "sprinkle" ? { type: "sprinkle", kind: sprinkle }
      : tab === "topper" ? { type: "topper", kind: topper.kind, color: topper.color }
      : tab === "write" && doc.writing.text.trim() ? { type: "writing" }
      : tab === "candle" && manualCandles && doc.candles.kind !== "none" ? { type: "candle" }
      : { type: "orbit" };

  const pipePts = doc.piping.reduce((a, p) => a + p.pts.length / 2, 0);
  const sel = doc.toppers.find((t) => t.id === selTopper) ?? null;

  if (!ready || loadError) return <GiftEditorPending error={loadError} />;

  const stepNav = (
    <nav className="grid grid-cols-4 gap-2">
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
        <section className="relative h-[52dvh] min-h-[340px] lg:sticky lg:top-0 lg:h-[calc(100dvh-56px)]" style={{ background: doc.background }}>
          {ready && (
            <CakeScene
              handle={scene}
              doc={doc}
              className="h-full w-full"
              tool={tool}
              selectedTopper={step === 0 && tab === "topper" ? selTopper : null}
              onSelectTopper={setSelTopper}
              onCommit={onSceneCommit}
              autoRotate={step === 3}
            />
          )}
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <div className="pointer-events-auto flex gap-1">
              <button className="chip bg-white text-xs" onClick={undo} disabled={!hist.p}>เลิกทำ</button>
              <button className="chip bg-white text-xs" onClick={redo} disabled={!hist.f}>ทำซ้ำ</button>
            </div>
            <button className="chip btn-danger pointer-events-auto text-xs" onClick={async () => await confirmAction("เริ่มเค้กใหม่ทั้งหมด?") && commit(newCake())}>ล้าง</button>
          </div>
          {step === 0 && (
            <div className="absolute inset-x-3 bottom-3 space-y-2">
              <p className="sticker-sm pointer-events-none mx-auto w-fit max-w-full bg-white/90 px-3 py-1 text-center text-xs">{HINT[tab]}</p>
              {tab === "cake" && (
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  <span className="shrink-0 self-center text-xs font-bold text-ink-soft">เริ่มจากแบบ:</span>
                  {TEMPLATES.map((t) => (
                    <button key={t.id} className="chip shrink-0 bg-white text-xs" onClick={() => commit({ ...t.make(), card: docRef.current.card, media: docRef.current.media, background: docRef.current.background })}>{t.th}</button>
                  ))}
                  <button className="chip shrink-0 bg-butter text-xs" onClick={() => commit({ ...randomCake(), card: docRef.current.card, media: docRef.current.media })}>สุ่ม</button>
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
                  <button key={id} onClick={() => setTab(id)} className={`flex min-w-14 shrink-0 grow flex-col items-center whitespace-nowrap rounded-xl px-2 py-2 text-xs font-bold ${tab === id ? "bg-ink text-white" : "hover:bg-lilac"}`}>
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-5 p-4">
            {/* ======================================== cake */}
            {step === 0 && tab === "cake" && (
              <>
                <Title t="ร้านเค้กของคุณ" d="บีบนิด โรยหน่อย ใส่ใจเต็มที่" />
                <Field label="ทรงเค้ก">
                  <ShapePicker value={doc.shape} onPick={(shape) => update((d) => d.shape === shape ? d : { ...d, shape })} />
                </Field>
                <Field label="ขนาด">
                  <Chips items={SIZES} value={doc.size} onPick={(size) => update((d) => ({ ...d, size }))} />
                </Field>
                <Field label="จำนวนชั้น">
                  <Chips items={[1, 2, 3].map((n) => ({ id: n as 1 | 2 | 3, th: `${n} ชั้น` }))} value={doc.tiers} onPick={(tiers) => update((d) => ({ ...d, tiers, toppers: d.toppers.map((t) => ({ ...t, tier: Math.min(t.tier, tiers - 1) })), piping: d.piping.filter((p) => p.tier < tiers), sprinkles: d.sprinkles.filter((s) => s.tier < tiers) }))} />
                </Field>
                <label className="block text-sm font-bold">
                  ความสูง {doc.height} ซม.
                  <input type="range" min={8} max={16} step={1} className="mt-1 w-full accent-[#F48FB1]" value={doc.height}
                    onPointerDown={checkpoint} onChange={(e) => setLive({ ...docRef.current, height: Number(e.target.value) })} />
                </label>
                <Field label="รสเนื้อเค้ก (เห็นตอนผู้รับตัดเค้ก)">
                  <div className="grid grid-cols-4 gap-1.5 max-[374px]:grid-cols-3">
                    {FLAVORS.map((f) => (
                      <button key={f.id} className={`sticker-sm flex flex-col items-center gap-1 px-0.5 py-2 text-center text-xs font-bold ${doc.flavor === f.id ? "bg-pink" : "bg-white"}`} onClick={() => update((d) => ({ ...d, flavor: f.id }))}>
                        <span className="h-6 w-6 rounded-full border-2 border-ink" style={{ background: f.sponge }} />
                        {f.th}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="ไส้">
                  <div className="flex flex-wrap gap-2">
                    {FILLINGS.map((f) => (
                      <button key={f.id} className="chip text-sm" aria-pressed={doc.filling === f.id} onClick={() => update((d) => ({ ...d, filling: f.id }))}>
                        <span className="mr-1 inline-block h-3 w-3 rounded-full border border-ink align-middle" style={{ background: f.color }} />{f.th}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="ฐานรองเค้ก">
                  <div className="mb-3"><Chips items={BOARD_STYLES} value={doc.boardStyle ?? "scallop"} onPick={(boardStyle) => update((d) => ({ ...d, boardStyle }))} /></div>
                  <Swatches colors={BOARD_COLORS} value={doc.board} onChange={(board) => update((d) => ({ ...d, board }))} />
                </Field>
              </>
            )}

            {/* ======================================== cream */}
            {step === 0 && tab === "cream" && (
              <>
                <Title t="ครีมรอบเค้ก" />
                <Tabs label="หมวดครีม" items={CREAM_TABS} value={creamTab} onChange={setCreamTab} />
                {creamTab === "spread" && <>
                <Field label="สีครีม">
                  <Swatches colors={CREAM_COLORS} value={doc.frost.color} onChange={(color) => update((d) => ({ ...d, frost: { ...d.frost, color } }))} />
                </Field>
                <Field label="แบบปาด">
                  <Chips items={FROST_STYLES} value={doc.frost.style} onPick={(style) => update((d) => ({ ...d, frost: { ...d.frost, style } }))} />
                </Field>
                {SECOND[doc.frost.style] && (
                  <Field label={SECOND[doc.frost.style]!}>
                    <Swatches colors={CREAM_COLORS} value={doc.frost.color2} onChange={(color2) => update((d) => ({ ...d, frost: { ...d.frost, color2 } }))} />
                  </Field>
                )}
                </>}
                {creamTab === "drip" && <Field label="ซอสไหลเยิ้ม (drip)">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button className="chip text-sm" aria-pressed={!doc.drip} onClick={() => update((d) => ({ ...d, drip: null }))}>ไม่มี</button>
                    <Swatches colors={DRIP_COLORS} value={doc.drip ?? ""} onChange={(drip) => update((d) => ({ ...d, drip }))} />
                  </div>
                </Field>}
                {creamTab === "border" && <>
                <Field label="ขอบบน">
                  <Chips items={BORDERS} value={doc.border.top} onPick={(top) => update((d) => ({ ...d, border: { ...d.border, top } }))} />
                </Field>
                <Field label="ขอบล่าง">
                  <Chips items={BORDERS} value={doc.border.bottom} onPick={(bottom) => update((d) => ({ ...d, border: { ...d.border, bottom } }))} />
                </Field>
                <Field label="สีขอบ">
                  <Swatches colors={PIPE_COLORS} value={doc.border.color} onChange={(color) => update((d) => ({ ...d, border: { ...d.border, color } }))} />
                </Field>
                </>}
                {creamTab === "side" && <Field label="ลายด้านข้าง">
                  <Chips items={SIDES} value={doc.side.kind} onPick={(kind) => update((d) => ({ ...d, side: { ...d.side, kind } }))} />
                  {doc.side.kind !== "none" && <div className="mt-2"><Swatches colors={PIPE_COLORS} value={doc.side.color} onChange={(color) => update((d) => ({ ...d, side: { ...d.side, color } }))} /></div>}
                </Field>}
              </>
            )}

            {/* ======================================== pipe */}
            {step === 0 && tab === "pipe" && (
              <>
                <TitleRow t="บีบครีมเอง" count={`${doc.piping.length}/${LIMITS.piping}`} onClear={doc.piping.length ? () => update((d) => ({ ...d, piping: [] })) : undefined} />
                <Field label="หัวบีบ">
                  <Chips items={TIPS} value={tip.tip} onPick={(t) => setTip((x) => ({ ...x, tip: t }))} />
                </Field>
                <Field label="สีครีม">
                  <Swatches colors={PIPE_COLORS} value={tip.color} onChange={(color) => setTip((x) => ({ ...x, color }))} />
                </Field>
                {pipePts > LIMITS.pipingPoints * 0.85 && <p role="status" className="text-xs text-[var(--warning)]">ใกล้เต็มแล้ว ({pipePts}/{LIMITS.pipingPoints} จุด)</p>}
              </>
            )}

            {/* ======================================== sprinkle */}
            {step === 0 && tab === "sprinkle" && (
              <>
                <TitleRow t="โรยหน้า" count={`${doc.sprinkles.length}/${LIMITS.sprinkles}`} onClear={doc.sprinkles.length ? () => update((d) => ({ ...d, sprinkles: [] })) : undefined} />
                <div className="grid grid-cols-3 gap-2">
                  {SPRINKLES.map((s) => (
                    <button key={s.id} className={`sticker-sm flex flex-col items-center gap-1 p-2 text-xs font-bold ${sprinkle === s.id ? "bg-pink" : "bg-white"}`} onClick={() => setSprinkle(s.id)}>
                      <span className="flex gap-0.5">{s.colors.slice(0, 4).map((c) => <span key={c} className="h-2.5 w-2.5 rounded-full border border-ink/40" style={{ background: c }} />)}</span>
                      {s.th}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* ======================================== topper */}
            {step === 0 && tab === "topper" && (
              <>
                <TitleRow t="ผลไม้ ดอกไม้ ของแต่ง" count={`${doc.toppers.length}/${LIMITS.toppers}`} onClear={doc.toppers.length ? () => update((d) => ({ ...d, toppers: [] })) : undefined} />
                <Tabs label="ประเภทท็อปปิ้ง" items={GROUPS} value={group} onChange={setGroup} />
                <div className="grid grid-cols-4 gap-2 max-[374px]:grid-cols-3">
                  {TOPPERS.filter((t) => t.group === group).map((t) => (
                    <button key={t.id} aria-pressed={topper.kind === t.id} className={`sticker-sm flex flex-col items-center px-0.5 pb-1.5 pt-1 text-center text-xs font-bold ${topper.kind === t.id ? "bg-pink" : "bg-white"}`} onClick={() => setTopper({ kind: t.id, color: t.colors?.[0] })}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/toppers/${t.id}.webp`} alt="" width={56} height={56} loading="lazy" className="h-14 w-14" />
                      {t.th}
                    </button>
                  ))}
                </div>
                {TOPPER_BY_ID[topper.kind].colors && (
                  <Field label="สี">
                    <Swatches colors={TOPPER_BY_ID[topper.kind].colors!} value={topper.color ?? ""} onChange={(color) => setTopper((x) => ({ ...x, color }))} />
                  </Field>
                )}
                {sel && (
                  <div className="sticker-sm space-y-3 bg-white p-3">
                    <p className="text-sm font-bold">ชิ้นที่เลือก: {TOPPER_BY_ID[sel.kind].th}</p>
                    <label className="block text-xs font-semibold">หมุน
                      <input type="range" min={0} max={6.28} step={0.05} className="w-full accent-[#F48FB1]" value={sel.rot} onPointerDown={checkpoint}
                        onChange={(e) => setLive({ ...docRef.current, toppers: docRef.current.toppers.map((t) => (t.id === sel.id ? { ...t, rot: q(Number(e.target.value)) } : t)) })} />
                    </label>
                    <label className="block text-xs font-semibold">ขนาด
                      <input type="range" min={0.6} max={2} step={0.05} className="w-full accent-[#F48FB1]" value={sel.scale} onPointerDown={checkpoint}
                        onChange={(e) => setLive({ ...docRef.current, toppers: docRef.current.toppers.map((t) => (t.id === sel.id ? { ...t, scale: q(Number(e.target.value)) } : t)) })} />
                    </label>
                    {TOPPER_BY_ID[sel.kind].colors && (
                      <Swatches colors={TOPPER_BY_ID[sel.kind].colors!} value={sel.color ?? ""} onChange={(color) => update((d) => ({ ...d, toppers: d.toppers.map((t) => (t.id === sel.id ? { ...t, color } : t)) }))} />
                    )}
                    <div className="flex gap-2">
                      {doc.tiers > 1 && (
                        <button className="chip text-xs" onClick={() => update((d) => ({ ...d, toppers: d.toppers.map((t) => (t.id === sel.id ? { ...t, tier: (t.tier + 1) % d.tiers } : t)) }))}>ย้ายชั้น ({sel.tier + 1})</button>
                      )}
                      <button className="chip bg-pink text-xs" onClick={() => { update((d) => ({ ...d, toppers: d.toppers.filter((t) => t.id !== sel.id) })); setSelTopper(null); }}>ลบชิ้นนี้</button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ======================================== write */}
            {step === 0 && tab === "write" && (
              <>
                <Title t="เขียนบนเค้ก" />
                <input className="field" maxLength={40} placeholder="พิมพ์คำที่อยากเขียน เช่น HBD มายด์" value={doc.writing.text} onFocus={checkpoint}
                  onChange={(e) => setLive({ ...docRef.current, writing: { ...docRef.current.writing, text: e.target.value } })} />
                <Field label="ลายมือ">
                  <div className="flex flex-wrap gap-2">
                    {CAKE_FONTS.map((f) => (
                      <button key={f.id} className="chip text-sm" aria-pressed={doc.writing.font === f.id} style={{ fontFamily: `var(${f.cssVar})`, fontWeight: f.weight }} onClick={() => update((d) => ({ ...d, writing: { ...d.writing, font: f.id } }))}>{f.th}</button>
                    ))}
                  </div>
                </Field>
                <Field label="สีช็อกโกแลต / ครีม">
                  <Swatches colors={["#6B4130", "#3B2F4A", "#E5484D", "#F06292", "#FFFFFF", "#3B5BA9", "#6FA86B", "#F2C14E"]} value={doc.writing.color} onChange={(color) => update((d) => ({ ...d, writing: { ...d.writing, color } }))} />
                </Field>
                <label className="block text-sm font-bold">ขนาดตัวอักษร
                  <input type="range" min={0.5} max={1.6} step={0.05} className="mt-1 w-full accent-[#F48FB1]" value={doc.writing.size} onPointerDown={checkpoint}
                    onChange={(e) => setLive({ ...docRef.current, writing: { ...docRef.current.writing, size: Number(e.target.value) } })} />
                </label>
                <div className="sticker-sm space-y-3 bg-white p-3">
                  <p className="text-sm font-bold">ป้ายคุกกี้ตั้งบนเค้ก</p>
                  <input className="field" maxLength={14} placeholder="ชื่อเล่น หรืออายุ เช่น 25" value={doc.cookie.text} onFocus={checkpoint}
                    onChange={(e) => setLive({ ...docRef.current, cookie: { ...docRef.current.cookie, text: e.target.value } })} />
                  <Chips items={COOKIE_SHAPES} value={doc.cookie.shape} onPick={(shape) => update((d) => ({ ...d, cookie: { ...d.cookie, shape } }))} />
                  <Swatches colors={["#FFC8D6", "#FFF1C9", "#FFFFFF", "#DCE9FF", "#DDF0DA", "#E7DEFF"]} value={doc.cookie.color} onChange={(color) => update((d) => ({ ...d, cookie: { ...d.cookie, color } }))} />
                </div>
              </>
            )}

            {/* ======================================== candles */}
            {step === 0 && tab === "candle" && (
              <>
                <Title t="เทียนวันเกิด" d="ผู้รับเป่าเทียนได้จริง (ใช้ไมค์) หรือแตะค้างเพื่อเป่า" />
                <Chips items={CANDLES} value={doc.candles.kind} onPick={(kind) => update((d) => ({ ...d, candles: { ...d.candles, kind, spots: null, count: kind === "number" ? 1 : d.candles.count } }))} />
                {doc.candles.kind === "number" && (
                  <label className="block text-sm font-bold">ตัวเลข (สูงสุด 3 หลัก)
                    <input className="field mt-1" inputMode="numeric" maxLength={3} value={doc.candles.number} placeholder="เช่น 25"
                      onChange={(e) => update((d) => ({ ...d, candles: { ...d.candles, number: e.target.value.replace(/\D/g, "").slice(0, 3) } }))} />
                  </label>
                )}
                {doc.candles.kind !== "none" && doc.candles.kind !== "number" && (
                  <label className="block text-sm font-bold">จำนวน {doc.candles.count} เล่ม
                    <input type="range" min={1} max={LIMITS.candles} step={1} className="mt-1 w-full accent-[#F48FB1]" value={doc.candles.count} onPointerDown={checkpoint}
                      onChange={(e) => setLive({ ...docRef.current, candles: { ...docRef.current.candles, count: Number(e.target.value), spots: null } })} />
                  </label>
                )}
                {doc.candles.kind !== "none" && (
                  <>
                    <Field label="สีเทียน">
                      <Swatches colors={["#FFB3C7", "#8EC5FF", "#FFD166", "#8AD0B3", "#C3A6FF", "#FFFFFF", "#E5484D", "#F2C14E"]} value={doc.candles.color} onChange={(color) => update((d) => ({ ...d, candles: { ...d.candles, color } }))} />
                    </Field>
                    <div className="flex gap-2">
                      <button className="chip text-sm" aria-pressed={!manualCandles} onClick={() => { setManualCandles(false); update((d) => ({ ...d, candles: { ...d.candles, spots: null } })); }}>วางให้</button>
                      <button className="chip text-sm" aria-pressed={manualCandles} onClick={() => { setManualCandles(true); if (doc.candles.kind !== "number") update((d) => ({ ...d, candles: { ...d.candles, spots: [], count: 0 } })); }}>ปักเอง</button>
                    </div>
                    {manualCandles && <p className="text-xs text-ink-soft">แตะบนหน้าเค้กชั้นบนสุดเพื่อปักเทียน{doc.candles.kind === "number" ? "ตัวเลข" : " ทีละเล่ม"}</p>}
                  </>
                )}
                <p className="sticker-sm bg-mint p-3 text-xs">ชวนเพื่อนมาปักเทียนคนละเล่มพร้อมคำอวยพรได้ในขั้น “ส่ง”</p>
              </>
            )}

            {step === 0 && (
              <button className="btn btn-primary w-full py-3 text-lg" onClick={() => goStep(1)}>ต่อไป: รูป →</button>
            )}

            {step === 1 && <PhotoStep doc={doc} update={update} />}
            {step === 2 && <CardStep doc={doc} update={update} onFocusText={checkpoint} setLive={(d) => setLive(d)} docRef={docRef} />}
            {(step === 1 || step === 2) && (
              <div className="grid grid-cols-2 gap-2">
                <button className="btn btn-ghost whitespace-nowrap" onClick={() => goStep(step - 1)}>← ย้อนกลับ</button>
                <button className="btn btn-primary" onClick={() => goStep(step + 1)}>ต่อไป: {STEPS[step + 1]}{"\u00a0→"}</button>
              </div>
            )}
            {step === 3 && <CakeSend doc={doc} gift={gift} setGift={setGift} persist={persist} reset={reset} scene={scene} />}
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ================================================================ step 2: photo + background */
function PhotoStep({ doc, update }: { doc: CakeDoc; update: (fn: (d: CakeDoc) => CakeDoc) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    setErr(null);
    try {
      await trackMedia(async () => {
        const url = await uploadMedia(await resizeImage(f, 1024), "jpg");
        update((d) => ({ ...d, photo: url }));
      });
    } catch (e) {
      setErr("อัปโหลดรูปไม่สำเร็จ" + (e instanceof Error ? ` (${e.message})` : ""));
    } finally {
      setBusy(false);
    }
  };
  const top = tierLayout(doc).length;
  return (
    <>
      <Title t="รูปและพื้นหลัง" d="ไม่ต้องใส่ก็ได้ กดต่อไปได้เลย" />
      <Field label="รูปบนหน้าเค้ก (พิมพ์ลงแผ่นน้ำตาล)">
        {doc.photo ? (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={doc.photo} alt="" className="h-16 w-16 rounded-full border-2 border-ink object-cover" />
            <span className="flex-1 text-sm">วางบนเค้กชั้น {top} แล้ว</span>
            <button className="min-h-11 text-sm underline" onClick={() => update((d) => ({ ...d, photo: null }))}>เอาออก</button>
          </div>
        ) : (
          <label className="has-focus-visible:outline-2 has-focus-visible:outline-offset-2 btn btn-ghost w-full cursor-pointer border-dashed">
            {busy ? "กำลังอัปโหลด…" : "เพิ่มรูปบนหน้าเค้ก"}
            <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        )}
        {err && <p role="alert" className="mt-1 text-xs alert-error">{err}</p>}
      </Field>
      <Field label="แสงและฉาก">
        <SceneField scene={doc.scene} background={doc.background} onPick={(scene) => update((d) => ({ ...d, scene }))} />
      </Field>
      <Field label="สีพื้นหลัง">
        <Swatches colors={CAKE_BGS} value={doc.background} onChange={(background) => update((d) => ({ ...d, background }))} />
      </Field>
    </>
  );
}

/* ================================================================ step 3: card */
function CardStep({ doc, update, onFocusText, setLive, docRef }: {
  doc: CakeDoc; update: (fn: (d: CakeDoc) => CakeDoc) => void; onFocusText: () => void; setLive: (d: CakeDoc) => void; docRef: React.RefObject<CakeDoc>;
}) {
  const setCard = (patch: Partial<CakeDoc["card"]>) => setLive({ ...docRef.current, card: { ...docRef.current.card, ...patch } });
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
      <Title t="เขียนข้อความ" d="การ์ดให้ผู้รับอ่านก่อนเห็นเค้ก ทุกช่องไม่บังคับ" />
      <div className="sticker space-y-3 bg-white p-4">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm font-semibold">ถึง<input className="field mt-1" maxLength={60} value={doc.card.to} onFocus={onFocusText} onChange={(e) => setCard({ to: e.target.value })} placeholder="ชื่อผู้รับ" /></label>
          <label className="text-sm font-semibold">จาก<input className="field mt-1" maxLength={60} value={doc.card.from} onFocus={onFocusText} onChange={(e) => setCard({ from: e.target.value })} placeholder="ชื่อคุณ" /></label>
        </div>
        <label className="block text-sm font-semibold">การ์ด
          <textarea className="field mt-1 min-h-28 font-display" maxLength={500} value={doc.card.text} onFocus={onFocusText} onChange={(e) => setCard({ text: e.target.value })} placeholder="สุขสันต์วันเกิดนะ…" />
        </label>
        <p className="text-right text-xs text-ink-soft">{doc.card.text.length}/500</p>
      </div>
      <label className="block text-sm font-bold">ข้อความลอยบนเค้ก
        <input className="field mt-1" maxLength={28} value={doc.floating} onFocus={onFocusText} onChange={(e) => setLive({ ...docRef.current, floating: e.target.value })} placeholder="เช่น Happy Birthday!" />
      </label>
      <MusicPicker value={doc.media.music} onChange={(music) => update((d) => ({ ...d, media: { ...d.media, music } }))} />
      <VoiceRecorder value={doc.media.voice} onChange={(voice) => update((d) => ({ ...d, media: { ...d.media, voice } }))} />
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

function TitleRow({ t, count, onClear }: { t: string; count: string; onClear?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="font-display text-2xl font-bold">{t} <span className="text-sm font-normal text-ink-soft">{count}</span></h2>
      {onClear && <button className="chip btn-danger text-xs" onClick={async () => await confirmAction("ล้างทั้งหมดในหมวดนี้?") && onClear()}>ล้างหมวดนี้</button>}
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

// Match the editor's 3D outline, viewed from above with the front edge at the bottom.
const shapeOptions = SHAPES.map((shape) => {
  const points = outlineCache(shape.id).map(([x, z]) => `${(50 + x * 43).toFixed(1)}% ${(50 + z * 43).toFixed(1)}%`);
  return { ...shape, clipPath: `polygon(${points.join(",")})` };
});

function ShapePicker({ value, onPick }: { value: CakeShape; onPick: (value: CakeShape) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2 min-[420px]:grid-cols-4">
      {shapeOptions.map(({ id, th, tint, clipPath }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          className={`flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1 py-1.5 text-xs font-bold ${value === id ? "border-ink bg-ink text-white" : "border-ink/20 bg-white hover:border-ink hover:bg-lilac"}`}
          onClick={() => onPick(id)}
        >
          <span aria-hidden="true" className="grid size-10 place-items-center" style={{ clipPath, background: "#493952" }}>
            <span className="size-9" style={{ clipPath, background: tint }} />
          </span>
          {th}
        </button>
      ))}
    </div>
  );
}

function Chips<T extends string | number>({ items, value, onPick }: { items: { id: T; th: string }[]; value: T; onPick: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((it) => (
        <button key={String(it.id)} className="chip text-sm" aria-pressed={value === it.id} onClick={() => onPick(it.id)}>{it.th}</button>
      ))}
    </div>
  );
}

export function Swatches({ colors, value, onChange }: { colors: string[]; value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {colors.map((c) => (
        <button key={c} aria-label={`สี${colorName(c)}`} aria-pressed={value === c} className="swatch" style={{ background: c }} onClick={() => onChange(c)} />
      ))}
    </div>
  );
}
