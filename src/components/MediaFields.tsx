"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { musicTrack, tracks } from "@/lib/music";
import { holdMedia, stopOnSave } from "@/lib/mediaBusy";
import { uploadMedia } from "@/lib/supabase";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function MusicPicker({ value, onChange }: { value: string | null; onChange: (id: string | null) => void }) {
  const track = musicTrack(value);
  const audio = useRef<HTMLAudioElement>(null);
  return (
    <Group title="เพลงประกอบ">
      <p className="mb-2 text-xs text-ink-soft">เพลงบรรเลงที่ทำขึ้นสำหรับ presentmellow · แตะฟังและเลือกเพลงที่จะเล่นเมื่อเปิดซอง</p>
      <div className="flex flex-wrap gap-2">
        {tracks.map((item) => (
          <button type="button" key={item.id} aria-pressed={item === track}
            className={`chip min-h-11 ${item === track ? "bg-butter" : ""}`}
            onClick={() => {
              // Commit the new src before play(), still inside the user's tap.
              flushSync(() => onChange(item.id));
              const el = audio.current;
              if (!el) return;
              void el.play().catch(() => {});
            }}>♪ {item.title}</button>
        ))}
      </div>
      {value && !track && <p className="text-sm">เพลงเดิมใช้ไม่ได้แล้ว กรุณาเลือกเพลงใหม่</p>}
      <div className={value ? "mt-2 flex items-center gap-2" : "hidden"}>
        <audio ref={audio} className={track ? "h-10 min-w-0 flex-1" : "hidden"} controls src={track?.src} />
        <button type="button" className="min-h-11 text-sm underline" onClick={() => { audio.current?.pause(); onChange(null); }}>ลบเพลง</button>
      </div>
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
      <p className="mb-2 text-xs text-ink-soft">เมื่อหยุดอัด ระบบจะอัปโหลดเสียงทันที ผู้ที่มีลิงก์ไฟล์จะฟังได้</p>
      <div className="flex flex-wrap items-center gap-3">
        <button className={`btn ${recording ? "bg-pink-deep text-ink" : "btn-ghost"}`} onClick={toggle} disabled={uploading}>
          {recording ? "● หยุดอัด" : value ? "อัดใหม่" : "อัดเสียง"}
        </button>
        {value && !recording && (
          <>
            <audio src={value} controls className="h-10 max-w-full" />
            <button className="min-h-11 text-sm underline" onClick={() => onChange(null)}>ลบ</button>
          </>
        )}
      </div>
      {uploading && <p className="mt-1 text-sm text-ink-soft">กำลังอัปโหลด…</p>}
      {err && <p role="alert" className="mt-1 text-sm alert-error">{err}</p>}
    </Group>
  );
}

export function PreviewMusic({ id }: { id: string | null }) {
  const track = musicTrack(id);
  return track ? <audio aria-label={track.title} className="mx-auto h-10 max-w-full" autoPlay controls loop src={track.src} /> : null;
}
