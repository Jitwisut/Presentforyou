"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { PASSWORD_MIN, USERNAME_MAX, authMessage, signOut, useAccount } from "@/lib/account";
import { supabase } from "@/lib/supabase";

const PROVIDER_TH: Record<string, string> = { email: "อีเมลและรหัสผ่าน", google: "Google", line: "LINE" };

export default function AccountPanel() {
  const router = useRouter();
  const reset = useSearchParams().get("reset") === "1";
  const account = useAccount();
  const [name, setName] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (account === undefined) return <p className="text-center text-ink-soft">กำลังโหลด…</p>;
  if (!account || account.guest)
    return (
      <div className="sticker space-y-3 bg-white p-6 text-center">
        <p>ยังไม่ได้เข้าสู่ระบบ</p>
        <Link href="/login?next=/account" className="btn btn-primary">เข้าสู่ระบบ / สมัครสมาชิก</Link>
      </div>
    );

  const shownName = name ?? account.username;
  const canPassword = account.provider === "email";

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    const value = shownName.trim();
    if (!value) return setMsg({ ok: false, text: "ชื่อห้ามว่าง" });
    setBusy(true);
    const { error } = await supabase().auth.updateUser({ data: { username: value.slice(0, USERNAME_MAX) } });
    setBusy(false);
    setMsg(error ? { ok: false, text: authMessage(error) } : { ok: true, text: "บันทึกชื่อแล้ว" });
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < PASSWORD_MIN) return setMsg({ ok: false, text: `รหัสผ่านต้องยาวอย่างน้อย ${PASSWORD_MIN} ตัวอักษร` });
    setBusy(true);
    const { error } = await supabase().auth.updateUser({ password });
    setBusy(false);
    if (!error) setPassword("");
    setMsg(error ? { ok: false, text: authMessage(error) } : { ok: true, text: "เปลี่ยนรหัสผ่านแล้ว" });
  }

  return (
    <div className="space-y-4">
      <section className="sticker space-y-1 bg-white p-5">
        <h1 className="font-display text-2xl font-bold">บัญชีของฉัน</h1>
        <p className="break-words text-sm">{account.email ?? "ไม่มีอีเมล"}</p>
        <p className="text-sm text-ink-soft">เข้าสู่ระบบด้วย {PROVIDER_TH[account.provider] ?? account.provider}</p>
      </section>

      <form onSubmit={saveName} className="sticker space-y-3 bg-white p-5">
        <label className="block font-bold">
          ชื่อที่ใช้แสดง
          <input className="field mt-1 font-normal" maxLength={USERNAME_MAX} value={shownName} onChange={(e) => setName(e.target.value)} />
        </label>
        <button className="btn btn-ghost w-full" disabled={busy}>บันทึกชื่อ</button>
      </form>

      {canPassword && (
        <form onSubmit={savePassword} className={`sticker space-y-3 p-5 ${reset ? "bg-butter" : "bg-white"}`}>
          <label className="block font-bold">
            {reset ? "ตั้งรหัสผ่านใหม่" : "เปลี่ยนรหัสผ่าน"}
            <input className="field mt-1 font-normal" type="password" autoComplete="new-password" maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button className="btn btn-ghost w-full" disabled={busy}>บันทึกรหัสผ่าน</button>
        </form>
      )}

      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-2xl p-3 text-sm ${msg.ok ? "bg-mint" : "bg-pink"}`}>{msg.text}</p>}

      <div className="flex flex-wrap justify-between gap-2">
        <Link href="/my" className="btn btn-ghost">ของขวัญของฉัน</Link>
        <button
          className="btn btn-ghost"
          onClick={async () => {
            await signOut();
            router.replace("/");
          }}
        >
          ออกจากระบบ
        </button>
      </div>
    </div>
  );
}
