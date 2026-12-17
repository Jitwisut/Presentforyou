import { ErrorPanel, PageTitle } from "@/components/admin/ui";
import { ReportsTable } from "@/components/admin/Tables";
import { requireAdmin } from "@/lib/adminAuth";
import { loadReports } from "@/lib/adminData";
import { fmtDay } from "@/lib/adminLabels";

export default async function Page() {
  const admin = await requireAdmin({ page: true });
  const r = await loadReports();
  return (
    <>
      <PageTitle title="รายงานเนื้อหา" sub="เนื้อหาที่ผู้ใช้กดรายงานจากตู้โชว์สาธารณะ" />
      {r.ok ? <ReportsTable canEdit={admin.role === "owner"} rows={r.data.map((x) => ({ ...x, created: fmtDay(x.created) }))} /> : <ErrorPanel message={r.error} />}
    </>
  );
}
