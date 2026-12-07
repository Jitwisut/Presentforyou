"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import ReplyPanel, { useFloaters } from "../ReplyPanel";
import { MusicPlayer } from "../MediaFields";
import type { BookHandle } from "./BookScene";
import { drawTicket, loadFont } from "./paper";
import type { AskDoc } from "@/lib/ask";
import { ensureUser, supabase } from "@/lib/supabase";
import { composeStory, shareOrDownload } from "@/lib/media";

const BookScene = dynamic(() => import("./BookScene"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-ink-soft">กำลังพับกระดาษ…</div>,
});

export interface AskRevealProps {
  doc: AskDoc;
  senderName: string | null;
  slug?: string;
  preview?: boolean;
  expiresAt?: string | null;
}

const TURN_MS = 900;
const CLIP_MAX_MS = 30_000;
const CLIP_TAIL_MS = 2500;

/* ------------------------------------------------------------------ the reaction clip (opt-in, front camera) */

type ClipState = "idle" | "starting" | "ready" | "recording" | "review" | "uploading" | "sent" | "skipped" | "failed";

function useReactionClip() {
  const [state, setState] = useState<ClipState>("idle");
  const [clip, setClip] = useState<{ url: string; blob: Blob; ext: "mp4" | "webm" } | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const supported = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";

  const stopTracks = (s: MediaStream | null) => s?.getTracks().forEach((t) => t.stop());

  const open = async () => {
    setState("starting");
    const video = { facingMode: "user", width: { ideal: 480 }, height: { ideal: 640 } };
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video, audio: true }).catch(() => navigator.mediaDevices.getUserMedia({ video, audio: false }));
      setStream(s);
      setState("ready");
      return true;
    } catch {
      setState("failed");
      return false;
    }
  };

  const start = () => {
    if (!stream || rec.current) return;
    const types = ["video/mp4", "video/webm;codecs=vp8,opus", "video/webm"];
    const mime = types.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
    const r = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 900_000, audioBitsPerSecond: 64_000 });
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = () => {
      if (timer.current) clearTimeout(timer.current);
      stopTracks(stream);
      setStream(null);
      const type = (r.mimeType || mime || "video/webm").split(";")[0];
      const ext = type === "video/mp4" ? "mp4" : "webm";
      const blob = new Blob(chunks, { type: ext === "mp4" ? "video/mp4" : "video/webm" });
      setClip({ url: URL.createObjectURL(blob), blob, ext });
      setState("review");
    };
    rec.current = r;
    r.start(500);
    setState("recording");
    timer.current = setTimeout(() => r.state === "recording" && r.stop(), CLIP_MAX_MS);
  };

  const stop = () => {
    if (rec.current?.state === "recording") rec.current.stop();
    else {
      stopTracks(stream);
      setStream(null);
    }
  };

  const streamRef = useRef(stream);
  useEffect(() => {
    streamRef.current = stream;
  }, [stream]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (rec.current?.state === "recording") rec.current.stop();
    stopTracks(streamRef.current);
  }, []);
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url); }, [clip]);

  return { state, setState, supported, stream, open, start, stop, clip };
}

function LiveBubble({ stream }: { stream: MediaStream }) {
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (v.current) {
      v.current.srcObject = stream;
      v.current.play().catch(() => {});
    }
  }, [stream]);
  return (
    <div className="pointer-events-none absolute right-3 top-14 z-20 flex flex-col items-center gap-1">
      <video ref={v} muted playsInline className="h-20 w-20 -scale-x-100 rounded-full border-2 border-ink object-cover shadow" />
      <span className="flex items-center gap-1 rounded-full border-2 border-ink bg-white px-2 text-[10px] font-bold"><span className="h-2 w-2 animate-pulse rounded-full bg-[#F06B6B]" />กำลังอัด</span>
    </div>
  );
}

/* ------------------------------------------------------------------ ticket helpers */

const pad = (n: number) => String(n).padStart(2, "0");
const utcStamp = (d: Date) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
const dateStamp = (s: string) => s.replaceAll("-", "");
const nextDay = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  const n = new Date(Date.UTC(y, m - 1, d + 1));
  return `${n.getUTCFullYear()}${pad(n.getUTCMonth() + 1)}${pad(n.getUTCDate())}`;
};

function calendarRange(doc: AskDoc) {
  const t = doc.ticket;
  if (!t.date) return null;
  if (t.time && t.at) {
    const s = new Date(t.at), e = new Date(s.getTime() + 2 * 3600e3);
    return { allDay: false, start: utcStamp(s), end: utcStamp(e) };
  }
  return { allDay: true, start: dateStamp(t.date), end: nextDay(t.date) };
}

function googleCalendarUrl(doc: AskDoc, from: string | null) {
  const r = calendarRange(doc);
  if (!r) return null;
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: doc.ticket.title || "ตั๋วนัด",
    dates: `${r.start}/${r.end}`,
    details: [doc.ticket.note, from ? `นัดกับ ${from} 💗` : ""].filter(Boolean).join("\n"),
    location: doc.ticket.place,
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

const icsEscape = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

function icsBlob(doc: AskDoc, from: string | null, uid: string) {
  const r = calendarRange(doc)!;
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//presentforyou//ask//TH", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${uid}@presentforyou`, `DTSTAMP:${utcStamp(new Date())}`,
    r.allDay ? `DTSTART;VALUE=DATE:${r.start}` : `DTSTART:${r.start}`,
    r.allDay ? `DTEND;VALUE=DATE:${r.end}` : `DTEND:${r.end}`,
    `SUMMARY:${icsEscape(doc.ticket.title || "ตั๋วนัด")}`,
    doc.ticket.place ? `LOCATION:${icsEscape(doc.ticket.place)}` : "",
    `DESCRIPTION:${icsEscape([doc.ticket.note, from ? `นัดกับ ${from}` : ""].filter(Boolean).join("\n"))}`,
    "END:VEVENT", "END:VCALENDAR",
  ].filter(Boolean);
  return new Blob([lines.join("\r\n")], { type: "text/calendar" });
}

function TicketCard({ doc, senderName, slug }: { doc: AskDoc; senderName: string | null; slug?: string }) {
  const [img, setImg] = useState<{ url: string; blob: Blob } | null>(null);
  useEffect(() => {
    let on = true;
    (async () => {
      await loadFont(doc.font);
      const c = document.createElement("canvas");
      c.width = 1200;
      c.height = 576;
      drawTicket(c.getContext("2d")!, c.width, c.height, doc, { to: doc.card.to.trim(), from: (doc.card.from || senderName || "").trim() });
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (on && blob) setImg({ url: URL.createObjectURL(blob), blob });
    })();
    return () => {
      on = false;
    };
  }, [doc, senderName]);
  useEffect(() => () => { if (img) URL.revokeObjectURL(img.url); }, [img]);
  const gcal = googleCalendarUrl(doc, senderName);
  return (
    <div className="sticker pop-in space-y-3 bg-white p-3">
      <p className="text-center font-display text-lg font-bold">🎟 ตั๋วนัดของคุณ</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {img ? <img src={img.url} alt={`ตั๋ว ${doc.ticket.title}`} className="w-full rounded-xl border-2 border-ink" /> : <div className="aspect-[1200/576] w-full rounded-xl bg-paper" />}
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-ghost" disabled={!img} onClick={() => img && shareOrDownload(img.blob, "ticket.png")}>เซฟตั๋ว</button>
        {gcal ? <a className="btn btn-ghost" href={gcal} target="_blank" rel="noreferrer">ลง Google Calendar</a> : <span />}
      </div>
      {gcal && (
        <button className="w-full text-center text-sm underline" onClick={() => shareOrDownload(icsBlob(doc, senderName, slug ?? "preview"), "nat.ics")}>
          เพิ่มลงปฏิทินในเครื่อง (.ics)
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ the reveal */

export default function AskReveal({ doc, senderName, slug, preview, expiresAt }: AskRevealProps) {
  const scene = useRef<BookHandle | null>(null);
  const qIndex = doc.pages.length;
  const last = qIndex + 1;
  const [spread, setSpread] = useState(-1);
  const [picks, setPicks] = useState<Record<number, number[]>>({});
  const [toast, setToast] = useState<{ text: string; tone: string; id: number } | null>(null);
  const [answered, setAnswered] = useState(false);
  const [party, setParty] = useState(0);
  const [tries, setTries] = useState(0);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const askedAt = useRef<number | null>(null);
  const answer = useRef<Promise<string | null> | null>(null);
  const [answerResult, setAnswerResult] = useState<string | null>(null);
  const [clipError, setClipError] = useState<string | null>(null);
  const floaters = useFloaters();
  const cam = useReactionClip();
  const voice = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const toastSeq = useRef(0);

  const say = (text: string, tone = "bg-white") => {
    const id = ++toastSeq.current;
    setToast({ text, tone, id });
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 2600);
  };

  const quizSolved = (i: number) => {
    const p = doc.pages[i];
    return !(p?.kind === "quiz" && p.quiz) || (picks[i] ?? []).includes(p.quiz.answer);
  };

  // arriving at the question: start the clock (and the camera, if they said yes) once the page has turned
  const camRef = useRef(cam);
  useEffect(() => {
    camRef.current = cam;
  });
  useEffect(() => {
    if (spread !== qIndex || answered) return;
    const t = setTimeout(() => {
      askedAt.current ??= performance.now();
      if (camRef.current.state === "ready") camRef.current.start();
    }, TURN_MS);
    return () => clearTimeout(t);
  }, [spread, qIndex, answered, cam.state]);

  const toQuestion = () => setSpread(qIndex);

  const next = () => {
    if (spread < 0) return setSpread(0);
    if (spread < qIndex && !quizSolved(spread)) return say("ตอบควิซก่อนนะ 😉", "bg-butter");
    if (spread === qIndex) return;
    if (spread === qIndex - 1 && !answered && doc.clip && !preview && slug && cam.supported && cam.state === "idle") return setConsent(true);
    if (spread < last) setSpread(spread + 1);
  };
  const prev = () => setSpread((s) => Math.max(-1, s - 1));

  const onPick = (i: number, c: number) => {
    const p = doc.pages[i];
    if (!p?.quiz) return;
    setPicks((x) => ({ ...x, [i]: [...(x[i] ?? []), c] }));
    if (c === p.quiz.answer) {
      say(p.quiz.right || "ใช่เลย!", "bg-mint");
      floaters.add("💗");
    } else say(p.quiz.wrong || "ลองใหม่นะ", "bg-pink");
  };

  const onYes = () => {
    if (answered) return;
    setAnswered(true);
    const think = askedAt.current ? Math.round(performance.now() - askedAt.current) : 0;
    setSpread(last);
    setParty((n) => n + 1);
    ["💗", "💞", "💖"].forEach((e, i) => setTimeout(() => floaters.add(e), i * 180));
    if (!preview && slug) {
      const quiz = doc.pages.map((p, i) => (p.kind === "quiz" ? picks[i]?.[0] ?? -1 : null)).filter((x) => x !== null);
      answer.current = (async () => {
        const { data } = await supabase().rpc("answer_gift", { p_slug: slug, p_no_attempts: tries, p_think_ms: think, p_quiz: quiz });
        setAnswerResult((data as string) ?? null);
        return (data as string) ?? null;
      })();
    }
    if (cam.state === "recording") setTimeout(() => cam.stop(), CLIP_TAIL_MS);
  };

  const sendClip = async () => {
    if (!cam.clip || !slug) return;
    cam.setState("uploading");
    setClipError(null);
    try {
      const res = await answer.current;
      if (res === "preview") throw new Error("own");
      const user = await ensureUser();
      const path = `${user.id}/${slug}/${crypto.randomUUID()}.${cam.clip.ext}`;
      const { error } = await supabase().storage.from("ask-clips").upload(path, cam.clip.blob, { contentType: cam.clip.ext === "mp4" ? "video/mp4" : "video/webm", upsert: false });
      if (error) throw error;
      const { data } = await supabase().rpc("attach_clip", { p_slug: slug, p_path: path });
      if (!data) throw new Error("attach");
      cam.setState("sent");
    } catch (e) {
      cam.setState("review");
      setClipError(e instanceof Error && e.message === "own" ? "นี่คือลิงก์ของคุณเอง คลิปจึงไม่ถูกส่ง (เซฟเก็บไว้ได้)" : "ส่งคลิปไม่สำเร็จ ลองอีกครั้งนะ");
    }
  };

  const toggleVoice = () => {
    if (!doc.media.voice) return;
    voice.current ??= new Audio(doc.media.voice);
    const a = voice.current;
    a.onended = () => setPlaying(false);
    if (a.paused) {
      a.currentTime = 0;
      void a.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      a.pause();
      setPlaying(false);
    }
  };
  useEffect(() => () => voice.current?.pause(), []);

  const save = async (kind: "image" | "video") => {
    setBusy(kind);
    try {
      if (kind === "image") {
        const png = await scene.current?.snapshot();
        if (png) await shareOrDownload(await composeStory(png, doc.background, doc.done.title || doc.cover.title), "my-book.png");
      } else {
        const v = await scene.current?.recordOpen();
        if (v) await shareOrDownload(v.blob, `my-book.${v.ext}`);
      }
    } finally {
      setBusy(null);
    }
  };

  const hint = useMemo(() => {
    if (spread < 0) return null;
    const p = doc.pages[spread];
    if (p?.kind === "quiz" && !quizSolved(spread)) return "แตะคำตอบที่ป๊อปขึ้นมา";
    if (spread === qIndex && !answered) return tries > 2 ? "ปุ่มนั้นกดไม่ได้หรอก 😆" : null;
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spread, picks, tries, answered, qIndex, doc.pages]);

  const done = spread === last && answered;
  // after the confetti, bring the ticket/reply panel (below the book) into view once
  const doneCard = useRef<HTMLDivElement | null>(null);
  const scrolled = useRef(false);
  useEffect(() => {
    if (!done || scrolled.current) return;
    scrolled.current = true;
    const t = setTimeout(() => doneCard.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 1800);
    return () => clearTimeout(t);
  }, [done]);
  const canNext = spread < 0 || (spread < qIndex && quizSolved(spread)) || (spread > qIndex && spread < last);

  return (
    <main className="min-h-dvh" style={{ background: doc.background }}>
      <section className="relative h-[74dvh] min-h-[420px]">
        <BookScene
          handle={scene}
          doc={doc}
          spread={spread}
          picks={picks}
          onPick={onPick}
          onYes={onYes}
          onNo={(n) => setTries(n)}
          onCover={() => setSpread(0)}
          onPage={() => spread !== qIndex && next()}
          celebrate={party}
          className="h-full w-full"
        />
        {floaters.layer}
        {cam.stream && cam.state === "recording" && <LiveBubble stream={cam.stream} />}

        <div className="pointer-events-none absolute inset-x-0 top-4 flex flex-col items-center gap-2 px-4 text-center">
          {spread < 0 && (
            <>
              <h1 className="font-display text-2xl font-bold drop-shadow-[0_2px_0_white]">{senderName ? `${senderName} ทำหนังสือเล่มนี้ให้คุณ` : "มีหนังสือเล่มเล็ก ๆ มาถึงคุณ"}</h1>
              <button className="btn btn-primary pointer-events-auto px-6 py-3 text-lg" onClick={() => setSpread(0)}>เปิดหนังสือ 📖</button>
            </>
          )}
          {hint && <p className="sticker-sm pop-in bg-white/90 px-3 py-1 text-sm font-bold">{hint}</p>}
          {toast && <p key={toast.id} className={`sticker-sm pop-in px-4 py-1.5 font-display text-lg font-bold ${toast.tone}`}>{toast.text}</p>}
        </div>

        {spread >= 0 && (
          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3 px-4">
            <button className="btn btn-ghost bg-white px-4" onClick={prev} aria-label="หน้าก่อน">‹</button>
            <div className="flex gap-1.5" aria-hidden>
              {Array.from({ length: last + 1 }, (_, i) => (
                <span key={i} className={`h-2.5 rounded-full border border-ink transition-all ${i === spread ? "w-6 bg-ink" : i < spread ? "w-2.5 bg-pink-deep" : "w-2.5 bg-white"}`} />
              ))}
            </div>
            <button className="btn btn-primary px-4" onClick={next} disabled={!canNext} aria-label="หน้าถัดไป">›</button>
          </div>
        )}
      </section>

      <div className="mx-auto max-w-lg space-y-5 px-4 pb-16 pt-4">
        {spread >= 0 && (doc.media.voice || doc.media.music) && !done && (
          <div className="space-y-3">
            {doc.media.voice && (
              <button className="btn btn-ghost w-full" onClick={toggleVoice}>{playing ? "⏸ หยุดเสียง" : `🎙 ฟังเสียงจาก${senderName ? ` ${senderName}` : "ผู้ส่ง"}`}</button>
            )}
            {doc.media.music && <MusicPlayer id={doc.media.music} from={senderName} />}
          </div>
        )}

        {done && (
          <>
            <div ref={doneCard} className="sticker pop-in bg-white p-4 text-center">
              <p className="font-display text-2xl font-bold">{doc.done.title || "เย้!"}</p>
              <p className="mt-1 text-sm text-ink-soft">
                {preview ? "ตรงนี้ผู้ส่งจะเห็นคำตอบ จำนวนครั้งที่พยายามกดปุ่มไม่ และเวลาที่ใช้คิด" : `ส่งคำตอบให้${senderName ? ` ${senderName}` : "ผู้ส่ง"}แล้ว 💌`}
                {tries > 0 && ` · คุณพยายามกด “${doc.question.no || "ไม่"}” ไป ${tries} ครั้ง 😆`}
              </p>
            </div>
            {doc.ticket.on && <TicketCard doc={doc} senderName={senderName} slug={slug} />}
            {doc.media.voice && <button className="btn btn-ghost w-full" onClick={toggleVoice}>{playing ? "⏸ หยุดเสียง" : `🎙 ฟังเสียงจาก${senderName ? ` ${senderName}` : "ผู้ส่ง"}`}</button>}
            {doc.media.music && <MusicPlayer id={doc.media.music} from={senderName} />}
            {slug && !preview && <ReplyPanel slug={slug} senderName={senderName} onFloat={floaters.add} />}
            <div className="grid grid-cols-2 gap-2">
              <button className="btn btn-ghost" disabled={!!busy} onClick={() => save("image")}>{busy === "image" ? "กำลังเซฟ…" : "เซฟเป็นรูป"}</button>
              <button className="btn btn-ghost" disabled={!!busy} onClick={() => save("video")}>{busy === "video" ? "กำลังอัด…" : "เซฟวิดีโอ"}</button>
            </div>
            <button className="btn btn-ghost w-full" onClick={() => setSpread(-1)}>ปิดหนังสือแล้วอ่านใหม่</button>
            {!preview && <Link href="/ask" className="btn btn-primary w-full">ทำหนังสือตอบกลับ 📖</Link>}
            {expiresAt && (
              <p className="text-center text-xs text-ink-soft">เปิดดูได้ถึง {new Date(expiresAt).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p>
            )}
          </>
        )}
      </div>

      {/* camera consent, just before the question */}
      {consent && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-5">
          <div className="sticker pop-in w-full max-w-sm space-y-3 bg-white p-5 text-center">
            <p className="text-4xl">📹</p>
            <h2 className="font-display text-xl font-bold">อยากให้{senderName ? ` ${senderName}` : "ผู้ส่ง"}เห็นหน้าคุณตอนตอบไหม?</h2>
            <p className="text-sm text-ink-soft">
              กล้องหน้าจะอัดคลิปสั้น ๆ (พร้อมเสียง ไม่เกิน 30 วินาที) ตั้งแต่เห็นคำถามจนตอบ คุณดูคลิปก่อน แล้วค่อยเลือกว่าจะส่งหรือไม่
              · คลิปเห็นได้แค่{senderName ? ` ${senderName}` : "ผู้ส่ง"}คนเดียว และหมดอายุพร้อมลิงก์
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button className="btn btn-ghost" onClick={() => { setConsent(false); cam.setState("skipped"); toQuestion(); }}>ไม่เป็นไร</button>
              <button className="btn btn-primary" disabled={cam.state === "starting"} onClick={async () => {
                const ok = await cam.open();
                setConsent(false);
                if (!ok) say("เปิดกล้องไม่ได้ ข้ามไปก่อนนะ", "bg-butter");
                toQuestion();
              }}>{cam.state === "starting" ? "กำลังเปิด…" : "เปิดกล้อง"}</button>
            </div>
          </div>
        </div>
      )}

      {/* review the clip before it goes anywhere */}
      {cam.clip && (cam.state === "review" || cam.state === "uploading" || cam.state === "sent") && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-5">
          <div className="sticker pop-in w-full max-w-sm space-y-3 bg-white p-4 text-center">
            <h2 className="font-display text-xl font-bold">{cam.state === "sent" ? "ส่งคลิปแล้ว 💌" : `ส่งคลิปนี้ให้${senderName ? ` ${senderName}` : "ผู้ส่ง"}ไหม?`}</h2>
            <video src={cam.clip.url} controls playsInline className="mx-auto max-h-[50dvh] w-full rounded-xl border-2 border-ink bg-ink" />
            {clipError && <p className="text-sm text-pink-deep">{clipError}</p>}
            {cam.state === "sent" ? (
              <button className="btn btn-primary w-full" onClick={() => cam.setState("skipped")}>ปิด</button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button className="btn btn-ghost" disabled={cam.state === "uploading"} onClick={() => cam.setState("skipped")}>ไม่ส่ง</button>
                <button className="btn btn-primary" disabled={cam.state === "uploading" || answerResult === "preview"} onClick={sendClip}>{cam.state === "uploading" ? "กำลังส่ง…" : "ส่งเลย"}</button>
              </div>
            )}
            <button className="text-sm underline" onClick={() => cam.clip && shareOrDownload(cam.clip.blob, `my-answer.${cam.clip.ext}`)}>เซฟคลิปเก็บไว้เอง</button>
          </div>
        </div>
      )}
    </main>
  );
}
