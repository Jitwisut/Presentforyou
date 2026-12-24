"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { hugLevel, letGo, planksOf, resultFor, startHug, tendHug, TEXT, totals, type MeetProps, type Seat, type Star, type WindowsState } from "@/lib/windows";
import { shareOrDownload } from "@/lib/media";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { bridgePicture } from "@/lib/windowsPicture";
import HoldPad from "../kitchen/HoldPad";
import BridgeScene from "./BridgeScene";
import { useHold } from "./Walk";

/** ms after the hug: the glass flies, the bears come together, then the numbers */
const BREAK = 900, HUGGED = 1700, SETTLED = 2200;
const part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));

export default function Meet({ room, state, seat, now, open, update, done, onAgain }: MeetProps) {
  const reduced = useReducedMotion();
  const scene = useRef<SVGSVGElement>(null);
  const latest = useRef<WindowsState>(state);
  useEffect(() => { latest.current = state; });
  const change = (fn: (s: WindowsState) => WindowsState) => { if (fn(latest.current) !== latest.current) update(fn); };
  const hold = useHold({
    open: open && !done, now,
    frame: (holding) => {
      const at = now();
      if (holding) change((s) => startHug(s, seat, at));
      change((s) => tendHug(s, seat, holding, at));
    },
    release: () => { const at = now(); update((s) => tendHug(s, seat, false, at)); },
  });
  // a hold left over from a page that was closed
  useEffect(() => { update((s) => letGo(s, seat)); }, [seat, update]);

  // whoever opens a finished game goes straight to its end; whoever was there sees the glass go
  const [wasDone] = useState(done);
  const [brokeAt, setBrokeAt] = useState<number | null>(null);
  const [time, setTime] = useState(now);
  // the hold's clock ran up to the hug; from there on this one does
  if (done && !wasDone && brokeAt === null) {
    setBrokeAt(hold.time);
    setTime(hold.time);
  }
  const since = !done ? 0 : wasDone || reduced ? SETTLED : brokeAt === null ? 0 : time - brokeAt;
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      setTime(now());
      frame = requestAnimationFrame(tick);
    };
    if (done && !wasDone && !reduced && since < SETTLED) frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [done, wasDone, reduced, now, since]);
  const settled = done && since >= SETTLED;

  const level = done ? 1 : hugLevel(state, hold.time);
  const meet = done ? part(since, BREAK / 2, HUGGED) : 0;
  const stars = useMemo(() => (done && state.from === 1 ? ([3, 1, 2] as const).map((round) => {
    const { puzzle, put } = resultFor(room, state, round);
    return { lines: puzzle.lines, stars: put.map((at, i): Star | null => (at ? { kind: puzzle.stars[i].kind, at } : null)) };
  }) : undefined), [done, room, state]);
  const planks = planksOf(room, state);
  const other = state.bridge[1 - seat as Seat];
  const waiting = !done && !hold.held && other.hold > 0 && hold.time - other.beat < 4000;
  const shake = !done && !reduced && level > 0.35 ? Math.sin(hold.time / 22) * level * 3 : 0;

  return (
    <section className="flex flex-col gap-2 text-center">
      <header>
        <h1 className="font-display text-2xl font-bold leading-8">{settled ? TEXT.met : TEXT.hug}</h1>
        <p className="text-[13px] leading-5 text-ink-soft">{done ? "สองเมืองต่อถึงกันแล้ว" : "เหลือแค่กระจกบานเดียว กดค้างไว้พร้อมกันนะ"}</p>
      </header>
      <div className={`mx-auto w-full overflow-hidden rounded-2xl border-2 border-ink ${settled ? "max-w-[max(17rem,calc((100dvh-24rem)*1.5))]" : ""}`} style={{ transform: shake ? `translateX(${shake}px)` : undefined }}>
        <BridgeScene ref={scene} planks={planks} walkers={[{ at: 1, me: seat === 0 }, { at: 1, me: seat === 1 }]} glass={level} meet={meet} shatter={done ? part(since, 0, BREAK) : 0} stars={meet >= 1 ? stars : undefined} hooks
          label={done ? "หมีสองตัวกอดกันกลางสะพานระหว่างสองเมือง" : "หมีสองตัวยืนกลางสะพาน มีกระจกกั้น"} />
      </div>
      {!done && <div aria-hidden className="h-3 overflow-hidden rounded-full border-2 border-ink bg-white"><div className="h-full bg-pink-deep" style={{ width: `${level * 100}%` }} /></div>}
      {/* one live region from the waiting to the meeting */}
      <p role="status" className={done ? "sr-only" : "min-h-6 font-bold"}>{done ? TEXT.met : !open ? TEXT.waitingOther : waiting ? "อีกคนกดรออยู่แล้ว กดเลย!" : ""}</p>
      {!done && <HoldPad held={hold.held} open={open} idle={TEXT.hugHold} busy={TEXT.hugging} onPress={hold.down} onRelease={hold.up} />}
      {settled && <Summary room={room} state={state} scene={scene} onAgain={onAgain} />}
    </section>
  );
}

function Summary({ room, state, scene, onAgain }: { room: string; state: WindowsState; scene: React.RefObject<SVGSVGElement | null>; onAgain?: () => void }) {
  const [saving, setSaving] = useState<"busy" | "failed" | null>(null);
  const { stars, words, planks, hits } = totals(room, state);
  // a stage that was skipped is left out
  const lines = [
    stars && `แขวนดาวตรง ${stars.score} จาก ${stars.of} ดวง`,
    words && `เติมจดหมายตรง ${words.score} จาก ${words.of} คำ`,
    `ต่อสะพานตรง ${planks.score} จาก ${planks.of} แผ่น`,
    hits ? `ฝ่าคลื่นมาด้วยกัน โดนซัด ${hits} ครั้ง` : "เตือนกันดีมาก ไม่โดนคลื่นเลย",
  ].filter((x): x is string => !!x);
  const save = async () => {
    if (!scene.current) return;
    setSaving("busy");
    try {
      await shareOrDownload(await bridgePicture(scene.current, { cities: state.cities, lines }), "our-bridge.png");
      setSaving(null);
    } catch {
      setSaving("failed");
    }
  };
  return (
    <div className="pop-in flex flex-col gap-2">
      <div className="grid grid-cols-2 divide-x-2 divide-ink rounded-md border-2 border-ink bg-butter text-xs font-bold leading-5">
        {state.cities.map((city, i) => <p key={i} className="truncate px-2">{city || <span aria-hidden>✦</span>}</p>)}
      </div>
      <ul className="sticker-sm bg-white px-3 py-2 text-[15px] font-bold leading-6">{lines.map((line) => <li key={line}>{line}</li>)}</ul>
      {saving === "failed" && <p role="alert" className="alert-error text-sm">เก็บรูปไม่สำเร็จ ลองอีกครั้งนะ</p>}
      <div className={onAgain ? "grid grid-cols-2 gap-2" : "grid"}>
        <button type="button" className="btn btn-ghost px-2" disabled={saving === "busy"} aria-busy={saving === "busy"} onClick={save}>{saving === "busy" ? "กำลังเก็บ…" : TEXT.save}</button>
        {onAgain && <button type="button" className="btn btn-primary px-2" onClick={onAgain}>{TEXT.again}</button>}
      </div>
    </div>
  );
}
