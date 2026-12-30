"use client";
import { useEffect, useState } from "react";
import type { AuthError, User } from "@supabase/supabase-js";
import { inInstalledApp, separateApp, thisWay } from "./install";
import { forgetPush } from "./push";
import { supabase } from "./supabase";
import { PASSWORD_MIN, checkUsername, isPlaceholderEmail, normalizeUsername, usernameEmail, usernameOf } from "./usernames";

export { PASSWORD_MIN };

export interface Account {
  id: string;
  /** real address (Google); null for username and LINE accounts */
  email: string | null;
  /** the name shown around the site */
  username: string;
  /** the name used to sign in, for username accounts */
  loginName: string | null;
  /** a silent anonymous sender who has not signed in */
  guest: boolean;
  /** "email" | "google" | "line" | … */
  provider: string;
}


export function toAccount(user: User | null | undefined): Account | null {
  if (!user) return null;
  const meta = user.user_metadata ?? {};
  const email = user.email && !isPlaceholderEmail(user.email) ? user.email : null;
  const loginName = usernameOf(user.email);
  const name = typeof meta.username === "string" && meta.username.trim() ? meta.username.trim() : typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : "";
  return {
    id: user.id,
    email,
    username: name || loginName || email?.split("@")[0] || "บัญชีของฉัน",
    loginName,
    guest: !!user.is_anonymous,
    // LINE users are created by the server with a placeholder email, so Supabase records their provider as "email":
    // the LINE id the server stored is what marks them
    provider: user.app_metadata?.line_sub ? "line" : typeof user.app_metadata?.provider === "string" ? user.app_metadata.provider : "email",
  };
}

/** The current user: undefined while loading, null when there is no session at all (not even a guest). */
export function useAccount() {
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  useEffect(() => {
    const sb = supabase();
    let alive = true;
    sb.auth.getSession().then(({ data }) => alive && setAccount(toAccount(data.session?.user)));
    const { data } = sb.auth.onAuthStateChange((_event, session) => setAccount(toAccount(session?.user)));
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return account;
}

const origin = () => location.origin;
const authHeader = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Tell the server which guest account this browser is about to leave, so its gifts can follow the user. */
export async function rememberGuest() {
  const { data } = await supabase().auth.getSession();
  const s = data.session;
  if (!s?.user.is_anonymous) return;
  await fetch("/api/auth/guest", { method: "POST", headers: authHeader(s.access_token) }).catch(() => {});
}

/** After signing in: move the remembered guest's gifts to this account. Safe to call when there is nothing to move. */
export async function mergeGuest() {
  const { data } = await supabase().auth.getSession();
  const s = data.session;
  if (!s || s.user.is_anonymous) return 0;
  try {
    const res = await fetch("/api/auth/merge", { method: "POST", headers: authHeader(s.access_token) });
    const body = await res.json();
    return Number(body.moved) || 0;
  } catch {
    return 0;
  }
}

/** Thai message for an auth error, or the generic fallback. */
export function authMessage(error: AuthError | { code?: string; message?: string } | null | undefined) {
  const code = error?.code ?? "";
  const msg = (error?.message ?? "").toLowerCase();
  if (code === "invalid_credentials" || msg.includes("invalid login")) return "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง";
  if (code === "weak_password" || msg.includes("password")) return `รหัสผ่านไม่ปลอดภัยพอ ใช้อย่างน้อย ${PASSWORD_MIN} ตัวอักษร`;
  if (code === "over_request_rate_limit" || msg.includes("rate limit")) return "ลองบ่อยเกินไป รอสักครู่แล้วลองใหม่";
  return "ทำรายการไม่สำเร็จ ลองอีกครั้งนะ";
}

export function checkCredentials(username: string, password: string) {
  const bad = checkUsername(username);
  if (bad) return bad;
  if (password.length < PASSWORD_MIN) return `รหัสผ่านต้องยาวอย่างน้อย ${PASSWORD_MIN} ตัวอักษร`;
  if (password.length > 72) return "รหัสผ่านยาวเกินไป";
  return null;
}

export async function signInUsername(username: string, password: string) {
  await rememberGuest();
  const { error } = await supabase().auth.signInWithPassword({ email: usernameEmail(username), password });
  if (error) return { error: authMessage(error) };
  const moved = await mergeGuest();
  return { moved };
}

/** Creates the account on the server (no email, nothing to confirm), then signs in and brings the guest's gifts along. */
export async function signUpUsername(username: string, password: string, captcha?: string) {
  try {
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: normalizeUsername(username), password, captcha }),
    });
    if (res.status === 409) return { error: "ชื่อผู้ใช้นี้มีคนใช้แล้ว ลองชื่ออื่นนะ" };
    if (res.status === 429) return { error: "สมัครบ่อยเกินไป รอสักครู่แล้วลองใหม่" };
    if (res.status === 403) return { error: "ยืนยันว่าไม่ใช่บอทไม่สำเร็จ ลองอีกครั้งนะ" };
    if (!res.ok) return { error: "สมัครไม่สำเร็จ ตรวจชื่อผู้ใช้และรหัสผ่านอีกครั้ง" };
  } catch {
    return { error: "เชื่อมต่อไม่ได้ ลองอีกครั้งนะ" };
  }
  return signInUsername(username, password);
}

export async function signInGoogle(next: string) {
  await rememberGuest();
  const { error } = await supabase().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  return error ? { error: authMessage(error) } : {};
}

/** From an iPhone's installed app the LINE app would send people back to Safari, not here, so LINE signs them in on its own page. */
export const lineAsksPassword = () => inInstalledApp() && separateApp(thisWay());

export async function signInLine(next: string) {
  await rememberGuest();
  // a full navigation on purpose: this is an API route that redirects to LINE, not a page
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  location.assign(`${origin()}/api/auth/line/start?next=${encodeURIComponent(next)}${lineAsksPassword() ? "&app=1" : ""}`);
}

export async function signOut() {
  await forgetPush(); // the next person on this device does not get this account's notifications
  const { error } = await supabase().auth.signOut();
  if (error) throw error;
}
