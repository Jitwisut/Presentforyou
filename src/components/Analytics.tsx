"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BUILDERS, GA_ID, cleanUrl, isPrivate, track } from "@/lib/analytics";
import { isEnglish } from "@/lib/lang";

const KEY = "pm-analytics";
type Choice = "yes" | "no" | null;

let memory: Choice = null; // for browsers that block storage: the choice lasts until the page closes
const listeners = new Set<() => void>();

function read(): Choice {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === "yes" || saved === "no" ? saved : memory;
  } catch {
    return memory;
  }
}

function choose(value: Choice) {
  memory = value;
  try {
    if (value) localStorage.setItem(KEY, value);
    else localStorage.removeItem(KEY);
  } catch {}
  if (value !== "yes") forget();
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify); // chosen in another tab
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

const useChoice = () => useSyncExternalStore<Choice | "loading">(subscribe, read, () => "loading");

/** Google's own switch: while true, the loaded tag sends nothing and writes no cookies. */
const setOff = (off: boolean) => {
  (window as unknown as Record<string, unknown>)["ga-disable-" + GA_ID] = off;
};

/** Stop the tag and delete the cookies it left. */
function forget() {
  setOff(true);
  const parts = location.hostname.split(".");
  for (const cookie of document.cookie.split("; ")) {
    const name = cookie.split("=")[0];
    if (!/^_(ga|gcl)/.test(name)) continue;
    document.cookie = `${name}=; Max-Age=0; path=/`;
    for (let i = 0; i < parts.length; i++) document.cookie = `${name}=; Max-Age=0; path=/; domain=.${parts.slice(i).join(".")}`;
  }
}

/** The first public address of this visit, so an ad click still counts when the visitor answers on a later page. */
let landing = "";
/** The last address sent. */
let previous = "";

function referrer() {
  try {
    const url = new URL(document.referrer);
    return url.origin === location.origin ? cleanUrl(url.href) : document.referrer;
  } catch {
    return "";
  }
}

function sendPage(path: string) {
  const first = !window.gtag;
  const page = {
    page_location: cleanUrl(first ? landing : location.href),
    page_title: first ? new URL(landing).pathname : path, // real titles are for people; the path is enough
    page_referrer: first ? referrer() : previous,
  };
  previous = page.page_location;
  if (first) {
    const layer = (window.dataLayer ??= []);
    window.gtag = function () {
      // gtag.js only understands a real arguments object
      // eslint-disable-next-line prefer-rest-params
      layer.push(arguments);
    };
    window.gtag("js", new Date());
    // "set", not "config": Google's tag for this ID configures itself and sends the raw address for anything given to config
    window.gtag("set", { ...page, allow_google_signals: false, allow_ad_personalization_signals: false });
    window.gtag("config", GA_ID, { send_page_view: false });
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.append(script);
  } else {
    window.gtag!("set", page);
  }
  track("page_view");
}

/** Asks once, then counts visits, gifts and shares. Renders and loads nothing while NEXT_PUBLIC_GA_ID is not set. */
export default function Analytics() {
  const path = usePathname();
  const choice = useChoice();
  const hidden = isPrivate(path);

  useEffect(() => {
    if (!GA_ID) return;
    if (!landing && !hidden) landing = location.href;
    const on = choice === "yes" && !hidden;
    setOff(!on);
    if (on) sendPage(path);
  }, [path, choice, hidden]);

  // gift_start: the first touch on a builder's tools
  useEffect(() => {
    if (!GA_ID || choice !== "yes" || !BUILDERS.test(path)) return;
    const start = (e: Event) => {
      const el = e.target instanceof Element ? e.target : null;
      if (!el?.closest("main") || !el.closest("button, input, textarea, select, label, canvas")) return;
      document.removeEventListener("pointerdown", start);
      track("gift_start", { gift_type: path.slice(1) });
    };
    document.addEventListener("pointerdown", start);
    return () => document.removeEventListener("pointerdown", start);
  }, [path, choice]);

  if (!GA_ID || choice !== null || hidden) return null;
  const en = isEnglish(path);
  return (
    <section aria-label={en ? "Cookies" : "การใช้คุกกี้"} className="consent-bar fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-[var(--z-header)] mx-auto max-w-md rounded-2xl border-2 border-ink bg-white p-3 text-sm">
      <p>
        {en ? "May we use Google Analytics cookies to count visits and ad results? Your messages, photos and gift links are never sent." : "ขอใช้คุกกี้ Google Analytics นับผู้เข้าชมและผลโฆษณา ไม่ส่งข้อความ รูป หรือลิงก์ของขวัญ"}{" "}
        <Link className="underline" href="/privacy#analytics">{en ? "Read more (Thai)" : "อ่านเพิ่ม"}</Link>
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button className="btn btn-ghost" onClick={() => choose("no")}>{en ? "No" : "ไม่อนุญาต"}</button>
        <button className="btn btn-ghost" onClick={() => choose("yes")}>{en ? "Allow" : "อนุญาต"}</button>
      </div>
    </section>
  );
}

/** On /privacy: see the choice and take it back. */
export function ConsentReset() {
  const choice = useChoice();
  if (choice !== "yes" && choice !== "no") return null;
  return (
    <p>
      ตอนนี้คุณเลือก <strong>{choice === "yes" ? "อนุญาต" : "ไม่อนุญาต"}</strong>{" "}
      <button className="btn btn-ghost" onClick={() => choose(null)}>เลือกใหม่</button>
    </p>
  );
}
