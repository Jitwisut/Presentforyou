"use client";
import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "@/components/FeedbackLink";
import ReplyPanel from "../ReplyPanel";
import Watermark from "../Watermark";
import styles from "./reveal.module.css";
import type { StarPositions } from "./JarScene";
import Jar from "./Jar";
import { foldStyle } from "./folds";
import { foldNoun, isLocked, letterColors, normalizeJar, untilText, type JarDoc, type Letter } from "@/lib/jar";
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
  const positions: StarPositions = useRef(new Map());
  const [selection, setSelection] = useState<{ id: string; x: number; y: number } | null>(null);
  const selected = selection?.id;
  const dialog = useRef<HTMLDialogElement>(null);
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
  const waiting = !!current && lockedNow(current) && !preview;
  const choose = (id: string, button?: HTMLButtonElement) => {
    const point = positions.current.get(id)?.();
    const bounds = button?.getBoundingClientRect();
    const visible = point && point.y > 0 && point.y < window.innerHeight;
    const x = visible ? point.x : bounds ? bounds.left + 26 : window.innerWidth / 2;
    const y = visible ? point.y : bounds ? bounds.top + bounds.height / 2 : window.innerHeight * 0.7;
    setSelection({ id, x: x - window.innerWidth / 2, y: y - window.innerHeight / 2 });
  };

  useEffect(() => {
    if (!selected) return;
    dialog.current?.showModal();
  }, [selected]);

  // A waiting letter may unlock while the dialog is open.
  const dismiss = () => {
    if (current && !waiting) setRead((prev) => new Set(prev).add(current.id));
    setSelection(null);
  };

  const Container = close ? "section" : "main";
  const Title = close ? "h2" : "h1";
  return (
    <Container id={close ? undefined : "main-content"} tabIndex={close ? undefined : -1} className="mx-auto max-w-lg space-y-4 px-4 py-5 text-center">
      {close && (
        <button className="chip" onClick={close}>
          กลับไปแต่งต่อ
        </button>
      )}
      <Title className="font-display break-words text-2xl font-bold">
        {doc.to ? `ขวดโหลถึง ${doc.to}` : "ขวดโหลเปิดเมื่อ…"}
      </Title>
      {doc.intro && <p className="mx-auto max-w-sm whitespace-pre-wrap break-words text-sm">{doc.intro}</p>}
      <div className="relative mx-auto mb-6 max-w-[min(100%,44svh)]">
        <Jar positions={positions} stars={stars} doc={doc} selected={waiting ? null : selected ?? null} onPick={choose} />
        <Watermark className="right-3 top-2.5 w-24" />
      </div>

      <section aria-labelledby="mood-heading">
        <h2 id="mood-heading" className="font-display text-xl font-bold">วันนี้รู้สึกยังไงบ้าง?</h2>
        <p className="mb-3 mt-1 text-sm text-ink-soft">เลือกด้านล่างหรือแตะ{foldNoun(doc.fold)}ในขวด</p>
        <div className="grid grid-cols-2 gap-2">
          {letters.map((l, index) => {
            const locked = lockedNow(l);
            const repeated = letters.filter((other) => other.label === l.label).length > 1;
            const date = locked && l.unlockAt ? new Date(l.unlockAt) : null;
            return (
              <button key={l.id} type="button" aria-haspopup="dialog"
                className={styles.mood} onClick={(event) => choose(l.id, event.currentTarget)}
                style={{ "--tint": locked ? "#cfc7dd" : letterColors[l.color], ...foldStyle(doc.fold, index) } as CSSProperties}>
                <span className={styles.icon} aria-hidden="true" />
                <span className="min-w-0 break-words">
                  <span className="block font-bold">{l.label}{repeated && ` · ใบที่ ${index + 1}`}</span>
                  {date ? (
                    <span className="block text-xs text-ink-soft">🔒 {date.toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  ) : read.has(l.id) && <span className="block text-xs text-ink-soft">✓ อ่านแล้ว</span>}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {selection && current && (
        <dialog ref={dialog} className={styles.dialog} aria-labelledby="letter-heading"
          onClose={dismiss} onClick={(event) => {
            if (event.target === event.currentTarget) dialog.current?.close();
          }}
          style={{ "--tint": letterColors[current.color], "--x": selection.x + "px", "--y": selection.y + "px", ...foldStyle(doc.fold, letters.indexOf(current)) } as CSSProperties}>
          <div className={waiting ? undefined : styles.open}>
            {!waiting && <div className={styles.flight} aria-hidden="true"><span /></div>}
            <article className={styles.paper}>
              <header>
                <span className={styles.icon} aria-hidden="true" />
                <button type="button" className="chip min-h-11 text-sm" onClick={() => dialog.current?.close()}>
                  กลับไปเลือก{foldNoun(doc.fold)}
                </button>
              </header>
              <Paper letter={current} locked={lockedNow(current)} preview={preview} now={now} from={doc.from} />
            </article>
          </div>
        </dialog>
      )}

      {slug && read.size > 0 && (
        <ReplyPanel
          slug={slug}
          senderName={doc.from || null}
          moment={{ kind: "letters", details: [`อ่านแล้ว ${read.size} จาก ${letters.length} ใบ`, ...letters.filter((l) => read.has(l.id) && l.label.trim()).slice(0, 2).map((l) => `⭐ เปิดเมื่อ${l.label.trim()}`)] }}
        />
      )}
      {slug && read.size > 0 && <Link href="/jar?from=gift" className="btn btn-primary w-full">ทำขวดโหลให้คนอื่นบ้าง</Link>}
    </Container>
  );
}

function Paper({ letter, locked, preview, now, from }: { letter: Letter; locked: boolean; preview: boolean; now: number; from: string }) {
  const left = letter.unlockAt ? new Date(letter.unlockAt).getTime() - now : 0;
  const waiting = locked && !preview;
  const pending = waiting && left <= 0; // time passed, the server answer is on its way
  return (
    <>
      <h2 id="letter-heading" className="font-display break-words text-center text-xl font-bold">เปิดเมื่อ{letter.label}</h2>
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
