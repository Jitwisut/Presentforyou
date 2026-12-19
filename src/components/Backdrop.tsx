"use client";
import { useEffect, useState } from "react";
import css from "./backdrop.module.css";
import { resolveScene, scenes } from "@/lib/scenes";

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

const COUNT = { rain: 26, snow: 22, stars: 22 } as const;

/** Rain, snow or stars drifting over the stage. Purely decorative. */
export default function Backdrop({ resolved }: { resolved: number }) {
  const fx = scenes[resolved]?.fx;
  if (!fx) return null;
  return (
    <div className={css.fx} aria-hidden="true">
      {Array.from({ length: COUNT[fx] }, (_, i) => {
        const left = `${(i * 37 + 11) % 100}%`;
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
