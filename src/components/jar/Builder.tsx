"use client";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import Header from "../Header";
import { GiftEditorPending, GiftSchedule, GiftShare, useGiftSend } from "../GiftSendControls";
import { VoiceRecorder } from "../MediaFields";
import PlanSection, { usePackage } from "../PlanSection";
import Jar from "./Jar";
import { SceneChips } from "../Backdrop";
import Reveal from "./Reveal";
import { useGiftDraft } from "@/lib/useGiftDraft";
import { giftUrl } from "@/lib/gifts";
import { uploadMedia } from "@/lib/supabase";
import { resizeImage } from "@/lib/media";
import { settleMedia, trackMedia } from "@/lib/mediaBusy";
import { paidPackage, unlockedWord } from "@/lib/packages";
import {
  JAR_MAX, LABEL_MAX, PACKAGE_MS, TEXT_MAX, TIER_MS, TAG_MAX, glasses, letterColorNames, letterColors, letterReady, lids, moods, ribbons,
  newJar, newLetter, normalizeJar, untilText, type JarDoc, type Letter,
} from "@/lib/jar";

const localInput = (ms: number) => new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export default function Builder({ editId }: { editId: string | null }) {
  const [doc, setDocState] = useState(newJar);
  const docRef = useRef(doc);
  const setDoc = useCallback((next: JarDoc | ((d: JarDoc) => JarDoc)) => {
    const value = typeof next === "function" ? next(docRef.current) : next;
    docRef.current = value;
    setDocState(value);
  }, []);
  const [removed, setRemoved] = useState<{ letter: JarDoc["letters"][number]; index: number } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [step, setStep] = useState(0);
  const [busyPhoto, setBusyPhoto] = useState<string | null>(null);
  const [warning, setWarning] = useState("");
  const { ready, gift, setGift, loadError, save, startNew } = useGiftDraft<JarDoc>({
    type: "jar",
    key: "pfy:jar",
    path: "/jar",
    editId,
    doc,
    step,
    setStep,
    sentStep: 1,
    restore: setDoc,
    normalize: normalizeJar,
  });
  const paid = paidPackage(gift),
    sent = gift?.status === "sent";
  const plan = usePackage(gift, "starter");
  // how long the link lives after it opens: a letter can be locked for at most that long
  const windowMs = paid ? (TIER_MS[gift?.tier ?? "free"] ?? PACKAGE_MS.starter) : PACKAGE_MS[plan.picked];
  const windowText = untilText(windowMs);
  // the send controls are created after persist(), which needs to know whether the jar is scheduled
  const schedule = useRef<{ later: boolean; field: RefObject<HTMLInputElement | null> | null }>({ later: false, field: null });

  const patch = (id: string, p: Partial<Letter>) =>
    setDoc((d) => ({ ...d, letters: d.letters.map((l) => (l.id === id ? { ...l, ...p } : l)) }));

  async function persist() {
    await settleMedia(); // a voice note / photo still uploading must make it into the gift
    const d = docRef.current;
    const picked = schedule.current.later ? schedule.current.field?.current?.value : "";
    const later = picked ? new Date(picked).getTime() : Date.now();
    // a sent link already has its expiry; before sending it is the opening time plus the package's lifetime
    const end = sent && gift?.expires_at ? new Date(gift.expires_at).getTime() : (Number.isFinite(later) ? later : Date.now()) + windowMs;
    const tooFar = d.letters.find((l) => l.unlockAt && new Date(l.unlockAt).getTime() > end);
    if (tooFar) {
      setOpenId(tooFar.id);
      throw new Error(`จดหมาย "เปิดเมื่อ${tooFar.label}" ตั้งล็อกไกลเกินอายุลิงก์ (${windowText}) · เลือกแพ็กเกจที่นานขึ้นหรือตั้งเวลาให้เร็วขึ้นนะ`);
    }
    try {
      return await save(d, { sender_name: d.from.trim(), recipient_name: d.to.trim(), group_mode: false });
    } catch (e) {
      const code = e instanceof Error ? e.message : (e as { message?: string } | null)?.message ?? "";
      if (code.includes("jar_unlock_after_expiry")) throw new Error("มีจดหมายที่ตั้งล็อกไกลเกินอายุลิงก์ ลองตั้งเวลาให้เร็วขึ้นนะ");
      if (code.includes("jar_letters_invalid")) throw new Error("ข้อมูลจดหมายไม่ถูกต้อง (ใส่ได้สูงสุด 12 ใบ) ลองตรวจอีกครั้งนะ");
      throw e;
    }
  }
  const { busy, error, schedule: scheduleChoice, when, setWhen, unlockField, send, run } = useGiftSend(persist, setGift);
  useEffect(() => {
    schedule.current = { later: when === "later", field: unlockField };
  });

  async function photo(id: string, file: File) {
    setBusyPhoto(id);
    setWarning("");
    try {
      if (file.size > 15_000_000) throw Error();
      await trackMedia(async () => {
        const blob = await resizeImage(file, 1280, "#fff1e4");
        patch(id, { photo: await uploadMedia(blob, "jpg") });
      });
    } catch {
      setWarning("อัปโหลดรูปไม่ได้ ลองเลือกรูป JPG หรือ PNG ขนาดไม่เกิน 15 MB");
    } finally {
      setBusyPhoto(null);
    }
  }

  if (!ready || loadError) return <GiftEditorPending error={loadError} />;
  const letters = doc.letters;
  const stars = letters.map((l) => ({ id: l.id, color: l.color, locked: false, opened: false }));
  const valid = letters.length > 0 && letters.every(letterReady) && !busyPhoto;
  if (preview) return <Reveal doc={doc} close={() => setPreview(false)} />;

  return (
    <>
      <Header compact container="max-w-5xl px-4" />
      <section className="mx-auto max-w-5xl px-4 pb-16 pt-4">
        <h2 className="text-center font-display text-3xl font-bold">ขวดโหล &ldquo;เปิดเมื่อ…&rdquo;</h2>
        <p className="mb-5 mt-2 text-center text-sm">
          {paid ? `${unlockedWord(paid)} · ${paid.name} · ผู้รับเปิดได้ ${paid.duration}` : "แต่งฟรี · ส่งฟรีแบบ Starter (ลิงก์เปิดได้ 1 ชั่วโมง) หรืออัปเกรดให้ลิงก์อยู่นานขึ้น"}
        </p>
        <div className="grid items-start gap-5 md:grid-cols-2">
          <div className="mx-auto w-full max-w-[min(100%,44svh)] md:sticky md:top-4 md:max-w-full">
            <Jar stars={stars} glass={doc.glass} lid={doc.lid} ribbon={doc.ribbon} tag={doc.tag} scene={doc.scene} selected={openId} onPick={setOpenId} />
          </div>
          <section className="sticker min-w-0 space-y-4 bg-white p-4 sm:p-6">
            <fieldset className="min-w-0 space-y-4" disabled={!!busy}>
              <legend className="mb-2 font-display text-xl font-bold">แต่งขวดโหล</legend>
              <div className="flex gap-3">
                {(["to", "from"] as const).map((k) => (
                  <label key={k} className="min-w-0 flex-1 font-bold">
                    {k === "to" ? "ถึง" : "จาก"}
                    <input className="field mt-1" maxLength={60} value={doc[k]} onChange={(e) => setDoc((d) => ({ ...d, [k]: e.target.value }))} placeholder="ไม่บังคับ" />
                  </label>
                ))}
              </div>
              <label className="block font-bold">
                ข้อความหน้าขวด
                <textarea className="field mt-1 block font-normal" rows={2} maxLength={300} value={doc.intro} onChange={(e) => setDoc((d) => ({ ...d, intro: e.target.value }))} />
              </label>
              <div>
                <p className="mb-1 font-bold">สีขวด</p>
                <div className="flex flex-wrap gap-2">
                  {glasses.map((g, i) => (
                    <button key={g.name} type="button" className="chip inline-flex min-h-11 items-center gap-1 text-sm" aria-pressed={doc.glass === i} onClick={() => setDoc((d) => ({ ...d, glass: i }))}>
                      <span className="size-4 rounded-full border border-ink" style={{ background: g.tint }} />
                      {g.name}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1 font-bold">ฝาขวด</p>
                <div className="flex flex-wrap gap-2">
                  {lids.map((name, i) => (
                    <button key={name} type="button" className="chip min-h-11 text-sm" aria-pressed={doc.lid === i} onClick={() => setDoc((d) => ({ ...d, lid: i }))}>
                      {name}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1 font-bold">ริบบิ้นที่คอขวด</p>
                <div className="flex flex-wrap gap-2">
                  {ribbons.map((r, i) => (
                    <button key={r.name} type="button" className="chip inline-flex min-h-11 items-center gap-1 text-sm" aria-pressed={doc.ribbon === i} onClick={() => setDoc((d) => ({ ...d, ribbon: i }))}>
                      {r.color && <span className="size-4 rounded-full border border-ink" style={{ background: r.color }} />}
                      {r.name}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block font-bold">
                ป้ายชื่อติดขวด (ไม่บังคับ)
                <input className="field mt-1 font-normal" maxLength={TAG_MAX} value={doc.tag} onChange={(e) => setDoc((d) => ({ ...d, tag: e.target.value }))} placeholder="เช่น ขวดแห่งกำลังใจ" />
              </label>
              <SceneChips value={doc.scene} onChange={(scene) => setDoc((d) => ({ ...d, scene }))} />

              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-bold">จดหมายในขวด ({letters.length}/{JAR_MAX})</h3>
                  {!paid && <span className="text-xs text-ink-soft">ล็อกได้ไม่เกิน {windowText}</span>}
                </div>
                {letters.length === 0 && <p className="text-sm text-ink-soft">เริ่มจากเขียนจดหมายใบแรก เช่น &ldquo;เปิดเมื่อคิดถึง&rdquo;</p>}
                {removed && <div role="status" className="rounded-xl bg-butter p-2">
                  ลบจดหมายแล้ว <button className="chip" disabled={letters.length >= JAR_MAX} onClick={() => {
                    setDoc(d => ({ ...d, letters: [...d.letters.slice(0, removed.index), removed.letter, ...d.letters.slice(removed.index)] }));
                    setOpenId(removed.letter.id);
                    setRemoved(null);
                  }}>เลิกทำ</button>
                </div>}
                {letters.map((l, i) => {
                  const expanded = openId === l.id;
                  return (
                    <div key={l.id} className="rounded-2xl border-2 border-ink/30 bg-paper">
                      <button type="button" className="flex min-h-11 w-full items-center gap-2 p-2 text-left" aria-expanded={expanded} onClick={() => setOpenId(expanded ? null : l.id)}>
                        <span className="size-5 shrink-0 rounded-full border-2 border-ink" style={{ background: letterColors[l.color] }} />
                        <span className="min-w-0 flex-1 break-words font-bold">{l.label ? `เปิดเมื่อ${l.label}` : `ใบที่ ${i + 1} (ยังไม่ตั้งชื่อ)`}</span>
                        <span className="shrink-0 text-xs">
                          {l.unlockAt ? "🔒" : ""} {letterReady(l) ? "✓" : "ยังไม่ครบ"}
                        </span>
                      </button>
                      {expanded && (
                        <LetterEditor
                          letter={l}
                          windowMs={windowMs}
                          expiresAt={sent && gift?.expires_at ? new Date(gift.expires_at).getTime() : null}
                          uploading={busyPhoto === l.id}
                          limited={when === "now"}
                          onChange={(p) => patch(l.id, p)}
                          onPhoto={(f) => void photo(l.id, f)}
                          onRemove={() => {
                            if (!confirm("ลบจดหมายใบนี้พร้อมข้อความ รูป และเสียง?")) return;
                            setRemoved({ letter: l, index: i });
                            setDoc((d) => ({ ...d, letters: d.letters.filter((x) => x.id !== l.id) }));
                            setOpenId(null);
                          }}
                        />
                      )}
                    </div>
                  );
                })}
                {warning && <p role="alert" className="text-sm">{warning}</p>}
                {letters.length < JAR_MAX && (
                  <button
                    type="button"
                    className="btn btn-ghost w-full border-dashed"
                    onClick={() => {
                      const l = newLetter("", letters.length % letterColors.length);
                      setDoc((d) => ({ ...d, letters: [...d.letters, l] }));
                      setOpenId(l.id);
                    }}
                  >
                    + เพิ่มจดหมาย
                  </button>
                )}
              </div>

              <button className="btn btn-ghost w-full" disabled={!valid} onClick={() => setPreview(true)}>
                ดูแบบที่ผู้รับจะเห็น
              </button>
              {!valid && letters.length > 0 && <p className="text-xs text-ink-soft">ทุกใบต้องมีชื่อ &ldquo;เปิดเมื่อ…&rdquo; และอย่างน้อยหนึ่งอย่าง (ข้อความ รูป หรือเสียง)</p>}
              {!sent && <GiftSchedule schedule={scheduleChoice} disabled={!!busy} />}
            </fieldset>
            {!paid && !sent && <PlanSection gift={gift} plan={plan} disabled={!valid} persist={persist} setGift={setGift} run={run} busy={busy} />}
            {(paid || plan.picked === "starter" || sent) && (
              <button className="btn btn-primary w-full" disabled={!!busy || !valid || !!gift?.opened_at} onClick={send}>
                {busy ? "กำลังบันทึก…" : sent ? "บันทึกการแก้ไข" : "สร้างลิงก์ของขวัญ"}
              </button>
            )}
            {error && <p role="alert">{error}</p>}
            {sent && gift && (
              <>
                {JSON.stringify(normalizeJar(gift.payload)) === JSON.stringify(doc) ? (
                  <GiftShare link={giftUrl(gift.slug)} text="ขวดโหลจดหมายของคุณ" lineText="มีขวดโหลจดหมายส่งมาให้ เลือกเปิดใบที่ตรงกับความรู้สึกนะ" />
                ) : (
                  <p>บันทึกการแก้ไขก่อนแชร์</p>
                )}
                {gift.expires_at && <p className="text-sm">เปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH")}</p>}
                <button
                  disabled={!!busy}
                  className="underline"
                  onClick={() =>
                    startNew(() => {
                      setRemoved(null);
                      setDoc(newJar());
                      setOpenId(null);
                      setWhen("now");
                      setStep(0);
                    })
                  }
                >
                  ทำขวดโหลใหม่
                </button>
              </>
            )}
          </section>
        </div>
      </section>
    </>
  );
}

function LetterEditor({ letter: l, onChange, onPhoto, onRemove, uploading, windowMs, expiresAt, limited }: {
  letter: Letter;
  onChange: (p: Partial<Letter>) => void;
  onPhoto: (f: File) => void;
  onRemove: () => void;
  uploading: boolean;
  windowMs: number;
  /** the real expiry of an already-sent link, else null */
  expiresAt: number | null;
  limited: boolean;
}) {
  const [t0] = useState(() => Date.now());
  const minLocal = localInput(t0 + 5 * 60_000);
  const maxMs = expiresAt ?? t0 + windowMs;
  const locked = !!l.unlockAt;
  return (
    <div className="space-y-3 border-t-2 border-ink/20 p-3">
      <label className="block font-bold">
        เปิดเมื่อ…
        <input className="field mt-1 font-normal" maxLength={LABEL_MAX} value={l.label} onChange={(e) => onChange({ label: e.target.value })} placeholder="เช่น คิดถึง" />
      </label>
      <div className="flex flex-wrap gap-1.5">
        {moods.map((m) => (
          <button key={m} type="button" className="chip min-h-11 text-xs" aria-pressed={l.label === m} onClick={() => onChange({ label: m })}>
            {m}
          </button>
        ))}
      </div>
      <div>
        <p className="mb-1 text-sm font-bold">สีดาว</p>
        <div className="flex flex-wrap gap-2">
          {letterColors.map((c, i) => (
            <button
              key={c}
              type="button"
              aria-label={letterColorNames[i]}
              aria-pressed={l.color === i}
              className={`size-11 rounded-full border-2 ${l.color === i ? "border-ink shadow-[2px_3px_0_var(--color-ink)]" : "border-ink/30"}`}
              style={{ background: c }}
              onClick={() => onChange({ color: i })}
            />
          ))}
        </div>
      </div>
      <label className="block font-bold">
        ข้อความ
        <textarea className="field mt-1 block font-normal" rows={4} maxLength={TEXT_MAX} value={l.text} onChange={(e) => onChange({ text: e.target.value })} />
      </label>
      <div>
        <p className="text-sm font-bold">รูป (ไม่บังคับ)</p>
        <label className="has-focus-visible:outline-2 has-focus-visible:outline-offset-2 btn btn-ghost mt-1 w-full cursor-pointer border-dashed">
          {uploading ? "กำลังอัปโหลด…" : l.photo ? "เปลี่ยนรูป" : "เลือกรูป"}
          <input
            className="sr-only"
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) onPhoto(f);
            }}
          />
        </label>
        {l.photo && (
          <div className="mt-2 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.photo} alt="รูปในจดหมาย" className="size-16 rounded-xl border-2 border-ink object-cover" />
            <button type="button" className="min-h-11 text-sm underline" onClick={() => onChange({ photo: "" })}>เอารูปออก</button>
          </div>
        )}
        <p className="mt-1 text-xs text-ink-soft">รูปและเสียงอัปโหลดไปยังพื้นที่สาธารณะ ผู้ที่มี URL เปิดดูได้</p>
      </div>
      <VoiceRecorder value={l.voice || null} onChange={(url) => onChange({ voice: url ?? "" })} />
      <div>
        <p className="text-sm font-bold">ปลดล็อกเมื่อไหร่</p>
        <div className="mt-1 flex gap-2">
          <button type="button" className="chip min-h-11" aria-pressed={!locked} onClick={() => onChange({ unlockAt: "" })}>เปิดได้เลย</button>
          <button
            type="button"
            className="chip min-h-11"
            aria-pressed={locked}
            onClick={() => onChange({ unlockAt: new Date(Date.now() + Math.max(5 * 60_000, Math.min(24 * 3_600_000, maxMs - t0 - 60_000))).toISOString() })}
          >
            ตั้งเวลาล็อก
          </button>
        </div>
        {locked && (
          <>
            <input
              type="datetime-local"
              aria-label="วันและเวลาปลดล็อกจดหมาย"
              className="field mt-2"
              min={minLocal}
              max={limited || expiresAt !== null ? localInput(maxMs) : undefined}
              value={localInput(new Date(l.unlockAt).getTime())}
              onChange={(e) => {
                const t = new Date(e.target.value).getTime();
                if (Number.isFinite(t)) onChange({ unlockAt: new Date(t).toISOString() });
              }}
            />
            <p className="mt-1 text-xs text-ink-soft">ผู้รับเห็นดาวดวงนี้ล็อกไว้และนับถอยหลัง · ข้อความจะไม่ถูกส่งไปจนกว่าจะถึงเวลา</p>
          </>
        )}
      </div>
      <button type="button" className="chip btn-danger text-sm" disabled={uploading} onClick={onRemove}>ลบจดหมายใบนี้</button>
    </div>
  );
}
