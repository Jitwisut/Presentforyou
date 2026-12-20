import { ErrorPanel, PageTitle } from "@/components/admin/ui";
import { GiftsTable } from "@/components/admin/Tables";
import { requireAdmin } from "@/lib/adminAuth";
import { loadGifts } from "@/lib/adminData";
import { GIFT_TYPE_TH, PLAN_NAME, fmtDay } from "@/lib/adminLabels";

import { listing, pageSize, Paging, type Search } from "@/components/admin/Paging";

export default async function Page({ searchParams }: { searchParams: Search }) {
  const query = listing(await searchParams, "/admin/gifts");
  await requireAdmin({ page: true });
  const r = await loadGifts(pageSize + 1, query.start, query.filter);
  return (
    <>
      <PageTitle title="ของขวัญทั้งหมด" sub={Object.values(GIFT_TYPE_TH).join(" · ")} />
      {r.ok && <Paging query={query} length={r.data.length} />}
      {r.ok ? <GiftsTable rows={r.data.slice(0, pageSize).map((g) => ({ slug: g.slug, type: g.type, plan: PLAN_NAME[g.plan] ?? g.plan, created: fmtDay(g.created), expires: fmtDay(g.expires), opened: g.opened, status: g.status }))} /> : <ErrorPanel message={r.error} />}
    </>
  );
}
