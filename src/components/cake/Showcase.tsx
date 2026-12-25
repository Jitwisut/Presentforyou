"use client";
import { confirmAction } from "@/components/ConfirmModal";
import Modal from "@/components/Modal";

import Link from "@/components/FeedbackLink";
import { useCallback, useEffect, useRef, useState } from "react";
import { Scene as CakeScene } from "./LazyScene";
import { ensureUser, publicMediaUrl, supabase } from "@/lib/supabase";
import { normalizeCake, type CakeDoc } from "@/lib/cake";


/** thumb is a storage path inside the gift-media bucket */
interface Entry { id: string; title: string; thumb: string; likes: number; liked: boolean; mine: boolean }

export default function Showcase() {
  const [sort, setSort] = useState<"top" | "new">("top");
  const [list, setList] = useState<Entry[] | null>(null);
  const [open, setOpen] = useState<{ entry: Entry; design: CakeDoc | null } | null>(null);
  const [reported, setReported] = useState<Set<string>>(new Set());
  const [loadFailed, setLoadFailed] = useState(false);

  const request = useRef(0);
  const latestList = useRef(0);
  const [detailError, setDetailError] = useState(false);
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const lock = useRef(false);

  const load = useCallback(async () => {
    const id = ++latestList.current;
    setLoadFailed(false);
    setList(null);
    const { data, error } = await supabase().rpc("showcase_list", { p_sort: sort, p_limit: 60, p_offset: 0 });
    if (id !== latestList.current) return;
    if (error) return setLoadFailed(true);
    setList((data as Entry[]) ?? []);
  }, [sort]);
  useEffect(() => {
    void load(); // eslint-disable-line react-hooks/set-state-in-effect -- load the selected sort
  }, [load]);

  const closeView = () => {
    request.current++;
    setOpen(null);
  };
  const view = async (entry: Entry) => {
    const id = ++request.current;
    setDetailError(false);
    setNotice("");
    setOpen({ entry, design: null });
    try {
      const { data, error } = await supabase().rpc("showcase_get", { p_id: entry.id });
      if (id !== request.current) return;
      if (error || !data?.design) throw new Error();
      const design = normalizeCake(data.design);
      setOpen(current => current && { ...current, design });
    } catch {
      if (id === request.current) setDetailError(true);
    }
  };

  const act = async (entry: Entry, action: "like" | "report") => {
    if (lock.current || (action === "report" && !await confirmAction("รายงานเค้กนี้ว่าไม่เหมาะสม?"))) return;
    lock.current = true;
    setPending(true);
    setNotice("");
    try {
      await ensureUser();
      const on = !entry.liked;
      const { data, error } = action === "report"
        ? await supabase().rpc("showcase_report", { p_id: entry.id })
        : await supabase().rpc("showcase_like", { p_id: entry.id, p_on: on });
      if (error || !data) throw new Error();
      if (action === "report") setReported(previous => new Set(previous).add(entry.id));
      else {
        const update = (item: Entry) => item.id === entry.id ? { ...item, liked: on, likes: data.likes } : item;
        setList(items => items?.map(update) ?? items);
        setOpen(current => current && { ...current, entry: update(current.entry) });
      }
    } catch {
      setNotice("ยืนยันผลไม่ได้ ลองอีกครั้งนะ");
    } finally {
      lock.current = false;
      setPending(false);
    }
  };
  const like = (entry: Entry) => act(entry, "like");
  const report = (entry: Entry) => act(entry, "report");

  return (
    <div className="min-h-dvh">
      <div className="mx-auto max-w-5xl px-4 py-6">
        {notice && !open && <p role="alert" className="alert-error">{notice}</p>}
        {!list && !loadFailed && <p role="status">กำลังโหลดตู้โชว์…</p>}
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

        {loadFailed && <p role="alert" className="alert-error mt-6">โหลดตู้โชว์ไม่สำเร็จ <button className="chip" onClick={() => void load()}>ลองอีกครั้ง</button></p>}

        {!loadFailed && list && list.length === 0 && (
          <div className="sticker mt-8 bg-white p-8 text-center">
            <p className="font-display text-xl font-bold">ตู้ยังว่างอยู่</p>
            <p className="text-sm text-ink-soft">แต่งเค้กแล้วกด “โชว์” ในขั้นส่ง เพื่อเป็นก้อนแรก</p>
          </div>
        )}

        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list?.map((e) => (
            <li key={e.id} className="sticker-sm overflow-hidden bg-white">
              <button className="block w-full" onClick={event => { event.currentTarget.focus({ preventScroll: true }); void view(e); }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img onError={event => { if (!event.currentTarget.src.endsWith("/products/cake.webp")) event.currentTarget.src = "/products/cake.webp"; }} src={publicMediaUrl(e.thumb)} alt={e.title} loading="lazy" className="aspect-square w-full bg-[#FFF1E6] object-cover" />
              </button>
              <div className="flex items-center justify-between gap-2 px-3 py-2">
                <span className="min-w-0 text-sm font-bold [overflow-wrap:anywhere]">{e.title}{e.mine && <span className="ml-1 text-xs font-normal text-ink-soft">(ของฉัน)</span>}</span>
                <button className={`-mr-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center px-2 text-sm ${e.liked ? "text-ink bg-pink" : ""}`} disabled={pending} onClick={() => like(e)} aria-pressed={!!e.liked} aria-label={`กดหัวใจ · ${e.likes.toLocaleString("th-TH")} หัวใจ`}>{e.liked ? "♥" : "♡"} {e.likes.toLocaleString("th-TH")}</button>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-8 text-center">
          <Link href="/cake" className="btn btn-primary">แต่งเค้กของคุณมาวางในตู้</Link>
        </div>
      </div>

      {open && (
        <Modal title="รายละเอียดเค้ก" close={closeView}><div className="fixed inset-0 z-50 flex items-center-safe justify-center bg-ink/50 p-4" onClick={closeView}>
          <div className="sticker w-full max-w-lg overflow-hidden bg-white" onClick={(ev) => ev.stopPropagation()}>
            <div className="h-[58dvh] max-h-[520px]" style={{ background: open.design?.background ?? "#FFF1E6" }}>
              {detailError ? <div role="alert" className="alert-error grid h-full place-content-center gap-3">โหลดเค้กไม่ได้<button className="btn btn-ghost" onClick={() => view(open.entry)}>ลองอีกครั้ง</button></div> : open.design ? <CakeScene doc={open.design} autoRotate className="h-full w-full" /> : <p className="grid h-full place-items-center text-sm">กำลังโหลด…</p>}
            </div>
            {notice && <p role="alert" className="alert-error">{notice}</p>}
            <div className="grid gap-2 p-3">
              <b className="[overflow-wrap:anywhere]">{open.entry.title}</b>
              <div className="flex shrink-0 gap-2">
                <button className={`chip text-sm ${open.entry.liked ? "bg-pink" : ""}`} disabled={pending} aria-pressed={open.entry.liked} aria-label={`กดหัวใจ · ${open.entry.likes.toLocaleString("th-TH")} หัวใจ`} onClick={() => like(open.entry)}>{open.entry.liked ? "♥" : "♡"} {open.entry.likes.toLocaleString("th-TH")}</button>
                {!open.entry.mine && (
                  <button className="chip text-xs" disabled={pending || reported.has(open.entry.id)} onClick={() => report(open.entry)}>{reported.has(open.entry.id) ? "รายงานแล้ว" : "รายงาน"}</button>
                )}
                <button className="chip text-sm" onClick={closeView}>ปิด</button>
              </div>
            </div>
          </div>
        </div></Modal>
      )}
    </div>
  );
}
