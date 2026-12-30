"use client";
import dynamic from "next/dynamic";
import { useState } from "react";

// The book and its 3D scene load only when someone asks to try it.
const Book = dynamic(() => import("./AskDemoBook"), { ssr: false, loading: () => <p role="status" className="text-sm text-ink-soft">กำลังเตรียมหนังสือ…</p> });

/** Opens a finished sample book over the page, the way the recipient would see it. */
export default function AskDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-primary" onClick={() => setOpen(true)}>ลองเปิดเล่มตัวอย่าง</button>
      {open && <Book close={() => setOpen(false)} />}
    </>
  );
}
