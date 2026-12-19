"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PASSWORD_MIN, USERNAME_MAX, checkCredentials, sendPasswordReset, signInEmail, signInGoogle, signInLine, signUpEmail, useAccount } from "@/lib/account";

type Mode = "login" | "signup" | "forgot";
const ERRORS: Record<string, string> = {
  line_failed: "เข้าสู่ระบบด้วย LINE ไม่สำเร็จ ลองอีกครั้งนะ",
  line_off: "ตอนนี้ยังไม่เปิดใช้ LINE Login",
  callback: "ลิงก์หมดอายุหรือใช้ไปแล้ว ลองเข้าสู่ระบบอีกครั้ง",
};
const safeNext = (n: string | null) => (n && /^\/(?!\/)[\w\-./?=&%#]{0,200}$/.test(n) ? n : "/my");

const GoogleMark = () => (
  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
    <path fill="#4285F4" d="M23 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.4Z" />
    <path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5Z" />
    <path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4l3.8-3Z" />
    <path fill="#EA4335" d="M12 5.4c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 6.8l3.8 3C6.5 7.3 9 5.4 12 5.4Z" />
  </svg>
);
const LineMark = () => (
  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
    <rect width="24" height="24" rx="6" fill="#06C755" />
    <path fill="#fff" d="M12 5.5c-3.9 0-7 2.4-7 5.4 0 2.7 2.5 4.9 5.8 5.3.3 0 .6.2.5.5l-.1.9c0 .3.2.4.5.2 1.5-.9 4.4-2.8 5.5-4.4.5-.7.8-1.4.8-2.2 0-3-3.1-5.7-8-5.7Z" />
  </svg>
);

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const account = useAccount();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "signup" ? "signup" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(ERRORS[params.get("error") ?? ""] ?? "");
  const [notice, setNotice] = useState("");
  const [providers, setProviders] = useState<{ google: boolean; line: boolean } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/providers")
      .then((r) => r.json())
      .then((p) => alive && setProviders({ google: !!p.google, line: !!p.line }))
      .catch(() => alive && setProviders({ google: false, line: false }));
    return () => {
      alive = false;
    };
  }, []);

  const signedIn = account && !account.guest;
  const switchTo = (m: Mode) => {
    setMode(m);
    setError("");
    setNotice("");
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");
    if (mode === "forgot") {
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("ตรวจอีเมลอีกครั้งนะ");
      setBusy(true);
      const r = await sendPasswordReset(email);
      setBusy(false);
      if (r.error) return setError(r.error);
      return setNotice("ถ้าอีเมลนี้มีบัญชี เราส่งลิงก์ตั้งรหัสผ่านใหม่ไปให้แล้ว (ดูในกล่องสแปมด้วยนะ)");
    }
    const bad = checkCredentials(email, password);
    if (bad) return setError(bad);
    if (mode === "signup" && !username.trim()) return setError("ตั้งชื่อที่ใช้แสดงก่อนนะ");
    setBusy(true);
    try {
      if (mode === "login") {
        const r = await signInEmail(email, password);
        if (r.error) return setError(r.error);
        router.replace(next);
      } else {
        const r = await signUpEmail(email, password, username);
        if (r.error) return setError(r.error);
        if (r.status === "done") router.replace(next);
        else setNotice("ส่งลิงก์ยืนยันไปที่อีเมลแล้ว กดลิงก์นั้นเพื่อเปิดใช้บัญชี (ดูในกล่องสแปมด้วยนะ)");
      }
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setError("");
    setBusy(true);
    const r = await signInGoogle(next);
    if (r.error) {
      setError(r.error);
      setBusy(false);
    }
  }

  if (signedIn)
    return (
      <div className="sticker space-y-3 bg-white p-6 text-center">
        <p>เข้าสู่ระบบอยู่ในชื่อ <b className="break-words">{account.username}</b></p>
        <Link href={next} className="btn btn-primary">ไปต่อ</Link>
        <p><Link href="/account" className="underline">จัดการบัญชี</Link></p>
      </div>
    );

  const verb = mode === "login" ? "เข้าสู่ระบบ" : "สมัคร";
  const title = mode === "login" ? "เข้าสู่ระบบ" : mode === "signup" ? "สมัครสมาชิก" : "ลืมรหัสผ่าน";
  return (
    <div className="sticker space-y-4 bg-white p-5 sm:p-6">
      <h1 className="text-center font-display text-3xl font-bold">{title}</h1>
      {account?.guest && mode !== "forgot" && (
        <p className="rounded-2xl bg-butter p-3 text-sm">ของขวัญที่คุณทำไว้ในเบราว์เซอร์นี้จะย้ายเข้าบัญชีให้อัตโนมัติ</p>
      )}

      {mode !== "forgot" && (
        <div className="space-y-2">
          <button type="button" className="btn btn-ghost w-full gap-2" disabled={busy || !providers?.google} onClick={google}>
            <GoogleMark /> {verb}ด้วย Google
          </button>
          <button type="button" className="btn btn-ghost w-full gap-2" disabled={busy || !providers?.line} onClick={() => void signInLine(next)}>
            <LineMark /> {verb}ด้วย LINE
          </button>
          {providers && (!providers.google || !providers.line) && (
            <p className="text-center text-xs text-ink-soft">
              {[!providers.google && "Google", !providers.line && "LINE"].filter(Boolean).join(" และ ")} ยังไม่เปิดใช้งาน
            </p>
          )}
          <p className="text-center text-sm text-ink-soft">หรือใช้อีเมล</p>
        </div>
      )}

      <form onSubmit={submit} className="space-y-3" noValidate>
        {mode === "signup" && (
          <label className="block font-bold">
            ชื่อที่ใช้แสดง (username)
            <input className="field mt-1 font-normal" autoComplete="nickname" maxLength={USERNAME_MAX} value={username} onChange={(e) => setUsername(e.target.value)} />
          </label>
        )}
        <label className="block font-bold">
          อีเมล
          <input className="field mt-1 font-normal" type="email" inputMode="email" autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {mode !== "forgot" && (
          <label className="block font-bold">
            รหัสผ่าน
            <input
              className="field mt-1 font-normal"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {mode === "signup" && <span className="mt-1 block text-xs font-normal text-ink-soft">อย่างน้อย {PASSWORD_MIN} ตัวอักษร</span>}
          </label>
        )}
        {error && <p role="alert" className="text-sm font-bold">{error}</p>}
        {notice && <p role="status" className="rounded-2xl bg-mint p-3 text-sm">{notice}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>
          {busy ? "สักครู่…" : mode === "login" ? "เข้าสู่ระบบ" : mode === "signup" ? "สมัครสมาชิก" : "ส่งลิงก์ตั้งรหัสผ่านใหม่"}
        </button>
      </form>

      <div className="flex flex-wrap justify-between gap-2 text-sm">
        {mode === "login" ? (
          <>
            <button type="button" className="min-h-11 underline" onClick={() => switchTo("signup")}>ยังไม่มีบัญชี? สมัครสมาชิก</button>
            <button type="button" className="min-h-11 underline" onClick={() => switchTo("forgot")}>ลืมรหัสผ่าน</button>
          </>
        ) : (
          <button type="button" className="min-h-11 underline" onClick={() => switchTo("login")}>มีบัญชีแล้ว? เข้าสู่ระบบ</button>
        )}
      </div>
      <p className="text-center text-xs text-ink-soft">ไม่ต้องล็อกอินก็ส่งของขวัญได้ ล็อกอินเพื่อเก็บของขวัญไว้ดูข้ามเครื่อง</p>
    </div>
  );
}
