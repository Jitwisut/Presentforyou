"use client";
import { confirmAction } from "@/components/ConfirmModal";

import ActionChip from "./ActionChip";
import { useAdminAction } from "./useAdminAction";
import Toggle from "./Toggle";
import { Badge, Notice, Panel } from "./ui";
import { addAccount, makePrimary, removeAccount, setActive, setPaymentsEnabled } from "@/app/admin/(panel)/payments/actions";

export interface AccountView { id: string; label: string; holder: string; kind: "phone" | "taxid"; number: string; primary: boolean; active: boolean }
interface Props {
  accounts: AccountView[]; enabled: boolean | null; envFlag: boolean; ready: boolean; canEdit: boolean;
  env: { key: string; ok: boolean; note: string }[];
}

export default function PaymentSettings({ accounts, enabled, envFlag, ready, canEdit, env }: Props) {
  const { pending, busy, msg, run, selected } = useAdminAction();
  const on = enabled ?? envFlag;
  const primary = accounts.find((a) => a.primary && a.active);
  const status = (
    <p className={msg.error ? "mt-3 text-sm font-semibold text-[#a12540]" : "mt-3 text-sm"} role="status">
      {msg.error ?? msg.ok}
    </p>
  );

  return (
    <div className="space-y-5">
      <Panel title="สถานะการรับชำระเงิน">
        <Toggle on={on} disabled={!canEdit || pending} busy={busy === "toggle"} onChange={async (v) => (v || await confirmAction("ปิดรับชำระเงินและตรวจสลิปทันทีทุกแพ็กเกจหรือไม่? ตรวจรายการค้างก่อนปิด")) && run("toggle", () => setPaymentsEnabled(v))} label="เปิดรับชำระเงิน" hint={enabled === null ? "ยังไม่เคยตั้งในหน้านี้ ตอนนี้ใช้ค่าจาก ASK_PAYMENTS_ENABLED" : "เมื่อปิด ระบบจะหยุดสร้าง QR และตรวจสลิปทั้งรายการใหม่และรายการค้าง"} />
        {selected === "toggle" && status}
        <div className={`mt-2 rounded-2xl border-2 border-ink p-3 text-sm ${ready ? "bg-mint" : "bg-butter"}`}>
          <b>{ready ? "ตั้งค่าครบสำหรับสร้าง QR" : "ยังรับเงินไม่ได้"}</b>
          <p className="mt-1 text-ink-soft">{ready ? `ผู้ซื้อจะเห็น QR ของ ${primary ? primary.label : "บัญชีจาก env"}` : "ต้องเปิดสวิตช์ มีบัญชีหลักที่ใช้งานอยู่ และตั้งค่า Slip2Go ด้านล่างให้ครบ"}</p>
        </div>
        {!canEdit && <p className="mt-2 text-xs text-ink-soft">บัญชีนี้ดูได้อย่างเดียว</p>}
      </Panel>

      <Panel title="บัญชีรับเงิน (PromptPay)" sub="ระบบใช้บัญชีหลักเพียงบัญชีเดียวสร้าง QR และตรวจสลิป">
        {accounts.length === 0 ? <Notice>ยังไม่มีบัญชีในระบบ ตอนนี้ระบบใช้ PROMPTPAY_ID จาก env ถ้ามี เพิ่มบัญชีด้านล่างเพื่อให้หน้านี้เป็นตัวกำหนด</Notice> : (
          <ul className="space-y-3">
            {accounts.map((a) => (
              <li key={a.id} className={`sticker-sm flex flex-wrap items-center justify-between gap-3 p-3 ${a.primary ? "bg-mint" : "bg-white"}`}>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><b>{a.label}</b>{a.primary && <Badge bg="bg-butter">บัญชีหลัก</Badge>}<Badge bg={a.active ? "bg-mint" : "bg-white"}>{a.active ? "ใช้งาน" : "ปิดอยู่"}</Badge></div>
                  <div className="mt-1 text-sm">{a.holder} · {a.kind === "phone" ? "เบอร์พร้อมเพย์" : "เลขผู้เสียภาษี"}</div>
                  <div className="font-mono text-sm tracking-wider">{a.number}</div>
                </div>
                {canEdit && (
                  <div className="flex flex-wrap gap-2">
                    {!a.primary && <ActionChip busy={busy === `primary:${a.id}`} disabled={pending} onClick={async () => await confirmAction(`เปลี่ยนจาก ${primary ? primary.label + " •••" + primary.number.slice(-3) : "ไม่มีบัญชีหลัก"} เป็น ${a.label} •••${a.number.slice(-3)} หรือไม่? ลิงก์และ QR เดิมอาจยังแสดงบัญชีเก่า กรุณาตรวจรายการรอโอนก่อนเปลี่ยน`) && run(`primary:${a.id}`, () => makePrimary(a.id))}>ตั้งเป็นบัญชีหลัก</ActionChip>}
                    {!a.primary && <ActionChip busy={busy === `active:${a.id}`} disabled={pending} onClick={() => run(`active:${a.id}`, () => setActive(a.id, !a.active))}>{a.active ? "ปิดใช้งาน" : "เปิดใช้งาน"}</ActionChip>}
                    {!a.primary && <ActionChip busy={busy === `remove:${a.id}`} disabled={pending} onClick={async () => { if (await confirmAction(`ลบบัญชี "${a.label}"?`)) run(`remove:${a.id}`, () => removeAccount(a.id)); }}>ลบ</ActionChip>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {canEdit && (
          <form method="post" className="mt-5 grid gap-3 sm:grid-cols-3" onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(form);
            run("add", async () => {
              const result = await addAccount({}, data);
              if (result.ok) form.reset();
              return result;
            });
          }}>
            <label className="font-bold">ชื่อเรียกบัญชี<input readOnly={busy === "add"} name="label" required className="field mt-1" placeholder="เช่น บัญชีร้าน" maxLength={40} /></label>
            <label className="font-bold">ชื่อบัญชี (ไทย ไม่มีคำนำหน้า)<input readOnly={busy === "add"} name="holder" required className="field mt-1" maxLength={60} /></label>
            <label className="font-bold">เบอร์พร้อมเพย์ / เลขผู้เสียภาษี<input readOnly={busy === "add"} name="number" required className="field mt-1 font-mono" inputMode="numeric" placeholder="0XXXXXXXXX" maxLength={17} autoComplete="off" /></label>
            <div className="sm:col-span-3"><button type="submit" className="btn btn-primary min-h-11" disabled={pending} aria-busy={busy === "add"}>
              {busy === "add" ? <><span className="spinner" aria-hidden />กำลังเพิ่มบัญชี…</> : "เพิ่มบัญชี"}
            </button></div>
          </form>
        )}
        {selected !== "toggle" && status}
        <p className="mt-2 text-xs text-ink-soft">ตรวจสอบชื่อผู้รับในแอปธนาคารก่อนตั้งเป็นบัญชีหลัก ทุกการเปลี่ยนแปลงถูกบันทึกใน audit log ที่หน้าตั้งค่า</p>
      </Panel>

      <Panel title="การเชื่อมต่อ Slip2Go" sub="ตรวจสลิปอัตโนมัติ ยอด ผู้รับ เวลา และรายการซ้ำ · ตั้งในตัวแปรเซิร์ฟเวอร์ ไม่เก็บในฐานข้อมูล">
        <ul className="divide-y divide-ink/15">
          {env.map((r) => (
            <li key={r.key} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0"><code className="font-mono text-sm font-bold">{r.key}</code><div className="text-xs text-ink-soft">{r.note}</div></div>
              <Badge bg={r.ok ? "bg-mint" : "bg-pink"}>{r.ok ? "ตั้งแล้ว" : "ยังไม่ตั้ง"}</Badge>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
