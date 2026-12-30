"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "@/components/FeedbackLink";
import { InstallSteps } from "@/components/InstallCard";
import { DENIED } from "@/components/PushSettings";
import { inInstalledApp, separateApp, thisWay, type InstallWay } from "@/lib/install";
import { pushKey, pushState, pushSupported, setPushKind, turnOnPush, unfollowTree } from "@/lib/push";

const never = () => () => {};
type Place = "here" | InstallWay | "";
/** Notifications work right here, or need the page on an iPhone's home screen first. */
const place = (): Place => {
  if (pushSupported()) return "here";
  const way = thisWay();
  return !inInstalledApp() && way && separateApp(way) && way !== "line" ? way : "";
};

/** Under a tree that was just watered: a word in the evening on days it was forgotten. Only this device gets it. */
export default function WaterReminder({ slug, role }: { slug: string; role: "owner" | "recipient" }) {
  const where = useSyncExternalStore(never, place, () => "" as const);
  const [state, setState] = useState<"loading" | "off" | "on">("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mine = role === "recipient";

  useEffect(() => {
    if (!where) return;
    let alive = true;
    (async () => {
      if (!(await pushKey())) return;
      const now = where === "here" ? await pushState().catch(() => null) : null;
      if (alive) setState(now?.water && (!mine || now.trees.includes(slug)) ? "on" : "off");
    })();
    return () => { alive = false; };
  }, [where, mine, slug]);

  // the icon of somebody who was given a tree opens that tree. The sender's opens the site, where all their gifts are.
  const install = where !== "" && where !== "here" && mine;
  useEffect(() => {
    if (!install) return;
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!link) return;
    const before = link.href;
    link.href = `/g/${slug}/app.webmanifest`;
    return () => { link.href = before; };
  }, [install, slug]);

  if (!where || state === "loading") return null;

  const act = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch {
      setError("เปิดแจ้งเตือนไม่สำเร็จ ลองอีกครั้งนะ");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="เตือนรดน้ำ" className="sticker space-y-3 bg-white p-4 text-left">
      <h2 className="font-display text-lg font-bold">ให้เตือนรดน้ำตอนค่ำไหม</h2>
      <p className="text-sm text-ink-soft">เตือนช่วง 20:00 ถึง 21:00 น. เฉพาะวันที่คุณยังไม่ได้รด เตือนแค่เครื่องนี้ อีกคนต้องเปิดเองในเครื่องของเขา</p>
      {where !== "here" ? (
        mine ? (
          <>
            <p className="text-sm">บน iPhone ต้องเพิ่มต้นไม้นี้ลงหน้าจอโฮมก่อน แล้วเปิดจากไอคอนมากดเปิดแจ้งเตือนตรงนี้</p>
            <InstallSteps way={where} />
          </>
        ) : <Link href="/my" className="btn btn-ghost w-full">ติดตั้งและเปิดแจ้งเตือนในของขวัญของฉัน</Link>
      ) : state === "on" ? (
        <>
          <p role="status" className="font-bold">เปิดเตือนแล้ว</p>
          {mine
            ? <button type="button" className="min-h-11 text-sm underline" disabled={busy} onClick={() => act(async () => { await unfollowTree(slug); setState("off"); })}>เลิกเตือนต้นนี้</button>
            : <Link href="/my" className="inline-flex min-h-11 items-center text-sm underline">ตั้งค่าแจ้งเตือน</Link>}
        </>
      ) : (
        <button type="button" className="btn btn-primary w-full" disabled={busy} aria-busy={busy} onClick={() => act(async () => {
          const now = await turnOnPush(mine ? slug : undefined);
          if (now === "denied") setError(DENIED);
          else {
            if (!now.water) await setPushKind("water", true); // turned off on /my earlier, wanted again now
            setState("on");
          }
        })}>{busy ? "กำลังเปิด…" : "เปิดแจ้งเตือน"}</button>
      )}
      {error && <p role="alert" className="alert-error text-sm">{error}</p>}
    </section>
  );
}
