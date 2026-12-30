"use client";
import { useCallback, useEffect, useState } from "react";
import { confirmAction } from "@/components/ConfirmModal";
import { useAccount } from "@/lib/account";
import { DAYS_BEFORE, MAX_DATES, MONTHS_TH, bangkokToday, daysIn, daysUntil, type ImportantDate } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import LineNotify from "./LineNotify";

export default function Dates() {
  const account = useAccount();
  const id = account && !account.guest ? account.id : null;
  const [rows, setRows] = useState<ImportantDate[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [title, setTitle] = useState("");
  const [month, setMonth] = useState(1);
  const [day, setDay] = useState(1);
  const [before, setBefore] = useState(3);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [today] = useState(() => bangkokToday());

  const load = useCallback(async () => {
    const { data, error } = await supabase().from("important_dates").select("id,title,month,day,days_before");
    setFailed(!!error);
    if (!error) setRows(data as ImportantDate[]);
  }, []);
  useEffect(() => {
    // async fetch from Supabase; state is set after the network round-trip
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (id) void load();
  }, [id, load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !title.trim()) return;
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase().from("important_dates").insert({ title: title.trim(), month, day, days_before: before });
      if (error) return setError(error.message === "too_many_dates" ? `เก็บได้ไม่เกิน ${MAX_DATES} วัน ลบวันที่ไม่ใช้ออกก่อนนะ` : "บันทึกไม่สำเร็จ ลองอีกครั้งนะ");
      setTitle("");
      await load();
    } catch {
      setError("เชื่อมต่อไม่สำเร็จ ลองอีกครั้งนะ");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row: ImportantDate) => {
    if (!await confirmAction(`ลบ “${row.title}” และเลิกเตือน?`)) return;
    setError("");
    const { error } = await supabase().from("important_dates").delete().eq("id", row.id);
    if (error) return setError("ลบไม่สำเร็จ ลองอีกครั้งนะ");
    setRows((all) => all?.filter((x) => x.id !== row.id) ?? null);
  };

  const list = rows?.map((row) => ({ ...row, left: daysUntil(row.month, row.day, today) })).sort((a, b) => a.left - b.left);
  return (
    <>
      <LineNotify show={["dates", "gifts"]} />
      {id && (
        <>
          <form onSubmit={add} className="sticker space-y-3 bg-white p-4">
            <h2 className="font-display text-lg font-bold">เพิ่มวันสำคัญ</h2>
            <label className="block text-sm">ชื่อวัน
              <input className="field" maxLength={60} required placeholder="เช่น วันเกิดแม่" value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">วันที่
                <select className="field" value={day} onChange={(e) => setDay(Number(e.target.value))}>
                  {Array.from({ length: daysIn(month) }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                </select>
              </label>
              <label className="block text-sm">เดือน
                <select className="field" value={month} onChange={(e) => {
                  const next = Number(e.target.value);
                  setMonth(next);
                  setDay((d) => Math.min(d, daysIn(next)));
                }}>
                  {MONTHS_TH.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
                </select>
              </label>
            </div>
            <label className="block text-sm">เตือนล่วงหน้า
              <select className="field" value={before} onChange={(e) => setBefore(Number(e.target.value))}>
                {DAYS_BEFORE.map((n) => <option key={n} value={n}>{n} วัน</option>)}
              </select>
            </label>
            <button className="btn btn-primary w-full" disabled={busy || !title.trim()} aria-busy={busy}>{busy ? "กำลังบันทึก…" : "บันทึกวันนี้ไว้"}</button>
          </form>
          {error && <p role="alert" className="alert-error">{error}</p>}
          {failed && <p role="alert" className="alert-error">โหลดวันสำคัญไม่สำเร็จ <button className="chip" onClick={() => void load()}>ลองอีกครั้ง</button></p>}
          {list?.length === 0 && <p className="text-center text-ink-soft">ยังไม่มีวันที่บันทึกไว้</p>}
          <ul className="space-y-3">
            {list?.map((row) => (
              <li key={row.id} className="sticker-sm flex items-center justify-between gap-3 bg-white p-3">
                <div className="min-w-0">
                  <p className="break-words font-bold">{row.title}</p>
                  <p className="text-sm text-ink-soft">{row.day} {MONTHS_TH[row.month - 1]} · {row.left ? `อีก ${row.left} วัน` : "วันนี้"} · เตือนล่วงหน้า {row.days_before} วัน</p>
                </div>
                <button className="chip btn-danger shrink-0 text-sm" aria-label={`ลบ ${row.title}`} onClick={() => void remove(row)}>ลบ</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
