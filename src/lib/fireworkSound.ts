"use client";

/** Fireworks heard, not downloaded: every sound is synthesized, so nothing has to load at midnight. */
export interface FireworkSound {
  boom: (size: number) => void;
  tick: () => void;
  bell: () => void;
  close: () => void;
}

/** Must be called from a tap: phones only let a page make sound after one. */
export function createSound(): FireworkSound | null {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  const ac = new Ctx();
  void ac.resume().catch(() => {});
  const out = ac.createDynamicsCompressor();
  const volume = ac.createGain();
  volume.gain.value = 0.55;
  out.connect(volume).connect(ac.destination);

  const noise = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const hiss = (type: BiquadFilterType, from: number, to: number, gain: number, at: number, seconds: number) => {
    const src = ac.createBufferSource(), filter = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noise;
    filter.type = type;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + seconds);
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + seconds);
    src.connect(filter).connect(g).connect(out);
    src.start(at);
    src.stop(at + seconds);
  };
  const tone = (hz: number, gain: number, at: number, seconds: number) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = "triangle";
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + seconds);
  };

  return {
    boom(size) {
      const now = ac.currentTime;
      hiss("lowpass", 420, 60, Math.min(0.9, 0.3 + size * 1.4), now, 0.9);
      hiss("highpass", 5200, 3000, 0.06, now + 0.35, 1.1);
    },
    tick: () => tone(660, 0.22, ac.currentTime, 0.16),
    bell: () => [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => tone(hz, 0.2, ac.currentTime + i * 0.12, 1.4)),
    close: () => void ac.close().catch(() => {}),
  };
}
