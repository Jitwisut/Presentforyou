"use client";
import Link from "@/components/FeedbackLink";
import { useCallback, useEffect, useRef, useState } from "react";
import Modal from "../Modal";
import { GiftLinkField } from "../GiftSendControls";
import Falling from "../forever/Falling";
import Show, { type View } from "./Show";
import { colors, normalizeCountdown, normalizeLanterns, thaiTime, wishesOf, type CountdownDoc, type Lantern, type Wish } from "@/lib/countdown";
import { countdownImage, countdownVideo } from "@/lib/countdownMedia";
import { showMark } from "@/lib/watermark";
import { createSound, type FireworkSound } from "@/lib/fireworkSound";
import { shareOrDownload } from "@/lib/media";
import { supabase } from "@/lib/supabase";
import { closeForever, openForever, useForever } from "@/lib/forever";
import { useServerClock } from "@/lib/useServerClock";
import { joinUrl } from "@/lib/gifts";

interface RoomInfo {
  title: string;
  headline: string;
  scene: number;
  host: string | null;
  token: string;
  at: number;
  expiresAt: string;
  lanterns: Lantern[];
}

/** The room everybody waits in, and the show at the end of the countdown. */
export default function Room({ slug }: { slug: string }) {
  const { now, ready } = useServerClock();
  const [room, setRoom] = useState<RoomInfo | null>(null);
  const [state, setState] = useState<"loading" | "open" | "gone" | "failed">("loading");
  const [wishes, setWishes] = useState<Wish[] | null>(null);
  const [late, setLate] = useState(false);
  const [sound, setSound] = useState<FireworkSound | null>(null);
  const [inviting, setInviting] = useState(false);
  const [view, setView] = useState<View["k"] | null>(null);
  /** set when somebody watches the show again: their own private start time */
  const [replay, setReplay] = useState<number | null>(null);
  const [seen, setSeen] = useState(false);
  const { extras } = useForever();
  useEffect(() => closeForever, []);
  const onView = useCallback((k: View["k"]) => {
    setView(k);
    if (k === "headline" || k === "wish") setSeen(true);
  }, []);

  const load = useCallback(async () => {
    const { data, error } = await supabase().rpc("countdown_room", { p_slug: slug });
    if (error) return setState((s) => (s === "open" ? s : "failed"));
    if (!data) return setState("gone");
    openForever("countdown", data.extras);
    const doc = normalizeCountdown(data as Partial<CountdownDoc>);
    setRoom({
      title: doc.title, headline: doc.headline, scene: doc.scene, host: data.host, token: data.token,
      at: Date.parse(data.unlock_at), expiresAt: data.expires_at, lanterns: normalizeLanterns(data.lanterns),
    });
    setState("open");
  }, [slug]);

  const at = room?.at;
  // new lanterns appear while people wait
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden && (!at || now() < at)) void load().catch(() => setState((s) => (s === "open" ? s : "failed")));
    };
    refresh();
    const timer = setInterval(refresh, 20_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [at, load, now]);

  // The wishes leave the server only after the moment itself. The opening fireworks play without them, and the
  // requests spread over three seconds so a full room (or many rooms at New Year) does not arrive all at once.
  const spread = useRef<number | null>(null);
  useEffect(() => {
    if (!ready || !at || wishes) return;
    spread.current ??= Math.random() * 3000;
    let alive = true, busy = false, next = at + 200 + (now() > at + 10_000 ? 0 : spread.current);
    const timer = setInterval(async () => {
      if (busy || now() < next) return;
      busy = true;
      next = now() + 2000;
      try {
        const { data, error } = await supabase().rpc("open_gift", { p_slug: slug });
        if (!alive) return;
        if (error) return setLate(true);
        if (data?.locked) return;
        if (!data || data.expired) return setState("gone");
        showMark(!data.paid && !data.extras);
        setWishes(wishesOf(normalizeCountdown(data.payload), data.contributions));
      } catch {
        if (alive) setLate(true);
      } finally {
        busy = false;
      }
    }, 100);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [ready, at, wishes, now, slug]);

  useEffect(() => () => sound?.close(), [sound]);
  // keep the screen on while waiting with the sound on (the phone would sleep before midnight)
  useEffect(() => {
    if (!sound || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null, alive = true;
    const hold = async () => {
      if (document.hidden) return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (!alive) await lock.release();
      } catch { /* battery saver: the room works without it */ }
    };
    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release().catch(() => {});
    };
  }, [sound]);

  if (state === "gone") return (
    <Center>
      <h1 className="font-display text-2xl font-bold">ห้องนี้ปิดแล้ว</h1>
      <p>ลิงก์หมดอายุหรือเจ้าของห้องลบไปแล้ว</p>
      <Link href="/countdown?from=gift" className="btn btn-primary">สร้างห้องของตัวเอง</Link>
    </Center>
  );
  if (state === "failed") return (
    <Center>
      <p role="alert" className="alert-error">เปิดห้องไม่สำเร็จ ตรวจการเชื่อมต่อแล้วลองอีกครั้ง</p>
      <button className="btn btn-primary" onClick={() => location.reload()}>ลองอีกครั้ง</button>
    </Center>
  );
  if (!room || !ready) return <Center><p role="status" className="flex items-center gap-2"><span className="spinner" aria-hidden /> กำลังเปิดห้อง…</p></Center>;

  const waiting = view === "wait" || view === "ten";
  const ended = view === "end";
  const toggleSound = () => {
    // iPhones mute synthesized sound with the ring switch unless a real audio element has played in the tap
    if (!sound) void new Audio("/music/silence.mp3").play().catch(() => {});
    setSound(sound ? null : createSound());
  };
  return (
    <main id="main-content" tabIndex={-1} className={ended ? "min-h-dvh bg-paper" : "h-dvh"}>
      <div className={ended ? "h-[52dvh] min-h-80" : "h-full"}>
        <Show title={room.title} headline={room.headline} scene={room.scene} lanterns={replay ? [] : room.lanterns} wishes={wishes}
          t0={replay ?? room.at} now={now} sound={sound} onView={onView}>
          {!ended && (
            <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-lg flex-col items-center gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center">
              {waiting && !replay && <p className="text-xs font-semibold sm:text-sm">{thaiTime(room.at)} · มาแล้ว {room.lanterns.length} คน</p>}
              {view === "gap" && !wishes && <p role="status" className="text-sm font-semibold">{late ? "เน็ตช้า กำลังลองรับคำอวยพรอีกครั้ง…" : "กำลังรับคำอวยพร…"}</p>}
              <div className="flex w-full flex-wrap justify-center gap-2">
                <button className={`btn min-w-0 flex-1 text-ink ${sound ? "btn-ghost" : "btn-primary"}`} aria-pressed={!!sound} onClick={toggleSound}>{sound ? "ปิดเสียง" : waiting ? "เข้าร่วม เปิดเสียง" : "เปิดเสียง"}</button>
                {view === "wait" && <Link href={`/join/${room.token}`} className="btn btn-ghost min-w-0 flex-1 text-ink">เขียนคำอวยพร</Link>}
              </div>
              {(view === "wish" || view === "gap") && wishes && wishes.length > 5 && <button className="min-h-11 px-3 text-sm font-semibold underline" onClick={() => setReplay(now() - 3_600_000)}>ข้ามไปอ่านทั้งหมด</button>}
              {view === "wait" && <button className="min-h-11 px-3 text-sm font-semibold underline" onClick={() => setInviting(true)}>ชวนเพื่อนเข้าห้อง</button>}
            </div>
          )}
        </Show>
        {extras.effect && view && !waiting && <Falling effect={extras.effect} />}
      </div>
      {ended && wishes && (
        <After room={room} wishes={wishes} gold={extras.item} seen={seen} onReplay={() => {
          setReplay(now() + 5000);
          setView("ten");
          window.scrollTo({ top: 0 });
        }} />
      )}
      {inviting && (
        <Modal title="ชวนเพื่อนเข้าห้อง" close={() => setInviting(false)}>
          <div className="fixed inset-0 z-50 flex overflow-y-auto bg-ink/60 p-4"><div className="sticker m-auto w-full max-w-md space-y-3 bg-white p-5 text-ink">
            <h2 className="font-display text-xl font-bold">ชวนเพื่อนเข้าห้อง</h2>
            <p className="text-sm">เพื่อนเขียนคำอวยพรได้จนถึงเวลาเริ่ม ทุกคนที่มีลิงก์เห็นคำอวยพรในห้องนี้</p>
            <GiftLinkField link={joinUrl(room.token)} label="ลิงก์ชวนเพื่อน" />
            <button className="btn btn-ghost w-full" onClick={() => setInviting(false)}>ปิด</button>
          </div></div>
        </Modal>
      )}
    </main>
  );
}

function After({ room, wishes, gold, seen, onReplay }: { gold: boolean; room: RoomInfo; wishes: Wish[]; seen: boolean; onReplay: () => void }) {
  const [busy, setBusy] = useState<"image" | "video" | null>(null);
  const [error, setError] = useState("");
  const save = async (kind: "image" | "video") => {
    setBusy(kind);
    setError("");
    try {
      if (kind === "image") await shareOrDownload(await countdownImage(room, wishes, gold), "countdown.png");
      else {
        const v = await countdownVideo(room, wishes, gold);
        if (!v) throw new Error("unsupported");
        await shareOrDownload(v.blob, `countdown.${v.ext}`);
      }
    } catch {
      setError(kind === "video" ? "เครื่องนี้บันทึกวิดีโอไม่ได้ ลองบันทึกรูปแทน" : "บันทึกรูปไม่ได้ ลองอีกครั้งหรือเปิดในเบราว์เซอร์อื่น");
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="mx-auto max-w-lg space-y-5 px-4 py-6">
      <h1 className="font-display text-center text-3xl font-bold">{room.headline}</h1>
      <button className="btn btn-primary w-full" onClick={onReplay} disabled={!!busy}>{seen ? "ดูพลุอีกครั้ง" : "ดูพลุของทุกคน"}</button>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-ghost" onClick={() => save("image")} disabled={!!busy}>{busy === "image" ? "กำลังบันทึก…" : "บันทึกรูป"}</button>
        <button className="btn btn-ghost" onClick={() => save("video")} disabled={!!busy}>{busy === "video" ? "กำลังอัด 10 วินาที…" : "บันทึกวิดีโอ"}</button>
      </div>
      {error && <p role="alert" className="alert-error text-sm">{error}</p>}
      <h2 className="font-display text-xl font-bold">คำอวยพรจากทุกคน ({wishes.length})</h2>
      <ul className="space-y-2">
        {wishes.map((w, i) => (
          <li key={i} className="sticker-sm flex gap-3 bg-white p-3">
            <span aria-hidden className="mt-1 size-5 shrink-0 rounded-full border-2 border-ink" style={{ background: colors[w.color].main }} />
            <div className="min-w-0 [overflow-wrap:anywhere]"><b>{w.name}</b><p className="whitespace-pre-wrap">{w.text}</p></div>
          </li>
        ))}
      </ul>
      <Link href="/countdown?from=gift" className="btn btn-ghost w-full">สร้างห้องของตัวเอง</Link>
      <p className="text-center text-xs text-ink-soft">เปิดดูได้ถึง {thaiTime(room.expiresAt)}</p>
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <main id="main-content" tabIndex={-1} className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">{children}</main>;
}
