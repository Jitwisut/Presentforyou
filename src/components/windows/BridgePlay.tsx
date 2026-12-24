"use client";
import { useEffect, useState } from "react";
import { arrive, FACES, PLANKS, planksView, pressFace, SYNC, TEXT, type BridgePlayProps, type Plank, type Seat } from "@/lib/windows";
import BridgeScene from "./BridgeScene";
import Face from "./Face";

const why = (p: Plank) => (p.right[0] && p.right[1] ? `กดห่างกัน ${(p.gap / 1000).toFixed(1)} วินาที` : p.gap > SYNC ? "หน้าไม่ตรง แถมกดห่างกันด้วย" : "มีหน้าที่ไม่ตรง");

export default function BridgePlay({ room, state, seat, now, open, update }: BridgePlayProps) {
  // a small clock of its own, for the pause after a pair and the nudge when the other one is waiting
  const [time, setTime] = useState(now);
  useEffect(() => {
    const timer = setInterval(() => setTime(now()), 100);
    return () => clearInterval(timer);
  }, [now]);
  const view = planksView(room, state, seat, time);
  const on = state.bridge[seat].on[0];
  useEffect(() => {
    if (open && !on) update((s) => arrive(s, seat, 7, now()));
  }, [open, on, seat, now, update]);

  const ready = open && view.now === "press";
  const press = (face: number) => {
    if (!ready) return;
    const at = now();
    setTime(at);
    update((s) => pressFace(s, seat, face, at));
  };
  const last = view.laid[view.laid.length - 1];
  const result = last && (last.straight ? TEXT.straight : TEXT.crooked);
  const status = view.now === "waiting" ? TEXT.waitingOther : view.now === "rest" ? result ?? "" : view.now === "pressed" ? TEXT.pressed : view.late ? TEXT.late : "นับ 1-2-3 แล้วกดพร้อมกัน";

  return (
    <section className="flex flex-col gap-2 text-center">
      <header>
        <h1 className="font-display text-xl font-bold leading-7">{TEXT.planks}</h1>
        <p className="text-[13px] leading-5 text-ink-soft">แผ่นที่ {Math.min(view.pair + 1, PLANKS)} จาก {PLANKS}</p>
      </header>
      <div className="mx-auto w-full max-w-[max(17rem,calc((100dvh-27rem)*1.5))] overflow-hidden rounded-2xl border-2 border-ink">
        <BridgeScene planks={view.laid} hooks label={`สะพานระหว่างสองเมือง วางแล้ว ${view.laid.length} จาก ${PLANKS} คู่`} />
      </div>

      <div className={`sticker-sm flex min-h-23 items-center justify-center gap-3 px-3 py-1.5 ${view.now === "rest" && last ? (last.straight ? "bg-mint" : "bg-peach") : "bg-white"}`}>
        {view.tell !== null ? (
          <>
            <div role="img" aria-label={`${TEXT.tellFace}: ${FACES[view.tell]}`} data-tell={view.tell} className="shrink-0">
              <Face face={view.tell} seat={(1 - seat) as Seat} className="size-20" />
            </div>
            <p className="text-left text-sm leading-5"><b className="block text-base">อีกคนต้องกดหน้านี้</b>ทำหน้าให้ดู หรือเล่าให้ฟัง</p>
          </>
        ) : view.now === "rest" && last ? (
          <p><b className="font-display block text-2xl">{result}</b><span className="text-sm">{last.straight ? "ใจตรงกันพอดี" : why(last)}</span></p>
        ) : (
          <p className="font-bold">{view.now === "waiting" ? <><span className="spinner" aria-hidden /> สะพานต้องต่อด้วยกันสองคน</> : "เตรียมตัว…"}</p>
        )}
      </div>

      <p role="status" className={`min-h-5 text-sm leading-5 ${view.late ? "font-bold" : ""}`}>{status}</p>

      <div role="group" aria-label={TEXT.faces} className="grid grid-cols-3 gap-2">
        {view.buttons.map((face) => (
          <button key={face} type="button" data-face={face} aria-label={FACES[face]} aria-disabled={!ready} aria-pressed={view.mine === face} onClick={() => press(face)}
            className={`flex h-17 touch-manipulation items-center justify-center rounded-2xl border-2 border-ink ${view.mine === face ? "bg-butter ring-4 ring-butter-deep" : "bg-lilac"} ${ready || view.mine === face ? "shadow-[2px_3px_0_var(--ink)]" : "opacity-45"}`}>
            <Face face={face} seat={seat} className="size-15" />
          </button>
        ))}
      </div>
    </section>
  );
}
