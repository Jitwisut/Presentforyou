"use client";
import { useEffect, useState } from "react";
import css from "./backdrop.module.css";
import { resolveScene, scenes, type Fx } from "@/lib/scenes";

/** The viewer's local hour once mounted (null on the server), for the "ตามเวลาของผู้รับ" scene. */
export function useResolvedScene(scene: number) {
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => {
    // the hour is only known in the browser; reading it after mount avoids a server/client mismatch
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHour(new Date().getHours());
  }, []);
  return resolveScene(scene, hour);
}

const COUNT = { rain: 26, snow: 22, stars: 22, dust: 16, petals: 16, hearts: 12, bubbles: 12, leaves: 14, confetti: 24, clouds: 5 } as const;
/** Colours, sizes in px and seconds to cross the stage. The first three effects keep their own classes below. */
const BITS: Partial<Record<NonNullable<Fx>, { css: string; hues: string[]; size: [number, number]; time: number }>> = {
  dust: { css: css.dust, hues: ["#fff", "#ffe79f"], size: [5, 14], time: 15 },
  petals: { css: css.petal, hues: ["#ff9dbb", "#ffbdd0", "#fff"], size: [9, 15], time: 9 },
  hearts: { css: css.heart, hues: ["#ff6f96", "#ffa1bb", "#fff"], size: [10, 20], time: 12 },
  bubbles: { css: css.bubble, hues: ["#fff"], size: [10, 30], time: 12 },
  leaves: { css: css.leaf, hues: ["#e8743b", "#f0a63c", "#c9533a", "#b98a3c"], size: [11, 18], time: 9 },
  confetti: { css: css.paper, hues: ["#ff7fa3", "#ffd34d", "#7fb6ff", "#7fd4be", "#b99cf2"], size: [6, 11], time: 7 },
  clouds: { css: css.cloud, hues: ["#fff"], size: [70, 120], time: 60 },
};

/** Rain, snow or stars drifting over the stage. Purely decorative. */
export default function Backdrop({ resolved }: { resolved: number }) {
  const fx = scenes[resolved]?.fx;
  if (!fx) return null;
  return (
    <div className={css.fx} aria-hidden="true">
      {Array.from({ length: COUNT[fx] }, (_, i) => {
        const left = `${(i * 37 + 11) % 100}%`;
        const bit = BITS[fx];
        if (bit) {
          const size = bit.size[0] + ((i * 7) % 10) / 9 * (bit.size[1] - bit.size[0]);
          return <span key={i} className={bit.css} style={{ left, width: size, height: size, color: bit.hues[i % bit.hues.length], animationDuration: `${bit.time * (0.8 + (i % 5) * 0.12)}s`, animationDelay: `-${bit.time * ((i * 0.37) % 1)}s`, ...(fx === "clouds" && { top: `${4 + (i * 13) % 38}%`, height: size * 0.36 }) }} />;
        }
        if (fx === "rain")
          return <span key={i} className={css.drop} style={{ left, animationDuration: `${0.9 + (i % 5) * 0.18}s`, animationDelay: `-${(i % 7) * 0.31}s` }} />;
        if (fx === "snow") {
          const size = 4 + (i % 4) * 2;
          return <span key={i} className={css.flake} style={{ left, width: size, height: size, animationDuration: `${6 + (i % 6)}s`, animationDelay: `-${(i % 9) * 0.9}s` }} />;
        }
        const size = 2 + (i % 3);
        return <span key={i} className={css.star} style={{ left, top: `${(i * 29 + 7) % 52}%`, width: size, height: size, animationDuration: `${2 + (i % 4) * 0.7}s`, animationDelay: `-${(i % 5) * 0.6}s` }} />;
      })}
    </div>
  );
}

/** Scene chooser used by both builders. */
export function SceneChips({ value, onChange }: { value: number; onChange: (i: number) => void }) {
  return (
    <div>
      <p className="mb-1 font-bold">ฉากหลัง</p>
      <div className="flex flex-wrap gap-2">
        {scenes.map((s, i) => (
          <button key={s.name} type="button" className="chip min-h-11 text-sm" aria-pressed={value === i} onClick={() => onChange(i)}>
            {s.name}
          </button>
        ))}
      </div>
    </div>
  );
}
