"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { BOWLS, BREATH, PICKS, slips, startBlow, stopBlow, tendBlow, themeFor, whiskedFor, whiskStart, type KitchenState, type Seat } from "@/lib/kitchen";
import { kitchenCake, kitchenPieces, placed } from "@/lib/kitchenCake";
import { composeStory, shareOrDownload } from "@/lib/media";
import type { CakeSceneHandle } from "../cake/CakeScene";
import SceneLoading from "../three/SceneLoading";
import Watermark from "../Watermark";
import HoldPad from "./HoldPad";
import SlipNote from "./SlipNote";
import { WhiskNote } from "./Whisk";

const CakeScene = dynamic(() => import("../cake/CakeScene"), { ssr: false, loading: () => <SceneLoading label="กำลังต่อเค้กสองครึ่ง…" /> });
const UNLIT = new Set<string>();

interface Props {
  room: string;
  state: KitchenState;
  seat: Seat;
  now: () => number;
  open: boolean;
  /** the candles are out */
  done: boolean;
  /** what this player wrote: it is on this phone only until the candles are out */
  note: string;
  update: (fn: (s: KitchenState) => KitchenState) => void;
  /** missing when the page is only reopened to read the notes again */
  onAgain?: () => void;
}

/** The two halves become one cake, both blow, and the notes open. The scene stays the same so the flames really go out. */
export default function Finale({ room, state, seat, now, open, done, note, update, onAgain }: Props) {
  const { game, picks, whisk, deco } = state;
  const { all, bowls, doc } = useMemo(() => {
    const s = { ...state, game, picks, whisk, deco }, all = slips(room, s);
    const bowls = Array.from({ length: BOWLS }, (_, b) => whiskedFor(room, s, b)), pieces = kitchenPieces(all);
    return { all, bowls, doc: { ...kitchenCake(all, bowls), toppers: [...placed(pieces, deco[0].spots, 0), ...placed(pieces, deco[1].spots, 1)] } };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only these parts of the state are used
  }, [room, game, picks, whisk, deco]);
  const scene = useRef<CakeSceneHandle | null>(null);
  const [saving, setSaving] = useState(false);
  const wind = useRef(0);

  const save = async () => {
    setSaving(true);
    try {
      const picture = await scene.current?.snapshot();
      if (picture) await shareOrDownload(await composeStory(picture, doc.background, "เค้กของเราสองคน"), "our-kitchen-cake.png");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="sticker relative h-[42dvh] min-h-64 shrink-0 overflow-hidden bg-peach">
        <CakeScene handle={scene} doc={doc} lit={done ? UNLIT : null} blow={wind} autoRotate={done} className="h-full w-full" />
        <Watermark />
      </div>
      {!done ? <Blow state={state} seat={seat} now={now} open={open} wind={wind} theme={themeFor(room, game)} update={update} /> : (
        <>
          <Letters theirs={state.notes[1 - seat]} mine={note} />
          <section className="sticker space-y-3 bg-white p-4 text-center">
            <Score all={all} bowls={bowls} />
            <div className={onAgain ? "grid grid-cols-2 gap-2" : ""}>
              <button className="btn btn-ghost w-full px-2" disabled={saving} aria-busy={saving} onClick={save}>{saving ? "กำลังเก็บ…" : "เก็บรูปเค้ก"}</button>
              {onAgain && <button className="btn btn-primary px-2" disabled={state.notes[1 - seat] === null} onClick={onAgain}>ทำอีกก้อน</button>}
            </div>
          </section>
        </>
      )}
    </>
  );
}

function Blow({ state, seat, now, open, wind, theme, update }: Pick<Props, "state" | "seat" | "now" | "open" | "update"> & { wind: React.RefObject<number>; theme: string }) {
  const mine = state.blow[seat], theirs = state.blow[1 - seat];
  const start = whiskStart(mine, theirs);
  const holding = useRef(false);
  const [part, setPart] = useState(0);
  const [letGo] = useState(() => (who: Seat) => {
    if (!holding.current) return;
    holding.current = false;
    update((s) => stopBlow(s, who));
  });
  const press = () => {
    if (!open || holding.current) return;
    holding.current = true;
    const at = now();
    update((s) => startBlow(s, seat, at));
  };
  useEffect(() => {
    const drop = () => letGo(seat);
    const hidden = () => { if (document.hidden) drop(); };
    const timer = setInterval(() => {
      const at = now(), done = start === null ? 0 : Math.min(1, Math.max(0, (at - start) / BREATH));
      setPart(done);
      // one breath bends the flames, two of them nearly put them out
      wind.current = start !== null ? 0.6 + done * 0.35 : mine.down || theirs.down ? 0.35 : 0;
      update((s) => tendBlow(s, seat, holding.current, at));
    }, 60);
    window.addEventListener("blur", drop);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearInterval(timer);
      window.removeEventListener("blur", drop);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [seat, now, start, mine.down, theirs.down, wind, update, letGo]);

  return (
    <section aria-label="เป่าเทียน" className="sticker bg-white p-4 text-center">
      <h1 className="font-display text-2xl font-bold">“{theme}” ของเราสองคน</h1>
      <p className="mt-1 text-sm text-ink-soft">อธิษฐานในใจ นับหนึ่งถึงสาม แล้วกดค้างเพื่อเป่าเทียนพร้อมกัน</p>
      <div aria-hidden className="mx-auto mt-3 h-3 w-full max-w-64 overflow-hidden rounded-full border-2 border-ink bg-white"><div className="h-full bg-sky" style={{ width: `${part * 100}%` }} /></div>
      <p role="status" className="mt-1 min-h-7 font-bold">
        {!open ? "รออีกคนกลับมาก่อนนะ" : start !== null ? "เป่าค้างไว้…" : mine.down ? "ลมคนเดียวไม่พอ รออีกคนเป่า…" : theirs.down ? "อีกคนกำลังเป่า ช่วยเร็ว" : ""}
      </p>
      <HoldPad held={!!mine.down} open={open} idle="กดค้างเพื่อเป่า" busy="ฟู่ววว…" onPress={press} onRelease={() => letGo(seat)} />
    </section>
  );
}

export function Letters({ theirs, mine, title = "อีกคนเขียนถึงคุณว่า" }: { theirs: string | null; mine: string; title?: string }) {
  return (
    <section aria-label="ข้อความลับ" className="sticker pop-in space-y-3 bg-pink p-4">
      <h2 className="font-display text-center text-2xl font-bold">{title}</h2>
      <div role="status" className="rounded-2xl border-2 border-ink bg-white p-4">
        {theirs === null ? <p className="text-center"><span className="spinner" aria-hidden /> กำลังเปิดข้อความ…</p>
          : theirs ? <p className="font-display text-lg leading-8 whitespace-pre-wrap">{theirs}</p>
          : <p className="text-center">ไม่มีข้อความมาถึงเครื่องนี้ ลองถามดูสิว่าอยากบอกอะไร</p>}
      </div>
      {mine && <details><summary className="text-sm font-bold">ดูที่คุณเขียนไว้</summary><p className="text-sm whitespace-pre-wrap">{mine}</p></details>}
    </section>
  );
}

function Score({ all, bowls }: { all: ReturnType<typeof slips>; bowls: ReturnType<typeof whiskedFor>[] }) {
  const right = all.filter((s) => s.right).length, wrong = all.filter((s) => !s.right), creamy = bowls.filter((w) => w.good).length;
  return (
    <>
      <h2 className="font-display text-xl font-bold">{!wrong.length && creamy === BOWLS ? "เค้กตรงสูตรทุกอย่าง" : right >= PICKS ? "เค้กของเราสองคน" : "เค้กสูตรใหม่ของโลก"}</h2>
      <p>หยิบถูก <b>{right}</b> จาก {all.length} ขวด<br />ตีครีมเข้ากัน <b>{creamy}</b> จาก {BOWLS} ชาม</p>
      <details className="text-left">
        <summary className="font-bold">ดูครีมทั้ง {BOWLS} ชาม</summary>
        <div className="space-y-2">{bowls.map((w, b) => <WhiskNote key={b} result={w} b={b} />)}</div>
      </details>
      {wrong.length > 0 && (
        <details className="text-left">
          <summary className="font-bold">ดูขวดที่หยิบผิด ({wrong.length})</summary>
          <ul className="space-y-2">{wrong.map((s, i) => <li key={i}><p className="mb-1 text-sm font-bold">{s.part}</p><SlipNote slip={s} /></li>)}</ul>
        </details>
      )}
    </>
  );
}
