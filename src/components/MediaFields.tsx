"use client";

import { useEffect, useRef, useState } from "react";
import { youtubeId } from "@/lib/bouquet";
import { holdMedia, stopOnSave } from "@/lib/mediaBusy";
import { uploadMedia } from "@/lib/supabase";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-bold">{title}</h3>
      {children}
    </section>
  );
}

/** Paste a YouTube link; stores just the video id. Recipients play it through YouTube's own player. */
export function MusicPicker({ value, onChange }: { value: string | null; onChange: (id: string | null) => void }) {
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  const apply = () => {
    const id = youtubeId(text);
    setBad(!id);
    if (id) {
      onChange(id);
      setText("");
    }
  };
  return (
    <Group title="เพลงประกอบ (ลิงก์ YouTube)">
      {value ? (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://i.ytimg.com/vi/${value}/mqdefault.jpg`} alt="" className="h-12 w-20 rounded-lg border-2 border-ink object-cover" />
          <span className="flex-1 text-sm">ใส่เพลงแล้ว ♪ ผู้รับกดเล่นได้ตอนเปิดของขวัญ</span>
          <button className="text-sm underline" onClick={() => onChange(null)}>ลบ</button>
        </div>
      ) : (
        <>
          <div className="flex gap-2">
            <input className="field" inputMode="url" placeholder="วางลิงก์ YouTube" value={text} onChange={(e) => { setText(e.target.value); setBad(false); }} onKeyDown={(e) => e.key === "Enter" && apply()} />
            <button className="btn btn-ghost shrink-0" onClick={apply} disabled={!text.trim()}>ใส่</button>
          </div>
          {bad && <p className="mt-1 text-xs text-pink-deep">ลิงก์นี้ไม่ใช่วิดีโอ YouTube</p>}
        </>
      )}
    </Group>
  );
}

/** AAC in MP4 plays everywhere (iPhone included); Opus in WebM is the fallback where MP4 can't be recorded. */
const VOICE_TYPES = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm"];

/**
 * Record up to 60 s from the mic, upload, hand the public URL to `onChange`.
 * Until that URL is in the builder the recording counts as pending media, so saving the gift waits for it
 * (and stops a recording that is still running) instead of sending the gift without the voice.
 */
export function VoiceRecorder({ value, onChange }: { value: string | null; onChange: (url: string | null) => void }) {
  const [recording, setRecording] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const starting = useRef(false);
  const alive = useRef(true);
  const changed = useRef(onChange);
  useEffect(() => {
    changed.current = onChange;
  });
  // leaving the step while recording: stop and keep what was said (it still uploads into the gift)
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (rec.current?.state === "recording") rec.current.stop();
    };
  }, []);

  const toggle = async () => {
    if (rec.current?.state === "recording") return rec.current.stop();
    if (starting.current) return; // a second tap while the mic permission prompt is up
    starting.current = true;
    setErr(null);
    const release = holdMedia();
    let stream: MediaStream | null = null;
    let handedOff = false;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) throw new Error("left the step while the mic prompt was up");
      const mime = VOICE_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
      const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      const tracks = stream.getTracks();
      let unhook = () => {};
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = async () => {
        clearTimeout(timer);
        unhook();
        tracks.forEach((t) => t.stop());
        if (rec.current === r) rec.current = null;
        setRecording(false);
        const type = (r.mimeType || mime || "audio/webm").split(";")[0];
        const blob = new Blob(chunks, { type });
        if (!blob.size) {
          setErr("ไม่ได้เสียงเลย ลองอัดใหม่อีกครั้งนะ");
          return release();
        }
        setUploading(true);
        try {
          changed.current(await uploadMedia(blob, type === "audio/mp4" ? "m4a" : "webm"));
        } catch {
          setErr("อัปโหลดเสียงไม่สำเร็จ ลองอัดใหม่อีกครั้งนะ");
        } finally {
          setUploading(false);
          release();
        }
      };
      r.start();
      rec.current = r;
      handedOff = true;
      unhook = stopOnSave(() => r.state === "recording" && r.stop());
      const timer = setTimeout(() => r.state === "recording" && r.stop(), 60_000);
      setRecording(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      setErr("เปิดไมโครโฟนไม่ได้ ลองอนุญาตการใช้ไมค์ในเบราว์เซอร์");
    } finally {
      starting.current = false;
      if (!handedOff) release();
    }
  };

  return (
    <Group title="ข้อความเสียง (สูงสุด 1 นาที)">
      <div className="flex flex-wrap items-center gap-3">
        <button className={`btn ${recording ? "bg-pink-deep text-white" : "btn-ghost"}`} onClick={toggle} disabled={uploading}>
          {recording ? "● หยุดอัด" : value ? "อัดใหม่" : "🎙 อัดเสียง"}
        </button>
        {value && !recording && (
          <>
            <audio src={value} controls className="h-10 max-w-full" />
            <button className="text-sm underline" onClick={() => onChange(null)}>ลบ</button>
          </>
        )}
      </div>
      {uploading && <p className="mt-1 text-sm text-ink-soft">กำลังอัปโหลด…</p>}
      {err && <p className="mt-1 text-sm text-pink-deep">{err}</p>}
    </Group>
  );
}

/** Small YouTube player for the recipient. */
export function MusicPlayer({ id, from }: { id: string; from?: string | null }) {
  return (
    <div className="sticker-sm overflow-hidden bg-white">
      <p className="px-3 pt-2 text-sm font-bold">♪ เพลงจาก{from ? ` ${from}` : "ผู้ส่ง"}</p>
      <iframe
        className="mt-2 aspect-video w-full"
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&loop=1&playlist=${id}`}
        title="เพลงประกอบ"
        allow="autoplay; encrypted-media"
      />
    </div>
  );
}
