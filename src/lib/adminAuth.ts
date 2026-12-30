import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

const url = () => process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!;

/** Service-role client. Server only, and only after requireAdmin() has passed. */
export function adminDb() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient(url(), key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/**
 * Auth client for the admin session. It uses its own cookie name so signing in here never replaces
 * the anonymous account that senders on the same browser use for "My gifts".
 */
export async function adminAuthClient() {
  const jar = await cookies();
  return createServerClient(url(), process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookieOptions: { name: "sb-admin-auth" },
    cookies: {
      getAll: () => jar.getAll(),
      setAll(list) {
        // Server Components can't write cookies; the session refresh then happens on the next action.
        try { list.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch {}
      },
    },
  });
}

export type AdminRole = "owner" | "viewer";
export interface Admin { id: string; email: string; role: AdminRole }

export async function adminRole(userId: string): Promise<AdminRole | null> {
  const { data } = await adminDb().from("admins").select("role").eq("user_id", userId).maybeSingle();
  return data?.role === "owner" || data?.role === "viewer" ? data.role : null;
}

/** The signed-in admin, or null. Re-validates the session with Supabase Auth and re-reads the role every request. */
export const adminUser = cache(async () => {
  const sb = await adminAuthClient();
  const { data, error } = await sb.auth.getUser();
  const user = data.user;
  if (error || !user || user.is_anonymous) return null;
  return user;
});

export const getAdmin = cache(async (): Promise<Admin | null> => {
  const user = await adminUser();
  if (!user) return null;
  const role = await adminRole(user.id);
  return role ? { id: user.id, email: user.email ?? "", role } : null;
});

export function adminReturn(value: unknown) {
  if (typeof value !== "string" || !/^\/admin(?:\/(orders|gifts|reports|reviews|errors|payments|plans|settings))?(?:\?|$)/.test(value)) return "/admin";
  const url = new URL(value, "https://localhost");
  const params = new URLSearchParams();
  for (const key of ["q", "page", "status"]) {
    const v = url.searchParams.get(key);
    if (v && /^[a-zA-Z0-9-]{1,36}$/.test(v)) params.set(key, v);
  }
  return url.pathname + (params.size ? "?" + params : "");
}

/** Pages: send visitors to the login form. Server Actions: throw, so a forged POST changes nothing. */
export async function requireAdmin(opts: { role?: AdminRole; page?: boolean } = {}): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) {
    if (opts.page) redirect("/admin/login?next=" + encodeURIComponent(adminReturn((await headers()).get("x-admin-return"))));
    throw new Error("unauthorized");
  }
  if (opts.role === "owner" && admin.role !== "owner") throw new Error("forbidden");
  return admin;
}

export async function audit(adminId: string, action: string, detail: Record<string, unknown> = {}) {
  await adminDb().from("admin_audit").insert({ admin_id: adminId, action, detail });
}
