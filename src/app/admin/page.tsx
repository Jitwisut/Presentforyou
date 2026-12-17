import Link from "next/link";
import { Badge, Panel, PageTitle, TableWrap, td, th } from "@/components/admin/ui";
import {
  GIFT_TYPE_BG, GIFT_TYPE_TH, KPIS, ORDERS, ORDER_STATUS_BG, ORDER_STATUS_TH, REVENUE_30, TODO, TYPE_SHARE, baht,
} from "@/lib/adminMock";

export default function AdminDashboard() {
  const maxRev = Math.max(...REVENUE_30);
  const maxType = Math.max(...TYPE_SHARE.map((t) => t.count));
  return (
    <>
      <PageTitle title="ภาพรวม" sub="สรุป 30 วันล่าสุด · อัปเดต 18 ธ.ค. 2026" />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {KPIS.map((k) => (
          <div key={k.label} className={`sticker min-w-0 p-3 sm:p-4 ${k.bg}`}>
            <div className="text-xs font-semibold sm:text-sm">{k.label}</div>
            <div className="font-display mt-1 text-2xl font-bold sm:text-3xl">{k.value}</div>
            <div className="mt-1 text-xs font-bold">
              <span aria-hidden="true">{k.up ? "▲" : "▼"}</span> {k.delta} <span className="font-normal text-ink-soft">จากเดือนก่อน</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <Panel title="รายได้รายวัน" sub={`รวม ${baht(REVENUE_30.reduce((a, b) => a + b, 0))}`} className="lg:col-span-3">
          <div role="img" aria-label={`กราฟแท่งรายได้ 30 วัน สูงสุด ${baht(maxRev)}`} className="flex h-44 items-end gap-[3px]">
            {REVENUE_30.map((v, i) => (
              <div
                key={i}
                title={`วันที่ ${i + 1}: ${baht(v)}`}
                className={`min-w-0 flex-1 rounded-t-md border-2 border-ink ${i === REVENUE_30.length - 1 ? "bg-pink-deep" : "bg-lilac"}`}
                style={{ height: `${Math.max(6, (v / maxRev) * 100)}%` }}
              />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-ink-soft"><span>19 พ.ย.</span><span>วันนี้</span></div>
        </Panel>

        <Panel title="ของขวัญตามประเภท" sub="สร้างในเดือนนี้" className="lg:col-span-2">
          <ul className="space-y-2.5">
            {TYPE_SHARE.map((t) => (
              <li key={t.type} className="text-sm">
                <div className="mb-1 flex justify-between gap-2"><span className="min-w-0 truncate">{GIFT_TYPE_TH[t.type]}</span><b>{t.count}</b></div>
                <div className="h-3 rounded-full border-2 border-ink bg-white">
                  <div className={`h-full rounded-full ${GIFT_TYPE_BG[t.type]}`} style={{ width: `${(t.count / maxType) * 100}%`, boxShadow: "inset 0 0 0 1px var(--ink)" }} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <Panel title="ออเดอร์ล่าสุด" className="lg:col-span-3">
          <TableWrap min="min-w-[420px]">
            <thead><tr><th className={th}>รายการ</th><th className={th}>สินค้า</th><th className={`${th} text-right`}>ยอด</th><th className={th}>สถานะ</th></tr></thead>
            <tbody>
              {ORDERS.slice(0, 5).map((o) => (
                <tr key={o.id}>
                  <td className={td}><div className="font-bold">{o.id}</div><div className="text-xs text-ink-soft">{o.at}</div></td>
                  <td className={td}>{o.product}<div className="text-xs text-ink-soft">{o.plan}</div></td>
                  <td className={`${td} text-right font-bold`}>{baht(o.amount)}</td>
                  <td className={td}><Badge bg={ORDER_STATUS_BG[o.status]}>{ORDER_STATUS_TH[o.status]}</Badge></td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Link href="/admin/orders" className="mt-3 inline-block text-sm font-bold underline">ดูออเดอร์ทั้งหมด</Link>
        </Panel>

        <Panel title="ต้องจัดการ" className="lg:col-span-2">
          <ul className="space-y-2">
            {TODO.map((t) => (
              <li key={t.text}>
                <Link href={t.href} className={`sticker-sm flex min-h-11 items-center justify-between gap-2 px-3 py-2 text-sm font-semibold ${t.bg}`}>
                  <span className="min-w-0">{t.text}</span><span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-2xl border-2 border-ink bg-mint p-3 text-sm">
            <b>ช่วงนี้เปิดให้ใช้ฟรี</b>
            <p className="mt-1 text-ink-soft">เปิด/ปิดโหมดฟรีได้ที่ <Link href="/admin/payments" className="font-bold underline">บัญชีรับเงิน</Link></p>
          </div>
        </Panel>
      </div>
    </>
  );
}
