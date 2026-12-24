"use client";
import { confirmAction } from "@/components/ConfirmModal";
import { colorName } from "@/lib/colorName";
import { useStepHistory } from "@/lib/useStepHistory";
import MoveControls from "../MoveControls";

import Link from "@/components/FeedbackLink";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import BoothPreview, { BoothSketch } from "./BoothPreview";
import { preload as preloadBooth } from "./LazyBooth";
import Samples from "./Samples";
import { MusicPicker, VoiceRecorder } from "../MediaFields";
import SceneField from "../SceneField";
import Tabs from "../Tabs";
import { Parts } from "../christmas/Decor";
import StripEditor, { type Tool } from "./StripEditor";
import {
  BOOTHS, BOOTH_BY_ID, BOOTH_GROUPS, EDGES, FILTERS, FONTS, FRAMES, LIGHTS, TRIMS, INK_COLORS, LAYOUTS, LAYOUT_BY_ID, PAPER_COLORS, PATTERNS, STAMP_SHAPES, STAMP_WORDS,
  applyBooth, applyLayout, itemId, mergeShots, newStrip, type BoothId, type StripDoc,
} from "@/lib/strip";
import { STICKERS, STICKER_PACKS, stickerDataUrl, type StickerPack } from "@/lib/stickers";
import { doodle } from "@/lib/doodles";
import { outline } from "@/lib/stripArt";
import { skyCss } from "@/lib/skies";
import { exportPNG, exportStory, exportVideo, exportWallpaper } from "@/lib/stripExport";
import { giftUrl, joinUrl, type GiftRow } from "@/lib/gifts";
import { useBoothRoom } from "@/lib/boothRoom";
import { supabase, uploadMedia } from "@/lib/supabase";
import { settleMedia } from "@/lib/mediaBusy";
import { useGiftDraft } from "@/lib/useGiftDraft";
import PlanSection, { usePackage } from "../PlanSection";
import { GiftEditorPending, GiftLinkField, GiftSchedule, GiftShare, useGiftSend } from "../GiftSendControls";
import LineBoothButtons from "../line/LineBoothButtons";
import { resizeImage, shareOrDownload } from "@/lib/media";

const Camera = dynamic(() => import("./Camera"), { ssr: false });

const DRAFT_KEY = "pfy:booth-draft";
const STEPS = ["เลือกตู้", "แต่ง", "ข้อความ", "ส่ง"] as const;
const MAX_STICKERS = 40;
const PAGE = "#FFF9F4";
const BOOTH_PAGES = { ...Object.fromEntries(Object.entries(BOOTH_GROUPS).map(([key, g]) => [key, g.th])), scene: "ฉากหลัง" } as Record<string, string>;
const groupOf = (id: BoothId) => Object.keys(BOOTH_GROUPS).find((key) => BOOTH_GROUPS[key].ids.includes(id)) ?? "sweet";
const shortName = (id: BoothId) => id === "arcade" ? "กระต่าย" : id === "garden" ? "สวน" : BOOTH_BY_ID[id].th.slice(3);
const COUNTS = [...new Set(LAYOUTS.map((l) => l.slots.length))].sort((a, b) => a - b);
const PAPER_TABS = { color: "สี", pattern: "ลาย", edge: "ขอบ", frame: "กรอบรูป", trim: "ประดับ" };
const FILM_TABS = { film: "ฟิล์ม", light: "แสง" };
type Tab = "layout" | "photo" | "film" | "sticker" | "stamp" | "paper" | "text";
const TABS: [Tab, string][] = [
  ["layout", "แบบ"], ["photo", "รูป"], ["film", "ฟิล์ม"], ["sticker", "สติกเกอร์"],
  ["stamp", "ตรายาง"], ["paper", "กระดาษ"], ["text", "ข้อความ"],
];

/** Drop session-only blob: URLs before saving a draft (they don't survive a reload). */
const persistable = (d: StripDoc): StripDoc => ({ ...d, slots: d.slots.map((s) => (s.photo?.startsWith("blob:") ? { ...s, photo: null } : s)) });

export default function Photobooth({ editId }: { editId?: string | null }) {
  const [step, setStep] = useState(0);
  const goStep = useStepHistory(step, setStep, STEPS.length);
  const [doc, setDocState] = useState<StripDoc>(() => newStrip("candy"));
  const docRef = useRef(doc);
  const past = useRef<StripDoc[]>([]);
  const future = useRef<StripDoc[]>([]);
  const [hist, setHist] = useState({ p: 0, f: 0 });
  const syncHist = () => setHist({ p: past.current.length, f: future.current.length });
  const [tab, setTab] = useState<Tab>("photo");
  const [layoutCount, setLayoutCount] = useState(0);
  const [slot, setSlot] = useState<number | null>(0);
  const [freeText, setFreeText] = useState("");
  const [item, setItem] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>({ kind: "select" });
  const [camera, setCamera] = useState(false);
  const [boothPage, setBoothPage] = useState<string | null>(null);
  const [pack, setPack] = useState<StickerPack>("cute");
  const [paperTab, setPaperTab] = useState<keyof typeof PAPER_TABS>("color");
  const [filmTab, setFilmTab] = useState<keyof typeof FILM_TABS>("film");
  useEffect(preloadBooth, []);

  /* ---------- history */
  const setLive = useCallback((d: StripDoc) => {
    docRef.current = d;
    setDocState(d);
  }, []);
  const commit = useCallback((d: StripDoc) => {
    past.current.push(docRef.current);
    if (past.current.length > 60) past.current.shift();
    future.current = [];
    docRef.current = d;
    setDocState(d);
    setHist({ p: past.current.length, f: 0 });
  }, []);
  const checkpoint = (before: StripDoc) => {
    past.current.push(before);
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
  const update = (fn: (d: StripDoc) => StripDoc) => commit(fn(docRef.current));

  const { gift, setGift, ready, loadError, save, startNew } = useGiftDraft({
    key: DRAFT_KEY, type: "photobooth", path: "/photobooth", editId, doc, step, sentStep: 3, restore: setLive, setStep,
    editStep: 1, serialize: persistable,
  });

  /* ---------- keyboard undo/redo */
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

  /* ---------- photos: show instantly from a blob URL, upload in the background */
  const placePhoto = useCallback(async (blob: Blob, at: number) => {
    const local = URL.createObjectURL(blob);
    commit({ ...docRef.current, slots: docRef.current.slots.map((s, i) => (i === at ? { photo: local, zoom: 1, panX: 0, panY: 0 } : s)) });
    try {
      const url = await uploadMedia(blob, "jpg");
      const swap = (d: StripDoc) => ({ ...d, slots: d.slots.map((s) => (s.photo === local ? { ...s, photo: url } : s)) });
      past.current = past.current.map(swap);
      future.current = future.current.map(swap);
      setLive(swap(docRef.current));
    } catch { /* stays local; retried on send */ }
  }, [commit, setLive]);

  /** every photo must live in storage (not a local blob) before the gift row is saved */
  const uploadPending = async () => {
    let d = docRef.current;
    for (const s of d.slots) {
      if (s.photo?.startsWith("blob:")) {
        const blob = await (await fetch(s.photo)).blob();
        const url = await uploadMedia(blob, "jpg");
        d = { ...d, slots: d.slots.map((x) => (x.photo === s.photo ? { ...x, photo: url } : x)) };
      }
    }
    if (d !== docRef.current) commit(d);
    return d;
  };
  const persist = async (groupMode?: boolean) => {
    await settleMedia(); // a voice note still uploading must make it into the gift
    const d = await uploadPending();
    return save(d, {
      sender_name: d.card.from.trim().slice(0, 60),
      recipient_name: d.card.to.trim().slice(0, 60),
      group_mode: groupMode ?? gift?.group_mode ?? false,
    });
  };
  /** pull friends' shots into the strip (they stay attributed via `by`) */
  const pullFriends = async () => {
    if (!gift?.id) return 0;
    const { data, error } = await supabase().from("contributions").select("name,flower").eq("gift_id", gift.id).order("created_at");
    if (error) throw error;
    const shots = (data ?? []) as { name: string; flower: Record<string, unknown> }[];
    const merged = mergeShots(docRef.current, shots);
    if (merged !== docRef.current && JSON.stringify(merged.slots) !== JSON.stringify(docRef.current.slots)) commit(merged);
    return shots.length;
  };

  const nextEmpty = (from = 0) => {
    const n = docRef.current.slots.length;
    for (let k = 0; k < n; k++) {
      const i = (from + k) % n;
      if (!docRef.current.slots[i].photo) return i;
    }
    return null;
  };

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    let at = activeSlot;
    for (const f of Array.from(files)) {
      const target = nextEmpty(at);
      if (target === null) break;
      await placePhoto(await resizeImage(f, 1400), target);
      at = target + 1;
    }
  };

  if (!ready || loadError) return <GiftEditorPending error={loadError} />;

  const L = LAYOUT_BY_ID[doc.layout];
  const filled = doc.slots.filter((s) => s.photo).length;
  const firstEmpty = doc.slots.findIndex((s) => !s.photo);
  const activeSlot = slot !== null && doc.slots[slot] ? slot : Math.max(0, firstEmpty);
  const part = doc.items.find(piece => piece.id === item);
  const patchPart = (patch: Partial<Pick<StripDoc["items"][number], "x" | "y" | "rot" | "scale">>) =>
    update(d => ({ ...d, items: d.items.map(piece => piece.id === item ? { ...piece, ...patch } : piece) }));
  const shotsLeft = doc.slots.length - filled;
  const nextShot = doc.slots.findIndex((s, i) => i >= activeSlot && !s.photo);
  const cameraSlot = nextShot >= 0 ? nextShot : firstEmpty >= 0 ? firstEmpty : activeSlot;
  const camAspect = L.slots[cameraSlot].w / L.slots[cameraSlot].h;

  const selectedBooth = BOOTH_BY_ID[doc.booth];
  const changeBooth = (id: StripDoc["booth"]) => {
    if (id === doc.booth) return;
    commit(applyBooth(docRef.current, id));
    setLayoutCount(0);
    setSlot(0);
  };
  const changeLayout = async (id: StripDoc["layout"]) => {
    if (id === doc.layout) return;
    const count = LAYOUT_BY_ID[id].slots.length;
    if (filled > count && !await confirmAction(`แบบนี้เก็บได้ ${count} รูป จะนำ ${filled - count} รูปท้ายออกจากแถบ เปลี่ยนแบบไหม?`)) return;
    update(d => applyLayout(d, id));
    setSlot(0);
  };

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

  /* =========================================================== step 0: booth */
  if (step === 0) {
    return (
      <div className="flex min-h-dvh flex-col">
        <div className="grid min-w-0 flex-1 grid-cols-1 overflow-x-hidden lg:grid-cols-[minmax(0,1fr)_420px]">
          <section className="relative h-[40dvh] min-h-[240px] lg:sticky lg:top-0 lg:h-[calc(100dvh-48px)] lg:min-h-[580px]" style={{ background: skyCss(doc.scene, PAGE) ?? `radial-gradient(circle at 50% 40%, ${selectedBooth.curtain}55, ${PAGE} 70%)` }}>
            <BoothPreview booth={doc.booth} scene={doc.scene} background={PAGE} />
          </section>
          <aside className="min-w-0 space-y-3 border-t-2 border-ink p-3 lg:space-y-4 lg:border-l-2 lg:border-t-0 lg:p-4">
            {stepNav}
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold lg:text-2xl">เลือกตู้ถ่ายรูป</h2>
                <span className="text-sm text-ink-soft">{BOOTHS.length} ตู้ · {LAYOUTS.length} แบบ</span>
              </div>
              <p className="mt-1 text-sm text-ink-soft" aria-live="polite">{selectedBooth.th} · {L.th} · {L.slots.length} รูป</p>
            </div>
            <Tabs label="หมวดตู้" items={BOOTH_PAGES} value={boothPage ?? groupOf(doc.booth)} onChange={setBoothPage} />
            {boothPage === "scene" ? (
              <SceneField scene={doc.scene} background={PAGE} onPick={(scene) => update((d) => ({ ...d, scene: scene === "studio" ? undefined : scene }))} />
            ) : (
              <ul className="grid grid-cols-4 gap-1.5 lg:grid-cols-2 lg:gap-2.5">
                {BOOTH_GROUPS[boothPage ?? groupOf(doc.booth)].ids.map((id) => BOOTH_BY_ID[id]).map((b) => (
                  <li key={b.id}>
                    <button
                      aria-pressed={doc.booth === b.id}
                      aria-label={b.th}
                      className={`sticker-sm flex h-full w-full flex-col items-center justify-center gap-1 py-1.5 lg:flex-row lg:justify-start lg:gap-2 lg:px-2 lg:text-left ${doc.booth === b.id ? "bg-pink" : "bg-white hover:bg-butter"}`}
                      onClick={() => changeBooth(b.id)}
                    >
                      <BoothSketch booth={b.id} small />
                      <span>
                        <b className="hidden text-sm lg:block">{b.th}</b>
                        <span className="hidden text-xs text-ink-soft lg:block">{b.tagline}</span>
                        <b className="block text-xs lg:hidden">{shortName(b.id)}</b>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button className="btn btn-primary w-full py-3 text-lg" onClick={() => goStep(1)}>เข้า{selectedBooth.th} →</button>
          </aside>
        </div>
      </div>
    );
  }

  /* =========================================================== steps 1–3 */
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="grid min-w-0 flex-1 grid-cols-1 overflow-x-hidden lg:grid-cols-[minmax(0,1fr)_440px]">
        <section className="relative flex flex-col items-center justify-center gap-3 bg-[radial-gradient(circle,#ffffff,transparent_70%)] p-4 lg:sticky lg:top-0 lg:h-[calc(100dvh-56px)]">
          <div className="flex w-full max-w-md items-center justify-between text-sm">
            <div className="flex gap-1">
              <button className="chip text-xs" onClick={undo} disabled={!hist.p} aria-label="ย้อน">เลิกทำ</button>
              <button className="chip text-xs" onClick={redo} disabled={!hist.f} aria-label="ทำซ้ำ">ทำซ้ำ</button>
            </div>
            <button
              className="chip btn-danger text-xs"
              onClick={async () => {
                if (await confirmAction("ล้างรูป สติกเกอร์ และข้อความทั้งหมด?")) commit(newStrip(docRef.current.booth));
              }}
            >
              ล้าง
            </button>
          </div>
          {camera && step === 1 ? (
            <div className="w-full max-w-md">
              <Camera
                filter={doc.filter}
                aspect={camAspect}
                shots={Math.max(1, shotsLeft)}
                label={`ช่อง ${cameraSlot + 1} / ${doc.slots.length}`}
                onShot={async (blob) => {
                  const target = nextEmpty(activeSlot) ?? activeSlot;
                  setSlot(target);
                  await placePhoto(blob, target);
                }}
                onClose={() => setCamera(false)}
              />
            </div>
          ) : (
            <StripEditor
              doc={doc}
              onLive={setLive}
              onCheckpoint={checkpoint}
              onCommit={commit}
              selectedSlot={step === 1 && tab === "photo" && slot !== null ? activeSlot : null}
              onSelectSlot={(i) => {
                setSlot(i);
                if (i !== null) setTab("photo");
              }}
              selectedItem={item}
              onSelectItem={setItem}
              tool={step === 1 ? tool : { kind: "select" }}
            />
          )}
          <p className="text-center text-xs text-ink-soft">
            {tool.kind === "stamp" ? "แตะบนกระดาษเพื่อประทับตรา" : tool.kind === "erase" ? "แตะสติกเกอร์/ตรายางเพื่อลบ" : "แตะช่องเพื่อเลือก · ลากรูปเพื่อเลื่อน · แตะสติกเกอร์เพื่อย้าย/หมุน"}
            {" · "}รูปแล้ว {filled}/{doc.slots.length}
          </p>
        </section>

        <aside className="min-w-0 border-t-2 border-ink lg:border-l-2 lg:border-t-0">
          <div className="sticky top-0 z-10 space-y-3 border-b-2 border-dashed border-ink/20 bg-paper p-3">
            {stepNav}
            {step === 1 && (
              <div className="flex gap-1 overflow-x-auto">
                {TABS.map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => {
                      setTab(id);
                      if (id !== "stamp") setTool({ kind: "select" });
                    }}
                    className={`flex min-w-14 shrink-0 grow flex-col items-center whitespace-nowrap rounded-xl px-2 py-2 text-xs font-bold ${tab === id ? "bg-ink text-white" : "hover:bg-lilac"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-5 p-4">
            {step === 1 && doc.items.length > 0 && <div className="space-y-2">
              <label>ชิ้นตกแต่ง
                <select className="field" value={item ?? ""} onChange={e => setItem(e.target.value || null)}>
                  <option value="">เลือกชิ้นเพื่อปรับตำแหน่ง</option>
                  {doc.items.map((piece, i) => <option key={piece.id} value={piece.id}>{i + 1} · {piece.kind === "sticker" ? STICKERS[piece.key]?.th : piece.key.startsWith("s:") ? "ตรายาง" : piece.key}</option>)}
                </select>
              </label>
              {part && <>
                <MoveControls move={(x, y) => patchPart({ x: Math.min(1, Math.max(0, part.x + x * .03)), y: Math.min(1, Math.max(0, part.y + y * .03)) })} />
                <label className="block">หมุน<input className="block w-full" type="range" min={-Math.PI} max={Math.PI} step=".05" value={part.rot} onChange={e => patchPart({ rot: Number(e.target.value) })} /></label>
                <label className="block">ขนาด<input className="block w-full" type="range" min=".3" max="4" step=".1" value={part.scale} onChange={e => patchPart({ scale: Number(e.target.value) })} /></label>
                <button className="chip btn-danger" onClick={() => { update(d => ({ ...d, items: d.items.filter(piece => piece.id !== item) })); setItem(null); }}>ลบชิ้นนี้</button>
              </>}
            </div>}
            {step === 1 && tab === "layout" && (
              <>
                <Title t="เลือกแบบ" d="เลือกรูปแบบตามจำนวนภาพที่อยากใส่" />
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="กรองตามจำนวนรูป">
                  {[0, ...COUNTS].map(count => (
                    <button key={count} className="chip text-sm" aria-pressed={layoutCount === count}
                      aria-label={count ? `${count} รูป` : "ทั้งหมด"} onClick={() => setLayoutCount(count)}>
                      {count || "ทั้งหมด"}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-2 max-[359px]:grid-cols-3">
                  {LAYOUTS.filter(l => !layoutCount || l.slots.length === layoutCount).map((l) => (
                    <button key={l.id} aria-pressed={doc.layout === l.id}
                      className={`sticker-sm flex min-w-0 flex-col items-center gap-1 px-0.5 py-2 text-xs font-bold ${doc.layout === l.id ? "bg-pink" : "bg-white hover:bg-butter"}`}
                      onClick={() => changeLayout(l.id)}>
                      <span className="grid h-14 w-full place-items-center"><LayoutThumb id={l.id} /></span>
                      {l.th}
                      <span className="font-normal text-ink-soft">{l.slots.length} รูป</span>
                    </button>
                  ))}
                </div>
                <Title t="ตู้" d="เปลี่ยนธีมทั้งชุด รูปยังอยู่" />
                <Parts label="ตู้" items={Object.fromEntries(BOOTHS.map((b) => [b.id, shortName(b.id)])) as Record<BoothId, string>} value={doc.booth} change={changeBooth} />
              </>
            )}

            {step === 1 && tab === "photo" && (
              <>
                <Title t="รูป" d="แตะช่องบนแถบเพื่อเลือก กล้องจะนับ 3-2-1 แล้วถ่ายต่อจนครบทุกช่อง" />
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {doc.slots.map((s, i) => (
                    <button key={i} aria-label={`ช่องรูปที่ ${i + 1}`} aria-pressed={activeSlot === i} onClick={() => setSlot(i)} className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 ${i === activeSlot ? "border-pink-deep ring-2 ring-pink-deep" : "border-ink"} bg-white`}>
                      {s.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={s.photo} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-lg font-bold text-ink-soft">{i + 1}</span>
                      )}
                      {s.photo?.startsWith("blob:") && <span className="absolute bottom-0 right-0 bg-white/80 px-1 text-xs">กำลังอัป</span>}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button className="btn btn-primary" onClick={() => setCamera(true)}>เปิดกล้อง</button>
                  <label className="has-focus-visible:outline-2 has-focus-visible:outline-offset-2 btn btn-ghost cursor-pointer">
                    เลือกรูป
                    <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                  </label>
                </div>
                {doc.slots[activeSlot]?.photo && (
                  <div className="sticker-sm space-y-3 bg-white p-3">
                    <label className="block text-sm font-semibold">
                      ซูมช่อง {activeSlot + 1}
                      <input
                        type="range" min={1} max={3} step={0.05} className="mt-1 w-full accent-[#F48FB1]"
                        value={doc.slots[activeSlot].zoom}
                        onPointerDown={() => checkpoint(docRef.current)}
                        onChange={(e) => setLive({ ...docRef.current, slots: docRef.current.slots.map((s, i) => (i === activeSlot ? { ...s, zoom: Number(e.target.value) } : s)) })}
                      />
                    </label>
                    <MoveControls move={(x, y) => update(d => ({ ...d, slots: d.slots.map((s, i) => i === activeSlot ? {
                      ...s, panX: Math.max(-1, Math.min(1, s.panX + x * .1)), panY: Math.max(-1, Math.min(1, s.panY + y * .1)),
                    } : s) }))} />
                    <div className="flex flex-wrap gap-2 text-sm">
                      <button className="chip" disabled={activeSlot === 0} onClick={() => update((d) => swapSlots(d, activeSlot, activeSlot - 1))}>← สลับ</button>
                      <button className="chip" disabled={activeSlot >= doc.slots.length - 1} onClick={() => update((d) => swapSlots(d, activeSlot, activeSlot + 1))}>สลับ →</button>
                      <button className="chip" onClick={() => update((d) => ({ ...d, slots: d.slots.map((s, i) => (i === activeSlot ? { ...s, zoom: 1, panX: 0, panY: 0 } : s)) }))}>รีเซ็ตกรอบ</button>
                      <button className="chip bg-pink" onClick={() => update((d) => ({ ...d, slots: d.slots.map((s, i) => (i === activeSlot ? { photo: null, zoom: 1, panX: 0, panY: 0 } : s)) }))}>เอารูปออก</button>
                    </div>
                  </div>
                )}
              </>
            )}

            {step === 1 && tab === "photo" && (
              <CoShoot
                gift={gift}
                persist={persist}
                pullFriends={pullFriends}
                hostName={doc.card.from}
                activeSlot={activeSlot}
                filter={doc.filter}
                aspect={camAspect}
                onShot={(blob) => placePhoto(blob, activeSlot)}
              />
            )}

            {step === 1 && tab === "film" && (
              <>
                <Title t="ฟิล์มและแสง" d="ใช้กับทุกรูป ฟิล์มเห็นผลบนกล้องทันที เปลี่ยนทีหลังได้" />
                <Tabs label="ฟิล์มและแสง" items={FILM_TABS} value={filmTab} onChange={setFilmTab} />
                {filmTab === "film"
                  ? <Samples label="ฟิล์ม" kind="film" items={FILTERS} value={doc.filter} onPick={(filter) => update((d) => ({ ...d, filter }))} />
                  : <Samples label="แสง" kind="light" none items={LIGHTS} value={doc.light} onPick={(light) => update((d) => ({ ...d, light }))} />}
              </>
            )}

            {step === 1 && tab === "sticker" && (
              <>
                <Title t="สติกเกอร์" d={`แตะเพื่อติด (${doc.items.filter((i) => i.kind === "sticker").length}/${MAX_STICKERS}) · แตะสติกเกอร์บนกระดาษเพื่อย้าย หมุน ย่อขยาย`} />
                <Parts label="ชุดสติกเกอร์" items={Object.fromEntries(STICKER_PACKS.map((p) => [p.id, p.th])) as Record<StickerPack, string>} value={pack} change={setPack} />
                <div className="grid grid-cols-5 gap-2">
                  {Object.entries(STICKERS).filter(([, s]) => s.pack === pack).map(([key, s]) => (
                    <button
                      key={key}
                      aria-label={s.th}
                      className="rounded-xl bg-white p-1 transition hover:scale-110"
                      disabled={doc.items.filter((i) => i.kind === "sticker").length >= MAX_STICKERS}
                      onClick={() => {
                        const id = itemId();
                        update((d) => ({ ...d, items: [...d.items, { id, kind: "sticker", key, x: 0.3 + Math.random() * 0.4, y: 0.2 + Math.random() * 0.6, rot: (Math.random() - 0.5) * 0.5, scale: 1.1 }] }));
                        setItem(id);
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={stickerDataUrl(key)} alt="" className="h-full w-full" />
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 1 && tab === "stamp" && (
              <StampPanel tool={tool} setTool={setTool} />
            )}

            {step === 1 && tab === "paper" && (
              <>
                <Title t="กระดาษและกรอบ" />
                <Tabs label="กระดาษและกรอบ" items={PAPER_TABS} value={paperTab} onChange={setPaperTab} />
                {paperTab === "color" && <>
                  <Field label="สีกระดาษ"><Swatches colors={PAPER_COLORS} value={doc.paper.color} onChange={(color) => update((d) => ({ ...d, paper: { ...d.paper, color } }))} /></Field>
                  <Field label="ไล่สีลงด้านล่าง">
                    <button className="chip mb-2 text-sm" aria-pressed={!doc.paper.fade} onClick={() => update((d) => ({ ...d, paper: { ...d.paper, fade: undefined } }))}>ไม่ไล่สี</button>
                    <Swatches colors={PAPER_COLORS} value={doc.paper.fade ?? ""} onChange={(fade) => update((d) => ({ ...d, paper: { ...d.paper, fade } }))} />
                  </Field>
                </>}
                {paperTab === "pattern" && <>
                  {doc.paper.pattern !== "none" && (
                    <Field label="สีลาย"><Swatches colors={["#FFFFFF", ...INK_COLORS.filter((c) => c !== "#FFFFFF")]} value={doc.paper.patternColor} onChange={(patternColor) => update((d) => ({ ...d, paper: { ...d.paper, patternColor } }))} /></Field>
                  )}
                  <Samples label="ลาย" kind="pattern" items={PATTERNS} value={doc.paper.pattern} paper={doc.paper} onPick={(pattern) => update((d) => ({ ...d, paper: { ...d.paper, pattern } }))} />
                </>}
                {paperTab === "edge" && <Samples label="ขอบกระดาษ" kind="edge" items={EDGES} value={doc.paper.edge} paper={doc.paper} onPick={(edge) => update((d) => ({ ...d, paper: { ...d.paper, edge } }))} />}
                {paperTab === "frame" && <>
                  {doc.frame && !["white", "gold", "pearls", "rainbow"].includes(doc.frame.id) && (
                    <Field label="สีกรอบ"><Swatches colors={INK_COLORS} value={doc.frame.color} onChange={(color) => update((d) => ({ ...d, frame: d.frame && { ...d.frame, color } }))} /></Field>
                  )}
                  <Samples label="กรอบรูป" kind="frame" none items={FRAMES} value={doc.frame?.id} paper={doc.paper} color={doc.frame?.color ?? doc.caption.color}
                    onPick={(id) => update((d) => ({ ...d, frame: id && { id, color: d.frame?.color ?? d.caption.color } }))} />
                </>}
                {paperTab === "trim" && <Samples label="ของประดับขอบ" kind="trim" none items={TRIMS} value={doc.trim} paper={doc.paper} onPick={(trim) => update((d) => ({ ...d, trim }))} />}
              </>
            )}

            {step === 1 && tab === "text" && (
              <>
                <Title t="ข้อความบนแถบ" />
                <input className="field" maxLength={40} placeholder="เช่น ครบรอบ 1 ปี" value={doc.caption.text}
                  onFocus={() => checkpoint(docRef.current)}
                  onChange={(e) => setLive({ ...docRef.current, caption: { ...docRef.current.caption, text: e.target.value } })} />
                <Field label="ฟอนต์">
                  <div className="grid grid-cols-4 gap-2">
                    {FONTS.map((f) => (
                      <button key={f.id} className={`sticker-sm px-1 py-2 text-sm ${doc.caption.font === f.id ? "bg-ink text-white" : "bg-white"}`} style={{ fontFamily: `var(${f.cssVar})` }} onClick={() => update((d) => ({ ...d, caption: { ...d.caption, font: f.id } }))}>
                        {f.label}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="สี"><Swatches colors={INK_COLORS} value={doc.caption.color} onChange={(color) => update((d) => ({ ...d, caption: { ...d.caption, color } }))} /></Field>
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" className="h-5 w-5 accent-[#FF8A1F]" checked={doc.caption.date} onChange={(e) => update((d) => ({ ...d, caption: { ...d.caption, date: e.target.checked } }))} />
                  ประทับวันที่สีส้มแบบกล้องฟิล์ม
                </label>
                <label className="block">ข้อความอิสระ ({freeText.length}/40)
                  <input className="field" maxLength={40} value={freeText} onChange={e => setFreeText(e.target.value)} />
                </label>
                <button className="btn btn-ghost w-full" disabled={!freeText.trim()}
                  onClick={() => {
                    const t = freeText.trim();
                    setFreeText("");
                    const id = itemId();
                    update((d) => ({ ...d, items: [...d.items, { id, kind: "text", key: t.slice(0, 40), x: 0.5, y: 0.5, rot: -0.05, scale: 1, color: d.caption.color, font: d.caption.font }] }));
                    setItem(id);
                  }}
                >
                  + เพิ่มข้อความอิสระ
                </button>
              </>
            )}

            {step === 2 && <MessageStep doc={doc} update={update} />}
            {step === 3 && <SendStep doc={doc} gift={gift} setGift={setGift} persist={persist} reset={() => startNew(() => {
              past.current = [];
              future.current = [];
              setLive(newStrip("candy"));
              syncHist();
              setStep(0);
              setSlot(0);
              setItem(null);
              setTool({ kind: "select" });
            })} />}

            <div className="flex justify-between gap-3 pt-2">
              <button className="btn btn-ghost whitespace-nowrap" onClick={() => goStep(step - 1)}>← ย้อนกลับ</button>
              {step < 3 && <button className="btn btn-primary" onClick={() => { setCamera(false); setTool({ kind: "select" }); goStep(step + 1); }}>{step === 1 ? "ต่อไป: ข้อความ" : "ต่อไป: ส่ง"}{"\u00a0→"}</button>}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* =========================================================== panels */
function StampPanel({ tool, setTool }: { tool: Tool; setTool: (t: Tool) => void }) {
  const [color, setColor] = useState(INK_COLORS[0]);
  const active = tool.kind === "stamp" ? tool.key : null;
  const pick = (key: string) => setTool(active === key ? { kind: "select" } : { kind: "stamp", key, color });
  return (
    <>
      <Title t="ตรายาง" d="เลือกตรา แล้วแตะบนกระดาษเพื่อประทับ (แตะซ้ำได้หลายที่)" />
      <div className="grid grid-cols-6 gap-1.5">
        {STAMP_SHAPES.map((k, i) => (
          <button key={k} aria-label={`ตรายางแบบที่ ${i + 1}`} className="chip grid place-items-center !px-0" aria-pressed={active === k} onClick={() => pick(k)}><StampIcon id={k.slice(2)} /></button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {STAMP_WORDS.map((w) => (
          <button key={w} className="chip text-sm" style={{ fontFamily: "var(--font-chonburi)" }} aria-pressed={active === w} onClick={() => pick(w)}>{w}</button>
        ))}
      </div>
      <Field label="สีหมึก">
        <Swatches colors={INK_COLORS} value={color} onChange={(c) => { setColor(c); if (tool.kind === "stamp") setTool({ ...tool, color: c }); }} />
      </Field>
      <button className="chip" aria-pressed={tool.kind === "erase"} onClick={() => setTool(tool.kind === "erase" ? { kind: "select" } : { kind: "erase" })}>ยางลบ</button>
    </>
  );
}

function MessageStep({ doc, update }: { doc: StripDoc; update: (fn: (d: StripDoc) => StripDoc) => void }) {
  const setCard = (patch: Partial<StripDoc["card"]>) => update((d) => ({ ...d, card: { ...d.card, ...patch } }));
  return (
    <>
      <Title t="เขียนข้อความ" d="จดหมายจะอยู่ด้านหลังแถบรูป ผู้รับพลิกอ่านได้ ทุกช่องไม่บังคับ" />
      <div className="sticker space-y-3 bg-white p-4">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm font-semibold">ถึง<input className="field mt-1" maxLength={60} value={doc.card.to} onChange={(e) => setCard({ to: e.target.value })} placeholder="ชื่อผู้รับ" /></label>
          <label className="text-sm font-semibold">จาก<input className="field mt-1" maxLength={60} value={doc.card.from} onChange={(e) => setCard({ from: e.target.value })} placeholder="ชื่อคุณ" /></label>
        </div>
        <label className="block text-sm font-semibold">จดหมาย
          <textarea className="field mt-1 min-h-28 font-display" maxLength={500} value={doc.card.text} onChange={(e) => setCard({ text: e.target.value })} placeholder="รูปพวกนี้ให้เธอนะ…" />
        </label>
        <p className="text-right text-xs text-ink-soft">{doc.card.text.length}/500</p>
      </div>
      <MusicPicker value={doc.media.music} onChange={(music) => update((d) => ({ ...d, media: { ...d.media, music } }))} />
      <VoiceRecorder value={doc.media.voice} onChange={(voice) => update((d) => ({ ...d, media: { ...d.media, voice } }))} />
    </>
  );
}

function SendStep({ doc, gift, setGift, persist, reset }: {
  doc: StripDoc; gift: GiftRow<StripDoc> | null; setGift: (g: GiftRow<StripDoc>) => void;
  persist: () => Promise<GiftRow<StripDoc>>; reset: () => void;
}) {
  const { schedule: scheduleChoice, when, busy, error, run, send } = useGiftSend(persist, setGift);
  const pkg = usePackage(gift);
  const sent = gift?.status === "sent";
  const link = sent && gift ? giftUrl(gift.slug) : null;
  const hasPhoto = doc.slots.some((s) => s.photo);

  const exp = (kind: "png" | "story" | "video" | "wall") => run(kind, async () => {
    const d = mergeShots(doc, []);
    if (kind === "png") await shareOrDownload(await exportPNG(d), "photostrip.png");
    if (kind === "story") await shareOrDownload(await exportStory(d), "photostrip-story.png");
    if (kind === "wall") await shareOrDownload(await exportWallpaper(d), "photostrip-wallpaper.png");
    if (kind === "video") {
      const v = await exportVideo(d);
      if (!v) throw new Error("เบราว์เซอร์นี้อัดวิดีโอไม่ได้");
      await shareOrDownload(v.blob, `photostrip.${v.ext}`);
    }
  });

  return (
    <>
      <Title t={sent ? "ส่งแล้ว!" : "พร้อมส่ง"} d={sent ? undefined : "ส่งเป็นลิงก์ให้ผู้รับเห็นแถบรูปค่อย ๆ ออกมาจากตู้"} />

      {!sent && (
        <>
          <PlanSection gift={gift} plan={pkg} persist={persist} setGift={setGift} run={run} busy={busy} disabled={!hasPhoto} />
          <GiftSchedule schedule={scheduleChoice} disabled={!!busy} />
          {!pkg.needsPayment && (
            <button className="btn btn-primary w-full py-3 text-lg" disabled={!hasPhoto || !!busy} onClick={send}>
              {busy === "send" ? "กำลังส่ง…" : !hasPhoto ? "ถ่ายหรือใส่รูปก่อนนะ" : when === "later" ? "สร้างลิงก์ตั้งเวลา" : `สร้างลิงก์ของขวัญ (${pkg.paid ? pkg.paid.name + " " : "ฟรี "}${pkg.duration})`}
            </button>
          )}
        </>
      )}

      {sent && link && gift && (
        <div className="sticker pop-in space-y-3 bg-white p-4 text-center">
          <GiftShare link={link} text="ถ่ายรูปไว้ให้นะ" lineText="ถ่ายรูปไว้ให้นะ" />
          <LineBoothButtons slug={gift.slug} doc={() => mergeShots(doc, [])} locked={!!gift.unlock_at && new Date(gift.unlock_at) > new Date()} />
          {gift.unlock_at && new Date(gift.unlock_at) > new Date() && <p className="text-sm">เปิดได้ตั้งแต่ <b>{new Date(gift.unlock_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</b></p>}
          {gift.expires_at && <p className="text-xs text-ink-soft">ลิงก์เปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p>}
          <p className="text-xs text-ink-soft">แก้ไขได้จนกว่าผู้รับจะเปิด · ดูการตอบกลับที่ <Link href="/my" className="underline">ของขวัญของฉัน</Link></p>
          {!gift.opened_at && <button className="btn btn-ghost w-full" disabled={!!busy} onClick={() => run("save", async () => void (await persist()))}>{busy === "save" ? "กำลังบันทึก…" : "บันทึกการแก้ไขล่าสุด"}</button>}
          <button className="min-h-11 text-sm underline" disabled={!!busy} onClick={reset}>ถ่ายแถบใหม่</button>
        </div>
      )}

      <Field label="บันทึกเก็บไว้ / ลงโซเชียล">
        <div className="grid grid-cols-2 gap-2">
          <button className="btn btn-ghost px-3" disabled={!hasPhoto || !!busy} onClick={() => exp("png")}>{busy === "png" ? "…" : "ไฟล์แถบรูป PNG"}</button>
          <button className="btn btn-ghost px-3" disabled={!hasPhoto || !!busy} onClick={() => exp("story")}>{busy === "story" ? "…" : "ภาพลง IG Story"}</button>
          <button className="btn btn-ghost px-3" disabled={!hasPhoto || !!busy} onClick={() => exp("video")}>{busy === "video" ? "กำลังอัด…" : "วิดีโอสั้น"}</button>
          <button className="btn btn-ghost px-3" disabled={!hasPhoto || !!busy} onClick={() => exp("wall")}>{busy === "wall" ? "…" : "วอลเปเปอร์มือ\u2060ถือ"}</button>
        </div>
      </Field>
      {error && <p role="alert" className="alert-error text-sm">{error}</p>}
    </>
  );
}

/* =========================================================== co-shoot (host side) */
function CoShoot({ gift, persist, pullFriends, hostName, activeSlot, filter, aspect, onShot }: {
  gift: GiftRow<StripDoc> | null; persist: (groupMode?: boolean) => Promise<GiftRow<StripDoc>>; pullFriends: () => Promise<number>;
  hostName: string; activeSlot: number; filter: StripDoc["filter"]; aspect: number; onShot: (b: Blob) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);
  const [note, setNote] = useState("");
  const token = gift?.group_mode ? gift.group_token : null;
  const room = useBoothRoom(token, { name: hostName || "เจ้าของตู้", slot: activeSlot, host: true }, live && !!token);

  const invite = async () => {
    setBusy(true);
    try {
      await persist(true);
    } catch {
      setNote("สร้างลิงก์ไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  };

  const [pulling, setPulling] = useState(false);
  const refreshPhotos = async () => {
    setPulling(true);
    setNote("");
    try {
      setNote(`ได้รูปจากเพื่อน ${await pullFriends()} รูป`);
    } catch {
      setNote("ดึงรูปไม่สำเร็จ ลองอีกครั้งนะ");
    } finally {
      setPulling(false);
    }
  };

  const go = async () => {
    await room.startCountdown();
    // friends upload right after the flash; collect their shots a moment later
    setTimeout(refreshPhotos, 9000);
  };

  return (
    <div className="sticker-sm space-y-3 bg-mint p-3">
      <div>
        <b>ถ่ายกับเพื่อนที่อยู่คนละที่</b>
        <p className="text-xs text-ink-soft">ส่งลิงก์ให้เพื่อนเลือกช่องแล้วถ่ายลงแถบเดียวกัน จะถ่ายตอนไหนก็ได้ หรือเปิดห้องนับ 3-2-1 พร้อมกัน</p>
      </div>
      {!token ? (
        <button className="btn btn-ghost w-full" disabled={busy} onClick={invite}>{busy ? "กำลังสร้าง…" : "สร้างลิงก์ชวนเพื่อน"}</button>
      ) : (
        <>
          <GiftLinkField link={joinUrl(token)} label="ลิงก์ชวนเพื่อน" />
          <div className="flex flex-wrap gap-2">
            <button className="chip text-sm" disabled={pulling} aria-busy={pulling} onClick={refreshPhotos}>{pulling ? "กำลังดึงรูป…" : "ดึงรูปจากเพื่อน"}</button>
            <button className="chip text-sm" aria-pressed={live} onClick={() => setLive((v) => !v)}>{live ? "ปิดห้องถ่ายพร้อมกัน" : "เปิดห้องถ่ายพร้อมกัน"}</button>
          </div>
          {live && (
            <div className="space-y-2 rounded-2xl bg-white p-3 text-sm">
              <p>
                {room.connected ? <>ในห้อง <b>{room.members.length}</b> คน: {room.members.map((m) => `${m.name}${m.slot !== null ? ` (ช่อง ${m.slot + 1})` : ""}`).join(", ")}</> : "กำลังเปิดห้อง…"}
              </p>
              <p className="text-xs text-ink-soft">คุณจะถ่ายลงช่อง {activeSlot + 1} · เพื่อนเลือกช่องของตัวเองในลิงก์</p>
              <Camera filter={filter} aspect={aspect} shots={1} syncedStartAt={room.startAt} label={`ช่อง ${activeSlot + 1}`} onShot={async (b) => { await onShot(b); room.clearStart(); }} onClose={() => setLive(false)} />
              <button className="btn btn-primary w-full" disabled={!room.connected || !!room.startAt} onClick={go}>เริ่มนับ 3-2-1 พร้อมกัน</button>
            </div>
          )}
        </>
      )}
      {note && <p className="text-sm">{note}</p>}
    </div>
  );
}

/* =========================================================== bits */
/** The stamp's own outline; its holes show the button behind it. */
function StampIcon({ id }: { id: string }) {
  const shape = doodle(id);
  if (!shape) return <span className="text-2xl leading-none">☺</span>;
  return (
    <svg aria-hidden="true" viewBox="-54 -54 108 108" className="size-7">
      {shape.cut && <mask id={`stamp-${id}`}><rect x="-60" y="-60" width="120" height="120" fill="#fff" /><path d={shape.cut} fill="#000" /></mask>}
      <path d={shape.d} fill="currentColor" mask={shape.cut ? `url(#stamp-${id})` : undefined} />
    </svg>
  );
}

function swapSlots(d: StripDoc, a: number, b: number): StripDoc {
  const slots = d.slots.slice();
  [slots[a], slots[b]] = [slots[b], slots[a]];
  return { ...d, slots };
}

function LayoutThumb({ id }: { id: StripDoc["layout"] }) {
  const L = LAYOUT_BY_ID[id];
  const s = 56 / Math.max(L.W, L.H);
  return (
    <svg aria-hidden="true" width={L.W * s} height={L.H * s} viewBox={`0 0 ${L.W} ${L.H}`}
      className="max-w-full rounded border border-ink/40 bg-paper">
      {L.slots.map(({ x, y, w, h, shape, rot }, i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${rot ?? 0} ${w / 2} ${h / 2})`} fill="#F48FB1" opacity={0.8}>
          {!shape || shape === "rect" || shape === "round"
            ? <rect width={w} height={h} rx={shape === "round" ? Math.min(w, h) * 0.12 : 0} />
            : <polygon points={outline(shape, w, h).map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" ")} />}
        </g>
      ))}
    </svg>
  );
}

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

function Swatches({ colors, value, onChange }: { colors: string[]; value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {colors.map((c) => (
        <button key={c} aria-label={`สี${colorName(c)}`} aria-pressed={value === c} className="swatch" style={{ background: c }} onClick={() => onChange(c)} />
      ))}
    </div>
  );
}
