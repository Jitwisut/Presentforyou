import Link from "@/components/FeedbackLink";
import DataTable from "@/components/DataTable";
import { Badge, ErrorPanel, Panel, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/adminAuth";
import { countPendingReviews, loadDashboard, loadOrders, loadPayments } from "@/lib/adminData";
import { GIFT_TYPE_BG, GIFT_TYPE_TH, PLAN_NAME, baht, fmtTime, pctChange } from "@/lib/adminLabels";
import { livePaymentConfig } from "@/lib/payments";

const ORDER_TH = { paid: "ตรวจสลิปแล้ว", waiting: "รอสลิป", retry: "สลิปยังไม่ผ่าน", expired: "หมดเวลา" } as const;
const ORDER_BG = { paid: "bg-mint", waiting: "bg-butter", retry: "bg-pink", expired: "bg-white" } as const;

export default async function AdminDashboard() {
  await requireAdmin({ page: true });
  const [dash, orders, pay, config, reviews] = await Promise.all([loadDashboard(), loadOrders(5), loadPayments(), livePaymentConfig(), countPendingReviews()]);
  if (!dash.ok) return (<><PageTitle title="ภาพรวม" /><ErrorPanel message={dash.error} /></>);
  const d = dash.data;
  const maxRev = Math.max(1, ...d.revenue30);
  const maxType = Math.max(1, ...d.byType.map((t) => t.count));
  const kpis = [
    { label: "รายได้เดือนนี้", value: baht(d.revenueMonth), delta: pctChange(d.revenueMonth, d.revenuePrev), bg: "bg-mint", up: d.revenueMonth >= d.revenuePrev },
    { label: "ออเดอร์ที่ชำระแล้ว", value: String(d.ordersMonth), delta: pctChange(d.ordersMonth, d.ordersPrev), bg: "bg-butter", up: d.ordersMonth >= d.ordersPrev },
    { label: "ของขวัญที่ส่งเดือนนี้", value: d.sentMonth.toLocaleString("th-TH"), delta: pctChange(d.sentMonth, d.sentPrev), bg: "bg-pink", up: d.sentMonth >= d.sentPrev },
    { label: "ผู้รับเปิดดูแล้ว", value: d.sentTotal ? `${Math.round((d.opened / d.sentTotal) * 100)}%` : "—", delta: `${d.opened}/${d.sentTotal}`, bg: "bg-sky", up: null },
  ];
  const noAccount = pay.ok && !pay.data.accounts.some((a) => a.primary && a.active);
  const todo = [
    d.pendingOrders > 0 && { text: `ออเดอร์รอสลิป ${d.pendingOrders} รายการ`, href: "/admin/orders", bg: "bg-butter" },
    d.reportsOpen > 0 && { text: `รายงานเนื้อหาที่ต้องดู ${d.reportsOpen} รายการ`, href: "/admin/reports", bg: "bg-pink" },
    reviews.ok && reviews.data > 0 && { text: `รีวิวรออ่าน ${reviews.data} รายการ`, href: "/admin/reviews", bg: "bg-sky" },
    noAccount && { text: "ยังไม่ได้ตั้งบัญชีรับเงินหลัก", href: "/admin/payments", bg: "bg-lilac" },
  ].filter(Boolean) as { text: string; href: string; bg: string }[];
  const total30 = d.revenue30.reduce((a, b) => a + b, 0);

  return (
    <>
      <PageTitle title="ภาพรวม" sub="เวลาไทย · รายเดือนเทียบกับเดือนก่อน" />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className={`sticker min-w-0 p-3 sm:p-4 ${k.bg}`}>
            <div className="text-xs font-semibold sm:text-sm">{k.label}</div>
            <div className="font-display mt-1 text-2xl font-bold sm:text-3xl">{k.value}</div>
            <div className="mt-1 text-xs font-bold">
              {k.up !== null && <span aria-hidden="true">{k.up ? "▲" : "▼"} </span>}{k.delta}
              {k.up !== null && <span className="font-normal text-ink-soft"> จากเดือนก่อน</span>}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <Panel title="รายได้รายวัน" sub={`30 วันล่าสุด รวม ${baht(total30)}`} className="lg:col-span-3">
          {total30 === 0 ? <p className="py-4 text-center text-ink-soft">ยังไม่มีรายได้ใน 30 วันที่ผ่านมา</p> : <>
          <div role="img" aria-label={`กราฟแท่งรายได้ 30 วัน รวม ${baht(total30)}`} className="flex h-44 items-end gap-[3px]">
            {d.revenue30.map((v, i) => (
              <div key={i} title={`${30 - i - 1 === 0 ? "วันนี้" : `${30 - i - 1} วันที่แล้ว`}: ${baht(v)}`}
                className={`min-w-0 flex-1 rounded-t-md border-2 border-ink ${i === d.revenue30.length - 1 ? "bg-pink-deep" : "bg-lilac"}`}
                style={{ height: `${Math.max(v ? 6 : 2, (v / maxRev) * 100)}%` }} />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-ink-soft"><span>29 วันที่แล้ว</span><span>วันนี้</span></div>
          </>}
          <details><summary className="cursor-pointer py-3">ดูยอดรายวันตามเวลาไทย</summary>
            <table className="w-full"><thead><tr><th scope="col">วันที่</th><th scope="col">รายได้</th></tr></thead>
              <tbody>{d.revenue30.map((v, i) => <tr key={i}><th scope="row">{new Date(d.asOf - (29 - i) * 86400000).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok" })}</th><td className="text-center">{baht(v)}</td></tr>)}</tbody>
            </table>
          </details>
        </Panel>

        <Panel title="ของขวัญตามประเภท" sub="ส่งในเดือนนี้" className="lg:col-span-2">
          {d.byType.length === 0 ? <p className="text-sm text-ink-soft">เดือนนี้ยังไม่มีของขวัญที่ส่ง</p> : (
            <ul className="space-y-2.5">
              {d.byType.map((t) => (
                <li key={t.type} className="text-sm">
                  <div className="mb-1 flex justify-between gap-2"><span className="min-w-0 truncate">{GIFT_TYPE_TH[t.type] ?? t.type}</span><b>{t.count}</b></div>
                  <div className="h-3 rounded-full border-2 border-ink bg-white">
                    <div className={`h-full rounded-full ${GIFT_TYPE_BG[t.type] ?? "bg-lilac"}`} style={{ width: `${(t.count / maxType) * 100}%`, boxShadow: "inset 0 0 0 1px var(--ink)" }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <Panel title="ออเดอร์ล่าสุด" className="lg:col-span-3">
          {!orders.ok ? <p className="text-sm text-ink-soft">{orders.error}</p> : orders.data.length === 0 ? <p className="text-sm text-ink-soft">ยังไม่มีออเดอร์</p> : (
            <DataTable few caption="ออเดอร์ล่าสุด" captionHidden
              columns={[{ label: "รายการ" }, { label: "สินค้า" }, { label: "ยอด", end: true, nowrap: true }, { label: "สถานะ" }]}
              rows={orders.data.map((o) => ({
                key: o.id,
                cells: [
                  <div key="id"><div className="font-mono text-xs">{o.id.slice(0, 8)}</div><div className="text-xs font-normal text-ink-soft">{fmtTime(o.at)}</div></div>,
                  <div key="product">{GIFT_TYPE_TH[o.product]}<div className="text-xs text-ink-soft">{PLAN_NAME[o.plan] ?? o.plan}</div></div>,
                  <b key="amount">{baht(o.amount)}</b>,
                  <Badge key="status" bg={ORDER_BG[o.status]}>{ORDER_TH[o.status]}</Badge>,
                ],
              }))} />
          )}
          <Link href="/admin/orders" className="mt-3 inline-block text-sm font-bold underline">ดูออเดอร์ทั้งหมด</Link>
        </Panel>

        <Panel title="ต้องจัดการ" className="lg:col-span-2">
          {todo.length === 0 ? <p className="text-sm text-ink-soft">ไม่มีเรื่องค้าง</p> : (
            <ul className="space-y-2">
              {todo.map((t) => (
                <li key={t.text}>
                  <Link href={t.href} className={`sticker-sm flex min-h-11 items-center justify-between gap-2 px-3 py-2 text-sm font-semibold ${t.bg}`}>
                    <span className="min-w-0">{t.text}</span><span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className={`mt-4 rounded-2xl border-2 border-ink p-3 text-sm ${config ? "bg-mint" : "bg-butter"}`}>
            <b>{config ? "ระบบรับชำระเงินเปิดอยู่" : "ยังไม่รับชำระเงิน"}</b>
            <p className="mt-1 text-ink-soft">{config ? "ผู้ซื้อเห็น QR ของบัญชีหลัก" : "แพ็กเกจที่ต้องจ่ายจะยังซื้อไม่ได้"} · ตั้งค่าที่ <Link href="/admin/payments" className="font-bold underline">บัญชีรับเงิน</Link></p>
          </div>
        </Panel>
      </div>
    </>
  );
}
