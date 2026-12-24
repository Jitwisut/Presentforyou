"use client";
import PasswordField from "@/components/auth/PasswordField";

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
      <PasswordField label="รหัสผ่าน" id="password" aria-invalid={!!state.error} aria-describedby={state.error ? "admin-error" : undefined} name="password" required autoComplete="current-password" maxLength={200} />
      {!pending && state.error && <p id="admin-error" role="alert" className="alert-error text-sm font-semibold">{state.error}</p>}
      <button type="submit" className="btn btn-primary min-h-11 w-full" disabled={pending} aria-busy={pending}>{pending ? <><span className="spinner" aria-hidden />กำลังเข้าสู่ระบบ…</> : "เข้าสู่ระบบ"}</button>
    </form>
  );
}
