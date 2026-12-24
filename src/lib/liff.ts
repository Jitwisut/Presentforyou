"use client";
import type { Liff } from "@line/liff";
import { mergeGuest, rememberGuest } from "./account";
import { supabase } from "./supabase";

/** LIFF app id from the LINE Developers console. Empty = LINE features stay off and the site behaves as before. */
export const LIFF_ID = process.env.NEXT_PUBLIC_LIFF_ID ?? "";

/** The page that sends a gift card from a browser outside LINE (see app/line/share). */
export const SHARE_PATH = "/line/share";

/** https://liff.line.me/<id>/<path>: opens the path inside LINE on phones, or in the browser with a LINE login on computers. */
export const liffUrl = (path: string) => `https://liff.line.me/${LIFF_ID}${path.startsWith("/") ? path : `/${path}`}`;

/** LINE's in-app browser and LIFF views put "Line/<version>" in the user agent. */
export const inLineApp = () => typeof navigator !== "undefined" && /\bLine\//.test(navigator.userAgent);

/** LIFF is mid-way through a redirect (liff.line.me landing or a LINE login coming back). */
const liffRedirect = () => {
  const q = new URLSearchParams(location.search);
  return q.has("liff.state") || q.has("liffClientId") || q.has("liffRedirectUri");
};

/** Load LIFF on this page? Only in LINE or on LIFF's own pages, so other visitors never download the SDK. */
function validShare() {
  const query = new URLSearchParams(location.search);
  const values = [...query.getAll("g"), ...query.getAll("j")];
  return values.length === 1 && /^[\w-]{4,80}$/.test(values[0]);
}

export const wantsLiff = () => !!LIFF_ID && typeof window !== "undefined" && (location.pathname === SHARE_PATH ? validShare() : inLineApp() || liffRedirect());

let ready: Promise<Liff | null> | null = null;

/** The initialised LIFF SDK (one shared init per page), or null when LIFF is off or failed to start. */
export function getLiff(): Promise<Liff | null> {
  if (!LIFF_ID || typeof window === "undefined") return Promise.resolve(null);
  ready ??= (async () => {
    const { default: liff } = await import("@line/liff");
    await liff.init({ liffId: LIFF_ID });
    // only the share page asks people outside LINE to log in (everywhere else a browser visitor stays a guest);
    // redirect back to this exact URL so the ?g= / ?j= survives the trip through LINE's login
    if (location.pathname === SHARE_PATH && validShare() && !liff.isInClient() && !liff.isLoggedIn()) {
      liff.login({ redirectUri: location.href });
      return new Promise<never>(() => {}); // the page is leaving
    }
    return liff;
  })().catch((e) => {
    console.warn("LIFF init failed", e);
    return null;
  });
  return ready;
}

const TRIED = "pfy_liff_signin";

/**
 * Inside the LINE app: sign the visitor in with their LINE account (sender or recipient alike) and bring any
 * guest gifts along. Never replaces an account someone already signed in with, and tries once per tab session.
 */
export async function liffAutoSignIn(liff: Liff) {
  if (!liff.isInClient() || !liff.isLoggedIn() || sessionStorage.getItem(TRIED)) return false;
  const sb = supabase();
  const { data } = await sb.auth.getSession();
  if (data.session && !data.session.user.is_anonymous) return false;
  const idToken = liff.getIDToken();
  if (!idToken) return false;
  sessionStorage.setItem(TRIED, "1");
  const res = await fetch("/api/auth/line/liff", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) return false;
  const { token_hash } = (await res.json()) as { token_hash?: string };
  if (!token_hash) return false;
  // remember the guest as late as possible: the page may have only just created one
  await rememberGuest();
  const { error } = await sb.auth.verifyOtp({ token_hash, type: "magiclink" });
  if (error) return false;
  await mergeGuest();
  return true;
}

export type CardTarget = ({ g: string } | { j: string }) & {
  /** photobooth only: send the strip as a picture, or each photo as a swipeable card */
  as?: "strip" | "photos";
};

/** Which LINE card a site link stands for: /g/<slug> is a gift, /join/<token> a group invite. */
export function cardTarget(link: string): CardTarget | null {
  try {
    const path = new URL(link, "https://x.invalid").pathname;
    const m = path.match(/^\/(g|join)\/([\w-]{4,80})$/);
    if (!m) return null;
    return m[1] === "g" ? { g: m[2] } : { j: m[2] };
  } catch {
    return null;
  }
}

export const shareCardPath = (t: CardTarget) => `${SHARE_PATH}?${new URLSearchParams(t as Record<string, string>)}`;

/** Can this page open LINE's friend picker right now (no redirect needed)? */
export const canPick = (liff: Liff | null) => !!liff && liff.isLoggedIn() && liff.isApiAvailable("shareTargetPicker");

export interface CardInfo {
  message: object;
  title: string;
  hero: string;
  /** what to send when it is more than the card alone (photobooth strip / photos) */
  messages?: object[];
}

export async function fetchCard(t: CardTarget): Promise<CardInfo> {
  const res = await fetch(`/api/line/card?${new URLSearchParams(t as Record<string, string>)}`, { cache: "no-store" });
  if (res.status === 410) throw new Error("ลิงก์นี้หมดอายุแล้ว");
  if (res.status === 409) throw new Error("ของขวัญนี้ตั้งเวลาไว้ ส่งรูปได้หลังถึงเวลาเปิด");
  if (!res.ok) {
    const { error } = await res.json().catch(() => ({ error: "" }));
    throw new Error(error === "no_strip" ? "ยังไม่มีแถบรูปให้ส่ง กลับไปหน้าโฟโต้บูธแล้วกดส่งอีกครั้งนะ" : "ไม่พบของขวัญนี้");
  }
  return res.json();
}

/** Open LINE's friend/group picker with the gift card. */
export async function pickAndSend(liff: Liff, card: CardInfo): Promise<"sent" | "cancelled"> {
  // the SDK's message type is a large union; the card is built and checked on the server (lib/lineFlex)
  const messages = (card.messages ?? [card.message]).slice(0, 5) as Parameters<Liff["shareTargetPicker"]>[0];
  const result = await liff.shareTargetPicker(messages, { isMultiple: true });
  return result ? "sent" : "cancelled";
}

export interface ReplyMoment {
  kind: "opened" | "yes" | "blown" | "letters";
  /** up to 3 short lines shown in the card (ticket date/place, letters read…) */
  details?: string[];
}

/** The card a recipient sends back to the sender (built on the server, see /api/line/card POST). */
export async function fetchReplyCard(slug: string, moment: ReplyMoment, message: string): Promise<CardInfo> {
  const res = await fetch("/api/line/card", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ g: slug, kind: moment.kind, details: moment.details ?? [], message }),
  });
  if (res.status === 410) throw new Error("ลิงก์นี้หมดอายุแล้ว");
  if (!res.ok) throw new Error("สร้างการ์ดไม่สำเร็จ");
  return res.json();
}
