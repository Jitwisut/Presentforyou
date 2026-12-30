"use client";
import PasswordField from "@/components/auth/PasswordField";
import Link from "@/components/FeedbackLink";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { checkUsername } from "@/lib/usernames";
import Turnstile, { TURNSTILE_SITE_KEY } from "./Turnstile";
import { PASSWORD_MIN, checkCredentials, lineAsksPassword, signInGoogle, signInLine, signInUsername, signUpUsername, useAccount } from "@/lib/account";

type Mode = "login" | "signup";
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
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [action, setAction] = useState<"credentials" | "google" | "line" | null>(null);
  const busy = action !== null;

  useEffect(() => {
    const reset = () => setAction(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  const [captcha, setCaptcha] = useState("");
  const [captchaRun, setCaptchaRun] = useState(0); // remount the box: a token works once
  const needCaptcha = mode === "signup" && !!TURNSTILE_SITE_KEY;
  const [error, setError] = useState(ERRORS[params.get("error") ?? ""] ?? "");
  const [providerAttempt, retry] = useState(0);
  const [providerError, setProviderError] = useState(false);
  const [providers, setProviders] = useState<{ google: boolean; line: boolean } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/providers")
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((p) => alive && setProviders({ google: !!p.google, line: !!p.line }))
      .catch(() => alive && setProviderError(true));
    return () => {
      alive = false;
    };
  }, [providerAttempt]);

  const linePassword = useSyncExternalStore(() => () => {}, lineAsksPassword, () => false);
  const signedIn = account && !account.guest;
  const switchTo = (m: Mode) => {
    setCaptcha("");
    setMode(m);
    setError("");
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    const bad = checkCredentials(username, password);
    if (bad) {
      setError(bad);
      e.currentTarget.querySelector<HTMLInputElement>(checkUsername(username) ? "#username" : "#password")?.focus();
      return;
    }
    if (needCaptcha && !captcha) return setError("กรุณารอให้ยืนยันว่าไม่ใช่บอทเสร็จก่อน");
    setAction("credentials");
    try {
      const r = mode === "login" ? await signInUsername(username, password) : await signUpUsername(username, password, captcha);
      if (r.error) {
        setCaptcha("");
        setCaptchaRun((n) => n + 1);
        return setError(r.error);
      }
      router.replace(next);
    } catch {
      setError("เชื่อมต่อไม่สำเร็จ ลองอีกครั้งนะ");
    } finally {
      setAction(null);
    }
  }

  async function social(provider: "google" | "line") {
    if (busy) return;
    setError("");
    setAction(provider);
    try {
      if (provider === "line") return await signInLine(next);
      const result = await signInGoogle(next);
      if (!result.error) return;
      setError(result.error);
    } catch {
      setError("เชื่อมต่อไม่สำเร็จ ลองอีกครั้งนะ");
    }
    setAction(null);
  }

  if (signedIn)
    return (
      <div className="sticker space-y-3 bg-white p-6 text-center">
        <p>เข้าสู่ระบบอยู่ในชื่อ <b className="break-words">{account.username}</b></p>
        <Link href={next} className="btn btn-primary">ไปต่อ</Link>
        <p><Link href="/account" className="underline">จัดการบัญชี</Link></p>
      </div>
    );

  const invalid = !!error && error === checkCredentials(username, password);
  const verb = mode === "login" ? "เข้าสู่ระบบ" : "สมัคร";
  const title = mode === "login" ? "เข้าสู่ระบบ" : "สมัครสมาชิก";
  return (
    <div className="sticker space-y-4 bg-white p-5 sm:p-6">
      <h1 className="text-center font-display text-3xl font-bold">{title}</h1>
      {account?.guest && (
        <p className="rounded-2xl bg-butter p-3 text-sm">ของขวัญที่คุณทำไว้ในเบราว์เซอร์นี้จะย้ายเข้าบัญชีให้อัตโนมัติ</p>
      )}

      {providerError && <p role="alert" className="alert-error">โหลดตัวเลือกเข้าสู่ระบบไม่ได้ <button className="chip" onClick={() => { setProviderError(false); retry(n => n + 1); }}>ลองอีกครั้ง</button></p>}
      {(providers?.google || providers?.line) && (
        <div className="space-y-2">
          {providers.google && <button type="button" className="btn btn-ghost w-full gap-2" disabled={busy || !providers?.google} aria-busy={action === "google"} onClick={() => social("google")}>
            {action === "google" ? <><span className="spinner" aria-hidden />กำลังเปิด</> : <><GoogleMark /> {verb}ด้วย</>} Google
          </button>}
          {providers.line && <button type="button" className="btn btn-ghost w-full gap-2" disabled={busy || !providers?.line} aria-busy={action === "line"} onClick={() => social("line")}>
            {action === "line" ? <><span className="spinner" aria-hidden />กำลังเปิด</> : <><LineMark /> {verb}ด้วย</>} LINE
          </button>}
          {providers.line && linePassword && <p className="text-sm text-ink-soft">ในแอปบนหน้าจอโฮม LINE จะให้กรอกอีเมลและรหัสผ่านของ LINE</p>}
          <p className="text-center text-sm text-ink-soft">หรือใช้ชื่อผู้ใช้</p>
        </div>
      )}

      <form onSubmit={submit} className="space-y-3" noValidate>
        <label className="block font-bold">
          ชื่อผู้ใช้ (username)
          <input
            className="field mt-1 font-normal"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={20}
            id="username" aria-invalid={invalid && !!checkUsername(username)} aria-describedby={error ? "login-error" : undefined}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          {mode === "signup" && <span className="mt-1 block text-xs font-normal text-ink-soft">a-z ตัวเลข และ _ ยาว 3–20 ตัว</span>}
        </label>
        <PasswordField
          label="รหัสผ่าน"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          maxLength={72}
          id="password" aria-invalid={invalid && !checkUsername(username)} aria-describedby={error ? "login-error" : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {mode === "signup" && <span className="mt-1 block text-xs font-normal text-ink-soft">อย่างน้อย {PASSWORD_MIN} ตัวอักษร · จำไว้ให้ดี ลืมแล้วกู้คืนไม่ได้</span>}
        {mode === "login" && <p className="text-sm text-ink-soft">บัญชีชื่อผู้ใช้กู้รหัสผ่านไม่ได้ หากสมัครผ่าน Google หรือ LINE ให้ใช้ช่องทางเดิม</p>}
        {needCaptcha && <Turnstile key={captchaRun} onToken={setCaptcha} />}
        {error && <p id="login-error" role="alert" className="alert-error text-sm font-bold">{error}</p>}
        <button className="btn btn-primary w-full" aria-busy={action === "credentials"} disabled={busy || (needCaptcha && !captcha)}>
          {action === "credentials" ? <><span className="spinner" aria-hidden />กำลัง{title}…</> : title}
        </button>
      </form>

      <div className="flex flex-wrap justify-center gap-2 text-sm">
        {mode === "login" ? (
          <button type="button" className="min-h-11 underline" disabled={busy} onClick={() => switchTo("signup")}>ยังไม่มีบัญชี? สมัครสมาชิก</button>
        ) : (
          <button type="button" className="min-h-11 underline" disabled={busy} onClick={() => switchTo("login")}>มีบัญชีแล้ว? เข้าสู่ระบบ</button>
        )}
      </div>
      <p className="text-center text-xs text-ink-soft">ไม่ต้องล็อกอินก็ส่งของขวัญได้ ล็อกอินเพื่อเก็บของขวัญไว้ดูข้ามเครื่อง</p>
    </div>
  );
}
