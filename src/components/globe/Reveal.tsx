"use client";
import { useState, useCallback } from "react";
import type { GlobeDoc } from "@/lib/globe";
import Link from "@/components/FeedbackLink";
import ReplyPanel from "../ReplyPanel";
import Globe from "./Globe";
export default function Reveal({ doc, slug, close }: { doc: GlobeDoc; slug?: string; close?: () => void }) {
  const [open, setOpen] = useState(false);
  const reveal = useCallback(() => setOpen(true), []);
  const Container = close ? "section" : "main";
  const Title = close ? "h2" : "h1";
  return (
    <Container id={close ? undefined : "main-content"} tabIndex={close ? undefined : -1} className="mx-auto max-w-lg space-y-4 px-4 py-5 text-center">
      {close && (
        <button className="chip" onClick={close}>
          กลับไปแต่งต่อ
        </button>
      )}
      <Title className="font-display break-words text-2xl font-bold">สุขสันต์วันคริสต์มาส {doc.to}</Title>
      <Globe doc={doc} onShake={reveal} />
      <div aria-live="polite" className="sticker bg-white p-5">
        {open ? (
          <>
            <p className="whitespace-pre-wrap break-words">{doc.message}</p>
            <p className="mt-3 break-words font-bold">{doc.from && "จาก " + doc.from}</p>
          </>
        ) : (
          <p>โปรยหิมะเพื่อเปิดข้อความที่ซ่อนอยู่</p>
        )}
      </div>
      {open && slug && <ReplyPanel slug={slug} senderName={doc.from || null} />}
      {open && slug && <Link href="/snowglobe?from=gift" className="btn btn-primary w-full">ทำลูกแก้วหิมะให้คนอื่นบ้าง</Link>}
    </Container>
  );
}
