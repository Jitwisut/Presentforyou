import { ErrorPanel, PageTitle } from "@/components/admin/ui";
import { OrdersTable } from "@/components/admin/Tables";
import { requireAdmin } from "@/lib/adminAuth";
import { loadOrders } from "@/lib/adminData";
import { GIFT_TYPE_TH, PLAN_NAME, fmtTime } from "@/lib/adminLabels";

export default async function Page() {
  await requireAdmin({ page: true });
  const r = await loadOrders();
  return (
    <>
      <PageTitle title="ออเดอร์และการชำระเงิน" sub="รายการโอนพร้อมเพย์ที่ตรวจสลิปผ่าน Slip2Go" />
      {r.ok ? <OrdersTable rows={r.data.map((o) => ({ id: o.id, at: fmtTime(o.at), product: GIFT_TYPE_TH[o.product], plan: PLAN_NAME[o.plan] ?? o.plan, amount: o.amount, attempts: o.attempts, status: o.status }))} /> : <ErrorPanel message={r.error} />}
    </>
  );
}
