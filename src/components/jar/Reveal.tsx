"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReplyPanel from "../ReplyPanel";
import Jar from "./Jar";
import { isLocked, letterColors, normalizeJar, untilText, type JarDoc, type Letter } from "@/lib/jar";
import { supabase } from "@/lib/supabase";

/**
 * What the recipient sees. Locked letters arrive without their text and media (the database strips them),
 * so when a letter's time comes the jar asks the server again instead of holding anything back locally.
 * With `close` (the sender's preview) every letter is already in `doc`, so locked ones can be peeked at.
 */
export default function Reveal({ doc: first, slug, close, serverNow }: { doc: JarDoc; slug?: string; close?: () => void; serverNow?: string }) {
  const preview = !!close;
  const [doc, setDoc] = useState(first);
  const [skew, setSkew] = useState(() => (serverNow ? new Date(serverNow).getTime() - Date.now() : 0));
  const [now, setNow] = useState(() => Date.now() + skew);
  const [selected, setSelected] = useState<string | null>(null);
  const [read, setRead] = useState<Set<string>>(() => new Set());
  const lastTry = useRef(0);
  const asking = useRef(false);

  const letters = doc.letters;
  const lockedNow = useCallback((l: Letter) => (preview ? isLocked(l, now) : l.locked === true), [preview, now]);
  const watching = letters.some((l) => (preview ? !!l.unlockAt : l.locked));

  useEffect(() => {
    if (!watching) return;
    const t = setInterval(() => setNow(Date.now() + skew), 1000);
    return () => clearInterval(t);
  }, [watching, skew]);

  // a locked letter whose time has come: fetch it again from the server
  const due = !preview && letters.some((l) => l.locked && new Date(l.unlockAt).getTime() <= now);
  useEffect(() => {
    if (!due || !slug || asking.current || Date.now() - lastTry.current < 4000) return;
    asking.current = true;
    lastTry.current = Date.now();
    void (async () => {
      try {
        const { data } = await supabase().rpc("open_gift", { p_slug: slug });
        if (data?.payload) setDoc(normalizeJar(data.payload));
        if (data?.server_now) setSkew(new Date(data.server_now).getTime() - Date.now());
      } catch {
        // the next tick tries again
      } finally {
        asking.current = false;
      }
    })();
  }, [due, slug, now]);

  const stars = useMemo(
    () => letters.map((l) => ({ id: l.id, color: l.color, locked: preview ? isLocked(l, now) : l.locked === true, opened: read.has(l.id) })),
    [letters, preview, now, read],
  );
  const current = letters.find((l) => l.id === selected) ?? null;
  const hasText = (l: Letter) => !!(l.text || l.photo || l.voice);
  const readable = (l: Letter) => (!lockedNow(l) || preview) && hasText(l);
  const choose = (id: string) => {
    setSelected(id);
    const l = letters.find((x) => x.id === id);
    if (l && readable(l)) setRead((r) => (r.has(id) ? r : new Set(r).add(id)));
  };
  const showing = !!current && readable(current);

  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-5 text-center">
      {close && (
        <button className="chip" onClick={close}>
          กลับไปแต่งต่อ
        </button>
      )}
      <h1 className="font-display break-words text-2xl font-bold">
        {doc.to ? `ขวดโหลถึง ${doc.to}` : "ขวดโหลเปิดเมื่อ…"}
      </h1>
      {doc.intro && <p className="mx-auto max-w-sm whitespace-pre-wrap break-words text-sm">{doc.intro}</p>}
      <Jar stars={stars} glass={doc.glass} lid={doc.lid} ribbon={doc.ribbon} tag={doc.tag} scene={doc.scene} selected={selected} onPick={choose} />

      <section aria-label="จดหมายในขวด" className="flex flex-wrap justify-center gap-2">
        {letters.map((l) => {
          const locked = lockedNow(l);
          const left = l.unlockAt ? new Date(l.unlockAt).getTime() - now : 0;
          return (
            <button
              key={l.id}
              type="button"
              className="chip inline-flex min-h-11 items-center gap-2 text-sm"
              aria-pressed={l.id === selected}
              onClick={() => choose(l.id)}
            >
              <span className="size-4 shrink-0 rounded-full border border-ink" style={{ background: locked ? "#cfc7dd" : letterColors[l.color] }} />
              <span className="break-words text-left">เปิดเมื่อ{l.label}</span>
              {locked ? <span className="text-xs">🔒 {untilText(left)}</span> : read.has(l.id) ? <span aria-label="อ่านแล้ว">✓</span> : null}
            </button>
          );
        })}
      </section>

      <div aria-live="polite" className="sticker bg-white p-5 text-left">
        {!current ? (
          <p className="text-center">แตะดาวในขวดหรือเลือกใบที่ตรงกับความรู้สึกตอนนี้</p>
        ) : (
          <Paper letter={current} locked={lockedNow(current)} preview={preview} now={now} from={doc.from} />
        )}
      </div>

      {slug && (read.size > 0 || showing) && <ReplyPanel slug={slug} senderName={doc.from || null} />}
    </main>
  );
}

function Paper({ letter, locked, preview, now, from }: { letter: Letter; locked: boolean; preview: boolean; now: number; from: string }) {
  const left = letter.unlockAt ? new Date(letter.unlockAt).getTime() - now : 0;
  const waiting = locked && !preview;
  const pending = waiting && left <= 0; // time passed, the server answer is on its way
  return (
    <>
      <h2 className="font-display break-words text-center text-xl font-bold">เปิดเมื่อ{letter.label}</h2>
      {waiting ? (
        <p className="mt-3 text-center" role="status">
          {pending
            ? "ถึงเวลาแล้ว กำลังเปิดจดหมาย…"
            : `ใบนี้ยังเปิดไม่ได้ ปลดล็อกในอีก ${untilText(left)}`}
          {!pending && (
            <span className="mt-1 block text-xs text-ink-soft">
              {new Date(letter.unlockAt).toLocaleString("th-TH", { dateStyle: "long", timeStyle: "short" })}
            </span>
          )}
        </p>
      ) : (
        <>
          {locked && preview && (
            <p className="mt-2 rounded-xl bg-butter p-2 text-center text-xs">
              ตัวอย่าง: ผู้รับจะอ่านใบนี้ได้เมื่อถึง {new Date(letter.unlockAt).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}
            </p>
          )}
          {letter.text && <p className="mt-3 whitespace-pre-wrap break-words">{letter.text}</p>}
          {letter.photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={letter.photo} alt="รูปในจดหมาย" className="mx-auto mt-3 max-h-80 rounded-2xl border-2 border-ink object-contain" />
          )}
          {letter.voice && <audio className="mt-3 h-10 w-full" controls src={letter.voice} aria-label="เสียงในจดหมาย" />}
          {from && <p className="mt-3 break-words text-center font-bold">จาก {from}</p>}
        </>
      )}
    </>
  );
}
