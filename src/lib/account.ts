"use client";
import { useEffect, useState } from "react";
import type { AuthError, User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export interface Account {
  id: string;
  email: string | null;
  username: string;
  /** a silent anonymous sender who has not signed in */
  guest: boolean;
  /** "email" | "google" | "line" | … */
  provider: string;
}

export const PASSWORD_MIN = 8;
export const USERNAME_MAX = 30;
const LINE_DOMAIN = "@line.presentmellow.invalid";

export function toAccount(user: User | null | undefined): Account | null {
  if (!user) return null;
  const meta = user.user_metadata ?? {};
  const email = user.email && !user.email.endsWith(LINE_DOMAIN) ? user.email : null;
  const name = typeof meta.username === "string" && meta.username.trim() ? meta.username.trim() : typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : "";
  return {
    id: user.id,
    email,
    username: name || email?.split("@")[0] || "บัญชีของฉัน",
    guest: !!user.is_anonymous,
    provider: typeof user.app_metadata?.provider === "string" ? user.app_metadata.provider : "email",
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
async function rememberGuest() {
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
  if (code === "invalid_credentials" || msg.includes("invalid login")) return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
  if (code === "email_not_confirmed") return "ยังไม่ได้ยืนยันอีเมล กรุณากดลิงก์ในอีเมลที่เราส่งให้ก่อน";
  if (code === "email_exists" || code === "user_already_exists" || msg.includes("already")) return "อีเมลนี้มีบัญชีอยู่แล้ว ลองเข้าสู่ระบบแทน";
  if (code === "weak_password" || msg.includes("password")) return `รหัสผ่านไม่ปลอดภัยพอ ใช้อย่างน้อย ${PASSWORD_MIN} ตัวอักษร`;
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || msg.includes("rate limit")) return "ขอบ่อยเกินไป รอสักครู่แล้วลองใหม่";
  if (code === "signup_disabled") return "ตอนนี้ปิดรับสมัครสมาชิกชั่วคราว";
  if (code === "validation_failed" || msg.includes("email")) return "ตรวจอีเมลอีกครั้งนะ";
  return "ทำรายการไม่สำเร็จ ลองอีกครั้งนะ";
}

export function checkCredentials(email: string, password: string) {
  if (!/^\S+@\S+\.\S+$/.test(email.trim()) || email.length > 254) return "ตรวจอีเมลอีกครั้งนะ";
  if (email.trim().toLowerCase().endsWith(LINE_DOMAIN)) return "อีเมลนี้ใช้ไม่ได้";
  if (password.length < PASSWORD_MIN) return `รหัสผ่านต้องยาวอย่างน้อย ${PASSWORD_MIN} ตัวอักษร`;
  if (password.length > 72) return "รหัสผ่านยาวเกินไป";
  return null;
}

export async function signInEmail(email: string, password: string) {
  await rememberGuest();
  const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { error: authMessage(error) };
  const moved = await mergeGuest();
  return { moved };
}

/** "done": signed up and signed in; "confirm": check your email first. */
export async function signUpEmail(email: string, password: string, username: string) {
  const sb = supabase();
  const data = { username: username.trim().slice(0, USERNAME_MAX) };
  const redirectTo = `${origin()}/auth/callback?next=/account`;
  const { data: current } = await sb.auth.getUser();
  if (current.user?.is_anonymous) {
    // upgrade the guest in place: same account id, so every gift the guest made stays theirs
    const { error } = await sb.auth.updateUser({ email: email.trim(), password, data }, { emailRedirectTo: redirectTo });
    if (error) return { error: authMessage(error) };
    const { data: after } = await sb.auth.getUser();
    return { status: after.user && !after.user.is_anonymous ? ("done" as const) : ("confirm" as const) };
  }
  const { data: res, error } = await sb.auth.signUp({ email: email.trim(), password, options: { data, emailRedirectTo: redirectTo } });
  if (error) return { error: authMessage(error) };
  return { status: res.session ? ("done" as const) : ("confirm" as const) };
}

export async function signInGoogle(next: string) {
  await rememberGuest();
  const { error } = await supabase().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  return error ? { error: authMessage(error) } : {};
}

export async function signInLine(next: string) {
  await rememberGuest();
  // a full navigation on purpose: this is an API route that redirects to LINE, not a page
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  location.assign(`${origin()}/api/auth/line/start?next=${encodeURIComponent(next)}`);
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${origin()}/auth/callback?next=${encodeURIComponent("/account?reset=1")}` });
  return error ? { error: authMessage(error) } : {};
}

export async function signOut() {
  await supabase().auth.signOut();
}
