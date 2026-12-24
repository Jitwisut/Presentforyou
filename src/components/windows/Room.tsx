"use client";
import { useRouter } from "next/navigation";
import { confirmAction } from "@/components/ConfirmModal";
import { useCallback, useEffect, useState } from "react";
import Link from "@/components/FeedbackLink";
import { useLiveRoom } from "@/lib/liveRoom";
import { useServerClock } from "@/lib/useServerClock";
import { mergeWindows, newWindows, normalizeWindows, OVER, roundOf, ROUNDS, screenFor, setReady, TEXT, type AnyRound, type PostRound, type SkyRound, type WindowsState } from "@/lib/windows";
import { enterWindows, readPassed, savePassed, saveWindows } from "@/lib/windowsStore";
import BridgePlay from "./BridgePlay";
import BridgeReveal from "./BridgeReveal";
import Briefing from "./Briefing";
import Ending from "./Ending";
import Lobby from "./Lobby";
import Meet from "./Meet";
import Play from "./Play";
import PostEnding from "./PostEnding";
import PostPlay from "./PostPlay";
import PostReveal from "./PostReveal";
import Reveal from "./Reveal";
import Walk from "./Walk";

const isSky = (round: AnyRound): round is SkyRound => round <= ROUNDS;
const isPost = (round: AnyRound): round is PostRound => round > ROUNDS && round <= ROUNDS * 2;

export default function Room({ room }: { room: string }) {
  const [saved] = useState(() => enterWindows(room));
  const { me } = saved;
  const [state, setState] = useState<WindowsState>(saved.state);
  const onState = useCallback((raw: unknown) => {
    const theirs = normalizeWindows(raw);
    if (theirs) setState((mine) => mergeWindows(mine, theirs));
  }, []);
  const pack = useCallback(() => state, [state]);
  const clock = useServerClock();
  const live = useLiveRoom({ topic: `windows:${room}`, me, pack, onState });
  const lastSeat = live.seat ?? saved.seat;
  useEffect(() => saveWindows(room, { host: me.host, seat: lastSeat, state }), [room, me.host, lastSeat, state]);

  const round = roundOf(state);
  /** each player taps through the briefings and reveals on their own; kept here too in case storage is refused */
  const [tapped, setTapped] = useState<{ game: number; passed: number } | null>(null);
  const passed = tapped?.game === state.game ? tapped.passed : readPassed(room, state.game);
  const { screen, step } = screenFor(round, passed, state.from);
  const pass = () => {
    savePassed(room, state.game, step);
    setTapped({ game: state.game, passed: step });
  };
  const chapter = `${state.game}:${screen.at}:${"round" in screen ? screen.round : 0}`;
  useEffect(() => { window.scrollTo(0, 0); }, [chapter]);

  // a finished game can be read again on the phone that played it, even with nobody else there
  const seat = live.seat ?? (round === OVER ? saved.seat : null);
  if (seat === null) {
    return (
      <Frame away={!live.connected && live.entered ? TEXT.offline : ""}>
        <div role="status" className="sticker bg-white p-6 text-center">
          {live.full ? (
            <><h1 className="font-display text-2xl font-bold">{TEXT.full}</h1><p className="mt-2 text-ink-soft">มีคนเล่นอยู่สองคนแล้ว เปิดห้องของตัวเองได้เลย</p></>
          ) : live.entered && !live.ownerHere ? (
            <><h1 className="font-display text-2xl font-bold">คนเปิดห้องยังไม่อยู่</h1><p className="mt-2 text-ink-soft">บอกให้เปิดหน้าเกมค้างไว้ แล้วคุณจะเข้ามาได้เอง</p></>
          ) : (
            <><span className="spinner" aria-hidden /> <h1 className="inline">กำลังเปิดห้อง…</h1></>
          )}
        </div>
        {live.entered && <Link href="/windows" className="btn btn-ghost w-full">เปิดห้องของตัวเอง</Link>}
      </Frame>
    );
  }

  const away = !live.connected ? TEXT.offline : !live.partner && round > 0 && round < OVER ? TEXT.gone : "";
  const again = live.seat === null ? undefined : () => setState((s) => (s.game === state.game ? newWindows(s.game + 1, s.from) : s));
  const bridge = { room, state, seat, now: clock.now, open: clock.ready && live.connected && !!live.partner, update: setState };
  // the hug and the end are one component: same key, same place in the tree, so the glass is seen to go
  const meet = screen.at === "ending" || (screen.at === "play" && screen.round === 9);

  return (
    <Frame round={"round" in screen ? screen.round : undefined} away={away}>
      {meet ? (
        <Meet key={`meet:${state.game}`} {...bridge} done={round === OVER} onAgain={again} />
      ) : screen.at === "lobby" ? (
        <Lobby key={state.game} room={room} host={seat === 0} partner={!!live.partner} game={state.game} mine={state.ready[seat]} theirs={state.ready[1 - seat]}
          city={state.cities[seat]} onReady={(city) => setState((s) => setReady(s, seat, city))} />
      ) : screen.at === "sky" ? (
        <Ending key={chapter} room={room} state={state} seat={seat} onNext={pass} />
      ) : screen.at === "album" ? (
        <PostEnding key={chapter} room={room} state={state} seat={seat} onNext={pass} />
      ) : !("round" in screen) ? null : screen.at === "briefing" ? (
        <Briefing key={chapter} round={screen.round} seat={seat} onGo={pass} />
      ) : screen.at === "reveal" ? (
        isSky(screen.round) ? <Reveal key={chapter} room={room} state={state} seat={seat} round={screen.round} onNext={pass} />
          : isPost(screen.round) ? <PostReveal key={chapter} room={room} state={state} seat={seat} round={screen.round} onNext={pass} />
            : <BridgeReveal key={chapter} room={room} state={state} seat={seat} onNext={pass} />
      ) : isSky(screen.round) ? (
        <Play key={chapter} room={room} state={state} seat={seat} round={screen.round} update={setState} />
      ) : isPost(screen.round) ? (
        <PostPlay key={chapter} room={room} state={state} seat={seat} round={screen.round} update={setState} />
      ) : screen.round === 7 ? (
        <BridgePlay key={chapter} {...bridge} />
      ) : (
        <Walk key={chapter} {...bridge} />
      )}
    </Frame>
  );
}

function Frame({ children, round, away }: { children: React.ReactNode; round?: AnyRound; away: string }) {
  // each stage counts its own three rounds
  const stage = round ? Math.ceil(round / ROUNDS) : 0, at = round ? round - (stage - 1) * ROUNDS : 0;
  const router = useRouter();
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-3 px-4 pt-[max(.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      {/* one row even on a 320px phone: a second row pushes the round's button off the screen */}
      <div className="flex min-h-11 items-center justify-between gap-2 whitespace-nowrap">
        <p className="font-display text-lg font-bold max-[359px]:text-base">{[TEXT.name, TEXT.stage1, TEXT.stage2, TEXT.stage3][stage]}</p>
        {at > 0 && (
          <p className="flex items-center gap-1.5 text-sm font-bold">
            <span>รอบ {at} จาก {ROUNDS}</span>
            {[1, 2, 3].map((n) => <span key={n} aria-hidden className={`size-3 rounded-full border-2 border-ink max-[359px]:hidden ${n <= at ? "bg-pink-deep" : "bg-white"}`} />)}
          </p>
        )}
        <button type="button" aria-label="ออกจากห้อง" className="min-h-11 min-w-11 text-right text-sm underline" onClick={async () => {
          if (await confirmAction("ออกจากห้องนี้และกลับไปหน้าเริ่มเกมไหม?")) router.push("/windows");
        }}>{at > 0 ? "ออก" : "ออกจากห้อง"}</button>
      </div>
      <p role="status" className={away ? "sticker-sm bg-butter px-3 py-2 text-sm font-bold" : "sr-only"}>{away}</p>
      {children}
    </main>
  );
}
