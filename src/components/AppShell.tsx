"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "@/components/FeedbackLink";
import Falling from "@/components/forever/Falling";
import type { EffectId } from "@/lib/forever";
import { inInstalledApp } from "@/lib/install";
import { seasonOf } from "@/lib/season";
import { startGifts } from "@/lib/startGifts";

/** Pages to walk around in. A gift, a room, a sign-in or a builder keeps the whole screen for itself. */
const BROWSE = /^\/(?:$|my$|account$|gifts(?:\/|$)|wishes(?:\/|$)|reviews$|about$|terms$|privacy$)/;

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
);
const TABS = [
  { href: "/", label: "หน้าแรก", icon: <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" /> },
  { href: "/#products", label: "ทำของขวัญ", icon: <path d="M12 5v14M5 12h14" strokeWidth="2.8" /> },
  { href: "/my", label: "ของฉัน", icon: <path d="M4 10h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM3 7h18v3H3zM12 7v13M12 7c-1-4-5-4-5-1.5C7 7 9 7 12 7zm0 0c1-4 5-4 5-1.5C17 7 15 7 12 7z" /> },
  { href: "/account", label: "บัญชี", icon: <><circle cx="12" cy="8.5" r="3.6" /><path d="M4.5 20c.8-4 3.8-5.8 7.5-5.8s6.7 1.8 7.5 5.8" /></> },
];

/** Only when opened from the home screen, where there is no browser bar: a row of buttons at the bottom and a short welcome. */
export default function AppShell() {
  const app = useSyncExternalStore(() => () => {}, inInstalledApp, () => false);
  const path = usePathname();
  if (!app || !BROWSE.test(path)) return null;
  return (
    <>
      <Welcome />
      <nav aria-label="เมนูแอป" className="app-bar fixed inset-x-0 bottom-0 z-[var(--z-header)] border-t-2 border-ink bg-paper pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {TABS.map(({ href, label, icon }) => (
            <li key={href}>
              <Link href={href} aria-current={path === href ? "page" : undefined} onClick={href === "/#products" ? (e) => startGifts(e) : undefined}
                className="flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-xs font-semibold aria-[current=page]:bg-pink/60">
                <Icon>{icon}</Icon>{label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

const WELCOMED = "pm-welcomed";
/** A few seconds of petals, stars, snow or hearts, once each time the app is started. Falling itself stays still when motion is reduced. */
function Welcome() {
  const [effect, setEffect] = useState<EffectId | null>(null);
  useEffect(() => {
    try {
      if (sessionStorage.getItem(WELCOMED)) return;
      sessionStorage.setItem(WELCOMED, "1");
    } catch { return; }
    const start = setTimeout(() => setEffect(seasonOf(new Date())), 0);
    const stop = setTimeout(() => setEffect(null), 7000);
    return () => { clearTimeout(start); clearTimeout(stop); };
  }, []);
  return effect && <Falling effect={effect} className="app-welcome fixed z-20" />;
}
