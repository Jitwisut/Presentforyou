"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import Header from "../Header";
import { MusicPicker, VoiceRecorder } from "../MediaFields";
import type { BookHandle } from "./BookScene";
import AskSend from "./AskSend";
import {
  ASK_BGS, COVERS, FONTS, KIND_TH, LIMITS, PAPERS, PATTERNS, PROPS, TEMPLATES,
  newAsk, newPage, normalizeAsk, ticketAt, withTemplate,
  type AskDoc, type AskPage, type PageKind, type PropId,
} from "@/lib/ask";
import { saveGift, type GiftRow } from "@/lib/gifts";
import { supabase, uploadMedia } from "@/lib/supabase";
import { settleMedia, trackMedia } from "@/lib/mediaBusy";
import { resizeImage } from "@/lib/media";

const BookScene = dynamic(() => import("./BookScene"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-ink-soft">กำลังพับกระดาษ…</div>,
});

const DRAFT_KEY = "pfy:ask-draft";
const STEPS = ["เรื่อง", "หน้าตา", "ฉาก", "คำถาม", "เพลง", "ส่ง"] as const;

export default function AskBuilder({ editId }: { editId?: string | null }) {
  const scene = useRef<BookHandle | null>(null);
  const [step, setStep] = useState(0);
  const [doc, setDocState] = useState<AskDoc>(newAsk);
  const docRef = useRef(doc);
  const past = useRef<AskDoc[]>([]);
  const future = useRef<AskDoc[]>([]);
  const [hist, setHist] = useState({ p: 0, f: 0 });
  const [gift, setGift] = useState<GiftRow<AskDoc> | null>(null);
  const [ready, setReady] = useState(false);
  const [sel, setSel] = useState(0);
  const [view, setView] = useState(-1);
  const [picks, setPicks] = useState<Record<number, number[]>>({});
  const [party, setParty] = useState(0);

  /* ---------- history */
  const syncHist = () => setHist({ p: past.current.length, f: future.current.length });
  const setLive = (d: AskDoc) => {
    docRef.current = d;
    setDocState(d);
  };
  const commit = useCallback((d: AskDoc) => {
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
  const update = (fn: (d: AskDoc) => AskDoc) => commit(fn(docRef.current));
  /** typing: one undo step per field focus, live updates while typing */
  const live = (fn: (d: AskDoc) => AskDoc) => setLive(fn(docRef.current));

  /* ---------- load + autosave */
  useEffect(() => {
    (async () => {
      if (editId) {
        const { data } = await supabase().from("gifts").select("*").eq("id", editId).maybeSingle();
        if (data && (data as GiftRow<AskDoc>).type === "ask") {
          const g = data as GiftRow<AskDoc>;
          setLive(normalizeAsk(g.payload));
          setGift(g);
          setStep(g.status === "sent" ? 5 : 0);
        }
      } else {
        try {
          const raw = localStorage.getItem(DRAFT_KEY);
          if (raw) {
            const d = JSON.parse(raw) as { doc: AskDoc; giftId: string | null; step: number };
            setLive(normalizeAsk(d.doc));
            setStep(Math.min(d.step ?? 0, 4));
            if (d.giftId) {
              const { data } = await supabase().from("gifts").select("*").eq("id", d.giftId).maybeSingle();
              if (data) setGift(data as GiftRow<AskDoc>);
            }
          }
        } catch { /* fresh start */ }
      }
      setReady(true);
    })();
  }, [editId]);

  useEffect(() => {
    if (!ready || editId) return;
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ doc, giftId: gift?.id ?? null, step }));
  }, [doc, gift, step, ready, editId]);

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

  /* ---------- which spread the preview shows */
  const nSpreads = doc.pages.length + 2;
  const qIndex = doc.pages.length;
  const goStep = (s: number) => {
    setStep(s);
    setPicks({});
    if (s === 0 || s === 1) setView(-1);
    if (s === 2) setView(Math.min(sel, doc.pages.length - 1));
    if (s === 3) setView(qIndex);
    if (s === 4) setView(0);
  };
  const pickPage = (i: number) => {
    setSel(i);
    setView(i);
  };
  useEffect(() => {
    // keep selections valid when pages are removed
    if (sel > doc.pages.length - 1) setSel(doc.pages.length - 1); // eslint-disable-line react-hooks/set-state-in-effect
    if (view > nSpreads - 1) setView(nSpreads - 1);
  }, [doc.pages.length, sel, view, nSpreads]);

  const persist = async () => {
    await settleMedia(); // a voice note / photo still uploading must make it into the gift
    const d = docRef.current;
    const row = await saveGift<AskDoc>(gift?.id ?? null, "ask", d, {
      sender_name: d.card.from.trim().slice(0, 60),
      recipient_name: d.card.to.trim().slice(0, 60),
      group_mode: false,
    });
    setGift(row);
    return row;
  };

  const reset = () => {
    localStorage.removeItem(DRAFT_KEY);
    past.current = [];
    future.current = [];
    syncHist();
    setLive(newAsk());
    setGift(null);
    setStep(0);
    setSel(0);
    setView(-1);
  };

  const setPage = (i: number, patch: Partial<AskPage>, typing = false) =>
    (typing ? live : update)((d) => ({ ...d, pages: d.pages.map((p, k) => (k === i ? { ...p, ...patch } : p)) }));

  const stepNav = (
    <nav className="grid grid-cols-6 gap-1.5">
      {STEPS.map((label, i) => (
        <button key={label} onClick={() => goStep(i)} className={`rounded-2xl border-2 border-ink px-0.5 py-1.5 text-[11px] font-bold sm:text-sm ${step === i ? "bg-ink text-white" : i < step ? "bg-mint" : "bg-white"}`}>
          <span className="block text-[10px] opacity-70">ขั้น {i + 1}</span>
          {label}
        </button>
      ))}
    </nav>
  );

  const viewLabel = view < 0 ? "ปก" : view < qIndex ? `หน้า ${view + 1}` : view === qIndex ? "คำถาม" : "หลังตอบใช่";

  return (
    <div className="flex min-h-dvh flex-col">
      <Header compact />
      <div className="grid min-w-0 flex-1 grid-cols-1 overflow-x-hidden lg:grid-cols-[minmax(0,1fr)_440px]">
        <section className="relative h-[54dvh] min-h-[360px] lg:sticky lg:top-0 lg:h-[calc(100dvh-56px)]" style={{ background: doc.background }}>
          {ready && (
            <BookScene
              handle={scene}
              doc={doc}
              spread={view}
              className="h-full w-full"
              hints
              picks={picks}
              onPick={(i, c) => setPicks((p) => ({ ...p, [i]: [...(p[i] ?? []), c] }))}
              onYes={() => {
                setView(qIndex + 1);
                setParty((n) => n + 1);
              }}
              onCover={() => setView(0)}
              onPage={() => setView((v) => (v === qIndex ? v : (v + 1) % nSpreads))}
              celebrate={party}
            />
          )}
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <div className="pointer-events-auto flex gap-1">
              <button className="chip bg-white text-xs" onClick={undo} disabled={!hist.p}>ย้อน</button>
              <button className="chip bg-white text-xs" onClick={redo} disabled={!hist.f}>ทำซ้ำ</button>
            </div>
            <button className="chip pointer-events-auto bg-white text-xs" onClick={() => confirm("เริ่มหนังสือใหม่ทั้งหมด?") && commit(withTemplate(newAsk(), "blank"))}>ล้าง</button>
          </div>
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2">
            <button className="chip bg-white text-sm" aria-label="หน้าก่อน" onClick={() => { setPicks({}); setView((v) => Math.max(-1, v - 1)); }} disabled={view < 0}>‹</button>
            <span className="sticker-sm bg-white/90 px-3 py-1 text-xs font-bold">{viewLabel}</span>
            <button className="chip bg-white text-sm" aria-label="หน้าถัดไป" onClick={() => setView((v) => Math.min(nSpreads - 1, v + 1))} disabled={view >= nSpreads - 1}>›</button>
          </div>
        </section>

        <aside className="min-w-0 border-t-2 border-ink lg:border-l-2 lg:border-t-0">
          <div className="sticky top-0 z-10 border-b-2 border-dashed border-ink/20 bg-paper p-3">{stepNav}</div>

          <div className="space-y-5 p-4">
            {/* ======================================== 1. story */}
            {step === 0 && (
              <>
                <Title t="อยากบอกเขาเรื่องอะไร" d="เลือกหนึ่งเรื่องเป็นจุดเริ่ม แก้ได้ทุกหน้าในขั้นถัดไป" />
                <div className="grid grid-cols-2 gap-2">
                  {TEMPLATES.map((t) => (
                    <button key={t.id} className={`sticker-sm flex items-start gap-2 p-3 text-left ${doc.template === t.id ? "bg-pink" : "bg-white"}`}
                      onClick={() => {
                        commit(withTemplate(docRef.current, t.id));
                        setSel(0);
                        setView(-1);
                      }}>
                      <span className="text-2xl leading-7">{t.emoji}</span>
                      <span>
                        <b className="block text-sm">{t.th}</b>
                        <span className="block text-[11px] leading-4 text-ink-soft">{t.blurb}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <button className="btn btn-primary w-full py-3 text-lg" onClick={() => goStep(1)}>ต่อไป: หน้าตาหนังสือ →</button>
              </>
            )}

            {/* ======================================== 2. look */}
            {step === 1 && (
              <>
                <Title t="หน้าตาหนังสือ" d="ปก กระดาษ และตัวหนังสือ" />
                <div className="sticker space-y-3 bg-white p-4">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-sm font-semibold">ถึง<input className="field mt-1" maxLength={60} value={doc.card.to} onFocus={checkpoint} onChange={(e) => live((d) => ({ ...d, card: { ...d.card, to: e.target.value } }))} placeholder="ชื่อผู้รับ" /></label>
                    <label className="text-sm font-semibold">จาก<input className="field mt-1" maxLength={60} value={doc.card.from} onFocus={checkpoint} onChange={(e) => live((d) => ({ ...d, card: { ...d.card, from: e.target.value } }))} placeholder="ชื่อคุณ" /></label>
                  </div>
                  <label className="block text-sm font-semibold">ชื่อบนปก
                    <input className="field mt-1 font-display" maxLength={30} value={doc.cover.title} onFocus={checkpoint} onChange={(e) => live((d) => ({ ...d, cover: { ...d.cover, title: e.target.value } }))} placeholder="เช่น เรื่องของเรา" />
                  </label>
                </div>
                <Field label="สีปก">
                  <div className="flex flex-wrap gap-2.5">
                    {COVERS.map((c) => (
                      <button key={c.id} aria-label={c.th} title={c.th} aria-pressed={doc.cover.color === c.id} className="swatch" style={{ background: c.color }} onClick={() => update((d) => ({ ...d, cover: { ...d.cover, color: c.id } }))} />
                    ))}
                  </div>
                </Field>
                <Field label="ลายปก">
                  <Chips items={PATTERNS} value={doc.cover.pattern} onPick={(pattern) => update((d) => ({ ...d, cover: { ...d.cover, pattern } }))} />
                </Field>
                <Field label="สีกระดาษ">
                  <Swatches colors={PAPERS} value={doc.paper} onChange={(paper) => update((d) => ({ ...d, paper }))} />
                </Field>
                <Field label="ตัวหนังสือ">
                  <div className="flex flex-wrap gap-2">
                    {FONTS.map((f) => (
                      <button key={f.id} className="chip text-sm" aria-pressed={doc.font === f.id} style={{ fontFamily: `var(${f.cssVar})` }} onClick={() => update((d) => ({ ...d, font: f.id }))}>{f.th} ก ข ค</button>
                    ))}
                  </div>
                </Field>
                <Field label="พื้นหลัง">
                  <Swatches colors={ASK_BGS} value={doc.background} onChange={(background) => update((d) => ({ ...d, background }))} />
                </Field>
                <Nav back={() => goStep(0)} next={() => goStep(2)} label="ต่อไป: แต่งฉาก →" />
              </>
            )}

            {/* ======================================== 3. pages */}
            {step === 2 && (
              <>
                <Title t="แต่งทีละหน้า" d={`สูงสุด ${LIMITS.pages} หน้า · แตะหนังสือเพื่อพลิกดู`} />
                <div className="flex flex-wrap gap-1.5">
                  {doc.pages.map((p, i) => (
                    <button key={p.id} className={`chip text-xs ${sel === i ? "" : "bg-white"}`} aria-pressed={sel === i} onClick={() => pickPage(i)}>
                      {i + 1}. {KIND_TH[p.kind]}
                    </button>
                  ))}
                  {doc.pages.length < LIMITS.pages && (
                    <button className="chip bg-butter text-xs" onClick={() => {
                      update((d) => ({ ...d, pages: [...d.pages.slice(0, sel + 1), newPage("words"), ...d.pages.slice(sel + 1)] }));
                      pickPage(sel + 1);
                    }}>+ เพิ่มหน้า</button>
                  )}
                </div>
                {doc.pages[sel] && (
                  <PageEditor
                    key={doc.pages[sel].id}
                    page={doc.pages[sel]}
                    index={sel}
                    count={doc.pages.length}
                    onFocusText={checkpoint}
                    set={(patch, typing) => setPage(sel, patch, typing)}
                    move={(dir) => {
                      const j = sel + dir;
                      if (j < 0 || j >= doc.pages.length) return;
                      update((d) => {
                        const pages = d.pages.slice();
                        [pages[sel], pages[j]] = [pages[j], pages[sel]];
                        return { ...d, pages };
                      });
                      pickPage(j);
                    }}
                    remove={() => {
                      if (doc.pages.length <= 1) return;
                      update((d) => ({ ...d, pages: d.pages.filter((_, k) => k !== sel) }));
                      pickPage(Math.max(0, sel - 1));
                    }}
                    addPhotos={(files) => trackMedia(async () => {
                      const page = docRef.current.pages[sel];
                      const urls: string[] = [];
                      for (const f of files.slice(0, LIMITS.photos - page.photos.length)) urls.push(await uploadMedia(await resizeImage(f, 1280), "jpg"));
                      update((d) => ({ ...d, pages: d.pages.map((p) => (p.id === page.id ? { ...p, photos: [...p.photos, ...urls].slice(0, LIMITS.photos) } : p)) }));
                    })}
                  />
                )}
                <Nav back={() => goStep(1)} next={() => goStep(3)} label="ต่อไป: คำถามสำคัญ →" />
              </>
            )}

            {/* ======================================== 4. the question */}
            {step === 3 && (
              <>
                <Title t="คำถามสำคัญ" d='หน้าสุดท้ายของหนังสือ ปุ่ม "ไม่" จะหนี หด เปลี่ยนคำพูด หรือพลิกเป็น "ใช่" แบบสุ่ม — ลองกดดูในหนังสือได้เลย' />
                <div className="sticker space-y-3 bg-white p-4">
                  <label className="block text-sm font-semibold">คำถาม
                    <input className="field mt-1 font-display text-lg" maxLength={60} value={doc.question.text} onFocus={checkpoint} onChange={(e) => live((d) => ({ ...d, question: { ...d.question, text: e.target.value } }))} placeholder="เช่น เป็นแฟนกันนะ?" />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-sm font-semibold">ปุ่มใช่<input className="field mt-1" maxLength={LIMITS.plea} value={doc.question.yes} onFocus={checkpoint} onChange={(e) => live((d) => ({ ...d, question: { ...d.question, yes: e.target.value } }))} /></label>
                    <label className="text-sm font-semibold">ปุ่มไม่<input className="field mt-1" maxLength={LIMITS.plea} value={doc.question.no} onFocus={checkpoint} onChange={(e) => live((d) => ({ ...d, question: { ...d.question, no: e.target.value } }))} /></label>
                  </div>
                  <label className="block text-sm font-semibold">คำที่ปุ่ม &quot;ไม่&quot; พูดตอนเขาพยายามกด <span className="font-normal text-ink-soft">(บรรทัดละคำ สูงสุด {LIMITS.pleas})</span>
                    <textarea className="field mt-1 min-h-28" value={doc.question.pleas.join("\n")} onFocus={checkpoint}
                      onChange={(e) => live((d) => ({ ...d, question: { ...d.question, pleas: e.target.value.split("\n").map((x) => x.slice(0, LIMITS.plea)).slice(0, LIMITS.pleas) } }))}
                      onBlur={() => setLive({ ...docRef.current, question: { ...docRef.current.question, pleas: docRef.current.question.pleas.map((x) => x.trim()).filter(Boolean) } })} />
                  </label>
                </div>
                <PropPicker label="ป๊อปอัพข้างคำถาม (สูงสุด 2)" max={2} value={doc.question.props} onChange={(props) => update((d) => ({ ...d, question: { ...d.question, props } }))} />

                <div className="sticker space-y-3 bg-mint p-4">
                  <p className="font-bold">หลังตอบ &quot;ใช่&quot;</p>
                  <input className="field font-display" maxLength={LIMITS.title} value={doc.done.title} onFocus={checkpoint} onChange={(e) => live((d) => ({ ...d, done: { ...d.done, title: e.target.value } }))} placeholder="เช่น เย้! เป็นแฟนกันแล้วนะ" />
                  <textarea className="field min-h-20" maxLength={LIMITS.body} value={doc.done.body} onFocus={checkpoint} onChange={(e) => live((d) => ({ ...d, done: { ...d.done, body: e.target.value } }))} placeholder="ข้อความต่อจากนั้น" />
                  <button className="text-sm underline" onClick={() => setView(qIndex + 1)}>ดูหน้านี้ในหนังสือ</button>
                </div>

                <div className="sticker space-y-3 bg-butter p-4">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="checkbox" className="mt-1 h-5 w-5 accent-[#3B2F4A]" checked={doc.ticket.on} onChange={(e) => { update((d) => ({ ...d, ticket: { ...d.ticket, on: e.target.checked } })); if (e.target.checked) setView(qIndex + 1); }} />
                    <span><b>🎟 ตั๋วนัดเมื่อตอบใช่</b><span className="block text-sm text-ink-soft">ตั๋วเด้งขึ้นจากหน้าสุดท้าย ผู้รับเซฟเป็นรูปหรือเพิ่มลงปฏิทินได้</span></span>
                  </label>
                  {doc.ticket.on && (
                    <div className="space-y-2">
                      <input className="field" maxLength={30} value={doc.ticket.title} onFocus={checkpoint} onChange={(e) => live((d) => ({ ...d, ticket: { ...d.ticket, title: e.target.value } }))} placeholder="ชื่อตั๋ว เช่น เดทแรก" />
                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-xs font-semibold">วันที่<input type="date" className="field mt-1" value={doc.ticket.date} onChange={(e) => update((d) => ({ ...d, ticket: { ...d.ticket, date: e.target.value, at: ticketAt(e.target.value, d.ticket.time) } }))} /></label>
                        <label className="text-xs font-semibold">เวลา (ไม่ใส่ = ทั้งวัน)<input type="time" className="field mt-1" value={doc.ticket.time} onChange={(e) => update((d) => ({ ...d, ticket: { ...d.ticket, time: e.target.value, at: ticketAt(d.ticket.date, e.target.value) } }))} /></label>
                      </div>
                      <input className="field" maxLength={60} value={doc.ticket.place} onFocus={checkpoint} onChange={(e) => live((d) => ({ ...d, ticket: { ...d.ticket, place: e.target.value } }))} placeholder="สถานที่" />
                      <input className="field" maxLength={80} value={doc.ticket.note} onFocus={checkpoint} onChange={(e) => live((d) => ({ ...d, ticket: { ...d.ticket, note: e.target.value } }))} placeholder="หมายเหตุ เช่น แต่งตัวสบาย ๆ มานะ" />
                    </div>
                  )}
                </div>

                <div className="sticker bg-lilac p-4">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="checkbox" className="mt-1 h-5 w-5 accent-[#3B2F4A]" checked={doc.clip} onChange={(e) => update((d) => ({ ...d, clip: e.target.checked }))} />
                    <span>
                      <b>📹 ขอดูหน้าเขาตอนตอบ</b>
                      <span className="block text-sm text-ink-soft">ก่อนถึงคำถาม ผู้รับจะถูกถามว่าอยากให้กล้องหน้าอัดคลิปสั้น ๆ ตอนตอบไหม เขาดูคลิปก่อนแล้วเลือกเองว่าจะส่งหรือไม่ · คุณดูได้คนเดียวที่ &quot;ของขวัญของฉัน&quot; และคลิปจะหมดอายุพร้อมลิงก์</span>
                    </span>
                  </label>
                </div>
                <Nav back={() => goStep(2)} next={() => goStep(4)} label="ต่อไป: เพลงและเสียง →" />
              </>
            )}

            {/* ======================================== 5. music + voice */}
            {step === 4 && (
              <>
                <Title t="เพลงและเสียง" d="ไม่บังคับ" />
                <MusicPicker value={doc.media.music} onChange={(music) => update((d) => ({ ...d, media: { ...d.media, music } }))} />
                <div className="sticker space-y-1 bg-peach p-4">
                  <p className="font-bold">🎙 อัดเสียงอ่านให้ฟัง</p>
                  <p className="text-sm">ผู้รับกดฟังได้ระหว่างเปิดหนังสือ</p>
                  <div className="pt-2">
                    <VoiceRecorder value={doc.media.voice} onChange={(voice) => update((d) => ({ ...d, media: { ...d.media, voice } }))} />
                  </div>
                </div>
                <Nav back={() => goStep(3)} next={() => goStep(5)} label="ต่อไป: ส่ง →" />
              </>
            )}

            {step === 5 && <AskSend doc={doc} gift={gift} setGift={setGift} persist={persist} reset={reset} scene={scene} />}
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ================================================================ one page */
function PageEditor({ page, index, count, set, move, remove, addPhotos, onFocusText }: {
  page: AskPage; index: number; count: number; onFocusText: () => void;
  set: (patch: Partial<AskPage>, typing?: boolean) => void;
  move: (dir: -1 | 1) => void; remove: () => void; addPhotos: (files: File[]) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const changeKind = (kind: PageKind) => {
    if (kind === page.kind) return;
    const fresh = newPage(kind);
    set({ kind, quiz: kind === "quiz" ? page.quiz ?? fresh.quiz : null, props: kind === "photo" ? page.props.slice(0, 2) : page.props });
  };
  const quiz = page.quiz;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-xl font-bold">หน้า {index + 1}</h3>
        <div className="flex gap-1">
          <button className="chip bg-white text-xs" disabled={index === 0} onClick={() => move(-1)}>← ย้าย</button>
          <button className="chip bg-white text-xs" disabled={index === count - 1} onClick={() => move(1)}>ย้าย →</button>
          <button className="chip bg-white text-xs" disabled={count <= 1} onClick={() => confirm("ลบหน้านี้?") && remove()}>ลบ</button>
        </div>
      </div>
      <Field label="หน้านี้เป็นแบบ">
        <Chips items={(Object.keys(KIND_TH) as PageKind[]).map((id) => ({ id, th: KIND_TH[id] }))} value={page.kind} onPick={changeKind} />
      </Field>

      <div className="sticker space-y-3 bg-white p-4">
        <label className="block text-sm font-semibold">{page.kind === "quiz" ? "คำถามควิซ" : "หัวเรื่อง"}
          <input className="field mt-1 font-display text-lg" maxLength={LIMITS.title} value={page.title} onFocus={onFocusText} onChange={(e) => set({ title: e.target.value }, true)} />
        </label>
        {page.kind !== "quiz" && (
          <label className="block text-sm font-semibold">ข้อความ
            <textarea className="field mt-1 min-h-20" maxLength={LIMITS.body} value={page.body} onFocus={onFocusText} onChange={(e) => set({ body: e.target.value }, true)} />
          </label>
        )}
        {page.kind === "count" && (
          <label className="block text-sm font-semibold">นับตั้งแต่วันที่
            <input type="date" className="field mt-1" value={page.since ?? ""} max={new Date().toISOString().slice(0, 10)} onChange={(e) => set({ since: e.target.value || null })} />
            <span className="mt-1 block text-xs font-normal text-ink-soft">ตัวเลขจะนับวันขึ้นเองทุกวันที่เขาเปิดดู</span>
          </label>
        )}
      </div>

      {page.kind === "quiz" && quiz && (
        <div className="sticker space-y-2 bg-lilac p-4">
          <p className="text-sm font-bold">ตัวเลือก (แตะวงกลมเพื่อตั้งคำตอบที่ถูก)</p>
          {quiz.choices.map((c, k) => (
            <div key={k} className="flex items-center gap-2">
              <input type="radio" name={`ans-${page.id}`} className="h-5 w-5 accent-[#3B2F4A]" checked={quiz.answer === k} onChange={() => set({ quiz: { ...quiz, answer: k } })} aria-label={`ข้อ ${k + 1} ถูก`} />
              <input className="field" maxLength={LIMITS.choice} value={c} onFocus={onFocusText} onChange={(e) => set({ quiz: { ...quiz, choices: quiz.choices.map((x, j) => (j === k ? e.target.value : x)) } }, true)} placeholder={`ตัวเลือกที่ ${k + 1}`} />
              {quiz.choices.length > 2 && (
                <button className="text-sm underline" onClick={() => set({ quiz: { ...quiz, choices: quiz.choices.filter((_, j) => j !== k), answer: quiz.answer === k ? 0 : quiz.answer > k ? quiz.answer - 1 : quiz.answer } })}>ลบ</button>
              )}
            </div>
          ))}
          {quiz.choices.length < 3 && <button className="chip bg-white text-xs" onClick={() => set({ quiz: { ...quiz, choices: [...quiz.choices, ""] } })}>+ เพิ่มตัวเลือก</button>}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <label className="text-xs font-semibold">ตอบถูกแล้วขึ้นว่า<input className="field mt-1" maxLength={60} value={quiz.right} onFocus={onFocusText} onChange={(e) => set({ quiz: { ...quiz, right: e.target.value } }, true)} /></label>
            <label className="text-xs font-semibold">ตอบผิดแล้วขึ้นว่า<input className="field mt-1" maxLength={60} value={quiz.wrong} onFocus={onFocusText} onChange={(e) => set({ quiz: { ...quiz, wrong: e.target.value } }, true)} /></label>
          </div>
        </div>
      )}

      {page.kind === "photo" && (
        <Field label={`รูป (${page.photos.length}/${LIMITS.photos}) — ตั้งขึ้นเป็นโพลารอยด์`}>
          <div className="flex flex-wrap gap-2">
            {page.photos.map((u) => (
              <button key={u} className="relative" onClick={() => set({ photos: page.photos.filter((x) => x !== u) })} aria-label="เอารูปออก">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="" className="h-16 w-16 rounded-xl border-2 border-ink object-cover" />
                <span className="absolute -right-1 -top-1 rounded-full border-2 border-ink bg-white px-1 text-[10px]">✕</span>
              </button>
            ))}
            {page.photos.length < LIMITS.photos && (
              <label className="grid h-16 w-16 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-ink text-xl">
                {busy ? "…" : "+"}
                <input type="file" accept="image/*" multiple className="hidden" onChange={async (e) => {
                  // copy first: clearing the input empties the FileList it handed us
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  if (!files.length) return;
                  setBusy(true);
                  setErr(null);
                  try { await addPhotos(files); } catch { setErr("อัปโหลดรูปไม่สำเร็จ ลองใหม่อีกครั้งนะ"); } finally { setBusy(false); }
                }} />
              </label>
            )}
          </div>
          {err && <p className="mt-1 text-sm text-pink-deep">{err}</p>}
        </Field>
      )}

      {page.kind !== "quiz" && (
        <PropPicker label={`ป๊อปอัพบนหน้า (สูงสุด ${page.kind === "photo" ? 2 : LIMITS.props})`} max={page.kind === "photo" ? 2 : LIMITS.props} value={page.props} onChange={(props) => set({ props })} />
      )}
    </div>
  );
}

/** Grid of paper pop-ups (drawn with the same art as the 3D cut-outs). */
function PropPicker({ label, value, onChange, max }: { label: string; value: PropId[]; onChange: (v: PropId[]) => void; max: number }) {
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  useEffect(() => {
    let on = true;
    import("./paper").then(({ propThumb }) => {
      if (!on) return;
      setThumbs(Object.fromEntries(PROPS.map((p) => [p.id, propThumb(p.id, 80)])));
    });
    return () => {
      on = false;
    };
  }, []);
  const toggle = (id: PropId) => {
    if (value.includes(id)) onChange(value.filter((x) => x !== id));
    else onChange([...value, id].slice(-max));
  };
  return (
    <Field label={label}>
      <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
        {PROPS.map((p) => {
          const on = value.includes(p.id);
          return (
            <button key={p.id} title={p.th} aria-label={p.th} aria-pressed={on} onClick={() => toggle(p.id)}
              className={`relative grid aspect-square place-items-center rounded-xl border-2 ${on ? "border-ink bg-pink" : "border-ink/15 bg-white"}`}>
              {thumbs[p.id] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumbs[p.id]} alt="" className="h-[82%] w-[82%]" />
              ) : (
                <span className="text-lg">{p.emoji}</span>
              )}
              {on && <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-ink text-[9px] text-white">{value.indexOf(p.id) + 1}</span>}
            </button>
          );
        })}
      </div>
    </Field>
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

function Nav({ back, next, label }: { back: () => void; next: () => void; label: string }) {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-2">
      <button className="btn btn-ghost" onClick={back}>←</button>
      <button className="btn btn-primary" onClick={next}>{label}</button>
    </div>
  );
}

function Chips<T extends string>({ items, value, onPick }: { items: { id: T; th: string }[]; value: T; onPick: (v: T) => void }) {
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
        <button key={c} aria-label={`สี ${c}`} aria-pressed={value === c} className="swatch" style={{ background: c }} onClick={() => onChange(c)} />
      ))}
    </div>
  );
}
