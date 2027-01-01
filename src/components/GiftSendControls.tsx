"use client";

import Link from "@/components/FeedbackLink";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { FreePackageEndedError, saveErrorText, sendGift, type GiftRow } from "@/lib/gifts";
import { track } from "@/lib/analytics";
import type { Tool } from "@/lib/seo/catalog";
import { ChooseDraft, type DraftConflict } from "./DraftConflict";
import InstallCard from "./InstallCard";
import LineCardButton from "./line/LineCardButton";
import { LIFF_ID } from "@/lib/liff";

import { useSchedule } from "@/lib/useSchedule";
import { valentineMorning } from "@/lib/season";

export function useGiftSend<P>(persist: () => Promise<GiftRow<P>>, setGift: (row: GiftRow<P>) => void) {
  const schedule = useSchedule();
  const inFlight = useRef(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (label: string, action: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(label);
    setError(null);
    try {
      await action();
    } catch (e) {
      console.error(e);
      setError(saveErrorText(e));
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  };

  const send = () => run("send", async () => {
    const unlock = schedule.confirmTime();
    const row = await persist();
    if (row.status !== "draft") return;
    try {
      setGift(await sendGift<P>(row.id, unlock, row.updated_at));
    } catch (e) {
      if (e instanceof FreePackageEndedError) setGift(e.row as GiftRow<P>);
      throw e;
    }
  });

  return { ...schedule, schedule, busy, error, run, send };
}

export function GiftSchedule({ schedule, groupHint, disabled }: {
  schedule: ReturnType<typeof useSchedule>;
  groupHint?: string;
  disabled: boolean;
}) {
  const { when, setWhen, unlockField, setTime, value, failed } = schedule;
  disabled = disabled || !schedule.ready;
  const [minLocal] = useState(() => {
    const d = new Date(Date.now() + 60_000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  });
  const [valentine] = useState(() => valentineMorning(new Date()));
  return (
    <section>
      <h2 className="mb-2 text-sm font-bold">ส่งเมื่อไหร่</h2>
      <div className="flex flex-wrap gap-2">
        <button className="chip" disabled={disabled} aria-pressed={when === "now"} onClick={() => setWhen("now")}>ส่งเลย</button>
        <button className="chip" disabled={disabled} aria-pressed={when === "later"} onClick={() => setWhen("later")}>ตั้งเวลาเปิด</button>
        {valentine && <button className="chip" disabled={disabled} aria-pressed={when === "later" && value === valentine} onClick={() => setTime(valentine)}>14 ก.พ. 9 โมงเช้า</button>}
      </div>
      <div className="mt-2" hidden={when !== "later"}>
        <input value={value} onChange={e => setTime(e.target.value)} ref={unlockField} type="datetime-local" aria-label="วันและเวลาเปิดของขวัญ" className="field" min={minLocal} disabled={disabled} />
        {value && <p role="status" className="mt-2 font-bold">เปิด {new Date(value).toLocaleString("th-TH", { dateStyle: "long", timeStyle: "short" })} ({Intl.DateTimeFormat().resolvedOptions().timeZone})</p>}
        {valentine && value === valentine && <p className="mt-1 text-xs text-ink-soft">อายุลิงก์เริ่มนับจากเวลานี้ แพ็ก Starter เปิดได้ 1 ชั่วโมง จึงควรเลือกเวลาที่เขาว่างเปิดดู</p>}
        <p className="mt-1 text-xs text-ink-soft">ผู้รับเปิดก่อนเวลาจะเห็นนับถอยหลัง{groupHint ? ` · ${groupHint}` : ""}</p>
      </div>
      {failed && <p role="alert" className="alert-error">บันทึกเวลาในเครื่องไม่ได้ กรุณาตรวจเวลาอีกครั้งก่อนส่ง</p>}
    </section>
  );
}

export function GiftLinkField({ link, label, share }: { link: string; label: string; share?: { text: string; lineText: string } }) {
  const field = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<"copied" | "select" | null>(null);
  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus(null), 1500);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setStatus("copied");
      if (share) track("share", { method: "copy_link", content_type: "gift" });
    } catch {
      field.current?.focus();
      field.current?.select();
      setStatus("select");
    }
  };

  const shareLink = async (text: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ url: link, text });
        track("share", { method: "share_sheet", content_type: "gift" });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    await copy();
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input ref={field} aria-label={label} readOnly className="field min-w-0 text-sm" value={link} />
        <button className={`btn shrink-0 ${share ? "btn-primary" : "btn-ghost"}`} onClick={copy}>{status === "copied" ? "คัดลอกแล้ว" : "คัดลอก"}</button>
      </div>
      <LineCardButton link={link} />
      {share && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <a className={`btn ${LIFF_ID ? "btn-ghost" : "bg-[var(--brand-line)] text-ink"}`} href={`https://line.me/R/msg/text/?${encodeURIComponent(`${share.lineText} ${link}`)}`} target="_blank" rel="noreferrer" onClick={() => track("share", { method: "line", content_type: "gift" })}>{LIFF_ID ? "ส่งเป็นข้อความ LINE" : "ส่งทาง LINE"}</a>
            <button className="btn btn-ghost" onClick={() => shareLink(share.text)}>แชร์…</button>
          </div>
          <a className="flex min-h-11 items-center text-sm underline" href={link} target="_blank" rel="noreferrer">เปิดลิงก์แบบผู้รับ</a>
        </>
      )}
      {status === "copied" && <p role="status" className="sr-only">คัดลอกลิงก์แล้ว</p>}
      {status === "select" && <p role="status" className="text-xs text-ink-soft">เลือกข้อความในช่องลิงก์ไว้แล้ว ใช้คำสั่งคัดลอกของเบราว์เซอร์ได้เลย</p>}
    </div>
  );
}

export function GiftShare({ link, text, lineText, label = "ลิงก์สำหรับผู้รับ" }: { link: string; text: string; lineText: string; label?: string }) {
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(link, { margin: 1, width: 360, color: { dark: "#3B2F4A", light: "#FFFFFF" } })
      .then((image) => { if (active) setQr(image); })
      .catch(() => { if (active) setQr(null); });
    return () => { active = false; };
  }, [link]);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {qr && <img src={qr} alt="QR ของขวัญ" className="mx-auto w-44 rounded-xl border-2 border-ink" />}
      <GiftLinkField link={link} label={label} share={{ text, lineText }} />
      <InstallCard />
    </>
  );
}

/** Shows a finished example while the draft and the 3D code load. */
export function GiftEditorPending({ error, tool }: { error: string | DraftConflict | null; tool: Tool }) {
  if (error && typeof error !== "string") return <ChooseDraft conflict={error} />;
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="px-5 py-12 text-center text-sm text-ink-soft">
        {!error && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/poster/${tool}.webp`} alt="" width={760} height={494} fetchPriority="high" className="sticker-sm mx-auto mb-5 h-auto w-full max-w-2xl" />
        )}
        <p role="status">{error ?? "กำลังโหลดแบบร่าง…"}</p>
        {error && <button className="btn btn-ghost mr-3" onClick={() => location.reload()}>ลองอีกครั้ง</button>}
        {error && <Link href="/my" className="mt-3 inline-block underline">ของขวัญของฉัน</Link>}
      </div>
    </div>
  );
}
