"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { newRoom } from "@/lib/kitchen";
import { TEXT, type Stage } from "@/lib/windows";
import { openWindows } from "@/lib/windowsStore";

export default function Start() {
  const router = useRouter();
  const [busy, setBusy] = useState<Stage | null>(null);
  const open = (from: Stage) => {
    setBusy(from);
    const room = newRoom();
    openWindows(room, from);
    router.push(`/windows/${room}`);
  };
  return (
    <div className="space-y-2">
      <button className="btn btn-primary w-full py-3 text-lg" disabled={busy !== null} aria-busy={busy === 1} onClick={() => open(1)}>{busy === 1 ? "กำลังเปิดห้อง…" : TEXT.open}</button>
      <div className="grid grid-cols-2 gap-2">
        {([[2, TEXT.skip], [3, TEXT.skip3]] as const).map(([from, label]) => {
          // the stage's name goes on a line of its own, so both fit side by side on a narrow phone
          const cut = label.lastIndexOf(" ") + 1;
          return (
            <button key={from} className="btn btn-ghost flex-col gap-0 px-2 text-sm leading-6" disabled={busy !== null} aria-busy={busy === from} onClick={() => open(from)}>
              {busy === from ? "กำลังเปิดห้อง…" : <><span>{label.slice(0, cut)}</span><span>{label.slice(cut)}</span></>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
