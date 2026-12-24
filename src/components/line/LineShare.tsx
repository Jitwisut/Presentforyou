"use client";
import Link from "@/components/FeedbackLink";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Liff } from "@line/liff";
import { LogoMark } from "@/components/Doodles";
import { canPick, fetchCard, getLiff, pickAndSend, type CardInfo, type CardTarget } from "@/lib/liff";

type State = "loading" | "ready" | "busy" | "sent" | "error";

/** The "send as a LINE card" page: shows the card, then opens LINE's friend/group picker. */
export default function LineShare({ target }: { target: CardTarget | null }) {
  const router = useRouter();
  const [state, setState] = useState<State>(target ? "loading" : "error");
  const [error, setError] = useState(target ? "" : "ลิงก์นี้ไม่ถูกต้อง");
  const [card, setCard] = useState<CardInfo | null>(null);
  const liff = useRef<Liff | null>(null);
  const autoOpened = useRef(false);

  const send = async () => {
    if (!liff.current || !card) return;
    setState("busy");
    try {
      setState((await pickAndSend(liff.current, card)) === "sent" ? "sent" : "ready");
    } catch (e) {
      console.error(e);
      setError("เปิดรายชื่อเพื่อนไม่สำเร็จ ลองอีกครั้งนะ");
      setState("error");
    }
  };

  useEffect(() => {
    if (!target) return;
    let alive = true;
    (async () => {
      // outside LINE, getLiff() sends the visitor to the LINE login first and they come back here
      const [l, c] = await Promise.all([getLiff(), fetchCard(target)]);
      if (!alive) return;
      setCard(c);
      if (!canPick(l)) {
        setError("ยังส่งการ์ดทาง LINE ไม่ได้ตอนนี้ ลองคัดลอกลิงก์ส่งแทนนะ");
        setState("error");
        return;
      }
      liff.current = l;
      setState("ready");
    })().catch((e) => {
      if (!alive) return;
      setError(e instanceof Error && /[ก-๙]/.test(e.message) ? e.message : "โหลดการ์ดไม่สำเร็จ ลองอีกครั้งนะ");
      setState("error");
    });
    return () => {
      alive = false;
    };
  }, [target]);

  // inside the LINE app the picker needs no tap, so open it straight away once
  useEffect(() => {
    if (state !== "ready" || autoOpened.current || !liff.current?.isInClient()) return;
    autoOpened.current = true;
    void send();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when the card becomes ready
  }, [state]);

  const close = () => (liff.current?.isInClient() ? liff.current.closeWindow() : history.length > 1 ? history.back() : router.push("/my"));

  return (
    <>
      <Link href="/" className="flex items-center gap-2">
        <LogoMark size={28} />
        <span className="font-display font-bold">presentmellow</span>
      </Link>

      {card && (
        <figure className="sticker w-full overflow-hidden bg-paper">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={card.hero} alt="" className="aspect-[20/13] w-full object-cover" />
          <figcaption className="p-4 font-display text-lg font-bold">{card.title}</figcaption>
        </figure>
      )}

      {state === "loading" && <p role="status" className="text-ink-soft">กำลังเตรียมการ์ด…</p>}
      {state === "error" && <p role="alert" className="alert-error text-center">{error}</p>}
      {state === "sent" && <p role="status" className="text-center font-bold">ส่งการ์ดแล้ว 🎉</p>}

      {(state === "ready" || state === "busy" || state === "sent") && (
        <button className="btn w-full bg-[var(--brand-line)] text-ink" onClick={send} disabled={state === "busy"} aria-busy={state === "busy"}>
          {state === "busy" ? "กำลังเปิดรายชื่อเพื่อน…" : state === "sent" ? "ส่งให้คนอื่นอีก" : "เลือกเพื่อนหรือกลุ่มที่จะส่ง"}
        </button>
      )}
      {state !== "loading" && (
        <button className="btn btn-ghost w-full" onClick={close}>
          {state === "sent" ? "เสร็จแล้ว" : "กลับ"}
        </button>
      )}
    </>
  );
}
