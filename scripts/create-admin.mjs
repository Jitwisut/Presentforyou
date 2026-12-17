// Creates (or updates) an admin sign-in and grants it the owner / viewer role.
// Usage: ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='long passphrase' [ADMIN_ROLE=owner|viewer] \
//        node --env-file=.env.local scripts/create-admin.mjs
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY of the database you point it at.
import { createClient } from "@supabase/supabase-js";

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
const role = process.env.ADMIN_ROLE ?? "owner";
if (!url || !key || !email || !password) throw new Error("set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL and ADMIN_PASSWORD");
if (!["owner", "viewer"].includes(role)) throw new Error("ADMIN_ROLE must be owner or viewer");
if (password.length < 12) throw new Error("use a password of at least 12 characters");

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
let user;
const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (created.data.user) user = created.data.user;
else {
  // already exists: find it and reset the password
  for (let page = 1; !user && page <= 20; page++) {
    const { data } = await db.auth.admin.listUsers({ page, perPage: 200 });
    user = data?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (!data?.users.length) break;
  }
  if (!user) throw new Error(`cannot create or find ${email}: ${created.error?.message}`);
  const upd = await db.auth.admin.updateUserById(user.id, { password, email_confirm: true });
  if (upd.error) throw upd.error;
}
const { error } = await db.from("admins").upsert({ user_id: user.id, role });
if (error) throw error;
console.log(`admin ready: ${email} (${role})`);
