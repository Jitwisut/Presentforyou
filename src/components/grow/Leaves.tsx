import { useRef, useState } from "react";
import type { GrowDoc, GrowState, LeafNote } from "@/lib/grow";

const dateLabel = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", timeZone: "Asia/Bangkok" });

export function Leaves({ notes, role, doc, bloomed, slug }: {
  notes: LeafNote[];
  role: GrowState["role"];
  doc: GrowDoc;
  bloomed: boolean;
  slug?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const latest = notes.findLast((note) => note.role !== role);
  const key = slug ? `grow:read:${slug}:${role}` : "";
  const [read, setRead] = useState(() => {
    try { return key && localStorage.getItem(key); } catch { return null; }
  });
  if (!notes.length) return null;
  const fresh = latest && latest.day !== read;
  const title = bloomed ? "ใบไม้ของเรา" : "ข้อความในใบไม้";
  function open() {
    dialog.current?.showModal();
    if (latest) {
      setRead(latest.day);
      try { if (key) localStorage.setItem(key, latest.day); } catch { /* session only */ }
    }
  }
  return (
    <>
      <button className="absolute bottom-3 right-3 flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-white px-3 text-sm font-bold shadow-sm"
        onClick={open} aria-haspopup="dialog">
        <span aria-hidden className={fresh ? "motion-safe:animate-bounce text-xl" : "text-xl"}>🍃</span>
        {fresh ? "มีใบไม้ใหม่" : title} · {notes.length}
      </button>
      <dialog ref={dialog} aria-labelledby="leaf-title" className="m-auto max-h-[80dvh] w-[min(92vw,26rem)] rounded-3xl border-2 border-ink bg-white text-left text-ink backdrop:bg-black/35">
        <div className="sticky top-0 flex items-center justify-between bg-white p-4">
          <h2 className="font-display text-xl font-bold" id="leaf-title">🍃 {title}</h2>
          <button className="chip min-h-11" onClick={() => dialog.current?.close()}>ปิด</button>
        </div>
        <ol className="space-y-3 px-4 pb-5">
          {notes.slice().reverse().map((n) => (
            <li key={n.day + n.role} className={`rounded-2xl p-3 break-words ${n.role === role ? "ml-6 bg-mint" : "mr-6 bg-butter"}`}>
              <p className="text-sm font-bold">{n.role === role ? "คุณ" : n.role === "owner" ? doc.from || "ผู้ส่ง" : doc.to || "ผู้รับ"} · {dateLabel.format(new Date(n.day))}</p>
              <p className="mt-1">{n.text}</p>
            </li>
          ))}
        </ol>
      </dialog>
    </>
  );
}

export function NoteForm({ send, preview }: { send: (value: string) => Promise<boolean>; preview: boolean }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <form className="mt-4 space-y-2 border-t border-ink/15 pt-3 text-left" onSubmit={async (event) => {
      event.preventDefault();
      if (!value.trim() || busy) return;
      setBusy(true);
      setError(false);
      try { setError(!(await send(value.trim()))); }
      catch { setError(true); }
      finally { setBusy(false); }
    }}>
      <label className="block font-bold">
        ฝากข้อความในใบไม้
        <input className="field mt-2 w-full" value={value} disabled={busy} maxLength={120}
          placeholder="วันนี้อยากบอกอะไรเขา…" onChange={(event) => setValue(event.target.value)} />
      </label>
      <p className="text-xs text-ink-soft">{preview ? "ลองเขียนได้ในตัวอย่างนี้" : "วันละ 1 ใบ · ทุกคนที่มีลิงก์อ่านได้"} · {value.length}/120</p>
      <button className="btn btn-primary w-full" disabled={busy || !value.trim()}>{busy ? "กำลังฝาก…" : "ฝากไว้บนต้นไม้"}</button>
      {error && <p role="alert" className="alert-error">ฝากไม่สำเร็จ ลองอีกครั้งหรือเปิดลิงก์ใหม่เพื่อดูใบไม้ล่าสุด</p>}
    </form>
  );
}
