"use client";
import { useRouter } from "next/navigation";
import { confirmAction } from "@/components/ConfirmModal";
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import Link from "@/components/FeedbackLink";
import {
  bowlOf, canPick, jarName, mergeKitchen, newKitchen, normalizeKitchen, NOTE_MAX, PARTS, pickJar, roundOf, setReady, slipFor, slips, SOLO, trayFor,
  type KitchenState, type Round, type Seat, type Slip,
} from "@/lib/kitchen";
import { enterKitchen, readBriefed, readLetters, saveBriefed, saveKitchen, saveLetter, type Note } from "@/lib/kitchenStore";
import { useLiveRoom } from "@/lib/liveRoom";
import { useServerClock } from "@/lib/useServerClock";
import Decorate from "./Decorate";
import Finale, { Letters } from "./Finale";
import JarPicture from "./JarPicture";
import SlipNote from "./SlipNote";
import Whisk from "./Whisk";

export default function Room({ room }: { room: string }) {
  const [saved] = useState(() => enterKitchen(room));
  const { me } = saved;
  const [state, setState] = useState<KitchenState>(saved.state);
  const [note, setNote] = useState<Note | null>(saved.note);
  const text = note?.game === state.game ? note.text : "";
  const onState = useCallback((raw: unknown) => {
    const theirs = normalizeKitchen(raw);
    if (theirs) setState((mine) => mergeKitchen(mine, theirs));
  }, []);
  // The note stays here until the candles are out, and then goes only to the person it was written to.
  const pack = useCallback((seat: Seat, partner: string | null) => {
    const own = roundOf(state) !== 7 || partner === null ? null : note?.game === state.game && note.to === partner ? note.text : "";
    return { ...state, notes: seat === 0 ? [own, null] : [null, own] };
  }, [state, note]);
  const live = useLiveRoom({ topic: `kitchen:${room}`, me, pack, onState });
  const lastSeat = live.seat ?? saved.seat;
  useEffect(() => saveKitchen(room, { host: me.host, seat: lastSeat, state, note }), [room, me.host, lastSeat, state, note]);
  const theirs = lastSeat === null || roundOf(state) !== 7 ? null : state.notes[1 - lastSeat];
  useEffect(() => { if (theirs !== null) saveLetter(room, { game: state.game, theirs, mine: text }); }, [room, state.game, theirs, text]);

  const clock = useServerClock();

  const { seat } = live;
  const round = roundOf(state);
  /** each player taps through the rules of a round on their own */
  const [seen, setSeen] = useState(() => readBriefed(room));
  const chapter = `${state.game}:${round}`;

  // a finished game can be read again on the phone that played it, even with nobody else there
  if (seat === null && round === 7 && saved.seat !== null) {
    return <Frame><Finale room={room} state={state} seat={saved.seat} now={clock.now} open={false} done note={text} update={setState} /></Frame>;
  }
  if (seat === null) {
    return (
      <Frame>
        <div role="status" className="sticker bg-white p-6 text-center">
          {live.full ? (
            <><h1 className="font-display text-2xl font-bold">ครัวนี้เต็มแล้ว</h1><p className="mt-2 text-ink-soft">มีคนเล่นอยู่สองคนแล้ว เปิดครัวของตัวเองได้เลย</p></>
          ) : live.entered && !live.ownerHere ? (
            <><h1 className="font-display text-2xl font-bold">เจ้าของครัวยังไม่อยู่</h1><p className="mt-2 text-ink-soft">บอกให้เปิดหน้าเกมค้างไว้ แล้วคุณจะเข้าครัวได้เอง</p></>
          ) : (
            <p><span className="spinner" aria-hidden /> กำลังเข้าครัว…</p>
          )}
        </div>
        {live.entered && <Link href="/kitchen" className="btn btn-ghost w-full">เปิดครัวของตัวเอง</Link>}
      </Frame>
    );
  }

  const away = !live.connected ? "เน็ตหลุด กำลังต่อให้ใหม่…" : !live.partner && round > 0 && round < 7 ? "อีกคนออกไปแป๊บหนึ่ง รอสักครู่นะ" : "";
  return (
    <Frame round={round} bowl={bowlOf(state)} away={away}>
      {round === 0 ? (
        <Lobby room={room} host={seat === 0} partner={!!live.partner} game={state.game} mine={state.ready[seat]} theirs={state.ready[1 - seat]}
          note={text} onNote={(value) => setNote({ game: state.game, text: value, to: live.partner })}
          onReady={() => { setNote({ game: state.game, text, to: live.partner }); setState((s) => setReady(s, seat)); }} />
      ) : round >= 6 ? (
        <Finale key={state.game} room={room} state={state} seat={seat} now={clock.now} open={clock.ready && live.connected && !!live.partner} done={round === 7} note={text} update={setState} onAgain={() => setState((s) => (s.game === state.game ? newKitchen(s.game + 1) : s))} />
      ) : seen !== chapter ? (
        <Briefing key={chapter} round={round} seat={seat} last={slips(room, state).at(-1)} onGo={() => { saveBriefed(room, chapter); setSeen(chapter); }} />
      ) : round === 4 ? (
        <Whisk key={`${state.game}:${bowlOf(state)}`} room={room} state={state} seat={seat} now={clock.now} open={clock.ready && live.connected && !!live.partner} update={setState} />
      ) : round === 5 ? (
        <Decorate room={room} state={state} seat={seat} update={setState} />
      ) : (
        <Play room={room} state={state} seat={seat} round={round} onPick={(k, jar) => setState((s) => pickJar(s, seat, k, jar))} />
      )}
    </Frame>
  );
}

function Frame({ children, round = 0, bowl = 0, away }: { children: React.ReactNode; round?: Round; bowl?: number; away?: string }) {
  const at = round === 4 ? bowl + 1 : round;
  const router = useRouter();
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-3 px-4 pt-[max(.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      {/* one row even on a 320px phone, like the other two-person room */}
      <div className="flex min-h-11 items-center justify-between gap-2 whitespace-nowrap">
        <p className="font-display text-lg font-bold max-[359px]:text-base">ครัวสองเรา</p>
        {(round === 5 || round === 6) && <p className="text-sm font-bold">ด่าน 3 · {round === 5 ? "แต่งเค้ก" : "เป่าเทียน"}</p>}
        {round > 0 && round < 5 && (
          <p className="flex items-center gap-1.5 text-sm font-bold">
            <span>{round === 4 ? `ด่าน 2 · ชาม ${at}` : `ด่าน 1 · รอบ ${at}`} จาก 3</span>
            {[1, 2, 3].map((n) => <span key={n} aria-hidden className={`size-3 rounded-full border-2 border-ink max-[359px]:hidden ${n <= at ? "bg-pink-deep" : "bg-white"}`} />)}
          </p>
        )}
        <button type="button" aria-label="ออกจากห้อง" className="min-h-11 min-w-11 text-right text-sm underline" onClick={async () => {
          if (await confirmAction("ออกจากห้องนี้และกลับไปหน้าเริ่มเกมไหม?")) router.push("/kitchen");
        }}>{round > 0 ? "ออก" : "ออกจากห้อง"}</button>
      </div>
      <p role="status" className={away ? "sticker-sm bg-butter px-3 py-2 text-sm font-bold" : "sr-only"}>{away}</p>
      {children}
    </main>
  );
}

/* ------------------------------------------------------------------ before the game */

function Lobby({ room, host, partner, game, mine, theirs, note, onNote, onReady }: { room: string; host: boolean; partner: boolean; game: number; mine: boolean; theirs: boolean; note: string; onNote: (text: string) => void; onReady: () => void }) {
  // whoever was still reading when the other one started another cake can finish here
  const [last] = useState(() => readLetters(room).at(-1));
  if (!partner) return host ? <Invite room={room} /> : <p role="status" className="sticker bg-white p-6 text-center">อีกคนออกไปแป๊บหนึ่ง รอสักครู่นะ</p>;
  return (
    <>
    <section className="sticker space-y-4 bg-white p-5 text-center">
      <h1 className="font-display text-2xl font-bold">{game > 1 ? "ทำอีกก้อนกัน" : "อยู่ในครัวครบสองคนแล้ว"}</h1>
      <p className="text-ink-soft">โทรหากันไว้ก่อนนะ เกมนี้ใช้เสียงล้วน ๆ<br />ถ้านั่งข้างกัน ห้ามแอบดูจอ</p>
      <label className="block text-left font-bold">เขียนถึงอีกคน
        <textarea className="field mt-1 font-normal" rows={3} maxLength={NOTE_MAX} readOnly={mine} value={note} placeholder="อยากบอกอะไรเขา" onChange={(e) => onNote(e.target.value)} />
        <span className="text-sm font-normal text-ink-soft">จะเปิดอ่านพร้อมกันตอนเป่าเทียน ก่อนหน้านั้นข้อความอยู่แค่ในเครื่องคุณ</span>
      </label>
      <button className="btn btn-primary w-full py-3 text-lg" disabled={mine} aria-busy={mine} onClick={onReady}>{mine ? "รออีกคนกดพร้อม…" : "พร้อมแล้ว"}</button>
      <p role="status" className="min-h-6 text-sm font-bold">{theirs && !mine ? "อีกคนพร้อมแล้ว รอคุณอยู่" : ""}</p>
    </section>
    {last && <Letters theirs={last.theirs} mine={last.mine} title="อีกคนเขียนไว้ในก้อนที่แล้ว" />}
    </>
  );
}

function Invite({ room }: { room: string }) {
  const link = `${window.location.origin}/kitchen/${room}`;
  const [qr, setQr] = useState<string | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(link, { margin: 1, width: 320, color: { dark: "#3B2F4A", light: "#FFFFFF" } }).then((url) => { if (alive) setQr(url); }).catch(() => {});
    return () => { alive = false; };
  }, [link]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setNote("คัดลอกลิงก์แล้ว");
    } catch {
      setNote("กดค้างที่ลิงก์เพื่อคัดลอก");
    }
  };
  const share = async () => {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ url: link, text: "มาทำเค้กด้วยกันหน่อย" });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) await copy();
    }
  };
  return (
    <section className="sticker space-y-4 bg-white p-5 text-center">
      <h1 className="font-display text-2xl font-bold">ชวนอีกคนเข้าครัว</h1>
      <p className="text-ink-soft">ส่งลิงก์นี้ให้คนที่จะเล่นด้วย แล้วเปิดหน้านี้ค้างไว้</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {qr && <img src={qr} alt="QR เข้าครัว" className="mx-auto w-40 rounded-xl border-2 border-ink" />}
      <button type="button" className="block min-h-11 w-full select-text break-all text-sm underline" aria-label={`คัดลอกลิงก์ ${link}`} onClick={copy}>{link}</button>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-primary" onClick={share}>ส่งลิงก์</button>
        <button className="btn btn-ghost" onClick={copy}>คัดลอก</button>
      </div>
      <p role="status" className="min-h-6 text-sm">{note || "กำลังรออีกคน…"}</p>
    </section>
  );
}

/* ------------------------------------------------------------------ the rounds */

function Briefing({ round, seat, last, onGo }: { round: Round; seat: Seat; last?: Slip; onGo: () => void }) {
  const picking = round === 1 ? seat === 1 : seat === 0;
  const [title, body] = round === 5
    ? ["แต่งเค้กคนละครึ่ง", "ได้โจทย์เดียวกันและของแต่งชุดเดียวกัน แต่งแค่ครึ่งของตัวเอง ตกลงกันให้ดีว่าอะไรอยู่ตรงไหน แล้วค่อยดูตอนต่อเข้าด้วยกัน"]
    : round === 4
    ? ["ตีครีมด้วยกัน", "กดปุ่มค้างพร้อมกัน ครีมจะค่อย ๆ ขึ้น พอถึงเครื่องหมายให้นับแล้วปล่อยพร้อมกัน ตั้งแต่ชามที่สอง คุณสองคนจะเห็นไม่เหมือนกัน"]
    : round === 3
    ? ["รอบสุดท้าย ทำพร้อมกัน", "คุณเห็นขวดของอีกคน อีกคนเห็นขวดของคุณ ต้องพูดไปด้วย หยิบไปด้วย"]
    : picking
      ? ["คุณเป็นคนหยิบ", "ฟังอีกคนบอก แล้วหาขวดนั้นบนชั้น ไม่แน่ใจให้ถามกลับ"]
      : ["คุณเป็นคนบอก", "คุณเห็นขวดที่ต้องใช้คนเดียว บอกให้ครบทั้งทรง สี หน้า และของบนฝา"];
  return (
    <section className="pop-in space-y-4">
      {round > 1 && round < 5 && last && <SlipNote slip={last} />}
      <div className="sticker bg-white p-6 text-center">
        <p className="text-sm font-bold text-ink-soft">{round === 5 ? "ด่าน 3" : round === 4 ? "ด่าน 2" : round === 2 ? "สลับหน้าที่" : `รอบ ${round}`}</p>
        <h1 className="font-display mt-1 text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-ink-soft">{body}</p>
        <button className="btn btn-primary mt-5 w-full py-3 text-lg" onClick={onGo}>{round >= 4 ? "เริ่มด่านนี้" : "เริ่มรอบนี้"}</button>
      </div>
    </section>
  );
}

function Play({ room, state, seat, round, onPick }: { room: string; state: KitchenState; seat: Seat; round: Round; onPick: (k: number, jar: number) => void }) {
  const other = (1 - seat) as Seat;
  const picking = canPick(state, seat), reading = canPick(state, other);
  const both = round === 3;
  // the last jar that went in, on whichever side is still going
  const last = (who: Seat) => { const n = state.picks[who].length; return n > (both ? SOLO : 0) ? slipFor(room, state, who, n - 1) : null; };
  const mineLast = last(seat), theirLast = last(other);
  return (
    <>
      {reading ? (
        <Order key={`o${state.picks[other].length}`} room={room} state={state} seat={other} small={both} last={theirLast} />
      ) : both && <p role="status" className="sticker-sm bg-mint p-3 text-center font-bold">อีกคนหยิบครบแล้ว เหลือของคุณ</p>}
      {picking ? (
        <Tray key={`t${state.picks[seat].length}`} room={room} state={state} seat={seat} small={both} last={mineLast} onPick={onPick} />
      ) : both && <p role="status" className="sticker-sm bg-mint p-3 text-center font-bold">คุณหยิบครบแล้ว ช่วยบอกอีกคนต่อ</p>}
    </>
  );
}

const step = (k: number) => `${(k % SOLO) + 1} จาก ${SOLO}`;

/** What the other player has to find. Only this phone shows it. */
function Order({ room, state, seat, small, last }: { room: string; state: KitchenState; seat: Seat; small: boolean; last: Slip | null }) {
  const k = state.picks[seat].length;
  const { jars, answer } = trayFor(room, state.game, seat, k);
  if (small) {
    return (
      <section aria-label="ขวดที่ต้องบอก" className="sticker flex items-center gap-4 bg-pink p-3">
        <div className="shrink-0 rounded-2xl border-2 border-ink bg-white p-1.5"><JarPicture jar={jars[answer]} className="pop-in w-[4.5rem]" /></div>
        <div className="min-w-0">
          <h2 className="font-bold">บอกอีกคนให้หยิบขวดนี้</h2>
          <p className="text-sm">ขวดที่ {step(k)}</p>
          {last && <p role="status" className="mt-1 text-sm font-bold">{last.right ? "เมื่อกี้หยิบถูก" : "เมื่อกี้หยิบผิดขวด"}</p>}
        </div>
      </section>
    );
  }
  return (
    <>
      <section aria-label="ขวดที่ต้องบอก" className="sticker bg-pink p-5 text-center">
        <p className="text-sm font-bold">{PARTS[seat][k]} · ขวดที่ {step(k)}</p>
        <h1 className="font-display text-2xl font-bold">บอกอีกคนให้หยิบขวดนี้</h1>
        <div className="mx-auto my-3 w-fit rounded-3xl border-2 border-ink bg-white px-6 py-3"><JarPicture jar={jars[answer]} className="pop-in w-40" /></div>
        <p className="text-sm">บนชั้นของอีกคนมีขวดคล้ายกันนี้อีกหลายขวด</p>
      </section>
      {last && <SlipNote slip={last} />}
    </>
  );
}

function Tray({ room, state, seat, small, last, onPick }: { room: string; state: KitchenState; seat: Seat; small: boolean; last: Slip | null; onPick: (k: number, jar: number) => void }) {
  const k = state.picks[seat].length;
  const { jars } = trayFor(room, state.game, seat, k);
  const [chosen, setChosen] = useState<number | null>(null);
  const Title = small ? "h2" : "h1";
  return (
    <>
      <section aria-label="ชั้นวางของคุณ" className="sticker bg-white p-3">
        <p className="text-center text-sm font-bold text-ink-soft">{PARTS[seat][k]} · ขวดที่ {step(k)}</p>
        <Title className={`font-display text-center font-bold ${small ? "text-lg" : "text-2xl"}`}>อีกคนบอกให้หยิบขวดไหน</Title>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {jars.map((jar, i) => (
            <button key={i} aria-label={`ขวดที่ ${i + 1} · ${jarName(jar)}`} aria-pressed={chosen === i} onClick={() => setChosen(i)}
              className={`grid place-items-center rounded-2xl border-2 p-1.5 transition ${chosen === i ? "border-ink bg-butter" : "border-ink/20 bg-paper"}`}>
              <JarPicture jar={jar} className={`w-full ${small ? "max-w-[4.2rem]" : "max-w-20"}`} />
            </button>
          ))}
        </div>
        <button className="btn btn-primary mt-3 w-full py-3" disabled={chosen === null} onClick={() => chosen !== null && onPick(k, chosen)}>{chosen === null ? "แตะเลือกขวดก่อน" : "ใส่ขวดนี้"}</button>
      </section>
      {last && (small ? <p role="status" className="text-center text-sm font-bold">{last.right ? "ขวดก่อนหน้าของคุณถูกต้อง" : "ขวดก่อนหน้าของคุณผิด แต่ใส่ไปแล้ว"}</p> : <SlipNote slip={last} />)}
    </>
  );
}
