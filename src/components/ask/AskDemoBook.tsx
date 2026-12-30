"use client";
import { useState } from "react";
import Link from "@/components/FeedbackLink";
import Modal from "@/components/Modal";
import { newPage, TEMPLATES, type AskDoc } from "@/lib/ask";
import AskReveal from "./AskReveal";

const FROM = "ต้น";

/** The "ขอเป็นแฟน" template with its photo and day-count pages swapped for words, since a sample has neither. */
function sample(): AskDoc {
  const book = TEMPLATES.find(t => t.id === "partner")!.make();
  const [hello, , quiz] = book.pages;
  return {
    ...book,
    pages: [
      hello,
      newPage("words", { title: "จำวันที่ฝนตกได้ไหม", body: "เธอแบ่งร่มให้เราจนตัวเองเปียกไปข้างหนึ่ง เรายังจำได้อยู่เลย", props: ["cloud", "heart"] }),
      quiz,
    ],
    card: { to: "มิ้น", from: FROM },
  };
}

export default function AskDemoBook({ close }: { close: () => void }) {
  const [doc] = useState(sample);
  return (
    <Modal title="เว็บขอเป็นแฟนตัวอย่าง" close={close}>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-paper">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b-2 border-ink bg-white px-4 py-2">
          <div className="min-w-0">
            <p className="text-sm font-bold">เว็บขอเป็นแฟนตัวอย่าง</p>
            <p className="text-xs text-ink-soft">ชื่อและเรื่องสมมติ ไม่มีการส่งคำตอบ</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link href="/ask" prefetch={false} className="btn btn-primary whitespace-nowrap px-3 text-sm">ทำของฉัน</Link>
            <button className="btn btn-ghost whitespace-nowrap px-3 text-sm" onClick={close}>ปิด</button>
          </div>
        </div>
        <AskReveal doc={doc} senderName={FROM} preview />
      </div>
    </Modal>
  );
}
