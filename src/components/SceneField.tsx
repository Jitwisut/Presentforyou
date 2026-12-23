"use client";
import { SCENES, sceneOf, skyStops, type SceneKey } from "@/lib/skies";

/** The light-and-scene picker: a small swatch of each sky over the sender's own background. */
export default function SceneField({ scene = "studio", background, onPick }: { scene?: SceneKey; background: string; onPick: (key: SceneKey) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {(Object.keys(SCENES) as SceneKey[]).map((key) => {
        const look = sceneOf({ scene: key }), sky = skyStops(look, background).map(([at, c]) => `${c} ${at * 100}%`);
        return (
          <button key={key} aria-pressed={scene === key} onClick={() => onPick(key)}
            className={`overflow-hidden rounded-2xl border-2 border-ink text-sm font-bold ${scene === key ? "bg-ink text-white" : "bg-white"}`}>
            <span aria-hidden className="block h-10 border-b-2 border-ink" style={{ background: sky.length ? `linear-gradient(${sky.join()})` : background }} />
            <span className="block px-1 py-1.5">{look.label}</span>
          </button>
        );
      })}
    </div>
  );
}
