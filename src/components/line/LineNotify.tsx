"use client";
import { useEffect, useState } from "react";
import Link from "@/components/FeedbackLink";
import { useAccount } from "@/lib/account";
import { lineState, setLineSwitch, type LineState, type LineSwitch } from "@/lib/lineNotify";

const LABEL: Record<LineSwitch, string> = {
  gifts: "แจ้งทาง LINE เมื่อผู้รับเปิดหรือตอบกลับ",
  dates: "เตือนวันสำคัญทาง LINE ล่วงหน้า 7 วันและ 1 วัน",
};

const SWITCHES: LineSwitch[] = ["gifts", "dates"];

/**
 * Switches for messages from our LINE account. `quiet` (on /my) shows nothing unless they can be used;
 * without it (on /dates) the component explains what is missing.
 */
export default function LineNotify({ quiet = false }: { quiet?: boolean }) {
  const account = useAccount();
  const id = account && !account.guest ? account.id : null;
  const [state, setState] = useState<LineState | "failed" | null>(null);
  const [busy, setBusy] = useState<LineSwitch | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    let alive = true;
    const load = () => lineState().then((s) => alive && setState(s), () => alive && setState((old) => old ?? "failed"));
    void load();
    // coming back from adding the account as a friend
    const back = () => { if (!document.hidden) void load(); };
    document.addEventListener("visibilitychange", back);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", back);
    };
  }, [id]);

  const note = (body: React.ReactNode) => (quiet ? null : <div className="sticker bg-butter p-4 text-sm">{body}</div>);
  if (account === undefined) return null;
  if (!id) return note(<><p>เข้าสู่ระบบด้วย LINE ก่อน แล้วเราจะเตือนคุณในแชต LINE</p><Link href="/login?next=/dates" className="btn btn-primary mt-3 px-4 py-2">เข้าสู่ระบบ</Link></>);
  if (state === null) return note(<p role="status">กำลังโหลด…</p>);
  if (state === "failed") return note(<p>ตรวจการแจ้งเตือนทาง LINE ไม่ได้ในตอนนี้ ลองโหลดหน้าใหม่อีกครั้ง</p>);
  if (!state.on) return note(<p>การเตือนทาง LINE ยังไม่เปิดให้ใช้</p>);
  if (!state.line) return note(<p>การเตือนใช้ได้กับบัญชีที่เข้าสู่ระบบด้วย LINE เท่านั้น บัญชีที่คุณใช้อยู่เป็นแบบอื่น</p>);

  const change = async (which: LineSwitch, value: boolean) => {
    setBusy(which);
    setError("");
    setState({ ...state, [which]: value }); // right away; put back when it was not saved
    const result = await setLineSwitch(which, value);
    if (result !== "ok") setState({ ...state, friend: result === "failed" });
    if (result === "failed") setError("บันทึกไม่สำเร็จ ลองอีกครั้งนะ");
    setBusy(null);
  };

  return (
    <section aria-label="แจ้งเตือนทาง LINE" className="sticker space-y-2 bg-white p-4 text-sm">
      <h2 className="font-display text-lg font-bold">แจ้งเตือนทาง LINE</h2>
      {!state.friend && (
        <div className="rounded-2xl bg-butter p-3">
          <p>เพิ่ม presentmellow เป็นเพื่อนใน LINE ก่อน แล้วกลับมาเปิดการแจ้งเตือนที่หน้านี้</p>
          <a className="btn mt-2 bg-[var(--brand-line)] px-4 py-2 text-ink" href={state.addUrl} target="_blank" rel="noreferrer">เพิ่มเพื่อนใน LINE</a>
        </div>
      )}
      {SWITCHES.map((which) => (
        <label key={which} className="flex min-h-11 items-center gap-3 font-bold">
          <input type="checkbox" className="size-5 shrink-0" checked={state[which]} disabled={!!busy || (!state.friend && !state[which])}
            onChange={(e) => void change(which, e.target.checked)} />
          {LABEL[which]}
        </label>
      ))}
      {error && <p role="alert" className="alert-error">{error}</p>}
      {quiet && <Link href="/dates" className="inline-flex min-h-11 items-center underline">ใส่วันสำคัญ</Link>}
    </section>
  );
}
