"use client";

import { useCallback, useState } from "react";
import Link from "./FeedbackLink";

export interface DraftConflict {
  updatedAt: string;
  choose: (local: boolean) => void;
}

/** Pause hydration and autosave until the user selects a version. */
export function useDraftConflict() {
  const [pending, setPending] = useState<DraftConflict | null>(null);
  const resolve = useCallback((updatedAt: string) => new Promise<boolean>(resume => {
    setPending({ updatedAt, choose(local) { setPending(null); resume(local); } });
  }), []);
  return { pending, resolve };
}

export function ChooseDraft({ conflict }: { conflict: DraftConflict }) {
  return <section className="sticker mx-auto my-8 max-w-md space-y-4 bg-white p-5">
    <h2 role="alert" className="font-display text-xl font-bold">พบแบบร่างสองฉบับ</h2>
    <p>ฉบับบนเซิร์ฟเวอร์เปลี่ยนเมื่อ {new Date(conflict.updatedAt).toLocaleString("th-TH")} หลังจากที่เก็บร่างไว้บนเครื่องนี้</p>
    <p>ฉบับที่เลือกจะแทนที่ร่างในเครื่อง โปรดตรวจเนื้อหาและเวลาเปิดอีกครั้งก่อนบันทึกหรือส่ง</p>
    <button className="btn btn-primary w-full" onClick={() => conflict.choose(false)}>ใช้ฉบับจากเซิร์ฟเวอร์</button>
    <button className="btn btn-ghost w-full" onClick={() => conflict.choose(true)}>แก้ต่อจากร่างในเครื่อง</button>
    <Link href="/my" className="underline">กลับโดยยังไม่เลือก</Link>
  </section>;
}
