import { ErrorPanel, PageTitle } from "@/components/admin/ui";
import { OrdersTable } from "@/components/admin/Tables";
import { requireAdmin } from "@/lib/adminAuth";
import { loadOrders } from "@/lib/adminData";
import { GIFT_TYPE_TH, PLAN_NAME, fmtTime } from "@/lib/adminLabels";

import { listing, pageSize, Paging, type Search } from "@/components/admin/Paging";

export default async function Page({ searchParams }: { searchParams: Search }) {
  const query = listing(await searchParams, "/admin/orders");
  await requireAdmin({ page: true });
  const r = await loadOrders(pageSize + 1, query.start, query.filter, query.q);
  return (
    <>
      <PageTitle title="ออเดอร์และการชำระเงิน" sub="รายการโอนพร้อมเพย์ที่ตรวจสลิปผ่าน Slip2Go" />
      <form className="mb-4 flex flex-wrap gap-2">
        <input type="hidden" name="status" value={query.filter} />
        <label className="grow">เลขรายการเต็ม<input key={query.q} className="field" name="q" defaultValue={query.q} maxLength={36} pattern="[a-fA-F0-9]{8}(-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}" title="กรอกเลขรายการ UUID 36 ตัว" /></label>
        <button className="btn btn-primary self-end">ค้นหา</button>
      </form>
      {r.ok && <Paging query={query} length={r.data.length} />}
      {r.ok ? <OrdersTable rows={r.data.slice(0, pageSize).map((o) => ({ id: o.id, at: fmtTime(o.at), product: GIFT_TYPE_TH[o.product], plan: PLAN_NAME[o.plan] ?? o.plan, amount: o.amount, attempts: o.attempts, status: o.status }))} /> : <ErrorPanel message={r.error} />}
    </>
  );
}
