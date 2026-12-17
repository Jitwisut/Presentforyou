import { PageTitle } from "@/components/admin/ui";
import { OrdersTable } from "@/components/admin/Tables";

export default function Page() {
  return (<><PageTitle title="ออเดอร์และการชำระเงิน" sub="รายการโอนพร้อมเพย์ที่ตรวจสลิปผ่าน Slip2Go" /><OrdersTable /></>);
}
