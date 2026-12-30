/**
 * Adding the site to a phone's home screen. Every browser hides "Add to Home Screen" somewhere else,
 * and on iPhone the place moved twice: the bottom bar up to iOS 18, "•••" in iOS 26, "≡" in iOS 27.
 */
export type InstallWay = "ios-27" | "ios-26" | "ios-old" | "ipad" | "ios-chrome" | "ios-other" | "line" | "android";

/** How to install from this browser. Null when it cannot: a computer, or a browser inside another app. */
export function installWay(ua: string, touchPoints = 0): InstallWay | null {
  if (/\bLine\//i.test(ua)) return "line"; // LINE can hand the page to the phone's own browser
  if (/FBAN|FBAV|FB_IAB|Instagram|Messenger|musical_ly|Bytedance|TikTok|Twitter|GSA\/|; wv\)/i.test(ua)) return null;
  // an iPad says it is a Mac, but a Mac has no touch screen
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
  if (ipad || /iPhone|iPod/.test(ua)) {
    if (/CriOS\//.test(ua)) return "ios-chrome";
    if (/FxiOS|EdgiOS|OPT\/|OPiOS|DuckDuckGo/.test(ua)) return "ios-other";
    // Safari keeps saying "OS 18" on newer systems; its own version is the true one
    const version = Number(ua.match(/Version\/(\d+)/)?.[1]);
    if (!version || !/Safari\//.test(ua)) return null;
    if (ipad) return "ipad";
    return version >= 27 ? "ios-27" : version >= 26 ? "ios-26" : "ios-old";
  }
  return /Android/.test(ua) ? "android" : null;
}

/** On iPhone and iPad the installed app has its own cookies and storage: it starts signed out, without this browser's guest. */
export const separateApp = (way: InstallWay | null) => !!way && way !== "android";

/** Opened from the home screen, not in a browser tab. */
export const inInstalledApp = () =>
  typeof window !== "undefined" &&
  (matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

export const thisWay = () => installWay(navigator.userAgent, navigator.maxTouchPoints);

// ---- closing the card
const KEY = "pm-install";
const DAY = 86_400_000;
const REST_DAYS = 30;
interface Closed { at: number; times: number; done?: boolean }

/** Closed once: a month of quiet. Closed twice, or installed: never again. */
export function mayAsk(saved: string | null, now: number) {
  if (!saved) return true;
  try {
    const c = JSON.parse(saved) as Closed;
    if (c.done || !(c.times < 2)) return false;
    return !(now - c.at < REST_DAYS * DAY);
  } catch {
    return true;
  }
}

let closedNow = false; // for browsers that block storage
export function mayAskHere() {
  if (closedNow) return false;
  try {
    return mayAsk(localStorage.getItem(KEY), Date.now());
  } catch {
    return true;
  }
}

export function closeCard(done = false) {
  closedNow = true;
  try {
    const before = JSON.parse(localStorage.getItem(KEY) ?? "null") as Closed | null;
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), times: (before?.times ?? 0) + 1, ...((done || before?.done) && { done: true }) }));
  } catch { /* closed until the page is left */ }
  notify();
}

// ---- Android: Chrome hands over its own install question
interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
let offer: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
export function subscribeInstall(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
export const canPrompt = () => !!offer;

/** Kept from the first page on: the browser offers it once, long before the card is on screen. */
export function watchInstall() {
  const keep = (e: Event) => {
    e.preventDefault(); // no banner of the browser's own over somebody's gift
    offer = e as InstallEvent;
    notify();
  };
  const installed = () => {
    offer = null;
    closeCard(true);
  };
  window.addEventListener("beforeinstallprompt", keep);
  window.addEventListener("appinstalled", installed);
  if (inInstalledApp()) closeCard(true);
  return () => {
    window.removeEventListener("beforeinstallprompt", keep);
    window.removeEventListener("appinstalled", installed);
  };
}

export async function promptInstall() {
  const event = offer;
  if (!event) return;
  offer = null; // it can be shown once
  await event.prompt();
  const { outcome } = await event.userChoice;
  closeCard(outcome === "accepted");
}
