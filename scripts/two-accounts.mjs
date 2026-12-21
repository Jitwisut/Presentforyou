// Run with node --env-file=.env.local scripts/two-accounts.mjs against local Supabase.
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.ok(["localhost", "127.0.0.1"].includes(new URL(url).hostname));
const client = (key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) =>
  createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const admin = client(process.env.SUPABASE_SERVICE_ROLE_KEY);
const ids = [];
async function read(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}
async function account() {
  const email = crypto.randomUUID() + "@example.com";
  const password = crypto.randomUUID() + "Aa7!";
  const { user } = await read(admin.auth.admin.createUser({ email, password, email_confirm: true }));
  ids.push(user.id);
  const db = client();
  const login = await read(db.auth.signInWithPassword({ email, password }));
  assert.equal(login.user.id, user.id);
  return db;
}
try {
  const sender = await account();
  const recipient = await account();
  const gift = await read(sender.from("gifts").insert({
    owner_id: ids[0], type: "bouquet", payload: { v: 1, stems: [] },
  }).select().single());
  const lookup = db => db.from("gifts").select("*").eq("id", gift.id).maybeSingle();
  assert.equal(await read(lookup(recipient)), null);
  await read(sender.rpc("send_gift", { p_id: gift.id, p_unlock_at: null }));
  const opened = await read(recipient.rpc("open_gift", { p_slug: gift.slug }));
  assert.ok(opened.payload);
  assert.ok((await read(lookup(sender))).opened_at);
  assert.equal(await read(recipient.rpc("reply_to_gift", {
    p_slug: gift.slug, p_emoji: "", p_message: "ขอบคุณนะ",
  })), true);
  const replies = db => read(db.from("replies").select("message").eq("gift_id", gift.id));
  assert.deepEqual(await replies(sender), [{message:"ขอบคุณนะ"}]);
  assert.deepEqual(await replies(recipient), []);
  console.log("PASS two password sessions, draft isolation, send, open, reply and inbox");
} finally {
  const results = await Promise.all(ids.map(id => admin.auth.admin.deleteUser(id)));
  for (const result of results) assert.ifError(result.error);
}
