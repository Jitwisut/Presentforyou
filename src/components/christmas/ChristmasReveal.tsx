"use client";
import { useState } from "react";
import type { TreeDoc } from "@/lib/christmas";
import Link from "@/components/FeedbackLink";
import ReplyPanel from "../ReplyPanel";
import Tree from "./Tree";

export default function ChristmasReveal({
  doc,
  slug,
  close,
}: {
  doc: TreeDoc;
  slug?: string;
  close?: () => void;
}) {
  const [opened, setOpened] = useState<number[]>([]);
  const [active, setActive] = useState(-1);
  const done = opened.length === doc.wishes.length;
  function read(i: number) {
    setActive(i);
    setOpened((prev) => (prev.includes(i) ? prev : [...prev, i]));
  }
  const Container = close ? "section" : "main";
  const Title = close ? "h2" : "h1";
  return (
    <Container id={close ? undefined : "main-content"} tabIndex={close ? undefined : -1} className="mx-auto max-w-md space-y-3 px-4 py-5 text-center">
      {close && (
        <button className="chip" onClick={close}>
          กลับไปแต่งต่อ
        </button>
      )}
      <Title className="font-display break-words text-2xl font-bold">
        สุขสันต์วันคริสต์มาส{doc.to && " " + doc.to}
      </Title>
      <p className="text-sm" aria-live="polite">
        {done
          ? "ไฟทั้งต้นสว่างแล้ว!"
          : `แตะของประดับเพื่ออ่านคำอวยพร · ${opened.length}/${doc.wishes.length}`}
      </p>
      <Tree
        className="mx-auto w-full max-w-[min(100%,44svh)]"
        doc={doc}
        opened={opened}
        active={active}
        onPick={read}
      />
      <div className="sticker space-y-2 bg-white p-4" aria-live="polite">
        <p className="whitespace-pre-wrap break-words">
          {doc.wishes[active]?.text || "เปิดครบทุกชิ้นแล้วจะมีข้อความพิเศษรออยู่"}
        </p>
        {done && (
          <p className="font-display whitespace-pre-wrap break-words border-t border-dashed pt-3 text-lg font-bold">
            {doc.finale}
          </p>
        )}
        {doc.from && <p className="break-words text-sm text-ink-soft">จาก {doc.from}</p>}
      </div>
      {done && (
        <button
          className="chip"
          onClick={() => {
            setActive(-1);
            setOpened([]);
          }}
        >
          เปิดอีกครั้ง
        </button>
      )}
      {done && slug && <ReplyPanel slug={slug} senderName={doc.from || null} />}
      {done && slug && <Link href="/christmas?from=gift" className="btn btn-primary w-full">แต่งต้นคริสต์มาสให้คนอื่นบ้าง</Link>}
    </Container>
  );
}
