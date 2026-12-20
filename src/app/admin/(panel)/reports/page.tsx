import { ErrorPanel, PageTitle } from "@/components/admin/ui";
import { ReportsTable } from "@/components/admin/Tables";
import { requireAdmin } from "@/lib/adminAuth";
import { loadReports } from "@/lib/adminData";
import { fmtDay } from "@/lib/adminLabels";

import { listing, pageSize, Paging, type Search } from "@/components/admin/Paging";

export default async function Page({ searchParams }: { searchParams: Search }) {
  const query = listing(await searchParams, "/admin/reports");
  const admin = await requireAdmin({ page: true });
  const r = await loadReports(pageSize + 1, query.start);
  return (
    <>
      <PageTitle title="รายงานเนื้อหา" sub="เนื้อหาที่ผู้ใช้กดรายงานจากตู้โชว์สาธารณะ" />
      {r.ok && <Paging query={query} length={r.data.length} />}
      {r.ok ? <ReportsTable canEdit={admin.role === "owner"} rows={r.data.slice(0, pageSize).map((x) => ({ ...x, created: fmtDay(x.created) }))} /> : <ErrorPanel message={r.error} />}
    </>
  );
}
