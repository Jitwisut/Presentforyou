import Link from "@/components/FeedbackLink";

export const pageSize = 50;
export type Search = Promise<Record<string, string | string[] | undefined>>;

export function listing(raw: Awaited<Search>, path: string) {
  const page = Math.min(100000, Math.max(1, Math.trunc(Number(raw.page)) || 1));
  const filter = typeof raw.status === "string" ? raw.status : "";
  const q = typeof raw.q === "string" ? raw.q.trim().slice(0, 36) : "";
  const url = (n: number) => path + "?" + new URLSearchParams({ page: String(n), status: filter, q });
  return { start: (page - 1) * pageSize, page, filter, q, url, path };
}

export function Paging({ query, length }: { query: ReturnType<typeof listing>; length: number }) {
  const { start, page, url, path, q, filter } = query;
  return <nav aria-label="หน้ารายการ" className="my-4 flex flex-wrap items-center gap-3 text-sm">
    <span>{length ? `รายการ ${start + 1}–${start + Math.min(length, pageSize)}` : "ไม่พบรายการในหน้านี้"}</span>
    {page > 1 && <Link className="chip" href={url(page - 1)}>ย้อนกลับ</Link>}
    {length > pageSize && <Link className="chip" href={url(page + 1)}>ถัดไป</Link>}
    {(q || filter || page > 1) && <Link href={path} className="underline">ล้างตัวกรอง</Link>}
  </nav>;
}
