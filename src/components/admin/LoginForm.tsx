"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/admin/login/actions";

export default function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className="block font-bold">อีเมล
        <input name="email" type="email" required autoComplete="username" className="field mt-1" maxLength={254} defaultValue={state.email} />
      </label>
      <label className="block font-bold">รหัสผ่าน
        <input name="password" type="password" required autoComplete="current-password" className="field mt-1" maxLength={200} />
      </label>
      {!pending && state.error && <p role="alert" className="text-sm font-semibold text-[#a12540]">{state.error}</p>}
      <button type="submit" className="btn btn-primary min-h-11 w-full" disabled={pending} aria-busy={pending}>{pending ? <><span className="spinner" aria-hidden />กำลังเข้าสู่ระบบ…</> : "เข้าสู่ระบบ"}</button>
    </form>
  );
}
