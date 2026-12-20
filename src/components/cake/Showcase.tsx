"use client";

import Link from "@/components/FeedbackLink";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import Header from "../Header";
import { ensureUser, publicMediaUrl, supabase } from "@/lib/supabase";
import { normalizeCake, type CakeDoc } from "@/lib/cake";

const CakeScene = dynamic(() => import("./CakeScene"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-ink-soft">กำลังหยิบเค้กออกจากตู้…</div>,
});

/** thumb is a storage path inside the gift-media bucket */
interface Entry { id: string; title: string; thumb: string; likes: number; liked: boolean; mine: boolean }

export default function Showcase() {
  const [sort, setSort] = useState<"top" | "new">("top");
  const [list, setList] = useState<Entry[] | null>(null);
  const [open, setOpen] = useState<{ entry: Entry; design: CakeDoc | null } | null>(null);
  const [reported, setReported] = useState<Set<string>>(new Set());
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(async () => {
    setLoadFailed(false);
    const { data, error } = await supabase().rpc("showcase_list", { p_sort: sort, p_limit: 60, p_offset: 0 });
    // a failed request is not an empty showcase: keep the list unknown and offer a retry
    if (error) return setLoadFailed(true);
    setList((data as Entry[]) ?? []);
  }, [sort]);
  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect -- async fetch
  }, [load]);

  const view = async (e: Entry) => {
    setOpen({ entry: e, design: null });
    const { data } = await supabase().rpc("showcase_get", { p_id: e.id });
    const d = data as { design: CakeDoc } | null;
    setOpen({ entry: e, design: d ? normalizeCake(d.design) : null });
  };

  const like = async (e: Entry) => {
    await ensureUser();
    const on = !e.liked;
    const patch = (x: Entry) => (x.id === e.id ? { ...x, liked: on, likes: x.likes + (on ? 1 : -1) } : x);
    setList((l) => l?.map(patch) ?? l);
    setOpen((o) => (o && o.entry.id === e.id ? { ...o, entry: patch(o.entry) } : o));
    const { data } = await supabase().rpc("showcase_like", { p_id: e.id, p_on: on });
    const r = data as { likes: number } | null;
    if (r) {
      const fix = (x: Entry) => (x.id === e.id ? { ...x, likes: r.likes } : x);
      setList((l) => l?.map(fix) ?? l);
      setOpen((o) => (o && o.entry.id === e.id ? { ...o, entry: fix(o.entry) } : o));
    }
  };

  const report = async (e: Entry) => {
    if (!confirm("รายงานเค้กนี้ว่าไม่เหมาะสม?")) return;
    await ensureUser();
    await supabase().rpc("showcase_report", { p_id: e.id });
    setReported((s) => new Set(s).add(e.id));
  };

  return (
    <div className="min-h-dvh">
      <Header compact container="max-w-5xl px-4" />
      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold leading-normal">ตู้โชว์เค้ก <span className="text-base font-normal text-ink-soft">{list?.length ?? "…"} ก้อน</span></h1>
            <p className="text-sm text-ink-soft">แตะเค้กเพื่อดูใกล้ ๆ แล้วกดหัวใจให้ก้อนที่ชอบ · โชว์แค่หน้าตาเค้ก ไม่มีข้อความหรือรูปส่วนตัว</p>
          </div>
          <div className="flex gap-2">
            <button className="chip text-sm" aria-pressed={sort === "top"} onClick={() => setSort("top")}>ยอดนิยม</button>
            <button className="chip text-sm" aria-pressed={sort === "new"} onClick={() => setSort("new")}>ล่าสุด</button>
          </div>
        </div>

        {loadFailed && <p role="alert" className="mt-6">โหลดตู้โชว์ไม่สำเร็จ <button className="chip" onClick={() => void load()}>ลองอีกครั้ง</button></p>}

        {!loadFailed && list && list.length === 0 && (
          <div className="sticker mt-8 bg-white p-8 text-center">
            <p className="font-display text-xl font-bold">ตู้ยังว่างอยู่</p>
            <p className="text-sm text-ink-soft">แต่งเค้กแล้วกด “โชว์” ในขั้นส่ง เพื่อเป็นก้อนแรก</p>
          </div>
        )}

        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list?.map((e) => (
            <li key={e.id} className="sticker-sm overflow-hidden bg-white">
              <button className="block w-full" onClick={() => view(e)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={publicMediaUrl(e.thumb)} alt={e.title} loading="lazy" className="aspect-square w-full bg-[#FFF1E6] object-cover" />
              </button>
              <div className="flex items-center justify-between gap-2 px-3 py-2">
                <span className="truncate text-sm font-bold">{e.title}{e.mine && <span className="ml-1 text-xs font-normal text-ink-soft">(ของฉัน)</span>}</span>
                <button className={`-mr-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center px-2 text-sm ${e.liked ? "text-pink-deep" : ""}`} onClick={() => like(e)} aria-pressed={!!e.liked} aria-label={`กดหัวใจ · ${e.likes} หัวใจ`}>{e.liked ? "♥" : "♡"} {e.likes}</button>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-8 text-center">
          <Link href="/cake" className="btn btn-primary">แต่งเค้กของคุณมาวางในตู้</Link>
        </div>
      </main>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={() => setOpen(null)}>
          <div className="sticker w-full max-w-lg overflow-hidden bg-white" onClick={(ev) => ev.stopPropagation()}>
            <div className="h-[58dvh] max-h-[520px]" style={{ background: open.design?.background ?? "#FFF1E6" }}>
              {open.design ? <CakeScene doc={open.design} autoRotate className="h-full w-full" /> : <p className="grid h-full place-items-center text-sm">กำลังโหลด…</p>}
            </div>
            <div className="flex items-center justify-between gap-2 p-3">
              <b className="truncate">{open.entry.title}</b>
              <div className="flex shrink-0 gap-2">
                <button className={`chip text-sm ${open.entry.liked ? "bg-pink" : ""}`} onClick={() => like(open.entry)}>{open.entry.liked ? "♥" : "♡"} {open.entry.likes}</button>
                {!open.entry.mine && (
                  <button className="chip text-xs" disabled={reported.has(open.entry.id)} onClick={() => report(open.entry)}>{reported.has(open.entry.id) ? "รายงานแล้ว" : "รายงาน"}</button>
                )}
                <button className="chip text-sm" onClick={() => setOpen(null)}>ปิด</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
