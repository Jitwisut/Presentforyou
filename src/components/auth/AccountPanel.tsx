"use client";
import PasswordField from "@/components/auth/PasswordField";
import Link from "@/components/FeedbackLink";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PASSWORD_MIN, authMessage, signOut, useAccount } from "@/lib/account";
import { supabase } from "@/lib/supabase";

const PROVIDER_TH: Record<string, string> = { email: "ชื่อผู้ใช้และรหัสผ่าน", google: "Google", line: "LINE" };

export default function AccountPanel() {
  const router = useRouter();
  const account = useAccount();
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    const { data } = supabase().auth.onAuthStateChange(event => {
      if (event === "SIGNED_OUT") setEnded(true);
      if (event === "SIGNED_IN") setEnded(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"password" | "logout" | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (account === undefined) return <p role="status" className="text-center text-ink-soft">กำลังโหลด…</p>;
  if (!account || account.guest)
    return (
      <div className="sticker space-y-3 bg-white p-6 text-center">
        <h1 className="font-display text-2xl font-bold">บัญชีของฉัน</h1>
        <p>{ended ? "เซสชันสิ้นสุดแล้ว เข้าสู่ระบบอีกครั้งเพื่อจัดการบัญชี" : "ยังไม่ได้เข้าสู่ระบบ"}</p>
        <Link href="/login?next=/account" className="btn btn-primary">เข้าสู่ระบบ / สมัครสมาชิก</Link>
      </div>
    );

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < PASSWORD_MIN) return setMsg({ ok: false, text: `รหัสผ่านต้องยาวอย่างน้อย ${PASSWORD_MIN} ตัวอักษร` });
    setMsg(null);
    setBusy("password");
    try {
      const { error } = await supabase().auth.updateUser({ password });
      if (!error) setPassword("");
      setMsg(error ? { ok: false, text: authMessage(error) } : { ok: true, text: "เปลี่ยนรหัสผ่านแล้ว" });
    } catch {
      setMsg({ ok: false, text: "เชื่อมต่อไม่สำเร็จ ลองอีกครั้งนะ" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <section className="sticker space-y-1 bg-white p-5">
        <h1 className="font-display text-2xl font-bold">บัญชีของฉัน</h1>
        <p className="break-words text-sm">{account.loginName ? `ชื่อผู้ใช้: ${account.loginName}` : account.username}</p>
        <p className="text-sm text-ink-soft">เข้าสู่ระบบด้วย {PROVIDER_TH[account.provider] ?? account.provider}</p>
      </section>

      {account.loginName && (
        <form onSubmit={savePassword} className="sticker space-y-3 bg-white p-5">
          <PasswordField label="เปลี่ยนรหัสผ่าน" id="password" aria-invalid={msg?.ok === false} aria-describedby={msg ? "password-result" : undefined} readOnly={!!busy} autoComplete="new-password" maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} />
          <span className="mt-1 block text-xs font-normal text-ink-soft">ลืมรหัสผ่านแล้วกู้คืนไม่ได้ จดไว้ให้ดีนะ</span>
          <button className="btn btn-ghost w-full" disabled={!!busy} aria-busy={busy === "password"}>{busy === "password" ? "กำลังบันทึก…" : "บันทึกรหัสผ่าน"}</button>
        </form>
      )}

      {msg && <p id="password-result" role={msg.ok ? "status" : "alert"} className={`rounded-2xl p-3 text-sm ${msg.ok ? "bg-mint text-[var(--success)]" : "alert-error"}`}>{msg.text}</p>}

      <div className="flex flex-wrap justify-between gap-2">
        <Link href="/my" className="btn btn-ghost">ของขวัญของฉัน</Link>
        <button
          className="btn btn-ghost"
          disabled={!!busy}
          aria-busy={busy === "logout"}
          onClick={async () => {
            setBusy("logout");
            setMsg(null);
            try {
              await signOut();
              router.replace("/");
            } catch {
              setMsg({ ok: false, text: "ออกจากระบบไม่สำเร็จ ลองอีกครั้งนะ" });
              setBusy(null);
            }
          }}
        >
          {busy === "logout" ? "กำลังออกจากระบบ…" : "ออกจากระบบ"}
        </button>
      </div>
    </div>
  );
}
