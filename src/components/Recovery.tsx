"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Recovery({ reset, title = "เปิดหน้านี้ไม่สำเร็จ", code }: { reset?: () => void; title?: string; code?: string }) {
  return <main id="main-content" tabIndex={-1} className="mx-auto my-auto max-w-lg space-y-5 px-5 py-16 text-center">
    <h1 className="font-display text-2xl font-bold">{title}</h1>
    <p>ถ้าเพิ่งชำระเงิน อย่าโอนซ้ำ ให้ตรวจรายการในของขวัญของฉันก่อน</p>
    {code && <p>รหัสอ้างอิง {code}</p>}
    <div className="flex flex-wrap justify-center gap-3">
      {reset && <button className="btn btn-primary" onClick={reset}>ลองอีกครั้ง</button>}
      <Link className="btn btn-ghost" href="/my">ของขวัญของฉัน</Link>
      <Link className="btn btn-ghost" href="/">กลับหน้าแรก</Link>
    </div>
  </main>;
}

export function ConnectionStatus() {
  const path = usePathname();
  const [stored, setStored] = useState("");
  const [offline, setOffline] = useState(false);
  const [warning, setWarning] = useState("");
  useEffect(() => {
    const connection = () => setOffline(!navigator.onLine);
    let timer: number | undefined;
    let shown = 0;
    const clear = () => { window.clearTimeout(timer); setStored(""); };
    const saved = () => {
      // every edit is saved; saying so once a minute is enough and keeps the note off the tools
      if (Date.now() - shown < 60_000) return;
      shown = Date.now();
      window.clearTimeout(timer);
      setStored(path);
      timer = window.setTimeout(clear, 2400);
    };
    window.addEventListener("draft-cleared", clear);
    window.addEventListener("draft-stored", saved);
    const storage = () => setWarning("เก็บร่างในเครื่องไม่ได้ อย่าเพิ่งปิดหน้า กรุณาตรวจพื้นที่ว่างและการอนุญาตจัดเก็บข้อมูล");
    const conflict = () => setWarning("มีการเปลี่ยนร่างในอีกแท็บ ตรวจข้อมูลก่อนบันทึกอีกครั้ง");
    connection();
    window.addEventListener("offline", connection);
    window.addEventListener("online", connection);
    window.addEventListener("draft-write-error", storage);
    window.addEventListener("draft-conflict", conflict);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("draft-cleared", clear);
      window.removeEventListener("draft-stored", saved);
      window.removeEventListener("offline", connection);
      window.removeEventListener("online", connection);
      window.removeEventListener("draft-write-error", storage);
      window.removeEventListener("draft-conflict", conflict);
    };
  }, [path]);
  if (!offline && !warning) return stored === path ? <p className="pointer-events-none fixed bottom-3 left-1/2 z-[var(--z-notice)] -translate-x-1/2 rounded-full bg-paper px-3 py-1 text-center text-xs whitespace-nowrap text-ink-soft shadow-sm" role="status">เก็บร่างในเบราว์เซอร์นี้แล้ว</p> : null;
  return <div className="bg-butter px-4 py-3 text-center text-sm font-bold" role="alert">
    {offline && "ออฟไลน์อยู่ รอเชื่อมต่อแล้วลองอีกครั้ง ตรวจสถานะก่อนส่งหรือชำระซ้ำ "}
    {warning && <>{warning} <button className="chip" onClick={() => setWarning("")}>รับทราบ</button></>}
  </div>;
}
