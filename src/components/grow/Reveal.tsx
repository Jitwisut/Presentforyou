"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/components/FeedbackLink";
import ReplyPanel from "../ReplyPanel";
import Watermark from "../Watermark";
import { Leaves, NoteForm } from "./Leaves";
import { saveCard, saveReminder } from "./keepsakes";
import Plant from "./Plant";
import WaterReminder from "./WaterReminder";
import { GROW_NEED, decorOf, decorSets, grownOfStage, normalizeGrow, species, stageNames, stageOf, type GrowDoc, type GrowState, type LeafNote } from "@/lib/grow";
import { supabase } from "@/lib/supabase";

/**
 * The plant the sender and the recipient look after together.
 * Growth and the hidden message are decided by the database: this view only asks it to water, then shows the answer.
 * With `close` (the sender's preview before sending) there is no server state, so a slider shows every stage.
 */
export default function Reveal({ doc: first, slug, grow: firstGrow, close }: {
  doc: GrowDoc;
  slug?: string;
  grow?: GrowState | null;
  close?: () => void;
}) {
  const preview = !!close;
  const [doc, setDoc] = useState(first);
  const [grow, setGrow] = useState<GrowState | null>(firstGrow ?? null);
  const [demo, setDemo] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const capture = useRef<(() => HTMLCanvasElement) | null>(null);
  const revision = useRef(0);
  const [sample, setSample] = useState<LeafNote[]>(() => [
    { role: "owner", day: new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10), text: "วันนี้เหนื่อยไหม พักสักนิดนะ 🌱" },
  ]);
  const burst = useRef(0);

  const grown = preview ? grownOfStage(demo) : (grow?.grown ?? 0);
  const decor = decorOf(grown), decorNames = decorSets[doc.set].items;
  const need = grow?.need ?? GROW_NEED;
  const stage = preview ? demo : stageOf(grown, need);
  const bloomed = stage >= 4;
  const role = preview ? "recipient" : grow?.role ?? "owner";
  const notes = preview ? sample : grow?.notes ?? [];
  const today = preview ? sample[0].day : grow?.today;
  const sent = notes.some((n) => n.role === role && n.day === today);
  const mine = role === "owner" ? grow?.owner_today : grow?.recipient_today;
  const theirs = role === "owner" ? grow?.recipient_today : grow?.owner_today;
  const them = role === "owner" ? doc.to || "ผู้รับ" : doc.from || "ผู้ส่ง";

  const apply = useCallback((data: { grow?: GrowState | null; payload?: unknown } | null) => {
    if (data?.grow) {
      revision.current++;
      setGrow(data.grow);
    }
    if (data?.payload) setDoc(normalizeGrow(data.payload as Partial<GrowDoc>));
  }, []);

  // coming back to the tab: the other person may have watered in the meantime
  useEffect(() => {
    if (preview || !slug) return;
    const refresh = async () => {
      if (document.hidden) return;
      const version = revision.current;
      try {
        const { data } = await supabase().rpc("open_gift", { p_slug: slug });
        if (revision.current === version) apply(data);
      } catch {
        // the next visit tries again
      }
    };
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, 60000);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [preview, slug, apply]);

  async function water() {
    if (!slug || busy || mine) return;
    setBusy(true);
    setError("");
    try {
      const { data, error: err } = await supabase().rpc("water_grow", { p_slug: slug });
      if (err || !data) throw err ?? new Error();
      burst.current = 1;
      apply(data);
    } catch {
      setError("รดน้ำไม่สำเร็จ ลองอีกครั้งนะ");
    } finally {
      setBusy(false);
    }
  }

  async function sendNote(text: string) {
    if (!today) return false;
    if (preview) {
      setSample((prev) => [...prev, { day: today, role, text }]);
      return true;
    }
    const { data, error } = await supabase().rpc("leave_grow_note", { p_slug: slug, p_day: today, p_note: text });
    if (error || !data?.grow) return false;
    apply(data);
    return true;
  }

  const label = doc.name.trim() || species[doc.species].name;
  const Container = close ? "section" : "main";
  const Title = close ? "h2" : "h1";
  return (
    <Container id={close ? undefined : "main-content"} tabIndex={close ? undefined : -1} className="mx-auto max-w-lg space-y-4 px-4 py-5 text-center">
      {close && (
        <button className="chip" onClick={close}>
          กลับไปแต่งต่อ
        </button>
      )}
      <Title className="font-display break-words text-2xl font-bold">
        {doc.to ? `${label} ของ ${doc.to}` : label}
      </Title>
      <div className="relative">
        <Plant capture={capture} look={doc} stage={stage} burst={burst} decor={decor} />
        <Watermark className="bottom-2 right-3 w-24" />
        <Leaves notes={notes} role={role} doc={doc} bloomed={bloomed} slug={slug} />
      </div>

      <p className="font-bold" aria-live="polite">
        {stageNames[stage]}
        {!bloomed && ` · โตแล้ว ${grown}/${need} วัน`}
      </p>
      <div className="flex justify-center gap-1.5" aria-hidden="true">
        {Array.from({ length: need }, (_, i) => (
          <span key={i} className={`size-4 rounded-full border-2 border-ink ${i < grown ? "bg-mint" : "bg-white"}`} />
        ))}
      </div>

      {preview ? (
        <div className="sticker bg-white p-4 text-left">
          <label className="block font-bold">
            ลองดูการเติบโตของต้นไม้ (เฉพาะตัวอย่าง)
            <input type="range" min={0} max={4} step={1} value={demo} onChange={(e) => setDemo(Number(e.target.value))} className="mt-2 w-full" />
          </label>
          <p className="mt-1 text-sm">{stageNames[demo]}</p>
        </div>
      ) : (
        <div className="sticker space-y-3 bg-white p-4 text-left">
          <p className="text-sm">ต้นไม้จะโตก็ต่อเมื่อ <b>ทั้งสองคนรดน้ำในวันเดียวกัน</b> ครบ {need} วันจึงจะออกดอกและเปิดข้อความที่ซ่อนไว้</p>
          <ul className="space-y-1 text-sm">
            <li>{mine ? "✓" : "○"} คุณ{role === "owner" ? " (ผู้ส่ง)" : ""}: {mine ? "รดวันนี้แล้ว" : "ยังไม่ได้รดวันนี้"}</li>
            <li className="break-words">{theirs ? "✓" : "○"} {them}: {theirs ? "รดวันนี้แล้ว" : "ยังไม่ได้รดวันนี้"}</li>
          </ul>
          {!bloomed && (
            <button className="btn btn-primary w-full" disabled={busy || !!mine} onClick={water}>
              {mine ? "รดวันนี้แล้ว · พรุ่งนี้มารดอีกนะ" : busy ? "กำลังรด…" : "💧 รดน้ำวันนี้"}
            </button>
          )}
          {mine && !theirs && !bloomed && <p className="text-xs text-ink-soft">รอ {them} มารดวันนี้ด้วย ต้นไม้ถึงจะนับวันนี้</p>}
          {!bloomed && <button className="chip text-sm" onClick={() => saveReminder(need - grown, !!mine)}>
            โหลดไฟล์ปฏิทินเตือนรดน้ำ · 20:00 น. เวลาไทย
          </button>}
        </div>
      )}

      {slug && !preview && !bloomed && mine && <WaterReminder slug={slug} role={role} />}
      {error && <p role="alert" className="alert-error">{error}</p>}
      {today && (preview || mine) && (
        <div className="sticker bg-white p-4 text-left">
          {sent ? <p role="status">ฝากใบไม้แล้ว 🍃 แตะใบไม้บนภาพเพื่ออ่าน</p> :
            <NoteForm key={today + role} preview={preview} send={sendNote} />}
        </div>
      )}
      {bloomed && (
        <button className="btn btn-primary" onClick={async () => {
          try {
            if (!capture.current) throw new Error();
            await saveCard(capture.current(), doc, label);
            setError("");
          } catch { setError("ยังสร้างภาพไม่ได้ ลองอีกครั้งเมื่อภาพ 3D พร้อมนะ"); }
        }}>บันทึกภาพต้นไม้ของเรา</button>
      )}

      <div className="sticker bg-white p-4 text-left">
        <p className="font-bold">
          ของตกแต่งที่ปลดล็อกแล้ว {decor}/{decorNames.length}
        </p>
        <ul className="mt-2 flex flex-wrap gap-2 text-sm">
          {decorNames.map((n, i) => (
            <li key={n} className={`rounded-full border-2 border-ink px-3 py-1 ${i < decor ? "bg-butter font-bold" : "bg-white text-ink-soft"}`}>
              {i < decor ? n : `วันที่ ${i + 1}`}
            </li>
          ))}
          <li className={`rounded-full border-2 border-ink px-3 py-1 ${bloomed ? "bg-butter font-bold" : "bg-white text-ink-soft"}`}>{bloomed ? "กลีบดอกไม้โปรยปราย" : `วันที่ ${GROW_NEED}`}</li>
        </ul>
        {!bloomed && !preview && <p className="mt-2 text-xs text-ink-soft">ทุกวันที่ทั้งสองคนรดน้ำ จะปลดล็อกของตกแต่งใหม่ 1 ชิ้น</p>}
      </div>

      <div aria-live="polite" className="sticker bg-white p-5 text-left">
        {bloomed && (doc.message || doc.photo || preview) ? (
          <>
            <h2 className="font-display text-center text-xl font-bold">ข้อความที่ซ่อนอยู่ในดอก</h2>
            {doc.message && <p className="mt-3 whitespace-pre-wrap break-words">{doc.message}</p>}
            {preview && !doc.message && <p className="mt-3 text-center text-sm">ยังไม่ได้เขียนข้อความ</p>}
            {doc.photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={doc.photo} alt="รูปที่ซ่อนอยู่" className="mx-auto mt-3 max-h-80 rounded-2xl border-2 border-ink object-contain" />
            )}
            {doc.from && <p className="mt-3 break-words text-center font-bold">จาก {doc.from}</p>}
          </>
        ) : (
          <p className="text-center">มีข้อความซ่อนอยู่ในต้นไม้ต้นนี้ จะเปิดเมื่อออกดอก{!preview && ` (อีก ${Math.max(0, need - grown)} วัน)`}</p>
        )}
      </div>

      {slug && bloomed && role === "recipient" && <ReplyPanel slug={slug} senderName={doc.from || null} />}
      {/* they come back every day: watering today comes first */}
      {slug && role === "recipient" && (bloomed || mine) && <Link href="/grow?from=gift" className="btn btn-primary w-full">ปลูกต้นไม้ให้คนอื่นบ้าง</Link>}
    </Container>
  );
}
