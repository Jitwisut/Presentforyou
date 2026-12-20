"use client";
import { useEffect, useState } from "react";
import type { Liff } from "@line/liff";
import { LIFF_ID, canPick, fetchCard, getLiff, inLineApp, liffUrl, pickAndSend, shareCardPath } from "@/lib/liff";
import { prepareStripForLine } from "@/lib/lineStrip";
import type { StripDoc } from "@/lib/strip";

type As = "strip" | "photos";

/**
 * Photobooth send screen: put the strip itself into a LINE chat (as a picture), or every photo as a swipeable card.
 * The pictures are rendered and stored only when one of these buttons is pressed. Hidden while LIFF is off
 * and for a scheduled gift (the photos would spoil the surprise before it unlocks).
 */
export default function LineBoothButtons({ slug, doc, locked }: { slug: string; doc: () => StripDoc; locked: boolean }) {
  const [liff, setLiff] = useState<Liff | null>(null);
  const [busy, setBusy] = useState<As | null>(null);
  const [sent, setSent] = useState<As | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!LIFF_ID || !inLineApp()) return;
    let alive = true;
    getLiff().then((l) => alive && canPick(l) && setLiff(l));
    return () => {
      alive = false;
    };
  }, []);

  if (!LIFF_ID || locked) return null;

  const go = async (as: As) => {
    setBusy(as);
    setError("");
    // outside LINE: open the tab now, while the tap still counts, and point it at the share page once uploaded
    const tab = liff ? null : window.open("", "_blank");
    try {
      await prepareStripForLine(slug, doc());
      if (liff) {
        const result = await pickAndSend(liff, await fetchCard({ g: slug, as }));
        if (result === "sent") setSent(as);
      } else {
        const url = liffUrl(shareCardPath({ g: slug, as }));
        if (tab) tab.location.href = url;
        else location.assign(url);
      }
    } catch (e) {
      tab?.close();
      console.error(e);
      setError(e instanceof Error && /[ก-๙]/.test(e.message) ? e.message : "ส่งไม่สำเร็จ ลองอีกครั้งนะ");
    } finally {
      setBusy(null);
    }
  };

  const label = (as: As, idle: string) => (busy === as ? "กำลังเตรียมรูป…" : sent === as ? "ส่งแล้ว 🎉 ส่งอีก" : idle);
  return (
    <div className="space-y-2 rounded-2xl border-2 border-dashed border-ink/30 p-3">
      <p className="text-sm font-bold">ส่งรูปเข้าแชท LINE เลย</p>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-ghost px-2 text-sm" disabled={!!busy} aria-busy={busy === "strip"} onClick={() => go("strip")}>
          {label("strip", "แถบรูปทั้งแถบ 🎞️")}
        </button>
        <button className="btn btn-ghost px-2 text-sm" disabled={!!busy} aria-busy={busy === "photos"} onClick={() => go("photos")}>
          {label("photos", "การ์ดเลื่อนดูทีละรูป 📸")}
        </button>
      </div>
      <p className="text-xs text-ink-soft">ส่งพร้อมการ์ดเปิดของขวัญ คนในแชทจะเห็นรูปทันที</p>
      {error && <p role="alert" className="text-xs text-pink-deep">{error}</p>}
    </div>
  );
}
