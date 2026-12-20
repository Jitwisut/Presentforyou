"use client";
import { useEffect, useMemo, useState } from "react";
import type { Liff } from "@line/liff";
import { LIFF_ID, canPick, cardTarget, fetchCard, getLiff, inLineApp, liffUrl, pickAndSend, shareCardPath } from "@/lib/liff";

/**
 * "Send as a LINE card" for a gift link (/g/…) or a group invite (/join/…).
 * Inside LINE it opens the friend picker right here; elsewhere it opens the share page through liff.line.me
 * (the LINE app on phones, a LINE login on computers). Renders nothing while LIFF is not configured.
 */
export default function LineCardButton({ link, invite = false }: { link: string; invite?: boolean }) {
  const target = useMemo(() => cardTarget(link), [link]);
  const [liff, setLiff] = useState<Liff | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!LIFF_ID || !target || !inLineApp()) return;
    let alive = true;
    getLiff().then((l) => alive && canPick(l) && setLiff(l));
    return () => {
      alive = false;
    };
  }, [target]);

  if (!LIFF_ID || !target) return null;
  const label = invite ? "ชวนเพื่อนทาง LINE" : "ส่งการ์ดทาง LINE";
  const cls = "btn w-full bg-[#06C755] text-ink";

  if (!liff) {
    return (
      <a className={cls} href={liffUrl(shareCardPath(target))} target="_blank" rel="noreferrer">
        {label}
      </a>
    );
  }

  const send = async () => {
    setState("busy");
    setError("");
    try {
      const result = await pickAndSend(liff, await fetchCard(target));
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
        {state === "busy" ? "กำลังเปิดรายชื่อเพื่อน…" : state === "sent" ? "ส่งแล้ว 🎉 ส่งอีก" : label}
      </button>
      {state === "error" && <p role="alert" className="text-xs text-pink-deep">{error}</p>}
    </>
  );
}
