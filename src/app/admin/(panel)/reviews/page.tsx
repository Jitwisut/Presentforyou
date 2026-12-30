import { ErrorPanel, PageTitle } from "@/components/admin/ui";
import { ReviewsTable } from "@/components/admin/Reviews";
import { listing, pageSize, Paging, type Search } from "@/components/admin/Paging";
import { requireAdmin } from "@/lib/adminAuth";
import { loadReviews } from "@/lib/adminData";
import { fmtDay } from "@/lib/adminLabels";

export default async function Page({ searchParams }: { searchParams: Search }) {
  const query = listing(await searchParams, "/admin/reviews");
  const admin = await requireAdmin({ page: true });
  const r = await loadReviews(pageSize + 1, query.start, query.filter);
  return (
    <>
      <PageTitle title="รีวิว" sub="รีวิวจากคนที่ส่งของขวัญแล้ว แสดงบนเว็บหลังจากกดเผยแพร่" />
      {r.ok && <Paging query={query} length={r.data.length} />}
      {r.ok ? <ReviewsTable canEdit={admin.role === "owner"} rows={r.data.slice(0, pageSize).map(x => ({ ...x, date: fmtDay(x.updated) }))} /> : <ErrorPanel message={r.error} />}
    </>
  );
}
