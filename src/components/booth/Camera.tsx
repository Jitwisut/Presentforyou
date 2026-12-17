"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { applyFilter } from "@/lib/stripRender";
import type { FilterId } from "@/lib/strip";

interface Props {
  filter: FilterId;
  /** width / height of the slot being filled */
  aspect: number;
  /** how many shots to take in one run (booth mode fills every empty slot) */
  shots: number;
  onShot: (blob: Blob) => Promise<void> | void;
  onClose: () => void;
  /** optional: start time (ms, server-synced) for a shared countdown */
  syncedStartAt?: number | null;
  label?: string;
}

function beep(freq: number, ms: number) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = new Ctx();
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.value = freq;
    g.gain.value = 0.08;
    o.connect(g).connect(ac.destination);
    o.start();
    setTimeout(() => { o.stop(); ac.close(); }, ms);
  } catch { /* no audio */ }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Camera({ filter, aspect, shots, onShot, onClose, syncedStartAt, label }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [error, setError] = useState<string | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [running, setRunning] = useState(false);
  const [total, setTotal] = useState(shots);
  const [taken, setTaken] = useState(0);
  const filterRef = useRef(filter);
  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);

  // camera stream
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no-media");
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        if (video.current) {
          video.current.srcObject = s;
          await video.current.play().catch(() => {});
        }
        setError(null);
      } catch {
        setError("เปิดกล้องไม่ได้");
      }
    })();
    return () => {
      cancelled = true;
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
    };
  }, [facing]);

  // live preview with the film filter, cropped to the slot shape ratio
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const v = video.current, c = preview.current;
      if (!v || !c || v.readyState < 2) return;
      const W = 360, H = Math.round(W / aspect);
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      const x = c.getContext("2d", { willReadFrequently: true })!;
      const { sx, sy, sw, sh } = crop(v.videoWidth, v.videoHeight, aspect);
      x.save();
      if (facing === "user") { x.translate(W, 0); x.scale(-1, 1); }
      x.drawImage(v, sx, sy, sw, sh, 0, 0, W, H);
      x.restore();
      if (filterRef.current !== "none") {
        const d = x.getImageData(0, 0, W, H);
        applyFilter(d, filterRef.current, 3);
        x.putImageData(d, 0, 0);
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [aspect, facing]);

  const grab = useCallback(async (): Promise<Blob | null> => {
    const v = video.current;
    if (!v || v.readyState < 2) return null;
    const { sx, sy, sw, sh } = crop(v.videoWidth, v.videoHeight, aspect);
    const W = Math.min(1200, Math.round(sw)), H = Math.round(W / aspect);
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const x = c.getContext("2d")!;
    if (facing === "user") { x.translate(W, 0); x.scale(-1, 1); }
    x.drawImage(v, sx, sy, sw, sh, 0, 0, W, H);
    // filter is NOT baked in: it's applied at render time so it can still be changed later
    return new Promise((r) => c.toBlob(r, "image/jpeg", 0.9));
  }, [aspect, facing]);

  // Each shot can have a different crop, e.g. a wide cover followed by three squares.
  const currentGrab = useRef(grab);
  useEffect(() => {
    currentGrab.current = grab;
  }, [grab]);

  const countdown = async (startAt?: number) => {
    if (startAt) await wait(Math.max(0, startAt - Date.now()));
    for (const n of [3, 2, 1]) {
      setCount(n);
      beep(660, 90);
      await wait(800);
    }
    setCount(null);
    beep(1320, 140);
    setFlash(true);
    const blob = await currentGrab.current();
    setTimeout(() => setFlash(false), 220);
    return blob;
  };

  const run = async () => {
    setTotal(shots);
    setTaken(0);
    setRunning(true);
    for (let i = 0; i < shots; i++) {
      const blob = await countdown(i === 0 && syncedStartAt ? syncedStartAt : undefined);
      if (blob) {
        await onShot(blob);
        setTaken((t) => t + 1);
      }
      if (i < shots - 1) await wait(700);
    }
    setRunning(false);
  };

  // shared countdown: start automatically when the host's start time arrives
  const started = useRef<number | null>(null);
  useEffect(() => {
    if (syncedStartAt && started.current !== syncedStartAt && !error) {
      started.current = syncedStartAt;
      run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncedStartAt, error]);

  if (error) {
    return (
      <div className="space-y-3 rounded-3xl border-2 border-ink bg-white p-4 text-center">
        <p className="font-bold">เปิดกล้องในหน้านี้ไม่ได้</p>
        <p className="text-sm text-ink-soft">ถ้าเปิดจาก LINE ลองกด ⋯ แล้วเลือก &quot;เปิดในเบราว์เซอร์&quot; (Safari/Chrome) หรือถ่ายด้วยกล้องมือถือแทน</p>
        <label className="has-focus-visible:outline-2 has-focus-visible:outline-offset-2 btn btn-primary w-full cursor-pointer">
          ถ่ายด้วยกล้องมือถือ
          <input
            type="file"
            accept="image/*"
            capture="user"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) await onShot(f);
            }}
          />
        </label>
        <button className="min-h-11 text-sm underline" onClick={onClose}>ปิด</button>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border-2 border-ink bg-ink">
      <video ref={video} playsInline muted className="hidden" />
      <canvas ref={preview} className="block w-full" />
      {label && <p className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold">{label}</p>}
      {count !== null && (
        <span key={count} className="font-display pop-in absolute inset-0 grid place-items-center text-8xl font-bold text-white drop-shadow-[0_4px_0_#3B2F4A]">
          {count}
        </span>
      )}
      <div className={`pointer-events-none absolute inset-0 bg-white transition-opacity duration-200 ${flash ? "opacity-100" : "opacity-0"}`} />
      <div className="flex items-center justify-between gap-2 bg-ink p-3">
        <button className="rounded-full px-3 py-2 text-sm text-white underline" onClick={onClose} disabled={running}>ปิดกล้อง</button>
        {!syncedStartAt && (
          <button className="grid h-16 w-16 place-items-center rounded-full border-4 border-white bg-pink-deep text-sm font-bold text-ink disabled:opacity-50" onClick={run} disabled={running} aria-label="ถ่าย">
            {running ? `${taken}/${total}` : "ถ่าย"}
          </button>
        )}
        {syncedStartAt && <span className="text-sm text-white">{running ? "กำลังถ่ายพร้อมกัน…" : "รอสัญญาณจากเจ้าของตู้"}</span>}
        <button className="rounded-full px-3 py-2 text-sm text-white" onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))} disabled={running} aria-label="สลับกล้อง">
          ⟲ สลับ
        </button>
      </div>
    </div>
  );
}

function crop(vw: number, vh: number, aspect: number) {
  let sw = vw, sh = vw / aspect;
  if (sh > vh) { sh = vh; sw = vh * aspect; }
  return { sx: (vw - sw) / 2, sy: (vh - sh) / 2, sw, sh };
}
