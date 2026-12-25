"use client";
import { useEffect, useMemo, useState } from "react";
import type { Liff } from "@line/liff";
import { LIFF_ID, canPick, cardTarget, fetchCard, getLiff, inLineApp, liffUrl, pickAndSend, shareCardPath } from "@/lib/liff";
import { captureCover, coverReady } from "@/lib/lineCover";
import { track } from "@/lib/analytics";

/** Builder routes are named after their gift type (used only to pick the cover's backdrop colour). */
const TYPES = new Set(["bouquet", "cake", "crochet", "photobooth", "ask", "card", "snowglobe", "christmas", "jar", "grow", "countdown"]);
const pageType = () => {
  const first = location.pathname.split("/")[1] ?? "";
  return TYPES.has(first) ? first : "gift";
};

/**
 * "Send as a LINE card" for a gift link (/g/…) or a group invite (/join/…).
 * Inside LINE it opens the friend picker right here; elsewhere it opens the share page through liff.line.me
 * (the LINE app on phones, a LINE login on computers). Renders nothing while LIFF is not configured.
 */
export default function LineCardButton({ link }: { link: string }) {
  const target = useMemo(() => cardTarget(link), [link]);
  const [liff, setLiff] = useState<Liff | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  // on the send screen, photograph the sender's own 3D gift for the card picture
  useEffect(() => {
    if (!LIFF_ID || !target || !("g" in target)) return;
    // photobooth: the card keeps its stock picture, so people's faces never become the link preview
    if (pageType() === "gift" || pageType() === "photobooth") return;
    void captureCover(target.g, pageType());
  }, [target]);

  useEffect(() => {
    if (!LIFF_ID || !target || !inLineApp()) return;
    let alive = true;
    getLiff().then((l) => alive && canPick(l) && setLiff(l));
    return () => {
      alive = false;
    };
  }, [target]);

  if (!LIFF_ID || !target) return null;
  const label = "j" in target ? "ชวนเพื่อนทาง LINE" : "ส่งการ์ดทาง LINE";
  const cls = "btn w-full bg-[var(--brand-line)] text-ink";
  const shared = () => track("share", { method: "line_card", content_type: "g" in target ? "gift" : "invite" });

  if (!liff) {
    return (
      <a className={cls} href={liffUrl(shareCardPath(target))} target="_blank" rel="noreferrer" onClick={shared}>
        {label}
      </a>
    );
  }

  const send = async () => {
    setState("busy");
    setError("");
    try {
      if ("g" in target) await coverReady(target.g);
      const result = await pickAndSend(liff, await fetchCard(target));
      setState(result === "sent" ? "sent" : "idle");
      if (result === "sent") shared();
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
      {state === "error" && <p role="alert" className="text-xs alert-error">{error}</p>}
    </>
  );
}
