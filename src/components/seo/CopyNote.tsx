"use client";
import { useRef, useState } from "react";

export default function CopyNote({ text }: { text: string }) {
  const note = useRef<HTMLParagraphElement>(null);
  const [status, setStatus] = useState("");
  return <>
    <blockquote><p ref={note} className="my-3 leading-7">{text}</p></blockquote>
    <button className="chip" onClick={async () => {
      try {
        await navigator.clipboard.writeText(text);
        setStatus("คัดลอกแล้ว");
      } catch {
        if (note.current) window.getSelection()?.selectAllChildren(note.current);
        setStatus("เลือกข้อความแล้ว กดคัดลอกในเบราว์เซอร์");
      }
    }}>คัดลอกข้อความ</button>
    <span className="ml-2 text-sm" role="status">{status}</span>
  </>;
}
