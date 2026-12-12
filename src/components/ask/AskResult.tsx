"use client";

import { useState } from "react";
import { normalizeAsk, type AskDoc } from "@/lib/ask";
import { hasDatePreference, type AskPlan } from "@/lib/askPlans";
import { supabase } from "@/lib/supabase";
import { formatThaiDate, shareOrDownload } from "@/lib/media";

export interface AnswerRow {
  no_attempts: number;
  think_ms: number;
  quiz: number[];
  clip_path: string | null;
  seen: boolean;
  answered_at: string;
}

/** PostgREST returns a one-to-one embed as an object (or null); older clients may give an array. */
export const oneAnswer = (a: AnswerRow | AnswerRow[] | null | undefined) => (Array.isArray(a) ? a[0] ?? null : a ?? null);

/** The sender's view of a บอกรัก answer: Yes + how hard they tried for No, how long they thought, quiz, clip. */
export default function AskResult({ giftId, plan, payload, answer, expiresAt, onClipGone }: {
  giftId: string; plan?: AskPlan; payload: unknown; answer: AnswerRow | null; expiresAt: string | null; onClipGone: () => void;
}) {
  const doc: AskDoc = normalizeAsk(payload as Partial<AskDoc>);
  const [clip, setClip] = useState<{ url: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  if (!answer) {
    return (
      <p className="mt-3 rounded-2xl bg-lilac/60 p-3 text-sm">
        ยังไม่ได้ตอบ “{doc.question.text || "คำถาม"}” — รอลุ้นอยู่นะ 🤞
      </p>
    );
  }

  const preference = hasDatePreference(doc, plan) ? doc.pages[1] : null;
  const scores = doc.pages.filter(p => p.kind === "quiz" && p.quiz)
    .map((p,i) => p === preference ? null : answer.quiz[i] === p.quiz!.answer)
    .filter(value => value !== null);
  const right = scores.filter(Boolean).length;
  const secs = Math.round(answer.think_ms / 1000);
  const expired = !!expiresAt && new Date(expiresAt).getTime() < now;

  const watch = async () => {
    if (!answer.clip_path) return;
    setBusy("watch");
    setErr(null);
    const { data, error } = await supabase().storage.from("ask-clips").createSignedUrl(answer.clip_path, 3600);
    setBusy(null);
    if (error || !data) return setErr("เปิดคลิปไม่ได้ (ลิงก์อาจหมดอายุแล้ว)");
    setClip({ url: data.signedUrl });
  };
  const download = async () => {
    if (!answer.clip_path) return;
    setBusy("save");
    try {
      const { data, error } = await supabase().storage.from("ask-clips").download(answer.clip_path);
      if (error || !data) throw error;
      await shareOrDownload(data, `answer${answer.clip_path.endsWith(".mp4") ? ".mp4" : ".webm"}`);
    } catch {
      setErr("เซฟคลิปไม่สำเร็จ");
    } finally {
      setBusy(null);
    }
  };
  const remove = async () => {
    if (!answer.clip_path || !confirm("ลบคลิปนี้ทิ้งเลยไหม? กู้คืนไม่ได้")) return;
    setBusy("rm");
    await supabase().storage.from("ask-clips").remove([answer.clip_path]);
    await supabase().rpc("forget_clip", { p_gift: giftId });
    setBusy(null);
    setClip(null);
    onClipGone();
  };

  return (
    <div className="mt-3 space-y-2 rounded-2xl bg-pink/50 p-3">
      <p className="font-display text-lg font-bold">💗 ตอบว่า “{doc.question.yes || "ใช่"}” แล้ว!</p>
      <div className="flex flex-wrap gap-1.5 text-xs">
        <span className="rounded-full border-2 border-ink bg-white px-2 py-0.5 font-semibold">
          {answer.no_attempts ? `พยายามกด “${doc.question.no || "ไม่"}” ${answer.no_attempts} ครั้ง` : `ไม่แตะปุ่ม “${doc.question.no || "ไม่"}” เลย`}
        </span>
        <span className="rounded-full border-2 border-ink bg-white px-2 py-0.5 font-semibold">คิดอยู่ {secs < 60 ? `${secs} วินาที` : `${Math.floor(secs / 60)} นาที ${secs % 60} วินาที`}</span>
        {scores.length > 0 && <span className="rounded-full border-2 border-ink bg-white px-2 py-0.5 font-semibold">ควิซตอบถูกครั้งแรก {right}/{scores.length}</span>}
      </div>
      <p className="text-[11px] text-ink-soft">ตอบเมื่อ {formatThaiDate(answer.answered_at)}</p>
      {doc.ticket.on && (
        <p className="text-sm">🎟 ได้ตั๋ว “{doc.ticket.title}”{doc.ticket.at ? ` · ${new Date(doc.ticket.at).toLocaleString("th-TH", { dateStyle: "medium", ...(doc.ticket.time ? { timeStyle: "short" } : {}) })}` : ""}{doc.ticket.place ? ` · ${doc.ticket.place}` : ""}</p>
      )}

      {answer.clip_path && !expired && (
        <div className="space-y-2 rounded-xl bg-white p-2">
          <p className="text-sm font-bold">📹 คลิปตอนเขาตอบ</p>
          {clip ? <video src={clip.url} controls playsInline className="mx-auto max-h-[60dvh] w-full rounded-xl border-2 border-ink bg-ink object-contain" /> : (
            <button className="btn btn-primary w-full" disabled={!!busy} onClick={watch}>{busy === "watch" ? "กำลังเปิด…" : "ดูคลิป"}</button>
          )}
          <div className="flex flex-wrap gap-2">
            <button className="chip text-sm" disabled={!!busy} onClick={download}>{busy === "save" ? "กำลังเซฟ…" : "เซฟลงเครื่อง"}</button>
            <button className="chip text-sm" disabled={!!busy} onClick={remove}>ลบคลิป</button>
          </div>
          {expiresAt && <p className="text-[11px] text-ink-soft">คลิปดูได้ถึง {formatThaiDate(expiresAt)} (พร้อมลิงก์) แล้วจะถูกลบ — เซฟเก็บไว้ก่อนได้</p>}
        </div>
      )}
      {answer.clip_path && expired && <p className="text-xs text-ink-soft">คลิปหมดอายุพร้อมลิงก์แล้ว</p>}
      {err && <p className="text-sm text-pink-deep">{err}</p>}
    </div>
  );
}
