"use client";
import { useEffect, useState } from "react";
import type { Liff } from "@line/liff";
import { LIFF_ID, canPick, fetchReplyCard, getLiff, inLineApp, pickAndSend, type ReplyMoment } from "@/lib/liff";

/**
 * Recipient → sender over LINE: "I opened it / said YES / blew the candles", plus their thank-you note.
 * Inside LINE it is a Flex card through the friend picker (no LINE OA, no message cost);
 * in other browsers it falls back to a plain LINE text message. Renders nothing while LIFF is not configured.
 */
export default function LineReplyButton({ slug, senderName, moment, message }: {
  slug: string;
  senderName: string | null;
  moment: ReplyMoment;
  message: string;
}) {
  const [liff, setLiff] = useState<Liff | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!LIFF_ID || !inLineApp()) return;
    let alive = true;
    getLiff().then((l) => alive && canPick(l) && setLiff(l));
    return () => {
      alive = false;
    };
  }, []);

  if (!LIFF_ID) return null;
  const who = senderName?.trim() || "ผู้ส่ง";
  const label = `บอก${who}ทาง LINE 💌`;
  const cls = "btn mt-3 w-full bg-[var(--brand-line)] text-ink";

  if (!liff) {
    const text = [
      moment.kind === "yes" ? "ตอบ YES แล้วนะ 💖" : moment.kind === "blown" ? "เป่าเทียนแล้วนะ 🎂" : moment.kind === "letters" ? "เปิดจดหมายแล้วนะ ⭐" : "เปิดของขวัญแล้วนะ 💌",
      message.trim(),
      ...(moment.details ?? []),
    ].filter(Boolean).join("\n");
    return (
      <a className={cls} href={`https://line.me/R/msg/text/?${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
        {label}
      </a>
    );
  }

  const send = async () => {
    setState("busy");
    setError("");
    try {
      const result = await pickAndSend(liff, await fetchReplyCard(slug, moment, message));
      setState(result === "sent" ? "sent" : "idle");
    } catch (e) {
      console.error(e);
      setError(e instanceof Error && /[ก-๙]/.test(e.message) ? e.message : "ส่งการ์ดไม่สำเร็จ ลองอีกครั้งนะ");
      setState("error");
    }
  };

  return (
    <>
      <button className={cls} onClick={send} disabled={state === "busy"} aria-busy={state === "busy"}>
        {state === "busy" ? "กำลังเปิดรายชื่อเพื่อน…" : state === "sent" ? `ส่งให้${who}แล้ว 🎉` : label}
      </button>
      {state === "error" && <p role="alert" className="alert-error mt-1 text-xs">{error}</p>}
    </>
  );
}
