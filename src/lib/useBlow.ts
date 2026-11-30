"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * "Blow" strength 0..1 from the microphone (broadband low-frequency noise = breath on the mic),
 * or from press-and-hold as a fallback. `level` is a ref so 3D flames can read it every frame.
 */
export function useBlow(enabled: boolean) {
  const level = useRef(0);
  const held = useRef(false);
  const [mic, setMic] = useState<"off" | "asking" | "on" | "denied">("off");
  const stream = useRef<MediaStream | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const noise = useRef(0.12); // adaptive floor of the room

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    ctx.current?.close().catch(() => {});
    ctx.current = null;
    analyser.current = null;
    setMic((m) => (m === "on" ? "off" : m));
  }, []);

  /** must be called from a tap (iOS needs a user gesture for audio) */
  const start = useCallback(async () => {
    if (stream.current) return true;
    setMic("asking");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const c = new AC();
      await c.resume();
      const a = c.createAnalyser();
      a.fftSize = 1024;
      a.smoothingTimeConstant = 0.3;
      c.createMediaStreamSource(s).connect(a);
      stream.current = s;
      ctx.current = c;
      analyser.current = a;
      setMic("on");
      return true;
    } catch {
      setMic("denied");
      return false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      level.current = 0;
      return;
    }
    let raf = 0;
    const bins = new Uint8Array(512);
    const tick = () => {
      let raw = 0;
      const a = analyser.current;
      if (a && ctx.current) {
        a.getByteFrequencyData(bins);
        const hz = ctx.current.sampleRate / a.fftSize;
        const lo = Math.max(1, Math.floor(80 / hz)), hi = Math.floor(1600 / hz);
        let sum = 0;
        for (let i = lo; i < hi; i++) sum += bins[i];
        const avg = sum / (hi - lo) / 255;
        // breath is loud *and* spread across the band; slowly track the room's floor
        if (avg < noise.current + 0.05) noise.current = noise.current * 0.995 + avg * 0.005;
        raw = Math.max(0, Math.min(1, (avg - noise.current - 0.12) / 0.3));
      }
      if (held.current) raw = Math.max(raw, 0.85);
      // fast attack, slower release
      level.current += (raw - level.current) * (raw > level.current ? 0.5 : 0.12);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);

  useEffect(() => stop, [stop]);

  const hold = useCallback((on: boolean) => {
    held.current = on;
  }, []);

  return { level, mic, start, stop, hold };
}

/** A tiny celebratory chime (no audio files). */
export function chime() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const c = new AC();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      const t = c.currentTime + i * 0.11;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.55);
    });
    setTimeout(() => c.close(), 1400);
  } catch { /* no audio */ }
}
