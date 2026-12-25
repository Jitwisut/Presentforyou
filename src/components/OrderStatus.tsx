"use client";

import { useState } from "react";
import Link from "./FeedbackLink";
import { supabase } from "@/lib/supabase";
import { contact } from "@/lib/seo/catalog";

type Order = { id: string; plan: string; baht: number; paid_at: string | null; created_at: string };

export default function OrderStatus({ giftId, sent = false }: { giftId: string; sent?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [expired, setExpired] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const check = async () => {
    if (busy) return;
    setBusy(true);
    setNotice("");
    setExpired(false);
    setSignedOut(false);
    try {
      const token = (await supabase().auth.getSession()).data.session?.access_token;
      if (!token) return setSignedOut(true);
      const response = await fetch("/api/ask/payment?gift=" + encodeURIComponent(giftId), {
        signal: AbortSignal.timeout(12000), headers: { Authorization: "Bearer " + token }, cache: "no-store",
      });
      if (response.status === 401) return setSignedOut(true);
      if (!response.ok) throw new Error();
      const { order }: { order: Order | null } = await response.json();
      if (!order) return setNotice("ไม่พบรายการของของขวัญชิ้นนี้ หากโอนแล้วโปรดติดต่อฝ่ายช่วยเหลือก่อนโอนอีกครั้ง");
      const until = new Date(Date.parse(order.created_at) + 86400000);
      const late = until.getTime() <= Date.now();
      setExpired(late && !order.paid_at);
      const status = order.paid_at ? sent ? "ตรวจสลิปแล้ว โหลดหน้านี้ใหม่เพื่อดูอายุลิงก์ล่าสุด" : "ตรวจสลิปแล้ว กดทำต่อเพื่อเปิดร่างล่าสุด" :
        late ? "รายการหมดเวลา อย่าโอนซ้ำ" : `ยังไม่ยืนยัน หากโอนแล้ว${sent ? "" : "กดทำต่อ "}เลือกแพ็กเกจเดิมและแนบสลิปอีกครั้ง อย่าโอนซ้ำ`;
      setNotice(`${status} · ${order.baht} บาท · ${order.plan.startsWith("pkg_forever") ? "Forever" : order.plan === "pkg_lover" ? "Lover" : "แพ็กเกจเดิม"} · เลขรายการ ${order.id} · หมดเวลา ${until.toLocaleString("th-TH")}`);
    } catch {
      setNotice("ตรวจรายการไม่ได้ อย่าโอนซ้ำ กรุณาลองอีกครั้ง");
    } finally { setBusy(false); }
  };
  return <div className="mt-3 text-sm">
    <button className="chip" onClick={check} disabled={busy}>{busy ? "กำลังตรวจ…" : "โอนแล้ว? ตรวจรายการเดิม"}</button>
    {signedOut ? <Link className="block py-3 underline" href="/login?next=/my">เซสชันหมดอายุ เข้าสู่ระบบอีกครั้ง</Link> :
      <p role="status" className="mt-1">{notice}</p>}
    {(expired || notice) && <a className="inline-block py-3 underline" href={`mailto:${contact.email}`}>ติดต่อฝ่ายช่วยเหลือ</a>}
  </div>;
}
