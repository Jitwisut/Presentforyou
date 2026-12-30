"use client";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "@/components/FeedbackLink";
import { useAccount } from "@/lib/account";
import { canPrompt, closeCard, inInstalledApp, mayAskHere, promptInstall, separateApp, subscribeInstall, thisWay, watchInstall, type InstallWay } from "@/lib/install";
import { pushKey } from "@/lib/push";

/** In the root layout: catches the browser's install offer on whatever page it comes. Draws nothing. */
export function InstallWatch() {
  useEffect(() => watchInstall(), []);
  return null;
}

const Glyph = ({ children }: { children: ReactNode }) => (
  <span aria-hidden className="mx-0.5 inline-grid size-7 place-items-center rounded-lg border-2 border-ink bg-white align-middle">
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
  </span>
);
const ShareGlyph = () => <Glyph><path d="M12 15V3m0 0L8 7m4-4 4 4M7 11H5v10h14V11h-2" /></Glyph>;
const DotsGlyph = () => <Glyph><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="4" /></Glyph>;
const LinesGlyph = () => <Glyph><path d="M4 7h16M4 12h16M4 17h16" /></Glyph>;
const PlusGlyph = () => <Glyph><path d="M12 5v14M5 12h14" /></Glyph>;

const share = <b>แชร์</b>;
/** Step 1 is where the Share button is. Checked against Apple's iPhone guide for iOS 26 and 27 (30 Dec 2026). */
const FIND_SHARE: Partial<Record<InstallWay, ReactNode>> = {
  "ios-27": <>แตะปุ่มเมนู <LinesGlyph /> ทางซ้ายของช่องที่อยู่เว็บ แล้วแตะ {share} <ShareGlyph /></>,
  "ios-26": <>แตะปุ่ม <DotsGlyph /> ทางขวาของช่องที่อยู่เว็บ แล้วแตะ {share} <ShareGlyph /></>,
  "ios-old": <>แตะปุ่ม{share} <ShareGlyph /> ที่แถบด้านล่างของ Safari</>,
  ipad: <>แตะปุ่ม{share} <ShareGlyph /> ด้านบนของ Safari</>,
  "ios-chrome": <>แตะปุ่ม{share} <ShareGlyph /> ที่ช่องที่อยู่เว็บของ Chrome</>,
  "ios-other": <>เปิดเมนูของเบราว์เซอร์ แล้วแตะ {share} <ShareGlyph /></>,
};
/** Safari can be set to show Share by itself. */
const MOVED: InstallWay[] = ["ios-26", "ios-27"];

/** The two taps on an iPhone or iPad. */
export const InstallSteps = ({ way }: { way: InstallWay }) => (
  <ol className="space-y-2 rounded-2xl bg-pink/50 p-3 text-sm leading-8">
    <li><b>1.</b> {FIND_SHARE[way]}
      {MOVED.includes(way) && <span className="block text-xs leading-5 text-ink-soft">ถ้าเห็นปุ่ม{share}อยู่แล้ว แตะปุ่มนั้นได้เลย</span>}
    </li>
    <li><b>2.</b> เลื่อนลงแล้วเลือก <b>เพิ่มไปยังหน้าจอโฮม</b> <PlusGlyph /> แล้วแตะ <b>เพิ่ม</b></li>
  </ol>
);

/** Gifts made as a guest live with this browser. On iPhone the installed app cannot see them until both use one account. */
function AccountNote() {
  const account = useAccount();
  if (account === undefined) return null;
  if (!account || account.guest) return (
    <div className="rounded-2xl bg-butter p-3 text-sm">
      <p><b>เข้าสู่ระบบก่อนติดตั้ง</b> แอปบนหน้าจอโฮมไม่เห็นของขวัญที่ทำไว้ในเบราว์เซอร์นี้ ถ้าใช้บัญชีเดียวกันทั้งสองที่ ของขวัญและแพ็กที่จ่ายแล้วจะตามไปครบ</p>
      <Link href="/login?next=/my" className="inline-flex min-h-11 items-center font-bold underline">เข้าสู่ระบบ / สมัคร</Link>
    </div>
  );
  return (
    <p className="rounded-2xl bg-butter p-3 text-sm">
      ติดตั้งแล้วให้เข้าสู่ระบบในแอปอีกครั้งด้วย{account.provider === "line" ? " LINE" : account.provider === "google" ? " Google" : <>ชื่อผู้ใช้ <b className="break-words">{account.loginName ?? account.username}</b></>} ของขวัญและแพ็กที่จ่ายแล้วจะตามไปครบ
      {account.provider === "line" && " (ในแอป LINE จะถามอีเมลและรหัสผ่านของ LINE)"}
    </p>
  );
}

const never = () => () => {};
/** Which card to draw, or "" for none. A plain string, so React can compare it. */
function read(): InstallWay | "" {
  if (inInstalledApp() || !mayAskHere()) return "";
  const way = thisWay();
  if (!way || (way === "android" && !canPrompt())) return ""; // no offer from Chrome: already installed, or it cannot be
  return way;
}

/**
 * "Put presentmellow on your home screen". Only used where the visitor has just finished something of their own:
 * under the share buttons of a sent gift, and on /my. Never on a page that opens a gift.
 */
export default function InstallCard({ className = "" }: { className?: string }) {
  const way = useSyncExternalStore(subscribeInstall, read, () => "" as const);
  const [alerts, setAlerts] = useState(false); // on iPhone only the installed app can notify
  const iphone = !!way && way !== "line" && separateApp(way);
  useEffect(() => {
    let alive = true;
    if (iphone) void pushKey().then((key) => alive && setAlerts(!!key));
    return () => { alive = false; };
  }, [iphone]);
  if (!way) return null;
  return (
    <section aria-label="ติดตั้ง presentmellow" className={`sticker relative space-y-3 bg-white p-4 text-left ${className}`}>
      <div className="flex items-start gap-3 pr-9">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/app-icon-192.png" alt="" width={64} height={64} className="size-16 shrink-0 rounded-2xl border-2 border-ink" />
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold">ติดตั้ง presentmellow</h2>
          <p className="text-sm text-ink-soft">เพิ่มลงหน้าจอโฮม แตะไอคอนแล้วเข้าได้เลย เปิดเต็มจอเหมือนแอป{alerts && " และให้เตือนเมื่อของขวัญถูกเปิดได้"}</p>
        </div>
      </div>
      <button type="button" aria-label="ปิดคำแนะนำติดตั้ง" onClick={() => closeCard()} className="absolute right-1 top-1 !mt-0 grid size-11 place-items-center rounded-full hover:bg-lilac">
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
      </button>

      {way === "android" ? (
        <button type="button" className="btn btn-primary w-full" onClick={() => void promptInstall()}>ติดตั้ง</button>
      ) : way === "line" ? (
        <>
          <p className="text-sm">ติดตั้งจากในแอป LINE ไม่ได้ เปิดหน้านี้ใน Safari หรือ Chrome ก่อน แล้วดูวิธีติดตั้งที่นั่น</p>
          <a href="/my?openExternalBrowser=1" className="btn btn-primary w-full">เปิดในเบราว์เซอร์ของเครื่อง</a>
        </>
      ) : (
        <InstallSteps way={way} />
      )}

      {iphone && <AccountNote />}
      {iphone && (
        <button type="button" className="min-h-11 text-sm underline" onClick={() => closeCard(true)}>ติดตั้งแล้ว ไม่ต้องแสดงอีก</button>
      )}
    </section>
  );
}

/** On /my inside an iPhone's installed app, signed out: say where the gifts from Safari are and how they get here. */
export function InstalledNote() {
  const show = useSyncExternalStore(never, () => inInstalledApp() && separateApp(thisWay()), () => false);
  const account = useAccount();
  if (!show || account === undefined || (account && !account.guest)) return null;
  return (
    <section aria-label="ของขวัญที่ทำไว้ในเบราว์เซอร์" className="sticker mb-6 bg-butter p-4 text-sm">
      <p className="font-bold">ของขวัญที่ทำไว้ใน Safari ยังไม่ได้ย้ายมาที่นี่</p>
      <ol className="mt-1 list-decimal space-y-1 pl-5">
        <li>เปิด presentmellow ใน Safari แล้วเข้าสู่ระบบที่นั่น</li>
        <li>กลับมาที่นี่ เข้าสู่ระบบด้วยบัญชีเดียวกัน</li>
      </ol>
    </section>
  );
}
