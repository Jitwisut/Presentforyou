"use client";
import { useReducedMotion } from "@/lib/useReducedMotion";
import Modal from "@/components/Modal";

import Link from "@/components/FeedbackLink";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import ReplyPanel, { useFloaters } from "../ReplyPanel";
import Watermark from "../Watermark";
import type { BookHandle } from "./BookScene";
import { Scene as BookScene } from "./LazyAsk";
import { drawTicket, loadFont } from "./print";
import { DATE_OPTIONS, hasDatePreference, isPaidPlan, type AskPlan } from "@/lib/askPlans";
import type { AskDoc } from "@/lib/ask";
import { tellSender } from "@/lib/push";
import { ensureUser, supabase } from "@/lib/supabase";
import { composeStory, shareOrDownload } from "@/lib/media";
import { sceneOf, storySky } from "@/lib/skies";
import { drawMark, loadMark } from "@/lib/watermark";

const AskExtras = dynamic(() => import("./AskExtras"), { ssr: false });
const SimpleBook = dynamic(() => import("./SimpleBook"), { ssr: false });

export interface AskRevealProps {
  doc: AskDoc;
  senderName: string | null;
  slug?: string;
  preview?: boolean;
  previewEnd?: boolean;
  plan?: AskPlan;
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
    const fail = () => {
      if (timer.current) clearTimeout(timer.current);
      if (rec.current) rec.current.onstop = null;
      stopTracks(stream);
      setStream(null);
      setState("failed");
    };
    try {
      const types = ["video/mp4", "video/webm;codecs=vp8,opus", "video/webm"];
      const mime = types.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
      const r = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 900_000, audioBitsPerSecond: 64_000 });
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        if (!chunks.length) return fail();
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
      r.onerror = fail;
      r.start(500);
      setState("recording");
      timer.current = setTimeout(() => r.state === "recording" && r.stop(), CLIP_MAX_MS);
    } catch {
      fail();
    }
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

  const discard = () => {
    if (timer.current) clearTimeout(timer.current);
    if (rec.current) rec.current.onstop = null;
    stop();
    stopTracks(stream);
    setStream(null);
    setClip(null);
    setState("skipped");
  };
  return { state, setState, supported, stream, open, start, stop, discard, clip };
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
      <span className="flex items-center gap-1 rounded-full border-2 border-ink bg-white px-2 text-xs font-bold"><span className="h-2 w-2 animate-pulse rounded-full bg-[#F06B6B]" />กำลังอัด</span>
    </div>
  );
}

/* ------------------------------------------------------------------ ticket helpers */

/** The date ticket as short lines for the LINE "said YES" card (nothing when the sender added no ticket). */
function ticketLines(doc: AskDoc) {
  const t = doc.ticket;
  if (!t.on) return [];
  const day = t.date ? new Date(`${t.date}T00:00:00`) : null;
  const when = day && Number.isFinite(day.getTime())
    ? `📅 ${day.toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric" })}${t.time ? ` ${t.time} น.` : ""}`
    : "";
  return [`🎟️ ${t.title || "ตั๋วนัด"}`, when, t.place ? `📍 ${t.place}` : ""].filter(Boolean);
}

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
    details: [doc.ticket.note, from ? `นัดกับ ${from}` : ""].filter(Boolean).join("\n"),
    location: doc.ticket.place,
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

const icsEscape = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

function icsBlob(doc: AskDoc, from: string | null, uid: string) {
  const r = calendarRange(doc)!;
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//presentmellow//ask//TH", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${uid}@presentmellow`, `DTSTAMP:${utcStamp(new Date())}`,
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
      await Promise.all([loadFont(doc.font), loadMark()]);
      const c = document.createElement("canvas");
      c.width = 1200;
      c.height = 576;
      drawTicket(c.getContext("2d")!, c.width, c.height, doc, { to: doc.card.to.trim(), from: (doc.card.from || senderName || "").trim() });
      drawMark(c.getContext("2d")!, c.width * 0.87, c.height * 0.91, 230); // foot of the stub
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
      <p className="text-center font-display text-lg font-bold">ตั๋วนัดของคุณ</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {img ? <img src={img.url} alt={`ตั๋ว ${doc.ticket.title}`} className="w-full rounded-xl border-2 border-ink" /> : <div className="aspect-[1200/576] w-full rounded-xl bg-paper" />}
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-ghost" disabled={!img} onClick={() => img && shareOrDownload(img.blob, "ticket.png")}>บันทึกตั๋ว</button>
        {gcal ? <a className="btn btn-ghost" href={gcal} target="_blank" rel="noreferrer">ลง Google Calendar</a> : <span />}
      </div>
      {gcal && (
        <button className="min-h-11 w-full text-center text-sm underline" onClick={() => shareOrDownload(icsBlob(doc, senderName, slug ?? "preview"), "nat.ics")}>
          เพิ่มลงปฏิทินในเครื่อง (.ics)
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ the reveal */

export default function AskReveal({ doc, senderName, slug, preview, previewEnd, plan, expiresAt }: AskRevealProps) {
  const Container = preview ? "section" : "main";
  const Title = preview ? "h2" : "h1";
  const premium = isPaidPlan(plan);
  const album = plan === "forever" || plan === "ultimate";
  const [date, setDate] = useState<number | null>(null);
  const [dateStatus, setDateStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const dates = useMemo(() => DATE_OPTIONS.map((o,i) => ({
    title: doc.dateOptions?.[i]?.title.trim() || o.title,
    note: doc.dateOptions?.[i]?.note.trim() || o.note,
  })), [doc]);
  const ticketDoc = useMemo(() => date === null ? doc : {
    ...doc, ticket: { ...doc.ticket, on: true, ...dates[date] },
  }, [doc, date, dates]);
  const sendDate = async () => {
    if (!slug || preview || date === null || dateStatus === "sending") return;
    setDateStatus("sending");
    const { data } = await supabase().rpc("reply_to_gift", {
      p_slug: slug, p_emoji: "", p_message: "อยากไป " + dates[date].title,
    });
    if (data === true) tellSender(slug, "reply");
    setDateStatus(data === true ? "sent" : "failed");
  };
  const preference = hasDatePreference(doc, plan);
  const startAtEnd = !!(preview && previewEnd);
  const scene = useRef<BookHandle | null>(null);
  const qIndex = doc.pages.length;
  const last = qIndex + 1;
  const [spread, setSpread] = useState(startAtEnd ? last : -1);
  const [picks, setPicks] = useState<Record<number, number[]>>({});
  const [toast, setToast] = useState<{ text: string; tone: string; id: number } | null>(null);
  const [answered, setAnswered] = useState(startAtEnd);
  const [party, setParty] = useState(0);
  const [declined, setDeclined] = useState(false);
  const [consent, setConsent] = useState(false);
  const reduced = useReducedMotion();
  const [simple, setSimple] = useState(false);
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
    if (preference && i === 1 && p?.quiz) return !!picks[i]?.length;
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
    if (spread < qIndex && !quizSolved(spread)) return say("ตอบควิซก่อนนะ", "bg-butter");
    if (spread === qIndex && !answered) return;
    if (spread === qIndex - 1 && !answered && doc.clip && !preview && slug && cam.supported && cam.state === "idle") return setConsent(true);
    if (spread < last) setSpread(spread + 1);
  };
  const prev = () => {
    if (spread === qIndex && !answered) cam.discard();
    setSpread((s) => Math.max(-1, s - 1));
  };

  const onPick = (i: number, c: number) => {
    const p = doc.pages[i];
    if (!p?.quiz) return;
    setPicks((x) => ({ ...x, [i]: [...(x[i] ?? []), c] }));
    if (preference && i === 1) {
      setDate(c);
      say("เลือกแล้ว เปลี่ยนได้ที่หน้าตั๋วนัด", "bg-mint");
      return;
    }
    if (c === p.quiz.answer) {
      say(p.quiz.right || "ใช่เลย!", "bg-mint");
      floaters.add("♥");
    } else say(p.quiz.wrong || "ลองใหม่นะ", "bg-pink");
  };

  const decision = useRef<"yes" | "no" | null>(null);
  const decline = () => {
    if (decision.current || spread !== qIndex) return;
    decision.current = "no";
    cam.discard();
    setDeclined(true);
  };
  const onYes = () => {
    if (spread !== qIndex || decision.current === "no") return;
    if (decision.current === "yes") return setSpread(last);
    decision.current = "yes";
    if (answered) return setSpread(last);
    setAnswered(true);
    const think = askedAt.current ? Math.round(performance.now() - askedAt.current) : 0;
    setSpread(last);
    setParty((n) => n + 1);
    ["♥", "♥", "♥"].forEach((e, i) => setTimeout(() => floaters.add(e), i * 180));
    if (!preview && slug) {
      const quiz = doc.pages.map((p, i) => (p.kind === "quiz" ? picks[i]?.[0] ?? -1 : null)).filter((x) => x !== null);
      answer.current = (async () => {
        const { data } = await supabase().rpc("answer_gift", { p_slug: slug, p_no_attempts: 0, p_think_ms: think, p_quiz: quiz });
        if (data) tellSender(slug, "reply");
        setAnswerResult((data as string) ?? "failed");
        return (data as string) ?? null;
      })();
    }
    if (cam.state === "ready") cam.stop();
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
      setClipError(e instanceof Error && e.message === "own" ? "นี่คือลิงก์ของคุณเอง คลิปจึงไม่ถูกส่ง (บันทึกเก็บไว้ได้)" : "ส่งคลิปไม่สำเร็จ ลองอีกครั้งนะ");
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
        if (!png) throw new Error("capture");
        await shareOrDownload(await composeStory(png, doc.background, doc.done.title || doc.cover.title, storySky(doc)), "my-book.png");
      } else {
        const v = await scene.current?.recordOpen();
        if (!v) throw new Error("capture");
        await shareOrDownload(v.blob, `my-book.${v.ext}`);
      }
    } catch {
      say("บันทึกไม่สำเร็จ ลองอีกครั้งนะ", "bg-butter");
    } finally {
      setBusy(null);
    }
  };

  const hint = useMemo(() => {
    if (spread < 0) return null;
    const p = doc.pages[spread];
    if (p?.kind === "quiz" && !quizSolved(spread)) return "แตะคำตอบที่ป๊อปขึ้นมา";
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spread, picks, answered, qIndex, doc.pages, preference]);

  const done = spread === last && answered;
  const voiceButton = doc.media.voice && <button className="btn btn-ghost w-full" onClick={toggleVoice}>{playing ? "หยุดเสียง" : `ฟังเสียงจาก${senderName || "ผู้ส่ง"}`}</button>;
  const sceneDoc = useMemo(() => {
    const page = doc.pages[1];
    if (!preference || !page?.quiz) return doc;
    const pages = doc.pages.slice();
    pages[1] = { ...page, quiz: { ...page.quiz, choices: dates.map(o => o.title), answer: picks[1]?.[0] ?? 0 } };
    return { ...doc, pages };
  }, [doc, dates, preference, picks]);
  // after the confetti, bring the ticket/reply panel (below the book) into view once
  const doneCard = useRef<HTMLDivElement | null>(null);
  const scrolled = useRef(false);
  useEffect(() => {
    if (!done || scrolled.current) return;
    scrolled.current = true;
    const t = setTimeout(() => doneCard.current?.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "center" }), reduced ? 0 : 1800);
    return () => clearTimeout(t);
  }, [done, reduced]);
  if (declined) return (
    <Container id={preview ? undefined : "main-content"} tabIndex={preview ? undefined : -1} className="mx-auto max-w-md px-5 py-16 text-center">
      <p role="status" className="font-display text-2xl">จบการอ่านแล้ว</p>
      <p className="my-4">ไม่ได้ส่งคำตอบหรือคลิปให้ผู้ส่ง</p>
      {!preview && <Link href="/" className="btn btn-ghost">กลับหน้าแรก</Link>}
    </Container>
  );
  const Reader = reduced ? SimpleBook : BookScene;
  const canNext = (answered && spread === qIndex) || spread < 0 || (spread < qIndex && quizSolved(spread)) || (spread > qIndex && spread < last);

  return (
    <Container id={preview ? undefined : "main-content"} tabIndex={preview ? undefined : -1} className="min-h-dvh" style={{ background: doc.background }}>
      <div role="status" aria-atomic="true" className="sr-only">
        {spread < 0 ? doc.cover.title : spread < qIndex
          ? `หน้า ${spread + 1} จาก ${qIndex} · ${sceneDoc.pages[spread]?.title} ${sceneDoc.pages[spread]?.body}`
          : spread === qIndex ? doc.question.text : doc.done.title}
      </div>
      <section className="relative h-[74dvh] min-h-[420px]">
        <Reader
          {...(!reduced && { onFallback: () => setSimple(true) })}
          handle={scene}
          doc={sceneDoc}
          spread={spread}
          picks={picks}
          onPick={onPick}
          onYes={onYes}
          onNo={decline}
          onCover={() => setSpread(0)}
          onPage={() => spread !== qIndex && next()}
          celebrate={party}
          className="h-full w-full"
        />
        <Watermark />
        {floaters.layer}
        {cam.stream && cam.state === "recording" && <LiveBubble stream={cam.stream} />}

        <div className="pointer-events-none absolute inset-x-0 top-4 flex flex-col items-center gap-2 px-4 text-center">
          {spread >= 0 && <Title className="sr-only">หนังสือบอกรัก{senderName && ` จาก ${senderName}`}</Title>}
          {spread < 0 && (
            <>
              <Title className={`font-display text-2xl font-bold ${sceneOf(doc).dark ? "text-white drop-shadow-[0_2px_4px_rgba(0,0,0,.5)]" : "drop-shadow-[0_2px_0_white]"}`}>{senderName ? `${senderName} ทำหนังสือเล่มนี้ให้คุณ` : "มีหนังสือเล่มเล็ก ๆ มาถึงคุณ"}</Title>
              <button className="btn btn-primary pointer-events-auto px-6 py-3 text-lg" onClick={() => setSpread(0)}>เปิดหนังสือ</button>
            </>
          )}
          {hint && <p className="sticker-sm pop-in bg-white/90 px-3 py-1 text-sm font-bold">{hint}</p>}
          {toast && <p role="status" key={toast.id} className={`sticker-sm pop-in px-4 py-1.5 font-display text-lg font-bold ${toast.tone}`}>{toast.text}</p>}
        </div>

        {spread >= 0 && (
          <div className="absolute inset-x-0 bottom-8 flex items-center justify-center gap-3 px-4">
            <button className="btn btn-ghost bg-white px-4" onClick={prev} aria-label="หน้าก่อน">‹</button>
            <div className="flex min-w-0 flex-wrap justify-center gap-1.5" aria-hidden>
              {Array.from({ length: last + 1 }, (_, i) => (
                <span key={i} className={`h-2.5 rounded-full border border-ink transition-all ${i === spread ? "w-6 bg-ink" : i < spread ? "w-2.5 bg-pink-deep" : "w-2.5 bg-white"}`} />
              ))}
            </div>
            <button className="btn btn-primary px-4" onClick={next} disabled={!canNext} aria-label="หน้าถัดไป">›</button>
          </div>
        )}
      </section>

      <div className="mx-auto max-w-lg space-y-5 px-4 pb-16 pt-4">
        {sceneDoc.pages[spread]?.kind === "quiz" && (
          <fieldset className="sticker space-y-2 bg-white p-4">
            <legend className="rounded-lg bg-white px-2 font-bold">{sceneDoc.pages[spread].title || "เลือกคำตอบ"}</legend>
            {sceneDoc.pages[spread].quiz?.choices.map((choice, index) => (
              <button key={index} className="chip w-full" aria-pressed={!!picks[spread]?.includes(index)} onClick={() => onPick(spread, index)}>{choice}</button>
            ))}
          </fieldset>
        )}
        {spread === qIndex && !answered && (
          <div className="sticker space-y-3 bg-white p-4 text-center [overflow-wrap:anywhere]">
            <h2 className="font-bold">{doc.question.text}</h2>
            <div className="flex flex-wrap justify-center gap-3">
              <button className="btn btn-primary" onClick={onYes}>{doc.question.yes || "ใช่"} · ตอบรับ</button>
              <button className="btn btn-ghost" onClick={decline}>{doc.question.no || "ไม่"} · จบโดยไม่ส่งคำตอบ</button>
            </div>
          </div>
        )}
        {spread >= 0 && doc.media.voice && !done && (
          <div className="space-y-3">
            {doc.media.voice && (
              <button className="btn btn-ghost w-full" onClick={toggleVoice}>{playing ? "หยุดเสียง" : `ฟังเสียงจาก${senderName ? ` ${senderName}` : "ผู้ส่ง"}`}</button>
            )}
          </div>
        )}

        {done && (
          <>
            <div ref={doneCard} className="sticker pop-in bg-white p-4 text-center">
              <p className="font-display text-2xl font-bold">{doc.done.title || "เย้!"}</p>
              <p className="mt-1 text-sm text-ink-soft">
                {preview || answerResult === "preview" ? "ตัวอย่างเท่านั้น ไม่มีการส่งคำตอบ" :
                  answerResult === "ok" ? `ส่งคำตอบให้ ${senderName || "ผู้ส่ง"} แล้ว` :
                  answerResult === "already" ? "เล่มนี้มีคำตอบแล้ว ระบบเก็บคำตอบครั้งแรกไว้" :
                  answerResult ? "บันทึกคำตอบไม่สำเร็จ" : "กำลังบันทึกคำตอบ…"}
              </p>
            </div>
            {premium && <section className="sticker space-y-3 bg-butter p-4 text-center">
              <h3 className="font-display text-xl font-bold">เดตนี้เธอเลือกเลย</h3>
              <div className="flex flex-wrap justify-center gap-2">
                {dates.map((o, i) => <button key={i} className="chip" disabled={dateStatus === "sending" || dateStatus === "sent"}
                  aria-pressed={date === i} onClick={() => {setDate(i); setDateStatus("idle");}}>
                  {o.title}
                </button>)}
              </div>
              {date !== null && <>
                <p className="whitespace-pre-line">{dates[date].note}</p>
                {slug && !preview && answerResult === "ok" && <button className="btn btn-ghost" disabled={dateStatus === "sending" || dateStatus === "sent"} onClick={sendDate}>
                  {dateStatus === "sent" ? "แจ้งผู้ส่งแล้ว ✓" : dateStatus === "sending" ? "กำลังส่ง…" : dateStatus === "failed" ? "ส่งไม่สำเร็จ ลองอีกครั้ง" : "บอกผู้ส่งว่าเลือกเดตนี้"}
                </button>}
              </>}
            </section>}
            {(ticketDoc.ticket.on || date !== null) && <TicketCard key={date ?? "base"} doc={ticketDoc} senderName={senderName} slug={slug} />}
            {album ? <AskExtras doc={doc} ultimate={plan === "ultimate"} voice={voiceButton} /> : voiceButton}
            {slug && !preview && <ReplyPanel slug={slug} senderName={senderName} onFloat={floaters.add} moment={{ kind: "yes", details: ticketLines(ticketDoc) }} />}
            {!simple && !reduced && <div className="grid grid-cols-2 gap-2">
              <button className="btn btn-ghost" disabled={!!busy} onClick={() => save("image")}>{busy === "image" ? "กำลังบันทึก…" : "ดาวน์โหลดรูป"}</button>
              <button className="btn btn-ghost" disabled={!!busy} onClick={() => save("video")}>{busy === "video" ? "กำลังอัด…" : "ดาวน์โหลดวิดีโอ"}</button>
            </div>}
            <button className="btn btn-ghost w-full" onClick={() => setSpread(-1)}>ปิดหนังสือแล้วอ่านใหม่</button>
            {!preview && <Link href="/ask?from=gift" className="btn btn-primary w-full">ทำหนังสือตอบกลับ</Link>}
            {expiresAt && (
              <p className="text-center text-xs text-ink-soft">เปิดดูได้ถึง {new Date(expiresAt).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p>
            )}
          </>
        )}
      </div>

      {/* camera consent, just before the question */}
      {consent && (
        <Modal title="อนุญาตกล้อง" close={() => setConsent(false)} busy={cam.state === "starting"}><div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-5">
          <div className="sticker pop-in w-full max-w-sm space-y-3 bg-white p-5 text-center">
            <h2 className="font-display text-xl font-bold">อยากให้{senderName ? ` ${senderName}` : "ผู้ส่ง"}เห็นหน้าคุณตอนตอบไหม?</h2>
            <p className="text-sm text-ink-soft">
              กล้องหน้าจะอัดคลิปสั้น ๆ (พร้อมเสียง ไม่เกิน 30 วินาที) ตั้งแต่เห็นคำถามจนตอบ คุณดูคลิปก่อน แล้วค่อยเลือกว่าจะส่งหรือไม่
              · คลิปเห็นได้แค่{senderName ? ` ${senderName}` : "ผู้ส่ง"}คนเดียว และหมดอายุพร้อมลิงก์{expiresAt && " วันที่ " + new Date(expiresAt).toLocaleDateString("th-TH")} ถ้าผู้ส่งต่ออายุลิงก์ คลิปจะอยู่นานขึ้นตามลิงก์
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button disabled={cam.state === "starting"} className="btn btn-ghost" onClick={() => { setConsent(false); cam.setState("skipped"); toQuestion(); }}>ไม่เป็นไร</button>
              <button className="btn btn-primary" disabled={cam.state === "starting"} onClick={async () => {
                const ok = await cam.open();
                setConsent(false);
                if (!ok) say("เปิดกล้องไม่ได้ ข้ามไปก่อนนะ", "bg-butter");
                toQuestion();
              }}>{cam.state === "starting" ? "กำลังเปิด…" : "เปิดกล้อง"}</button>
            </div>
          </div>
        </div></Modal>
      )}

      {/* review the clip before it goes anywhere */}
      {answered && cam.clip && (cam.state === "review" || cam.state === "uploading" || cam.state === "sent") && (
        <Modal title="ตรวจคลิป" close={cam.discard} busy={cam.state === "uploading"}><div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-5">
          <div className="sticker pop-in w-full max-w-sm space-y-3 bg-white p-4 text-center">
            <h2 className="font-display text-xl font-bold">{cam.state === "sent" ? "ส่งคลิปแล้ว" : `ส่งคลิปนี้ให้${senderName ? ` ${senderName}` : "ผู้ส่ง"}ไหม?`}</h2>
            <video src={cam.clip.url} controls playsInline className="mx-auto max-h-[50dvh] w-full rounded-xl border-2 border-ink bg-ink" />
            {clipError && <p className="text-sm text-ink">{clipError}</p>}
            {cam.state === "sent" ? (
              <button className="btn btn-primary w-full" onClick={() => cam.setState("skipped")}>ปิด</button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button className="btn btn-ghost" disabled={cam.state === "uploading"} onClick={() => cam.setState("skipped")}>ไม่ส่ง</button>
                <button className="btn btn-primary" disabled={cam.state === "uploading" || answerResult === "preview"} onClick={sendClip}>{cam.state === "uploading" ? "กำลังส่ง…" : "ส่งเลย"}</button>
              </div>
            )}
            <button className="min-h-11 text-sm underline" onClick={() => cam.clip && shareOrDownload(cam.clip.blob, `my-answer.${cam.clip.ext}`)}>บันทึกคลิปเก็บไว้เอง</button>
          </div>
        </div></Modal>
      )}
    </Container>
  );
}
