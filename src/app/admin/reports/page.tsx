import { PageTitle } from "@/components/admin/ui";
import { ReportsTable } from "@/components/admin/Tables";

export default function Page() {
  return (<><PageTitle title="รายงานเนื้อหา" sub="เนื้อหาที่ผู้ใช้กดรายงานจากตู้โชว์สาธารณะ" /><ReportsTable /></>);
}
