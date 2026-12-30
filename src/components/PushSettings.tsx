"use client";
import { useEffect, useState } from "react";
import {
  addSpecialDay, pushKey, pushState, pushSupported, removeSpecialDay, setPushKind, specialDays, turnOffPush, turnOnPush,
  type PushKind, type PushState, type SpecialDay,
} from "@/lib/push";

const KINDS: { kind: PushKind; name: string; note: string }[] = [
  { kind: "opened", name: "มีคนเปิดหรือตอบกลับ", note: "เตือนทันทีเมื่อของขวัญที่คุณส่งถูกเปิด หรือมีข้อความตอบกลับ" },
  { kind: "water", name: "รดน้ำต้นไม้", note: "เตือนช่วง 20:00 ถึง 21:00 น. เฉพาะวันที่คุณยังไม่ได้รด อีกคนจะได้เตือนเมื่อติดตั้งและเปิดแจ้งเตือนในเครื่องของเขาเอง" },
  { kind: "dates", name: "วันสำคัญ", note: "เตือนช่วง 9:00 ถึง 10:00 น. ล่วงหน้า 7 วันและ 1 วัน" },
];
const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const daysIn = (month: number) => new Date(Date.UTC(2028, month, 0)).getUTCDate();
const FAILED = "บันทึกไม่สำเร็จ ลองอีกครั้งนะ";
export const DENIED = "เครื่องนี้ยังไม่อนุญาตแจ้งเตือน เปิดได้ในการตั้งค่าของเครื่อง หัวข้อการแจ้งเตือน แล้วกลับมากดอีกครั้ง";

/** On /my: say yes to notifications, choose which, and keep a few special days. Hidden where they cannot work. */
export default function PushSettings({ className = "" }: { className?: string }) {
  const [state, setState] = useState<PushState | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!pushSupported()) return;
    let alive = true;
    (async () => {
      if (!(await pushKey())) return;
      const now = await pushState().catch(() => null);
      if (!alive) return;
      setState(now);
      setReady(true);
    })();
    return () => { alive = false; };
  }, []);

  if (!ready) return null;

  const act = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch {
      setError(FAILED);
    } finally {
      setBusy(false);
    }
  };
  const turnOn = () => act(async () => {
    const now = await turnOnPush();
    if (now === "denied") setError(DENIED);
    else setState(now);
  });

  const choose = (kind: PushKind, on: boolean) => act(async () => {
    const show = (value: boolean) => setState((s) => s && { ...s, [kind]: value });
    show(on); // right away; put back when it was not saved
    await setPushKind(kind, on).catch((e) => { show(!on); throw e; });
  });

  return (
    <section aria-labelledby="push-title" className={`sticker space-y-3 bg-white p-4 ${className}`}>
      <h2 id="push-title" className="font-display text-lg font-bold">แจ้งเตือนในเครื่องนี้</h2>
      {state ? (
        <ul className="space-y-3">
          {KINDS.map(({ kind, name, note }) => (
            <li key={kind}>
              <label className="flex items-start gap-3">
                <input type="checkbox" className="mt-1 size-5 shrink-0" checked={state[kind]} disabled={busy} aria-describedby={`push-${kind}`}
                  onChange={(e) => choose(kind, e.target.checked)} />
                <span className="font-bold">{name}</span>
              </label>
              <p id={`push-${kind}`} className="pl-8 text-sm text-ink-soft">{note}</p>
              {kind === "dates" && state.dates && <Days />}
            </li>
          ))}
        </ul>
      ) : (
        <>
          <p className="text-sm">เลือกได้ทีหลังว่าจะรับอะไรบ้าง ข้อความแจ้งเตือนจะไม่มีชื่อคนหรือเนื้อหาในของขวัญ</p>
          <ul className="list-disc space-y-1 pl-5 text-sm">{KINDS.map((k) => <li key={k.kind}><b>{k.name}</b> {k.note}</li>)}</ul>
          <button type="button" className="btn btn-primary w-full" disabled={busy} aria-busy={busy} onClick={turnOn}>{busy ? "กำลังเปิด…" : "เปิดแจ้งเตือน"}</button>
        </>
      )}
      {error && <p role="alert" className="alert-error text-sm">{error}</p>}
      {state && <button type="button" className="min-h-11 text-sm underline" disabled={busy} onClick={() => act(async () => { await turnOffPush(); setState(null); })}>ปิดแจ้งเตือนทั้งหมดในเครื่องนี้</button>}
    </section>
  );
}

/** The special days of an account. Notifications on a device and LINE messages share the same list. */
export function Days() {
  const [days, setDays] = useState<SpecialDay[] | null>(null);
  const [month, setMonth] = useState(1);
  const [day, setDay] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    specialDays().then((d) => alive && setDays(d)).catch(() => alive && setError("โหลดวันสำคัญไม่ได้ ลองเปิดหน้านี้ใหม่นะ"));
    return () => { alive = false; };
  }, []);
  const act = async (work: () => Promise<SpecialDay[]>) => {
    setBusy(true);
    setError("");
    try {
      setDays(await work());
    } catch {
      setError(FAILED);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-2 space-y-2 pl-8 text-sm">
      <ul className="space-y-1">
        {days?.map((d) => (
          <li key={d.id} className="flex items-center justify-between gap-2 rounded-xl bg-pink/50 pl-3">
            <span className="font-bold">{d.day} {MONTHS[d.month - 1]}</span>
            <button type="button" className="px-3 underline" disabled={busy} aria-label={`ลบ วันที่ ${d.day} ${MONTHS[d.month - 1]}`} onClick={() => act(() => removeSpecialDay(d.id))}>ลบ</button>
          </li>
        ))}
      </ul>
      {days && days.length < 5 && (
        <div className="flex flex-wrap items-end gap-2">
          <label>วันที่
            <select className="field" value={day} onChange={(e) => setDay(Number(e.target.value))}>{Array.from({ length: daysIn(month) }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select>
          </label>
          <label>เดือน
            <select className="field" value={month} onChange={(e) => { const m = Number(e.target.value); setMonth(m); setDay((d) => Math.min(d, daysIn(m))); }}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select>
          </label>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => act(() => addSpecialDay(month, day))}>เพิ่มวัน</button>
        </div>
      )}
      <p className="text-xs text-ink-soft">เก็บแค่วันกับเดือน ไม่ถามว่าเป็นวันอะไร ใส่ได้ 5 วัน</p>
      {error && <p role="alert" className="alert-error">{error}</p>}
    </div>
  );
}
