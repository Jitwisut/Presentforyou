"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import LazyScene from "./LazyScene";
import type { SceneHandle } from "./BouquetScene";
import Header from "../Header";
import { MusicPicker } from "../MediaFields";
import {
  BG_COLORS, COMBOS, FLOWERS, FLOWER_BY_KIND, PAPER_COLORS, RIBBON_COLORS, SIZE_LABEL, SIZE_LIMIT,
  autoArrange, emptyBouquet, makeStem, randomBouquet, slotFor,
  type BouquetPayload, type BouquetSize, type FlowerKind, type Stem, type WrapStyle,
} from "@/lib/bouquet";
import {
  contributionStems, giftUrl, joinUrl, ownerContributions, saveGift, sendGift,
  type Contribution, type GiftRow,
} from "@/lib/gifts";
import { supabase, uploadMedia } from "@/lib/supabase";
import { composeStory, resizeImage, shareOrDownload } from "@/lib/media";

const DRAFT_KEY = "pfy:bouquet-draft";
const STEPS = ["กระดาษห่อ", "ดอกไม้", "ข้อความ", "ส่ง"] as const;

interface Draft {
  payload: BouquetPayload;
  giftId: string | null;
  groupMode: boolean;
}

function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export default function Builder() {
  const params = useSearchParams();
  const editId = params.get("edit");
  const scene = useRef<SceneHandle | null>(null);

  const [payload, setPayload] = useState<BouquetPayload>(emptyBouquet);
  const [giftId, setGiftId] = useState<string | null>(null);
  const [gift, setGift] = useState<GiftRow | null>(null);
  const [groupMode, setGroupMode] = useState(params.get("group") === "1");
  const [contribs, setContribs] = useState<Contribution[]>([]);
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [pickColor, setPickColor] = useState<Partial<Record<FlowerKind, string>>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // ---- load: edit existing gift, else local draft
  useEffect(() => {
    (async () => {
      if (editId) {
        const { data } = await supabase().from("gifts").select("*").eq("id", editId).maybeSingle();
        if (data) {
          const g = data as GiftRow;
          setPayload(g.payload);
          setGiftId(g.id);
          setGift(g);
          setGroupMode(g.group_mode);
          setStep(g.status === "sent" ? 3 : 1);
        }
      } else {
        const d = loadDraft();
        if (d) {
          setPayload({ ...emptyBouquet(), ...d.payload });
          setGiftId(d.giftId);
          if (params.get("group") !== "1") setGroupMode(d.groupMode);
          if (d.giftId) {
            const { data } = await supabase().from("gifts").select("*").eq("id", d.giftId).maybeSingle();
            if (data) setGift(data as GiftRow);
            else setGiftId(null);
          }
        }
      }
      setReady(true);
    })().catch(() => setReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId]);

  // ---- autosave draft locally
  useEffect(() => {
    if (!ready || editId) return;
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ payload, giftId, groupMode } satisfies Draft));
  }, [payload, giftId, groupMode, ready, editId]);

  // ---- friends' flowers (group mode)
  const refreshContribs = useCallback(async () => {
    if (giftId && groupMode) setContribs(await ownerContributions(giftId));
  }, [giftId, groupMode]);
  useEffect(() => {
    // async fetch from Supabase; state is set after the network round-trip
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshContribs();
  }, [refreshContribs]);

  const limit = SIZE_LIMIT[payload.wrap.size];
  const update = (fn: (p: BouquetPayload) => BouquetPayload) => setPayload((p) => fn(p));
  const setWrap = (patch: Partial<BouquetPayload["wrap"]>) =>
    update((p) => {
      const wrap = { ...p.wrap, ...patch };
      const stems = p.stems.slice(0, SIZE_LIMIT[wrap.size]);
      return { ...p, wrap, stems };
    });
  const setStems = (fn: (s: Stem[]) => Stem[]) => update((p) => ({ ...p, stems: fn(p.stems) }));

  const countOf = (kind: FlowerKind) => payload.stems.filter((s) => s.kind === kind).length;
  const addFlower = (kind: FlowerKind, color?: string) => {
    if (payload.stems.length >= limit) return;
    const c = color ?? pickColor[kind] ?? FLOWER_BY_KIND[kind].colors[0];
    setStems((s) => [...s, slotFor(makeStem(kind, c), s.length, limit)]);
  };
  const removeFlower = (kind: FlowerKind) =>
    setStems((s) => {
      const i = s.map((x) => x.kind).lastIndexOf(kind);
      return i < 0 ? s : s.filter((_, j) => j !== i);
    });

  const sel = payload.stems.find((s) => s.id === selected) ?? null;
  const patchSel = (patch: Partial<Stem>) => setStems((s) => s.map((x) => (x.id === selected ? { ...x, ...patch } : x)));

  // what the 3D view shows: sender's stems + friends' flowers
  const viewBouquet = useMemo<BouquetPayload>(
    () => (contribs.length ? { ...payload, stems: [...payload.stems, ...contributionStems(contribs, payload.stems.length)] } : payload),
    [payload, contribs],
  );

  const canSend = payload.stems.length + contribs.length > 0;

  // ---- persistence to Supabase
  const persist = async () => {
    const row = await saveGift(giftId, "bouquet", payload, {
      sender_name: payload.card.from.trim().slice(0, 60),
      recipient_name: payload.card.to.trim().slice(0, 60),
      group_mode: groupMode,
    });
    setGiftId(row.id);
    setGift(row);
    return row;
  };

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    setError(null);
    try {
      await fn();
    } catch (e) {
      console.error(e);
      setError("มีบางอย่างผิดพลาด ลองใหม่อีกครั้งนะ" + (e instanceof Error && e.message ? ` (${e.message})` : ""));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <Header compact />
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-0 overflow-x-hidden lg:grid-cols-[minmax(0,1fr)_440px]">
        {/* ---------- 3D stage */}
        <section className="relative h-[52vh] min-h-[340px] lg:sticky lg:top-0 lg:h-[calc(100dvh-56px)]">
          <LazyScene
            handle={scene}
            bouquet={viewBouquet}
            editable
            selectedId={selected}
            onSelect={setSelected}
            onMove={(id, theta, r) => setStems((s) => s.map((x) => (x.id === id ? { ...x, theta, r } : x)))}
            className="h-full w-full touch-none"
          />
          {payload.floating && (
            <p className="font-display pointer-events-none absolute inset-x-0 top-4 text-center text-2xl font-bold drop-shadow-[0_2px_0_white]">
              {payload.floating}
            </p>
          )}
          {payload.stems.length === 0 && contribs.length === 0 && step < 1 && (
            <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-sm text-ink-soft">
              เลือกกระดาษห่อก่อน แล้วไปเลือกดอกไม้ในขั้นที่ 2
            </p>
          )}
          {payload.stems.length > 0 && !sel && (
            <p className="pointer-events-none absolute inset-x-0 bottom-3 px-3 text-center text-xs text-ink-soft">
              แตะดอกไม้เพื่อแก้ไข · ลากเพื่อย้ายตำแหน่ง · ลากพื้นที่ว่างเพื่อหมุนดู
            </p>
          )}
          {sel && (
            <div className="sticker-sm pop-in absolute inset-x-3 bottom-3 mx-auto max-w-md bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <b>{FLOWER_BY_KIND[sel.kind].th}</b>
                <button className="text-sm underline" onClick={() => setSelected(null)}>เสร็จ</button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {FLOWER_BY_KIND[sel.kind].colors.map((c) => (
                  <button key={c} aria-label={`สี ${c}`} aria-pressed={sel.color === c} className="swatch h-7 w-7" style={{ background: c }} onClick={() => patchSel({ color: c })} />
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
                onClick={() => setStep(i)}
                className={`rounded-2xl border-2 border-ink px-1 py-1.5 text-xs font-bold sm:text-sm ${step === i ? "bg-ink text-white" : i < step ? "bg-mint" : "bg-white"}`}
              >
                <span className="block text-[10px] opacity-70">ขั้น {i + 1}</span>
                {label}
              </button>
            ))}
          </nav>

          <div className="space-y-6 p-4 sm:p-5">
            {step === 0 && <WrapStep payload={payload} setWrap={setWrap} setBg={(c) => update((p) => ({ ...p, background: c }))} />}

            {step === 1 && (
              <FlowerStep
                payload={payload}
                limit={limit}
                countOf={countOf}
                addFlower={addFlower}
                removeFlower={removeFlower}
                pickColor={pickColor}
                setPickColor={(k, c) => setPickColor((p) => ({ ...p, [k]: c }))}
                random={() => setStems(() => randomBouquet(payload.wrap.size))}
                arrange={() => setStems((s) => autoArrange(s))}
                clear={() => setStems(() => [])}
                addCombo={(kinds) => {
                  const room = limit - payload.stems.length;
                  const add = kinds.flatMap((k) => [k, k]).slice(0, room).map((k) => makeStem(k, FLOWER_BY_KIND[k].colors[0]));
                  setStems((s) => [...s, ...add.map((st, j) => slotFor(st, s.length + j, limit))]);
                }}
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
                setGift={setGift}
                scene={scene}
                resetDraft={() => {
                  localStorage.removeItem(DRAFT_KEY);
                  setPayload(emptyBouquet());
                  setGiftId(null);
                  setGift(null);
                  setContribs([]);
                  setGroupMode(false);
                  setStep(0);
                }}
              />
            )}

            {error && <p className="sticker-sm bg-pink p-3 text-sm">{error}</p>}

            <div className="flex justify-between gap-3 pt-2">
              <button className="btn btn-ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>← ย้อนกลับ</button>
              {step < 3 && (
                <button className="btn btn-primary" onClick={() => setStep((s) => s + 1)}>ถัดไป →</button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ========================================================== step 1: wrap */
function WrapStep({ payload, setWrap, setBg }: {
  payload: BouquetPayload; setWrap: (p: Partial<BouquetPayload["wrap"]>) => void; setBg: (c: string) => void;
}) {
  const w = payload.wrap;
  const styles: [WrapStyle, string][] = [["cone", "ทรงกรวย"], ["round", "ทรงกลม"], ["bag", "ทรงตะกร้า"]];
  return (
    <>
      <div>
        <h2 className="font-display text-2xl font-bold">เลือกกระดาษห่อ</h2>
        <p className="text-sm text-ink-soft">เปลี่ยนได้ตลอด ดอกไม้ที่เลือกไว้จะไม่หาย</p>
      </div>
      <Group title="ทรง">
        <div className="flex flex-wrap gap-2">
          {styles.map(([v, l]) => (
            <button key={v} className="chip" aria-pressed={w.style === v} onClick={() => setWrap({ style: v })}>{l}</button>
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
      <Group title="สีกระดาษ">
        <Swatches colors={PAPER_COLORS} value={w.paper} onChange={(paper) => setWrap({ paper })} />
      </Group>
      <Group title="ลาย">
        <div className="flex gap-2">
          {([["plain", "เรียบ"], ["dots", "จุด"], ["stripes", "ทาง"]] as const).map(([v, l]) => (
            <button key={v} className="chip" aria-pressed={w.pattern === v} onClick={() => setWrap({ pattern: v })}>{l}</button>
          ))}
        </div>
      </Group>
      <Group title="สีริบบิ้น">
        <Swatches colors={RIBBON_COLORS} value={w.ribbon} onChange={(ribbon) => setWrap({ ribbon })} />
      </Group>
      <Group title="พื้นหลัง">
        <Swatches colors={BG_COLORS} value={payload.background} onChange={setBg} />
      </Group>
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
  const n = payload.stems.length;
  const [tab, setTab] = useState<"bloom" | "green">("bloom");
  const list = FLOWERS.filter((f) => (tab === "green" ? f.green : !f.green));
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
        <button className="chip" onClick={props.arrange} disabled={!n}>จัดเรียงใหม่</button>
        <button className="chip" onClick={props.clear} disabled={!n}>ล้าง</button>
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

      <div className="grid grid-cols-2 gap-2 rounded-full border-2 border-ink bg-white p-1">
        <button className={`rounded-full py-1.5 font-bold ${tab === "bloom" ? "bg-ink text-white" : ""}`} onClick={() => setTab("bloom")}>ดอกไม้</button>
        <button className={`rounded-full py-1.5 font-bold ${tab === "green" ? "bg-ink text-white" : ""}`} onClick={() => setTab("green")}>ใบไม้</button>
      </div>

      <ul className="space-y-2">
        {list.map((f) => {
          const c = props.countOf(f.kind);
          const color = props.pickColor[f.kind] ?? f.colors[0];
          return (
            <li key={f.kind} className="sticker-sm flex items-center gap-3 bg-white p-3">
              <span className="h-5 w-5 shrink-0 rounded-full border-2 border-ink" style={{ background: color }} />
              <div className="min-w-0 flex-1">
                <div className="font-bold">{f.th}</div>
                <div className="truncate text-xs text-ink-soft">{f.meaning}</div>
                {f.colors.length > 1 && (
                  <div className="mt-1.5 flex gap-1.5">
                    {f.colors.map((col) => (
                      <button key={col} aria-label={`${f.th} สี ${col}`} aria-pressed={color === col} className="swatch h-5 w-5 border-[1.5px]" style={{ background: col }} onClick={() => props.setPickColor(f.kind, col)} />
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink bg-white font-bold disabled:opacity-30" disabled={!c} onClick={() => props.removeFlower(f.kind)} aria-label={`ลด${f.th}`}>−</button>
                <span className="w-5 text-center font-bold">{c}</span>
                <button className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink bg-ink font-bold text-white disabled:opacity-30" disabled={n >= limit} onClick={() => props.addFlower(f.kind, color)} aria-label={`เพิ่ม${f.th}`}>+</button>
              </div>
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
  const [recording, setRecording] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const card = payload.card;
  const setCard = (patch: Partial<BouquetPayload["card"]>) => update((p) => ({ ...p, card: { ...p.card, ...patch } }));
  const setMedia = (patch: Partial<BouquetPayload["media"]>) => update((p) => ({ ...p, media: { ...p.media, ...patch } }));

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setErr(null);
    try {
      const room = 3 - payload.media.photos.length;
      const urls: string[] = [];
      for (const f of Array.from(files).slice(0, room)) urls.push(await uploadMedia(await resizeImage(f), "jpg"));
      update((p) => ({ ...p, media: { ...p.media, photos: [...p.media.photos, ...urls] } }));
    } catch {
      setErr("อัปโหลดรูปไม่สำเร็จ");
    } finally {
      setUploading(false);
    }
  };

  const toggleRecord = async () => {
    if (recording) {
      rec.current?.stop();
      return;
    }
    setErr(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
      const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        if (timer.current) clearTimeout(timer.current);
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const type = (r.mimeType || "audio/webm").split(";")[0];
        const blob = new Blob(chunks, { type });
        setUploading(true);
        try {
          const url = await uploadMedia(blob, type === "audio/mp4" ? "m4a" : "webm");
          setMedia({ voice: url });
        } catch {
          setErr("อัปโหลดเสียงไม่สำเร็จ");
        } finally {
          setUploading(false);
        }
      };
      rec.current = r;
      r.start();
      setRecording(true);
      timer.current = setTimeout(() => r.state === "recording" && r.stop(), 60_000);
    } catch {
      setErr("เปิดไมโครโฟนไม่ได้ ลองอนุญาตการใช้ไมค์ในเบราว์เซอร์");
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
            <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-ink bg-white text-2xl">
              +
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addPhotos(e.target.files)} />
            </label>
          )}
        </div>
      </Group>

      <MusicPicker value={payload.media.music ?? null} onChange={(music) => setMedia({ music })} />

      <Group title="ข้อความเสียง (สูงสุด 1 นาที)">
        <div className="flex flex-wrap items-center gap-3">
          <button className={`btn ${recording ? "bg-pink-deep text-white" : "btn-ghost"}`} onClick={toggleRecord} disabled={uploading}>
            {recording ? "● หยุดอัด" : payload.media.voice ? "อัดใหม่" : "🎙 อัดเสียง"}
          </button>
          {payload.media.voice && !recording && (
            <>
              <audio src={payload.media.voice} controls className="h-10 max-w-full" />
              <button className="text-sm underline" onClick={() => setMedia({ voice: null })}>ลบ</button>
            </>
          )}
        </div>
      </Group>
      {uploading && <p className="text-sm text-ink-soft">กำลังอัปโหลด…</p>}
      {err && <p className="text-sm text-pink-deep">{err}</p>}
    </>
  );
}

/* ========================================================== step 4: send */
function SendStep(props: {
  payload: BouquetPayload; gift: GiftRow | null; groupMode: boolean; setGroupMode: (v: boolean) => void;
  contribs: Contribution[]; refreshContribs: () => Promise<void>; canSend: boolean; busy: string | null;
  persist: () => Promise<GiftRow>; run: (label: string, fn: () => Promise<void>) => Promise<void>;
  setGift: (g: GiftRow) => void; scene: React.RefObject<SceneHandle | null>; resetDraft: () => void;
}) {
  const { gift, groupMode, busy } = props;
  const [when, setWhen] = useState<"now" | "later">("now");
  const [at, setAt] = useState("");
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const sent = gift?.status === "sent";
  const link = gift && sent ? giftUrl(gift.slug) : null;

  useEffect(() => {
    if (link) QRCode.toDataURL(link, { margin: 1, width: 360, color: { dark: "#3B2F4A", light: "#FFFFFF" } }).then(setQr);
  }, [link]);

  const copy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  const [minLocal] = useState(() => {
    const d = new Date(Date.now() + 5 * 60_000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  });

  const send = () =>
    props.run("send", async () => {
      const row = await props.persist();
      const unlock = when === "later" && at ? new Date(at) : null;
      props.setGift(await sendGift(row.id, unlock));
    });

  const saveEdits = () => props.run("save", async () => void (await props.persist()));

  const saveImage = () =>
    props.run("image", async () => {
      const png = await props.scene.current?.snapshot();
      if (!png) throw new Error("ยังโหลดช่อไม่เสร็จ");
      const story = await composeStory(png, props.payload.background, props.payload.floating || (props.payload.card.to ? `ถึง ${props.payload.card.to}` : ""));
      await shareOrDownload(story, "presentforyou-bouquet.png");
    });
  const saveVideo = () =>
    props.run("video", async () => {
      const v = await props.scene.current?.recordSpin(4);
      if (!v) throw new Error("เบราว์เซอร์นี้อัดวิดีโอไม่ได้ ลองเซฟเป็นรูปแทน");
      await shareOrDownload(v.blob, `presentforyou-bouquet.${v.ext}`);
    });

  const lineShare = link ? `https://line.me/R/msg/text/?${encodeURIComponent(`มีของขวัญมาให้ 💐 ${link}`)}` : "#";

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
            <input type="checkbox" className="mt-1 h-5 w-5 accent-[#3B2F4A]" checked={groupMode} onChange={(e) => props.setGroupMode(e.target.checked)} />
            <span>
              <b>ชวนเพื่อนช่วยกันทำ</b>
              <span className="block text-sm text-ink-soft">เพื่อนแต่ละคนเลือกดอกไม้ 1 ดอก + เขียนข้อความของตัวเอง ผู้รับจะเห็นว่าดอกไหนมาจากใคร</span>
            </span>
          </label>
          {groupMode && (
            <div className="mt-3 space-y-2">
              {gift?.group_mode ? (
                <>
                  <div className="flex gap-2">
                    <input readOnly className="field text-sm" value={joinUrl(gift.group_token)} />
                    <button className="btn btn-ghost shrink-0" onClick={() => copy(joinUrl(gift.group_token), "join")}>{copied === "join" ? "คัดลอกแล้ว" : "คัดลอก"}</button>
                  </div>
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

      {/* --- schedule */}
      {!sent && (
        <Group title="ส่งเมื่อไหร่">
          <div className="flex gap-2">
            <button className="chip" aria-pressed={when === "now"} onClick={() => setWhen("now")}>ส่งเลย</button>
            <button className="chip" aria-pressed={when === "later"} onClick={() => setWhen("later")}>ตั้งเวลาเปิด</button>
          </div>
          {when === "later" && (
            <div className="mt-3">
              <input type="datetime-local" className="field" min={minLocal} value={at} onChange={(e) => setAt(e.target.value)} />
              <p className="mt-1 text-xs text-ink-soft">ส่งลิงก์ได้เลยตอนนี้ ถ้าผู้รับเปิดก่อนเวลาจะเห็นนับถอยหลัง{groupMode ? " · เพื่อนยังใส่ดอกไม้เพิ่มได้จนถึงเวลานั้น" : ""}</p>
            </div>
          )}
        </Group>
      )}

      {!sent && (
        <button className="btn btn-primary w-full py-3 text-lg" disabled={!props.canSend || !!busy || (when === "later" && !at)} onClick={send}>
          {busy === "send" ? "กำลังส่ง…" : !props.canSend ? "ใส่ดอกไม้ก่อนนะ" : when === "later" ? "สร้างลิงก์ตั้งเวลา" : "สร้างลิงก์ของขวัญ"}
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
            <input readOnly className="field text-sm" value={link} />
            <button className="btn btn-primary shrink-0" onClick={() => copy(link, "link")}>{copied === "link" ? "คัดลอกแล้ว" : "คัดลอก"}</button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <a className="btn bg-[#06C755] text-white" href={lineShare} target="_blank" rel="noreferrer">ส่งทาง LINE</a>
            <button className="btn btn-ghost" onClick={() => navigator.share?.({ url: link, text: "มีของขวัญมาให้ 💐" }).catch(() => {})}>แชร์…</button>
          </div>
          {gift.unlock_at && new Date(gift.unlock_at) > new Date() && (
            <p className="text-sm">เปิดได้ตั้งแต่ <b>{new Date(gift.unlock_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</b></p>
          )}
          {gift.expires_at && <p className="text-xs text-ink-soft">ลิงก์ฟรีเปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p>}
          <p className="text-xs text-ink-soft">แก้ไขช่อได้จนกว่าผู้รับจะเปิด · ดูการตอบกลับได้ที่ <Link href="/my" className="underline">ของขวัญของฉัน</Link></p>
          {!gift.opened_at && (
            <button className="btn btn-ghost w-full" disabled={!!busy} onClick={saveEdits}>{busy === "save" ? "กำลังบันทึก…" : "บันทึกการแก้ไขล่าสุด"}</button>
          )}
          <button className="text-sm underline" onClick={props.resetDraft}>ทำช่อใหม่</button>
        </div>
      )}

      {/* --- save media */}
      <Group title="เซฟเก็บไว้ / ลง IG Story">
        <div className="grid grid-cols-2 gap-2">
          <button className="btn btn-ghost" disabled={!!busy || !props.canSend} onClick={saveImage}>{busy === "image" ? "กำลังเซฟ…" : "เซฟเป็นรูป"}</button>
          <button className="btn btn-ghost" disabled={!!busy || !props.canSend} onClick={saveVideo}>{busy === "video" ? "กำลังอัด 4 วิ…" : "เซฟวิดีโอหมุน"}</button>
        </div>
      </Group>

      <div className="sticker-sm bg-butter p-3 text-sm">
        <b>ลิงก์ยาวขึ้น 30 วัน / 1 ปี</b> — เร็ว ๆ นี้
      </div>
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
        <button key={c} aria-label={`สี ${c}`} aria-pressed={value === c} className="swatch" style={{ background: c }} onClick={() => onChange(c)} />
      ))}
    </div>
  );
}
