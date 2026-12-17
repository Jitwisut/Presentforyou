"use client";

import { useState } from "react";
import Toggle from "./Toggle";
import { Badge, Notice, Panel } from "./ui";
import { ACCOUNTS, isValidPromptPayId, maskNumber, type AccountRow } from "@/lib/adminMock";

const ENV_ROWS = [
  { key: "PROMPTPAY_ID", note: "เบอร์พร้อมเพย์ 10 หลัก หรือเลขผู้เสียภาษี 13 หลัก", ok: true },
  { key: "PROMPTPAY_NAME_TH", note: "ชื่อบัญชีภาษาไทย ไม่มีคำนำหน้า", ok: true },
  { key: "SLIP2GO_API_URL", note: "https://ชื่อ.slip2go.com เฉพาะโฮสต์", ok: true },
  { key: "SLIP2GO_SECRET_KEY", note: "คีย์ลับ ห้ามขึ้นต้นด้วย NEXT_PUBLIC_", ok: false },
  { key: "SUPABASE_SERVICE_ROLE_KEY", note: "ใช้บันทึกรายการโอนฝั่งเซิร์ฟเวอร์", ok: true },
];

export default function PaymentSettings() {
  const [accounts, setAccounts] = useState<AccountRow[]>(ACCOUNTS);
  const [freeMode, setFreeMode] = useState(true);
  const [payEnabled, setPayEnabled] = useState(false);
  const [form, setForm] = useState({ label: "", holder: "", number: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  const digits = form.number.replace(/[ -]/g, "");
  const add = () => {
    if (!form.label.trim() || !form.holder.trim()) return setError("กรอกชื่อเรียกบัญชีและชื่อบัญชีให้ครบ");
    if (!isValidPromptPayId(digits)) return setError("เลขพร้อมเพย์ต้องเป็นเบอร์มือถือ 10 หลักที่ขึ้นต้น 06 08 09 หรือเลขผู้เสียภาษี 13 หลัก");
    setError("");
    setAccounts((a) => [...a, { id: `acc-${a.length + 1}`, label: form.label.trim(), holder: form.holder.trim(), kind: digits.length === 13 ? "taxid" : "phone", number: digits, primary: false, active: false }]);
    setForm({ label: "", holder: "", number: "" });
    setSaved("เพิ่มในหน้าตัวอย่างแล้ว (ยังไม่ได้บันทึกจริง)");
  };
  const makePrimary = (id: string) => setAccounts((a) => a.map((x) => ({ ...x, primary: x.id === id, active: x.id === id ? true : x.active })));
  const remove = (id: string) => setAccounts((a) => a.filter((x) => x.id !== id || x.primary));

  return (
    <div className="space-y-5">
      <Panel title="สถานะการรับชำระเงิน">
        <div className="divide-y divide-ink/15">
          <Toggle on={freeMode} onChange={setFreeMode} label="โหมดใช้ฟรีช่วงโปรโมต" hint="ทุกรูปแบบสร้างลิงก์ได้โดยไม่ต้องชำระเงิน (ตัวอย่าง: ยังไม่ผูกกับระบบจริง)" />
          <Toggle on={payEnabled} onChange={setPayEnabled} label="เปิดรับชำระเงิน (ASK_PAYMENTS_ENABLED)" hint="ปิดอยู่จนกว่าจะตั้งบัญชีรับเงินและทดสอบสลิปครบ" />
        </div>
        {freeMode && payEnabled && <div className="mt-2"><Notice>เปิดทั้งสองอย่างพร้อมกัน: ผู้ใช้ยังข้ามการจ่ายได้ ปิดโหมดฟรีเมื่อพร้อมเก็บเงินจริง</Notice></div>}
      </Panel>

      <Panel title="บัญชีรับเงิน (PromptPay)" sub="ระบบปัจจุบันใช้บัญชีหลัก 1 บัญชี บัญชีสำรองเป็นรายการเตรียมไว้">
        <ul className="space-y-3">
          {accounts.map((a) => (
            <li key={a.id} className={`sticker-sm flex flex-wrap items-center justify-between gap-3 p-3 ${a.primary ? "bg-mint" : "bg-white"}`}>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><b>{a.label}</b>{a.primary && <Badge bg="bg-butter">บัญชีหลัก</Badge>}<Badge bg={a.active ? "bg-mint" : "bg-white"}>{a.active ? "ใช้งาน" : "ยังไม่ใช้"}</Badge></div>
                <div className="mt-1 text-sm">{a.holder} · {a.kind === "phone" ? "เบอร์พร้อมเพย์" : "เลขผู้เสียภาษี"}</div>
                <div className="font-mono text-sm tracking-wider" aria-label="เลขบัญชีที่ปิดบางส่วน">{maskNumber(a.number)}</div>
              </div>
              <div className="flex gap-2">
                {!a.primary && <button type="button" className="chip min-h-11 text-sm" onClick={() => makePrimary(a.id)}>ตั้งเป็นบัญชีหลัก</button>}
                {!a.primary && <button type="button" className="chip min-h-11 text-sm" onClick={() => remove(a.id)}>ลบ</button>}
              </div>
            </li>
          ))}
        </ul>

        <form className="mt-5 grid gap-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); add(); }} noValidate>
          <label className="font-bold">ชื่อเรียกบัญชี<input className="field mt-1" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="เช่น บัญชีร้านสำรอง" maxLength={40} /></label>
          <label className="font-bold">ชื่อบัญชี (ไทย ไม่มีคำนำหน้า)<input className="field mt-1" value={form.holder} onChange={(e) => setForm({ ...form, holder: e.target.value })} maxLength={60} /></label>
          <label className="font-bold">เบอร์พร้อมเพย์ / เลขผู้เสียภาษี<input className="field mt-1 font-mono" inputMode="numeric" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} placeholder="0XXXXXXXXX" maxLength={17} autoComplete="off" /></label>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
            <button type="submit" className="btn btn-primary min-h-11">เพิ่มบัญชี</button>
            {error && <p role="alert" className="text-sm font-semibold text-[#a12540]">{error}</p>}
            {!error && saved && <p role="status" className="text-sm text-ink-soft">{saved}</p>}
          </div>
        </form>
        <p className="mt-3 text-xs text-ink-soft">ช่องนี้เก็บค่าไว้ในหน้าจอชั่วคราวเท่านั้น รีเฟรชแล้วหาย ห้ามกรอกเลขบัญชีจริงในหน้าตัวอย่าง ค่าจริงตั้งในตัวแปรเซิร์ฟเวอร์ตามตารางด้านล่าง</p>
      </Panel>

      <Panel title="การเชื่อมต่อ Slip2Go และตัวแปรเซิร์ฟเวอร์" sub="ตรวจสลิปอัตโนมัติ ยอด ผู้รับ เวลา และรายการซ้ำ">
        <ul className="divide-y divide-ink/15">
          {ENV_ROWS.map((r) => (
            <li key={r.key} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0"><code className="font-mono text-sm font-bold">{r.key}</code><div className="text-xs text-ink-soft">{r.note}</div></div>
              <Badge bg={r.ok ? "bg-mint" : "bg-pink"}>{r.ok ? "ตั้งแล้ว (ตัวอย่าง)" : "ยังไม่ตั้ง (ตัวอย่าง)"}</Badge>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="btn btn-ghost min-h-11" disabled>ทดสอบการเชื่อมต่อ</button></div>
      </Panel>

      <Panel title="เช็กลิสต์ก่อนเปิดรับเงินจริง">
        <ol className="list-decimal space-y-1.5 pl-5 text-sm">
          <li>ลง migration ของ ask_payments และ ask_durations ตามลำดับ</li>
          <li>ตั้งตัวแปรทั้งหมดในสภาพแวดล้อมเซิร์ฟเวอร์ (ไม่ commit ค่าจริง)</li>
          <li>ทดสอบชื่อผู้รับในแอปธนาคารและการตรวจสลิปในสภาพแวดล้อมที่ควบคุมได้</li>
          <li>ปิดโหมดฟรี แล้วเปิด ASK_PAYMENTS_ENABLED และเริ่มเซิร์ฟเวอร์ใหม่</li>
        </ol>
      </Panel>
    </div>
  );
}
