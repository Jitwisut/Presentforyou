"use server";

import { redirect } from "next/navigation";
import { adminAuthClient, adminRole, adminReturn } from "@/lib/adminAuth";

export interface LoginState { error?: string; email?: string }
const DENIED = "อีเมลหรือรหัสผ่านไม่ถูกต้อง หรือบัญชีนี้ไม่มีสิทธิ์ผู้ดูแล";

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || typeof password !== "string" || !email || !password || email.length > 254 || password.length > 200)
    return { error: "กรอกอีเมลและรหัสผ่าน", email: typeof email === "string" ? email : "" };
  const sb = await adminAuthClient();
  const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
  if (error && (!error.status || error.status >= 500)) return { error: "ติดต่อระบบไม่ได้ กรุณาลองอีกครั้ง", email };
  // One message for every failure, so the form never reveals which emails are admins.
  if (error || !data.user || data.user.is_anonymous) return { error: DENIED, email };
  if (!(await adminRole(data.user.id))) {
    await sb.auth.signOut();
    return { error: DENIED, email };
  }
  redirect(adminReturn(form.get("next")));
}

export async function logout() {
  const sb = await adminAuthClient();
  await sb.auth.signOut();
  redirect("/admin/login");
}
