"use client";
import { colorName } from "@/lib/colorName";
import { useStepHistory } from "@/lib/useStepHistory";

import { GiftSchedule } from "../GiftSendControls";
import { ChooseDraft, useDraftConflict } from "@/components/DraftConflict";
import { bindSchedule } from "@/lib/useSchedule";
import { draftKey, watchDraft, writeLocalDraft } from "@/lib/draftStorage";
import { useSchedule } from "@/lib/useSchedule";

import Link from "@/components/FeedbackLink";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { Scene as LazyScene, preload as preloadScene } from "./LazyScene";
import SceneField from "../SceneField";
import { sceneOf, storySky, type SceneKey } from "@/lib/skies";
import type { SceneHandle } from "./BouquetScene";
import Header from "../Header";
import { MusicPicker, VoiceRecorder } from "../MediaFields";
import {
  BG_COLORS, BOUQUET_SHAPES, COMBOS, FLOWERS, FLOWER_BY_KIND, FLOWER_GROUPS, PAPER_COLORS, PAPER_PATTERNS, PICK_LIMIT,
  RIBBON_COLORS, RIBBON_STYLES, SIZE_LABEL, SIZE_LIMIT,
  autoArrange, bouquetSample, emptyBouquet, flowerCount, isPick, makeStem, normalizeBouquet, pickSlot, randomBouquet, slotFor,
  type BouquetPayload, type BouquetSize, type FlowerGroup, type FlowerKind, type PaperPattern, type RibbonStyle,
  type Stem, type WrapStyle,
} from "@/lib/bouquet";
import {
  contributionStems, giftUrl, joinUrl, ownerContributions, saveErrorText, saveGift, sendGift,
  type Contribution, type GiftRow,
} from "@/lib/gifts";
import { settleMedia, trackMedia } from "@/lib/mediaBusy";
import { supabase, uploadMedia } from "@/lib/supabase";
import { composeStory, resizeImage, shareOrDownload } from "@/lib/media";
import PlanSection, { usePackage } from "../PlanSection";
import LineCardButton from "@/components/line/LineCardButton";
import { LIFF_ID } from "@/lib/liff";

const DRAFT_KEY = "pfy:bouquet-draft";
const STEPS = ["ทรงช่อ", "ดอกไม้", "ข้อความ", "ส่ง"] as const;
const NO_CONTRIBUTIONS: Contribution[] = [];

interface Draft {
  version?: string;
  step?: number;
  payload: BouquetPayload;
  giftId: string | null;
  groupMode: boolean;
}

function loadDraft(key: string): Draft | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

function removeSentDraft(key: string, id: string) {
  try {
    if (loadDraft(key)?.giftId === id) localStorage.removeItem(key);
  } catch {
    // The next visit can still check the saved gift's status on the server.
  }
}

export default function Builder() {
  const params = useSearchParams();
  const editId = params.get("edit");
  const startGroup = params.get("group") === "1";
  return <BouquetBuilder key={`${editId ?? "new"}:${startGroup}`} editId={editId} startGroup={startGroup} />;
}

function BouquetBuilder({ editId, startGroup }: { editId: string | null; startGroup: boolean }) {
  const router = useRouter();
  const scene = useRef<SceneHandle | null>(null);
  // Fetch the 3D code while the draft is still loading instead of after it.
  useEffect(() => { preloadScene(); }, []);

  const [payload, setPayloadState] = useState<BouquetPayload>(emptyBouquet);
  // the latest bouquet, readable right after an await (a save that waited for an upload must not use a stale copy)
  const payloadRef = useRef(payload);
  const setPayload = useCallback((p: BouquetPayload) => {
    payloadRef.current = p;
    setPayloadState(p);
  }, []);
  const [giftId, setGiftId] = useState<string | null>(null);
  const [gift, setGift] = useState<GiftRow | null>(null);
  const [groupMode, setGroupMode] = useState(startGroup);
  const [contributionData, setContributionData] = useState<{ giftId: string; items: Contribution[] } | null>(null);
  const contributionRequest = useRef(0);
  const contribs = groupMode && contributionData?.giftId === giftId ? contributionData.items : NO_CONTRIBUTIONS;
  const [step, setStep] = useState(0);
  const goStep = useStepHistory(step, setStep, STEPS.length);
  const [selected, setSelected] = useState<string | null>(null);
  const [pickColor, setPickColor] = useState<Partial<Record<FlowerKind, string>>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const inFlight = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const { pending, resolve } = useDraftConflict();
  const storage = useRef("");
  const conflict = useRef(false);
  useEffect(() => {
    if (ready) return watchDraft(storage.current, () => { conflict.current = true; });
  }, [ready]);

  // ---- load: edit existing gift, else local draft
  useEffect(() => {
    let active = true;
    (async () => {
      const { scoped, account } = await draftKey(DRAFT_KEY, editId);
      if (!active) return;
      storage.current = scoped;
      const draft = loadDraft(scoped);
      const id = editId ?? draft?.giftId;
      let row: GiftRow | null = null;
      let lookupFailed = false;
      if (id) {
        try {
          const { data, error } = await supabase().from("gifts").select("*").eq("id", id).eq("type", "bouquet").maybeSingle();
          row = data as GiftRow | null;
          lookupFailed = !!error;
        } catch {
          lookupFailed = true;
        }
      }
      if (!active) return;
      const changed = row?.status === "draft" && row.updated_at && draft?.giftId === row.id && draft.version !== row.updated_at;
      const keepLocal = changed && row?.updated_at ? await resolve(row.updated_at) : false;
      if (!active) return;
      bindSchedule(scoped, account, row, keepLocal ? row?.updated_at : draft?.version);

      if (row && (editId || changed)) {
        const local = !row.opened_at && (keepLocal || draft?.version === row.updated_at) && draft?.giftId === row.id ? draft : null;
        setPayload(normalizeBouquet(local?.payload ?? row.payload));
        setGiftId(row.id);
        setGift(row);
        setGroupMode(local?.groupMode ?? row.group_mode);
        setStep(row.status === "sent" ? 3 : local?.step ?? 1);
      } else if (editId) {
        setError(lookupFailed ? "โหลดช่อดอกไม้ไม่สำเร็จ ลองรีโหลดหน้าอีกครั้ง" : "ไม่พบช่อดอกไม้นี้ในของขวัญของฉัน");
      } else if (row?.status === "sent") {
        removeSentDraft(storage.current, row.id);
      } else if (draft && (!id || row || lookupFailed)) {
        setStep(draft.step ?? 0);
        setPayload(normalizeBouquet(draft.payload));
        setGiftId(row?.id ?? (lookupFailed ? draft.giftId : null));
        setGift(row);
        setGroupMode(startGroup || draft.groupMode);
      }

      setReady(true);
    })().catch(() => {
      if (active) setError("เปิดแบบร่างไม่ได้ กรุณาตรวจการเชื่อมต่อแล้วลองอีกครั้ง");
    });
    return () => { active = false; };
  }, [editId, startGroup, setPayload, resolve]);

  // ---- autosave draft locally
  useEffect(() => {
    if (!ready || (editId && !gift) || conflict.current) return;
    if (gift?.status === "sent" && (!editId || gift.opened_at)) removeSentDraft(storage.current, gift.id);
    else writeLocalDraft(storage.current, { payload, giftId, groupMode, step, version: gift?.updated_at });
  }, [payload, giftId, groupMode, ready, editId, gift, step]);

  // ---- friends' flowers (group mode)
  const refreshContribs = useCallback(async () => {
    if (!giftId || !groupMode) return;
    const request = ++contributionRequest.current;
    const items = await ownerContributions(giftId);
    if (request === contributionRequest.current) setContributionData({ giftId, items });
  }, [giftId, groupMode]);
  useEffect(() => {
    void refreshContribs();
  }, [refreshContribs]);

  const limit = SIZE_LIMIT[payload.wrap.size];
  const update = (fn: (p: BouquetPayload) => BouquetPayload) => setPayload(fn(payloadRef.current));
  const setWrap = (patch: Partial<BouquetPayload["wrap"]>) =>
    update((p) => {
      const wrap = { ...p.wrap, ...patch };
      let room = SIZE_LIMIT[wrap.size];
      let stems = wrap.size === p.wrap.size ? p.stems : p.stems.filter((s) => isPick(s) || room-- > 0);
      if (wrap.style !== p.wrap.style) stems = autoArrange(stems, wrap.style);
      return { ...p, wrap, stems };
    });
  const setStems = (fn: (s: Stem[]) => Stem[]) => update((p) => ({ ...p, stems: fn(p.stems) }));

  const countOf = (kind: FlowerKind) => payload.stems.filter((s) => s.kind === kind).length;
  /** Put flowers and decorations in their next free places, as far as there is room. */
  const addStems = (list: Stem[]) => setStems((s) => {
    const out = [...s], { style } = payload.wrap;
    for (const stem of list) {
      const flowers = flowerCount(out), picks = out.length - flowers;
      if (isPick(stem) ? picks < PICK_LIMIT : flowers < limit) out.push(isPick(stem) ? pickSlot(stem, picks, style) : slotFor(stem, flowers, limit, style));
    }
    return out;
  });
  const addFlower = (kind: FlowerKind, color?: string) =>
    addStems([makeStem(kind, color ?? pickColor[kind] ?? FLOWER_BY_KIND[kind].colors[0])]);
  const removeFlower = (kind: FlowerKind) =>
    setStems((s) => {
      const i = s.map((x) => x.kind).lastIndexOf(kind);
      return i < 0 ? s : s.filter((_, j) => j !== i);
    });

  const sel = payload.stems.find((s) => s.id === selected) ?? null;
  const cycleFlower = (offset: number) => {
    const stems = payload.stems;
    const index = sel ? stems.indexOf(sel) : -1;
    setSelected(stems[(index + offset + stems.length) % stems.length].id);
  };
  const patchSel = (patch: Partial<Stem>) => setStems((s) => s.map((x) => (x.id === selected ? { ...x, ...patch } : x)));

  const showSample = step === 0 && payload.stems.length === 0 && contribs.length === 0;
  const viewBouquet = useMemo<BouquetPayload>(
    () => {
      if (showSample) return { ...payload, stems: bouquetSample(payload.wrap.size, payload.wrap.style) };
      if (!contribs.length) return payload;
      return { ...payload, stems: [...payload.stems, ...contributionStems(contribs, flowerCount(payload.stems), payload.wrap)] };
    },
    [payload, contribs, showSample],
  );

  const canSend = payload.stems.length + contribs.length > 0;

  const receiveSentGift = (row: GiftRow) => {
    removeSentDraft(storage.current, row.id);
    setGift(row);
  };

  // ---- persistence to Supabase
  const persist = async () => {
    await settleMedia(); // a voice note / photo still uploading must make it into the gift
    const p = payloadRef.current;
    if (conflict.current) throw new Error("ร่างเปลี่ยนในอีกแท็บ กรุณาโหลดใหม่ก่อนส่ง");
    const draftOnly = gift?.status !== "sent";
    const row = await saveGift(giftId, "bouquet", p, {
      sender_name: p.card.from.trim().slice(0, 60),
      recipient_name: p.card.to.trim().slice(0, 60),
      group_mode: groupMode,
    }, draftOnly, gift?.updated_at);
    setGiftId(row.id);
    if (row.status === "sent") {
      if (draftOnly) {
        setPayload(row.payload);
        setGroupMode(row.group_mode);
      }
      receiveSentGift(row);
    } else {
      // Keep the server id even if the tab closes while the send RPC is pending.
      writeLocalDraft(storage.current, { payload: payloadRef.current, giftId: row.id, groupMode, step, version: row.updated_at });
      setGift(row);
    }
    return row;
  };

  const run = async (label: string, fn: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(label);
    setError(null);
    try {
      await fn();
    } catch (e) {
      console.error(e);
      setError(saveErrorText(e));
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  };

  if (pending) return <ChooseDraft conflict={pending} />;
  if (!ready || (editId && !gift)) {
    return (
      <div className="flex min-h-dvh flex-col">
        <Header compact />
        {error && <button className="btn btn-ghost" onClick={() => location.reload()}>ลองอีกครั้ง</button>}
        <p className="py-12 text-center text-sm text-ink-soft" role="status">{error ?? "กำลังโหลดแบบร่าง…"}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Header compact />
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-0 overflow-x-hidden lg:grid-cols-[minmax(0,1fr)_440px]">
        {/* ---------- 3D stage */}
        <section className="relative h-[52vh] min-h-[340px] lg:sticky lg:top-0 lg:h-[calc(100dvh-56px)]">
          <LazyScene
            handle={scene}
            bouquet={viewBouquet}
            editable={!showSample}
            selectedId={sel?.id ?? null}
            onSelect={setSelected}
            onMove={(id, theta, r) => setStems((s) => s.map((x) => (x.id === id ? { ...x, theta, r } : x)))}
            className="h-full w-full touch-none"
          />
          {payload.floating && (
            <p className={`font-display pointer-events-none absolute inset-x-0 top-4 text-center text-2xl font-bold ${sceneOf(payload).dark ? "text-white" : "drop-shadow-[0_2px_0_white]"}`}>
              {payload.floating}
            </p>
          )}
          {showSample && (
            <p className="pointer-events-none absolute inset-x-0 bottom-4 px-3 text-center text-sm text-ink-soft">
              ตัวอย่างทรงช่อ · เลือกดอกไม้ของคุณในขั้นที่ 2
            </p>
          )}
          {payload.stems.length > 0 && !sel && step === 1 && (
            <button className="chip absolute left-3 top-3 min-h-11 bg-white" onClick={() => cycleFlower(1)}>
              เลือกทีละดอก
            </button>
          )}
          {payload.stems.length > 0 && !sel && (
            <p className="pointer-events-none absolute inset-x-0 bottom-3 px-3 text-center text-xs text-ink-soft">
              แตะดอกไม้เพื่อแก้ไข · ลากเพื่อย้ายตำแหน่ง · ลากพื้นที่ว่างเพื่อหมุนดู
            </p>
          )}
          {sel && (
            <div className="sticker-sm pop-in absolute inset-x-3 bottom-3 mx-auto max-w-md bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  {payload.stems.length > 1 && <button className="h-11 w-11 text-xl" aria-label="ดอกก่อนหน้า" onClick={() => cycleFlower(-1)}>‹</button>}
                  <b className="text-sm">{FLOWER_BY_KIND[sel.kind].th} {payload.stems.indexOf(sel) + 1}/{payload.stems.length}</b>
                  {payload.stems.length > 1 && <button className="h-11 w-11 text-xl" aria-label="ดอกถัดไป" onClick={() => cycleFlower(1)}>›</button>}
                </div>
                <button className="min-h-11 px-2 text-sm underline" onClick={() => setSelected(null)}>เสร็จ</button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {FLOWER_BY_KIND[sel.kind].colors.map((c) => (
                  <button key={c} aria-label={`สี${colorName(c)}`} aria-pressed={sel.color === c} className="swatch h-7 w-7" style={{ background: c }} onClick={() => patchSel({ color: c })} />
                ))}
                <span className="mx-1 h-6 w-px bg-ink/20" />
                <button className="chip text-sm" onClick={() => patchSel({ scale: Math.max(0.6, sel.scale - 0.1) })}>เล็กลง</button>
                <button className="chip text-sm" onClick={() => patchSel({ scale: Math.min(1.5, sel.scale + 0.1) })}>ใหญ่ขึ้น</button>
                <button className="chip text-sm" onClick={() => patchSel({ lift: Math.min(0.35, sel.lift + 0.06) })}>ยกขึ้น</button>
                <button className="chip text-sm" onClick={() => patchSel({ lift: Math.max(-0.3, sel.lift - 0.06) })}>กดลง</button>
                <button
                  className="chip bg-pink text-sm"
                  onClick={() => {
                    setStems((s) => s.filter((x) => x.id !== selected));
                    setSelected(null);
                  }}
                >
                  ลบ
                </button>
              </div>
            </div>
          )}
        </section>

        {/* ---------- panel */}
        <aside className="min-w-0 border-t-2 border-ink bg-paper lg:border-l-2 lg:border-t-0">
          <nav className="sticky top-0 z-10 grid grid-cols-4 gap-2 border-b-2 border-dashed border-ink/20 bg-paper p-3">
            {STEPS.map((label, i) => (
              <button
                key={label}
                aria-current={step === i ? "step" : undefined}
                onClick={() => goStep(i)}
                className={`rounded-2xl border-2 border-ink px-1 py-1.5 text-xs font-bold sm:text-sm ${step === i ? "bg-ink text-white" : i < step ? "bg-mint" : "bg-white"}`}
              >
                <span className="block text-xs opacity-70">ขั้น {i + 1}</span>
                {label}
              </button>
            ))}
          </nav>

          <div className="space-y-6 p-4 sm:p-5">
            {step === 0 && <WrapStep payload={payload} setWrap={setWrap} setBg={(c) => update((p) => ({ ...p, background: c }))} setScene={(scene) => update((p) => ({ ...p, scene }))} />}

            {step === 1 && (
              <FlowerStep
                payload={payload}
                limit={limit}
                countOf={countOf}
                addFlower={addFlower}
                removeFlower={removeFlower}
                pickColor={pickColor}
                setPickColor={(k, c) => setPickColor((p) => ({ ...p, [k]: c }))}
                random={() => setStems((s) => [...randomBouquet(payload.wrap.size, payload.wrap.style), ...s.filter(isPick)])}
                arrange={() => setStems((s) => autoArrange(s, payload.wrap.style))}
                clear={() => { if (confirm("นำดอกไม้ทุกก้านออกจากช่อนี้?")) setStems(() => []); }}
                addCombo={(kinds) => addStems(kinds.flatMap((k) => (FLOWER_BY_KIND[k].group === "pick" ? [k] : [k, k])).map((k) => makeStem(k, FLOWER_BY_KIND[k].colors[0])))}
              />
            )}

            {step === 2 && <MessageStep payload={payload} update={update} />}

            {step === 3 && (
              <SendStep
                payload={payload}
                gift={gift}
                groupMode={groupMode}
                setGroupMode={setGroupMode}
                contribs={contribs}
                refreshContribs={refreshContribs}
                canSend={canSend}
                busy={busy}
                persist={persist}
                run={run}
                onSent={receiveSentGift}
                setGift={setGift}
                scene={scene}
                resetDraft={() => {
                  if (editId) {
                    router.push("/bouquet");
                    return;
                  }
                  setPayload(emptyBouquet());
                  setGiftId(null);
                  setGift(null);
                  setContributionData(null);
                  setGroupMode(startGroup);
                  setSelected(null);
                  setPickColor({});
                  setError(null);
                  setStep(0);
                }}
              />
            )}

            {error && <p className="sticker-sm bg-pink p-3 text-sm">{error}</p>}

            <div className="flex justify-between gap-3 pt-2">
              <button className="btn btn-ghost whitespace-nowrap" disabled={step === 0} onClick={() => goStep(step - 1)}>← ย้อนกลับ</button>
              {step < 3 && (
                <button className="btn btn-primary" onClick={() => goStep(step + 1)}>ต่อไป: {STEPS[step + 1]}{"\u00a0→"}</button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ========================================================== step 1: wrap */
const WRAP_TABS = { shape: "ทรง", paper: "กระดาษ", ribbon: "ริบบิ้น", scene: "บรรยากาศ" } as const;
type WrapTab = keyof typeof WRAP_TABS;

/** A row of tabs that all fit across a 390 px screen. */
function Tabs<T extends string>({ label, items, value, onChange }: { label: string; items: Record<T, string>; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-full border-2 border-ink bg-white p-1">
      {(Object.entries(items) as [T, string][]).map(([key, text]) => (
        <button key={key} aria-pressed={value === key} className={`min-h-11 rounded-full px-1 text-sm font-bold ${value === key ? "bg-ink text-white" : ""}`} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}
function Chips<T extends string>({ items, value, onChange }: { items: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map(([key, text]) => <button key={key} className="chip min-h-11" aria-pressed={value === key} onClick={() => onChange(key)}>{text}</button>)}
    </div>
  );
}

function WrapStep({ payload, setWrap, setBg, setScene }: {
  payload: BouquetPayload; setWrap: (p: Partial<BouquetPayload["wrap"]>) => void; setBg: (c: string) => void;
  setScene: (scene: SceneKey) => void;
}) {
  const [tab, setTab] = useState<WrapTab>("shape");
  const w = payload.wrap;
  const styles = Object.entries(BOUQUET_SHAPES) as [WrapStyle, (typeof BOUQUET_SHAPES)[WrapStyle]][];
  return (
    <>
      <div>
        <h2 className="font-display text-2xl font-bold">เลือกทรงช่อ</h2>
        <p className="text-sm text-ink-soft">สลับทรงเพื่อจัดดอกไม้ที่เลือกไว้ให้เข้าทรงใหม่</p>
      </div>
      <Tabs label="หมวดการห่อ" items={WRAP_TABS} value={tab} onChange={setTab} />
      {tab === "shape" && <>
      <Group title="ทรง">
        <div className="grid grid-cols-2 gap-2">
          {styles.map(([style, { label, detail }]) => (
            <button
              key={style}
              className={`min-h-16 rounded-2xl border-2 border-ink px-3 py-2 text-left ${w.style === style ? "bg-ink text-white" : "bg-white hover:bg-mint"}`}
              aria-pressed={w.style === style}
              aria-label={label}
              aria-describedby={`bouquet-shape-${style}`}
              onClick={() => setWrap({ style })}
            >
              <span className="block text-sm font-bold">{label}</span>
              <span id={`bouquet-shape-${style}`} className="mt-0.5 block text-xs opacity-80">{detail}</span>
            </button>
          ))}
        </div>
      </Group>
      <Group title="ขนาด">
        <div className="grid grid-cols-3 gap-2">
          {(["s", "m", "l"] as BouquetSize[]).map((s) => (
            <button key={s} className="chip py-2" aria-pressed={w.size === s} onClick={() => setWrap({ size: s })}>
              {SIZE_LABEL[s]}
              <span className="block text-xs font-normal opacity-70">{SIZE_LIMIT[s]} ก้าน</span>
            </button>
          ))}
        </div>
      </Group>
      </>}
      {tab === "paper" && (w.style === "handTied" ? (
        <p className="sticker-sm bg-white p-4 text-sm">ช่อมัดมือไม่ใช้กระดาษห่อ เลือกทรงอื่นเพื่อแต่งกระดาษ</p>
      ) : <>
        <Group title={w.style === "bag" ? "สีตะกร้า" : "สีกระดาษด้านนอก"}>
          <Swatches colors={PAPER_COLORS} value={w.paper} onChange={(paper) => setWrap({ paper })} />
        </Group>
        {w.style !== "bag" && (
          <Group title="ลายกระดาษ">
            <Chips<PaperPattern> items={Object.entries(PAPER_PATTERNS) as [PaperPattern, string][]} value={w.pattern} onChange={(pattern) => setWrap({ pattern })} />
          </Group>
        )}
        <Group title={w.style === "bag" ? "สีผ้ารองในตะกร้า" : "สีกระดาษด้านใน"}>
          <button className="chip mb-2 min-h-11" aria-pressed={!w.inner} onClick={() => setWrap({ inner: undefined })}>เข้ากับด้านนอก</button>
          <Swatches colors={PAPER_COLORS} value={w.inner ?? ""} onChange={(inner) => setWrap({ inner })} />
        </Group>
      </>)}
      {tab === "ribbon" && <>
        <Group title="แบบโบ">
          <Chips<RibbonStyle> items={Object.entries(RIBBON_STYLES) as [RibbonStyle, string][]} value={w.bow ?? "bow"} onChange={(bow) => setWrap({ bow })} />
        </Group>
        <Group title="สีริบบิ้น">
          <Swatches colors={RIBBON_COLORS} value={w.ribbon} onChange={(ribbon) => setWrap({ ribbon })} />
        </Group>
      </>}
      {tab === "scene" && <>
        <Group title="แสงและฉาก">
          <SceneField scene={payload.scene} background={payload.background} onPick={setScene} />
        </Group>
        <Group title="สีพื้นหลัง">
          <Swatches colors={BG_COLORS} value={payload.background} onChange={setBg} />
        </Group>
      </>}
    </>
  );
}

/* ========================================================== step 2: flowers */
function FlowerStep(props: {
  payload: BouquetPayload; limit: number; countOf: (k: FlowerKind) => number;
  addFlower: (k: FlowerKind, c?: string) => void; removeFlower: (k: FlowerKind) => void;
  pickColor: Partial<Record<FlowerKind, string>>; setPickColor: (k: FlowerKind, c: string) => void;
  random: () => void; arrange: () => void; clear: () => void; addCombo: (k: FlowerKind[]) => void;
}) {
  const { payload, limit } = props;
  const n = flowerCount(payload.stems), picks = payload.stems.length - n;
  const [tab, setTab] = useState<FlowerGroup>("main");
  const list = FLOWERS.filter((f) => f.group === tab);
  const full = tab === "pick" ? picks >= PICK_LIMIT : n >= limit;
  return (
    <>
      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold">เลือกดอกไม้</h2>
          <p className="text-sm text-ink-soft">แตะดอกในช่อเพื่อเปลี่ยนสี ขนาด หรือลากย้าย</p>
        </div>
        <span className="font-display text-lg font-bold">{n}/{limit}</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full border-2 border-ink bg-white">
        <div className="h-full bg-pink-deep transition-all" style={{ width: `${(n / limit) * 100}%` }} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="chip bg-butter" onClick={props.random}>สุ่มช่อให้หน่อย</button>
        <button className="chip" onClick={props.arrange} disabled={!payload.stems.length}>จัดเรียงใหม่</button>
        <button className="chip btn-danger" onClick={props.clear} disabled={!payload.stems.length}>ล้าง</button>
      </div>

      <Group title="ดอกไม้บอกความหมาย">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {COMBOS.map((c) => (
            <button key={c.name} onClick={() => props.addCombo(c.kinds)} className="sticker-sm shrink-0 bg-lilac px-3 py-2 text-left text-sm" disabled={n >= limit}>
              <b>{c.name}</b>
              <span className="block text-xs text-ink-soft">{c.kinds.map((k) => FLOWER_BY_KIND[k].th).join(" + ")}</span>
            </button>
          ))}
        </div>
      </Group>

      <Tabs label="ประเภทดอกไม้" items={FLOWER_GROUPS} value={tab} onChange={setTab} />
      {tab === "pick" && <p className="text-sm text-ink-soft">ปักเพิ่มได้ {PICK_LIMIT} ชิ้น ไม่นับรวมกับดอกไม้ · ใส่แล้ว {picks}/{PICK_LIMIT}</p>}

      <ul className="space-y-2">
        {list.map((f) => {
          const c = props.countOf(f.kind);
          const color = props.pickColor[f.kind] ?? f.colors[0];
          return (
            <li key={f.kind} className="sticker-sm bg-white p-2.5">
              <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/flowers/${f.kind}.webp`} alt="" width={64} height={64} loading="lazy" className="h-16 w-16 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="font-bold">{f.th}</div>
                <div className="truncate text-xs text-ink-soft">{f.meaning}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <button className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink bg-white font-bold disabled:opacity-30" disabled={!c} onClick={() => props.removeFlower(f.kind)} aria-label={`ลด${f.th}`}>−</button>
                <span className="w-5 text-center font-bold">{c}</span>
                <button className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink bg-ink font-bold text-white disabled:opacity-30" disabled={full} onClick={() => props.addFlower(f.kind, color)} aria-label={`เพิ่ม${f.th}`}>+</button>
              </div>
              </div>
                {f.colors.length > 1 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {f.colors.map((col) => (
                      <button key={col} aria-label={`${f.th} สี${colorName(col)}`} aria-pressed={color === col} className="swatch h-6 w-6 shrink-0 border-[1.5px]" style={{ background: col }} onClick={() => props.setPickColor(f.kind, col)} />
                    ))}
                  </div>
                )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/* ========================================================== step 3: message */
function MessageStep({ payload, update }: { payload: BouquetPayload; update: (fn: (p: BouquetPayload) => BouquetPayload) => void }) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const card = payload.card;
  const setCard = (patch: Partial<BouquetPayload["card"]>) => update((p) => ({ ...p, card: { ...p.card, ...patch } }));
  const setMedia = (patch: Partial<BouquetPayload["media"]>) => update((p) => ({ ...p, media: { ...p.media, ...patch } }));

  const addPhotos = async (files: FileList | null) => {
    const list = Array.from(files ?? []).slice(0, 3 - payload.media.photos.length);
    if (!list.length) return;
    setUploading(true);
    setErr(null);
    try {
      // pending until the URLs are in the bouquet, so sending meanwhile waits for them
      await trackMedia(async () => {
        const urls: string[] = [];
        for (const f of list) urls.push(await uploadMedia(await resizeImage(f), "jpg"));
        update((p) => ({ ...p, media: { ...p.media, photos: [...p.media.photos, ...urls].slice(0, 3) } }));
      });
    } catch {
      setErr("อัปโหลดรูปไม่สำเร็จ");
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <div>
        <h2 className="font-display text-2xl font-bold">เขียนความรู้สึก</h2>
        <p className="text-sm text-ink-soft">ผู้รับจะได้อ่านการ์ดก่อนเห็นช่อดอกไม้ ทุกช่องไม่บังคับ</p>
      </div>
      <div className="sticker bg-white p-4">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm font-semibold">ถึง
            <input className="field mt-1" maxLength={60} value={card.to} onChange={(e) => setCard({ to: e.target.value })} placeholder="ชื่อผู้รับ" />
          </label>
          <label className="text-sm font-semibold">จาก
            <input className="field mt-1" maxLength={60} value={card.from} onChange={(e) => setCard({ from: e.target.value })} placeholder="ชื่อคุณ" />
          </label>
        </div>
        <label className="mt-3 block text-sm font-semibold">ข้อความในการ์ด
          <textarea className="field mt-1 min-h-32 font-display text-base" maxLength={600} value={card.text} onChange={(e) => setCard({ text: e.target.value })} placeholder="สุขสันต์วันเกิดนะ…" />
        </label>
        <p className="text-right text-xs text-ink-soft">{card.text.length}/600</p>
      </div>

      <Group title="ข้อความลอยเหนือช่อ">
        <input className="field" maxLength={40} value={payload.floating} onChange={(e) => update((p) => ({ ...p, floating: e.target.value }))} placeholder="เช่น Happy Birthday!" />
      </Group>

      <Group title={`รูปภาพ (${payload.media.photos.length}/3)`}>
        <div className="flex flex-wrap gap-2">
          {payload.media.photos.map((u) => (
            <div key={u} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="h-20 w-20 rounded-xl border-2 border-ink object-cover" />
              <button className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full border-2 border-ink bg-white text-xs" aria-label="ลบรูป" onClick={() => setMedia({ photos: payload.media.photos.filter((x) => x !== u) })}>✕</button>
            </div>
          ))}
          {payload.media.photos.length < 3 && (
            <label className="has-focus-visible:outline-2 has-focus-visible:outline-offset-2 grid h-20 w-20 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-ink bg-white text-2xl">
              +
              <input type="file" aria-label="เพิ่มรูป" accept="image/*" multiple className="sr-only" onChange={(e) => { void addPhotos(e.target.files); e.target.value = ""; }} />
            </label>
          )}
        </div>
      </Group>

      <MusicPicker value={payload.media.music ?? null} onChange={(music) => setMedia({ music })} />

      <VoiceRecorder value={payload.media.voice} onChange={(voice) => setMedia({ voice })} />
      {uploading && <p className="text-sm text-ink-soft">กำลังอัปโหลด…</p>}
      {err && <p className="text-sm text-ink">{err}</p>}
    </>
  );
}

/* ========================================================== step 4: send */
function SendStep(props: {
  payload: BouquetPayload; gift: GiftRow | null; groupMode: boolean; setGroupMode: (v: boolean) => void;
  contribs: Contribution[]; refreshContribs: () => Promise<void>; canSend: boolean; busy: string | null;
  persist: () => Promise<GiftRow>; run: (label: string, fn: () => Promise<void>) => Promise<void>;
  onSent: (g: GiftRow) => void; setGift: (g: GiftRow) => void; scene: React.RefObject<SceneHandle | null>; resetDraft: () => void;
}) {
  const { gift, groupMode, busy } = props;
  const pkg = usePackage(gift);
  const schedule = useSchedule();
  const { when } = schedule;
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState<"join" | "gift" | null>(null);
  const [copyNotice, setCopyNotice] = useState(false);
  const inviteField = useRef<HTMLInputElement>(null);
  const giftField = useRef<HTMLInputElement>(null);
  const sent = gift?.status === "sent";
  const link = gift && sent ? giftUrl(gift.slug) : null;
  const invite = gift?.group_mode && groupMode && !sent ? joinUrl(gift.group_token) : null;

  useEffect(() => {
    if (!link) return;
    let active = true;
    QRCode.toDataURL(link, { margin: 1, width: 360, color: { dark: "#3B2F4A", light: "#FFFFFF" } })
      .then((image) => { if (active) setQr(image); })
      .catch(() => { if (active) setQr(null); });
    return () => { active = false; };
  }, [link]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async (text: string, key: "join" | "gift") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyNotice(false);
      setCopied(key);
    } catch {
      const input = (key === "join" ? inviteField : giftField).current;
      input?.focus();
      input?.select();
      setCopied(null);
      setCopyNotice(true);
    }
  };

  const share = async (url: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ url, text: "มีของขวัญมาให้" });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    await copy(url, "gift");
  };

  const send = () =>
    props.run("send", async () => {
      const unlock = schedule.confirmTime();
      const row = await props.persist();
      if (row.status === "sent") return;
      const published = await sendGift(row.id, unlock, row.updated_at);
      setCopyNotice(false);
      props.onSent(published);
    });

  const saveEdits = () => props.run("save", async () => void (await props.persist()));

  const saveImage = () =>
    props.run("image", async () => {
      const png = await props.scene.current?.snapshot();
      if (!png) throw new Error("ยังโหลดช่อไม่เสร็จ");
      const story = await composeStory(png, props.payload.background, props.payload.floating || (props.payload.card.to ? `ถึง ${props.payload.card.to}` : ""), storySky(props.payload));
      await shareOrDownload(story, "presentmellow-bouquet.png");
    });
  const saveVideo = () =>
    props.run("video", async () => {
      const v = await props.scene.current?.recordSpin(4);
      if (!v) throw new Error("เบราว์เซอร์นี้อัดวิดีโอไม่ได้ ลองดาวน์โหลดรูปแทน");
      await shareOrDownload(v.blob, `presentmellow-bouquet.${v.ext}`);
    });

  const lineShare = link ? `https://line.me/R/msg/text/?${encodeURIComponent(`มีของขวัญมาให้ ${link}`)}` : "#";

  return (
    <>
      <div>
        <h2 className="font-display text-2xl font-bold">{sent ? "ส่งแล้ว!" : "พร้อมส่งแล้ว"}</h2>
        {!sent && <p className="text-sm text-ink-soft">เลือกว่าจะชวนเพื่อนช่วยกัน หรือส่งเลย</p>}
      </div>

      {/* --- group gift */}
      {!sent && (
        <div className="sticker bg-mint p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" className="mt-1 h-5 w-5 accent-[#3B2F4A]" checked={groupMode} disabled={!!busy} onChange={(e) => props.setGroupMode(e.target.checked)} />
            <span>
              <b>ชวนเพื่อนช่วยกันทำ</b>
              <span className="block text-sm text-ink-soft">เพื่อนแต่ละคนเลือกดอกไม้ 1 ดอก + เขียนข้อความของตัวเอง ผู้รับจะเห็นว่าดอกไหนมาจากใคร</span>
            </span>
          </label>
          {groupMode && (
            <div className="mt-3 space-y-2">
              {invite ? (
                <>
                  <div className="flex gap-2">
                    <input ref={inviteField} aria-label="ลิงก์ชวนเพื่อน" readOnly className="field min-w-0 text-sm" value={invite} />
                    <button className="btn btn-ghost shrink-0" onClick={() => copy(invite, "join")}>{copied === "join" ? "คัดลอกแล้ว" : "คัดลอก"}</button>
                  </div>
                  <LineCardButton link={invite} invite />
                  <div className="flex items-center justify-between text-sm">
                    <span>เพื่อนใส่ดอกไม้แล้ว <b>{props.contribs.length}</b> คน{props.contribs.length > 0 && `: ${props.contribs.map((c) => c.name).join(", ")}`}</span>
                    <button className="underline" onClick={() => props.refreshContribs()}>รีเฟรช</button>
                  </div>
                </>
              ) : (
                <button className="btn btn-ghost w-full" disabled={!!busy} onClick={() => props.run("group", async () => void (await props.persist()))}>
                  {busy === "group" ? "กำลังสร้าง…" : "สร้างลิงก์ชวนเพื่อน"}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <PlanSection gift={gift} plan={pkg} persist={props.persist} setGift={props.setGift} run={props.run} busy={busy} disabled={!props.canSend} />

      {/* --- schedule */}
      {!sent && (
        <GiftSchedule schedule={schedule} disabled={!!busy} groupHint={groupMode ? "เพื่อนยังใส่ดอกไม้เพิ่มได้จนถึงเวลานั้น" : undefined} />
      )}

      {!sent && !pkg.needsPayment && (
        <button className="btn btn-primary w-full py-3 text-lg" disabled={!props.canSend || !!busy} onClick={send}>
          {busy === "send" ? "กำลังส่ง…" : !props.canSend ? "ใส่ดอกไม้ก่อนนะ" : when === "later" ? "สร้างลิงก์ตั้งเวลา" : `สร้างลิงก์ของขวัญ (${pkg.paid ? pkg.paid.name + " " : "ฟรี "}${pkg.duration})`}
        </button>
      )}

      {/* --- result */}
      {sent && link && gift && (
        <div className="sticker pop-in space-y-3 bg-white p-4 text-center">
          {qr && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt="QR ของขวัญ" className="mx-auto w-44 rounded-xl border-2 border-ink" />
          )}
          <div className="flex gap-2">
            <input ref={giftField} aria-label="ลิงก์สำหรับผู้รับ" readOnly className="field min-w-0 text-sm" value={link} />
            <button className="btn btn-primary shrink-0" onClick={() => copy(link, "gift")}>{copied === "gift" ? "คัดลอกแล้ว" : "คัดลอก"}</button>
          </div>
          <LineCardButton link={link} />
          <div className="grid grid-cols-2 gap-2">
            <a className={`btn ${LIFF_ID ? "btn-ghost" : "bg-[#06C755] text-ink"}`} href={lineShare} target="_blank" rel="noreferrer">{LIFF_ID ? "ส่งเป็นข้อความ LINE" : "ส่งทาง LINE"}</a>
            <button className="btn btn-ghost" onClick={() => share(link)}>แชร์…</button>
          </div>
          <a className="inline-flex min-h-11 items-center text-sm underline" href={link} target="_blank" rel="noreferrer">เปิดลิงก์แบบผู้รับ</a>
          {gift.unlock_at && new Date(gift.unlock_at) > new Date() && (
            <p className="text-sm">เปิดได้ตั้งแต่ <b>{new Date(gift.unlock_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</b></p>
          )}
          {gift.expires_at && <p className="text-xs text-ink-soft">ลิงก์เปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p>}
          <p className="text-xs text-ink-soft">แก้ไขช่อได้จนกว่าผู้รับจะเปิด · ดูการตอบกลับได้ที่ <Link href="/my" className="underline">ของขวัญของฉัน</Link></p>
          {!gift.opened_at && (
            <button className="btn btn-ghost w-full" disabled={!!busy} onClick={saveEdits}>{busy === "save" ? "กำลังบันทึก…" : "บันทึกการแก้ไขล่าสุด"}</button>
          )}
          <button className="min-h-11 text-sm underline" disabled={!!busy} onClick={props.resetDraft}>ทำช่อใหม่</button>
        </div>
      )}
      {copyNotice && <p role="status" className="text-sm text-ink-soft">เลือกข้อความในช่องลิงก์ไว้แล้ว ใช้คำสั่งคัดลอกของเบราว์เซอร์ได้เลย</p>}

      {/* --- save media */}
      <Group title="บันทึกเก็บไว้ / ลง IG Story">
        <div className="grid grid-cols-2 gap-2">
          <button className="btn btn-ghost" disabled={!!busy || !props.canSend} onClick={saveImage}>{busy === "image" ? "กำลังบันทึก…" : "ดาวน์โหลดรูป"}</button>
          <button className="btn btn-ghost" disabled={!!busy || !props.canSend} onClick={saveVideo}>{busy === "video" ? "กำลังอัด 4 วิ…" : "ดาวน์โหลดวิดีโอหมุน"}</button>
        </div>
      </Group>
    </>
  );
}

/* ========================================================== bits */
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-bold">{title}</h3>
      {children}
    </section>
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
