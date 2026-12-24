"use client";
import { confirmAction } from "@/components/ConfirmModal";

import ActionChip from "./ActionChip";
import { useAdminAction } from "./useAdminAction";
import { useState } from "react";
import Link from "@/components/FeedbackLink";
import { useSearchParams } from "next/navigation";
import { Badge, Panel, TableWrap, td, th } from "./ui";
import { GIFT_TYPE_BG, GIFT_TYPE_TH, baht } from "@/lib/adminLabels";
import type { GiftType } from "@/lib/gifts";
import { clearReports, setHidden } from "@/app/admin/(panel)/reports/actions";

function Filter({ options }: { options: [string, string][] }) {
  const params = useSearchParams();
  const value = params.get("status") || "all";
  return (
    <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="กรองรายการ">
      {options.map(([k, label]) => (
        <Link key={k} className="chip min-h-11 text-sm" aria-current={value === k ? "page" : undefined} href={"?" + new URLSearchParams({ status: k, q: params.get("q") ?? "" })}>{label}</Link>
      ))}
    </div>
  );
}

function OrderId({ id }: { id: string }) {
  const [msg, setMsg] = useState("");
  return <button className="w-44 break-all text-left underline" onClick={async event => {
    const target = event.currentTarget;
    try {
      await navigator.clipboard.writeText(id);
      setMsg("คัดลอกแล้ว");
    } catch {
      window.getSelection()?.selectAllChildren(target.firstChild!);
      setMsg("เลือกเลขแล้ว กดคัดลอก");
    }
  }}><span>{id}</span><span role="status" className="block">{msg || "คัดลอกเลข"}</span></button>;
}

const Empty = ({ text }: { text: string }) => <p className="rounded-2xl border-2 border-dashed border-ink/40 p-6 text-center text-sm text-ink-soft">{text}</p>;

// ---------------------------------------------------------------- orders
export type OrderStatus = "paid" | "waiting" | "retry" | "expired";
export interface OrderView { id: string; at: string; product: string; plan: string; amount: number; attempts: number; status: OrderStatus }
const ORDER_TH: Record<OrderStatus, string> = { paid: "ตรวจสลิปแล้ว", waiting: "รอสลิป", retry: "สลิปยังไม่ผ่าน", expired: "หมดเวลา 24 ชม." };
const ORDER_BG: Record<OrderStatus, string> = { paid: "bg-mint", waiting: "bg-butter", retry: "bg-pink", expired: "bg-white" };

export function OrdersTable({ rows }: { rows: OrderView[] }) {
  const shown = rows;
  const total = shown.filter((o) => o.status === "paid").reduce((a, o) => a + o.amount, 0);
  return (
    <Panel>
      <Filter options={[["all", "ทั้งหมด"], ["paid", "ตรวจสลิปแล้ว"], ["waiting", "รอสลิป"], ["retry", "สลิปยังไม่ผ่าน"], ["expired", "หมดเวลา"]]} />
      {shown.length === 0 ? <Empty text="ยังไม่มีรายการ" /> : (
        <TableWrap>
          <thead><tr><th scope="col" className={th}>เลขรายการ</th><th scope="col" className={th}>เวลา</th><th scope="col" className={th}>สินค้า</th><th scope="col" className={th}>แพ็กเกจ</th><th scope="col" className={`${th} text-right`}>ยอด</th><th scope="col" className={th}>สถานะ</th></tr></thead>
          <tbody>
            {shown.map((o) => (
              <tr key={o.id}>
                <td className={`${td} font-mono text-xs font-bold`}><OrderId id={o.id} /></td><td className={`${td} whitespace-nowrap`}>{o.at}</td><td className={td}>{o.product}</td><td className={td}>{o.plan}</td>
                <td className={`${td} text-right font-bold`}>{baht(o.amount)}</td>
                <td className={td}><Badge bg={ORDER_BG[o.status]}>{ORDER_TH[o.status]}</Badge>{o.status === "retry" && <span className="ml-1 text-xs text-ink-soft">{o.attempts} ครั้ง</span>}</td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
      <p className="mt-3 text-sm text-ink-soft">{shown.length} รายการ · ยอดที่ชำระแล้วในตารางนี้ <b className="text-ink">{baht(total)}</b></p>
      <p className="mt-1 text-xs text-ink-soft">เว็บไม่เก็บไฟล์สลิป เก็บเฉพาะแฮชเลขอ้างอิงเพื่อกันใช้ซ้ำ</p>
    </Panel>
  );
}

// ---------------------------------------------------------------- gifts
export type GiftStatus = "live" | "scheduled" | "expired" | "draft";
export interface GiftView { slug: string; type: GiftType; plan: string; created: string; expires: string; opened: boolean; status: GiftStatus }
const GIFT_TH: Record<GiftStatus, string> = { live: "ใช้งานอยู่", scheduled: "รอเวลาเปิด", expired: "หมดอายุ", draft: "ร่าง" };
const GIFT_BG: Record<GiftStatus, string> = { live: "bg-mint", scheduled: "bg-butter", expired: "bg-lilac", draft: "bg-white" };

export function GiftsTable({ rows }: { rows: GiftView[] }) {
  const shown = rows;
  return (
    <Panel>
      <Filter options={[["all", "ทั้งหมด"], ["live", "ใช้งานอยู่"], ["scheduled", "รอเวลาเปิด"], ["expired", "หมดอายุ"], ["draft", "ร่าง"]]} />
      {shown.length === 0 ? <Empty text="ยังไม่มีของขวัญ" /> : (
        <TableWrap min="min-w-[680px]">
          <thead><tr><th scope="col" className={th}>ลิงก์</th><th scope="col" className={th}>ประเภท</th><th scope="col" className={th}>แพ็กเกจ</th><th scope="col" className={th}>สร้าง</th><th scope="col" className={th}>หมดอายุ</th><th scope="col" className={th}>เปิดดู</th><th scope="col" className={th}>สถานะ</th></tr></thead>
          <tbody>
            {shown.map((g) => (
              <tr key={g.slug}>
                <td className={`${td} font-mono`}>{g.slug}</td>
                <td className={td}><Badge bg={GIFT_TYPE_BG[g.type]}>{GIFT_TYPE_TH[g.type]}</Badge></td>
                <td className={td}>{g.plan}</td>
                <td className={`${td} whitespace-nowrap`}>{g.created}</td><td className={`${td} whitespace-nowrap`}>{g.expires}</td>
                <td className={td}>{g.opened ? "เปิดแล้ว" : "ยังไม่เปิด"}</td>
                <td className={td}><Badge bg={GIFT_BG[g.status]}>{GIFT_TH[g.status]}</Badge></td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
      <p className="mt-3 text-xs text-ink-soft">เนื้อหา ชื่อผู้ส่ง/ผู้รับ รูป และเสียงเป็นข้อมูลส่วนตัว หน้านี้จึงไม่แสดง และไม่ลิงก์ไปเปิดดู (การเปิดจะถูกนับเป็นผู้รับเปิดแล้ว)</p>
    </Panel>
  );
}

// ---------------------------------------------------------------- reports
export interface ReportView { id: string; title: string; reports: number; likes: number; hidden: boolean; created: string }

export function ReportsTable({ rows, canEdit }: { rows: ReportView[]; canEdit: boolean }) {
  const { pending, busy, msg, run } = useAdminAction();
  return (
    <Panel title="รายงานจากตู้โชว์เค้ก" sub="รายงานครบ 3 บัญชีจะซ่อนอัตโนมัติ">
      {rows.length === 0 ? <Empty text="ยังไม่มีรายงาน" /> : (
        <TableWrap min="min-w-[560px]">
          <thead><tr><th scope="col" className={th}>ชื่อเค้ก</th><th scope="col" className={th}>วันที่ลง</th><th scope="col" className={`${th} text-right`}>รายงาน</th><th scope="col" className={`${th} text-right`}>หัวใจ</th><th scope="col" className={th}>สถานะ</th>{canEdit && <th scope="col" className={th}>จัดการ</th>}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className={`${td} font-bold`}>{r.title}</td><td className={`${td} whitespace-nowrap`}>{r.created}</td>
                <td className={`${td} text-right font-bold`}>{r.reports}</td><td className={`${td} text-right`}>{r.likes}</td>
                <td className={td}><Badge bg={r.hidden ? "bg-pink" : "bg-butter"}>{r.hidden ? "ซ่อนแล้ว" : "รอตรวจ"}</Badge></td>
                {canEdit && (
                  <td className={td}>
                    <div className="flex gap-2">
                      <ActionChip busy={busy === `hidden:${r.id}`} disabled={pending} onClick={async () => await confirmAction(`${r.hidden ? "แสดงอีกครั้งในตู้โชว์สาธารณะ" : "ซ่อนจากตู้โชว์"} “${r.title}” หรือไม่?`) && run(`hidden:${r.id}`, () => setHidden(r.id, !r.hidden))}>{r.hidden ? "คืนการแสดง" : "ซ่อน"}</ActionChip>
                      <ActionChip busy={busy === `clear:${r.id}`} disabled={pending || !r.reports} onClick={async () => await confirmAction(`ล้างรายงานของ “${r.title}” โดยคงสถานะการแสดงเดิมหรือไม่?`) && run(`clear:${r.id}`, () => clearReports(r.id))}>ล้างรายงาน</ActionChip>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
      <p className="mt-3 text-sm" role="status">{msg.error ? <span className="font-semibold text-[#a12540]">{msg.error}</span> : msg.ok}</p>
      {!canEdit && <p className="mt-1 text-xs text-ink-soft">บัญชีนี้ดูได้อย่างเดียว</p>}
    </Panel>
  );
}
