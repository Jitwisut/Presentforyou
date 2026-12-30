"use client";
import { ensureUser, supabase } from "./supabase";

/** Notifications in this browser. On iPhone they exist only inside the installed app (iOS 16.4 and later). */
export interface PushState { opened: boolean; water: boolean; dates: boolean; trees: string[] }
export type PushKind = "opened" | "water" | "dates";
export interface SpecialDay { id: string; month: number; day: number }

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && !/\bLine\//i.test(navigator.userAgent);

let key: Promise<string | null> | null = null;
/** The site's public key, or null while notifications are not set up on the server. Asked once per page. */
export function pushKey() {
  key ??= fetch("/api/push").then((r) => r.json()).then((r) => (typeof r.key === "string" ? r.key : null)).catch(() => {
    key = null; // ask again next time
    return null;
  });
  return key;
}

async function headers(): Promise<Record<string, string>> {
  const { data } = await supabase().auth.getSession();
  return { "Content-Type": "application/json", ...(data.session && { Authorization: `Bearer ${data.session.access_token}` }) };
}
async function call<T>(method: string, path: string, body?: object): Promise<T> {
  const res = await fetch(path, { method, headers: await headers(), ...(body && { body: JSON.stringify(body) }) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "push");
  return json as T;
}

const bytes = (s: string) => Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
const text = (b: ArrayBuffer | null) => btoa(String.fromCharCode(...new Uint8Array(b ?? new ArrayBuffer(0)))).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
const device = (s: PushSubscription) => ({ endpoint: s.endpoint, p256dh: text(s.getKey("p256dh")), auth: text(s.getKey("auth")) });

/** This device's subscription, if it has one. Never asks for anything. */
export async function currentDevice() {
  if (!pushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration("/");
  return (await registration?.pushManager.getSubscription()) ?? null;
}

const save = (s: PushSubscription, tree?: string) => call<PushState>("POST", "/api/push", { ...device(s), ...(tree && { tree }) });

/** What this device gets now, or null when it gets nothing. Also moves the device to whoever is signed in. */
export async function pushState(): Promise<PushState | null> {
  const s = await currentDevice();
  if (!s || Notification.permission !== "granted") return null;
  return save(s);
}

/**
 * Must be the first thing a tap does: Safari shows its question only then.
 * `tree`: follow this tree as the person who received it, with no account needed.
 */
export async function turnOnPush(tree?: string): Promise<PushState | "denied"> {
  const asked = Notification.requestPermission();
  const [answer, appKey] = await Promise.all([asked, pushKey()]);
  if (answer !== "granted") return "denied";
  if (!appKey) throw new Error("off");
  if (!tree) await ensureUser();
  await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  const registration = await navigator.serviceWorker.ready;
  let s = await registration.pushManager.getSubscription();
  if (s && text(s.options.applicationServerKey) !== appKey) {
    await s.unsubscribe();
    s = null;
  }
  s ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(appKey) });
  return save(s, tree);
}

export async function setPushKind(kind: PushKind, on: boolean) {
  const s = await currentDevice();
  if (!s) throw new Error("gone");
  await call("PATCH", "/api/push", { endpoint: s.endpoint, [kind]: on });
}

/** All off: the server forgets the device first, then the browser does. */
export async function turnOffPush() {
  const s = await currentDevice();
  if (!s) return;
  await call("DELETE", "/api/push", { endpoint: s.endpoint });
  await s.unsubscribe();
}
export async function unfollowTree(tree: string) {
  const s = await currentDevice();
  if (s) await call("DELETE", "/api/push", { endpoint: s.endpoint, tree });
}
/** Before signing out. Never stands in the way of it. */
export async function forgetPush() {
  try {
    const s = await currentDevice();
    if (!s) return;
    await Promise.allSettled([call("DELETE", "/api/push", { endpoint: s.endpoint }), s.unsubscribe()]);
  } catch { /* no notifications here */ }
}

export const specialDays = () => call<{ dates: SpecialDay[] }>("GET", "/api/push/dates").then((r) => r.dates);
export const addSpecialDay = (month: number, day: number) => call<{ dates: SpecialDay[] }>("POST", "/api/push/dates", { month, day }).then((r) => r.dates);
export const removeSpecialDay = (id: string) => call<{ dates: SpecialDay[] }>("DELETE", "/api/push/dates", { id }).then((r) => r.dates);

/** From the recipient's page. The server checks it against the gift, so it says only that there may be news. */
export function tellSender(slug: string, kind: "opened" | "reply") {
  void fetch("/api/push/event", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, kind }), keepalive: true }).catch(() => {});
}
