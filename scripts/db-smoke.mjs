// End-to-end check of the gift core against local Supabase.
// Usage: node --env-file=.env.local scripts/db-smoke.mjs
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error("set NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY");

const client = () => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
let failed = 0;
const ok = (cond, label, extra = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}${extra ? `  — ${extra}` : ""}`);
  if (!cond) failed++;
};

// ---------- sender (anonymous account)
const owner = client();
const { data: s1, error: e1 } = await owner.auth.signInAnonymously();
ok(!e1 && s1.user, "anonymous sign-in", e1?.message);
const uid = s1.user.id;

const { data: g, error: e2 } = await owner.from("gifts")
  .insert({ owner_id: uid, type: "bouquet", payload: { v: 1, stems: [] }, sender_name: "A", recipient_name: "B", group_mode: true })
  .select().single();
ok(!e2 && g?.slug?.length === 10, "insert gift (column grants)", e2?.message);

const { error: eTier } = await owner.from("gifts").update({ tier: "year" }).eq("id", g.id);
ok(!!eTier, "owner cannot set tier directly", eTier?.message);
const { error: eForge } = await owner.from("gifts").insert({ owner_id: "00000000-0000-0000-0000-000000000000", type: "bouquet" });
ok(!!eForge, "cannot insert a gift for another user");

// group contribution before sending
const friend = client();
const { data: c1 } = await friend.rpc("add_contribution", { p_token: g.group_token, p_name: "Mind", p_message: "hbd", p_flower: { kind: "rose", color: "#F48FB1" } });
ok(c1 === true, "friend adds a flower via invite token");
const { data: grp } = await friend.rpc("get_group", { p_token: g.group_token });
ok(grp?.contributions?.length === 1, "get_group lists the friend");

const { data: sent, error: e3 } = await owner.rpc("send_gift", { p_id: g.id, p_unlock_at: null });
ok(!e3 && sent?.status === "sent" && sent.expires_at, "send_gift sets status + expiry", e3?.message);
const hours = (new Date(sent.expires_at) - new Date(sent.unlock_at)) / 3.6e6;
ok(Math.abs(hours - 24) < 0.01, "free link lasts 24 h", `${hours.toFixed(2)} h`);

// ---------- recipient (no session)
const rec = client();
const { data: peek } = await rec.rpc("peek_gift", { p_slug: g.slug });
ok(peek?.sender_name === "A" && !peek.locked, "peek_gift works without a session");
const { data: row1 } = await owner.from("gifts").select("opened_at").eq("id", g.id).single();
ok(row1.opened_at === null, "peek does NOT mark opened");

const { data: ownOpen } = await owner.rpc("open_gift", { p_slug: g.slug });
const { data: row2 } = await owner.from("gifts").select("opened_at").eq("id", g.id).single();
ok(ownOpen?.payload && row2.opened_at === null, "owner preview does NOT mark opened");

const { data: opened } = await rec.rpc("open_gift", { p_slug: g.slug });
ok(opened?.contributions?.length === 1, "open_gift returns payload + friends' flowers");
const { data: row3 } = await owner.from("gifts").select("opened_at").eq("id", g.id).single();
ok(row3.opened_at !== null, "recipient open marks opened");

const { error: eEdit } = await owner.from("gifts").update({ sender_name: "changed" }).eq("id", g.id).select().single();
ok(!!eEdit, "cannot edit after the recipient opened it");

const { data: r1 } = await rec.rpc("reply_to_gift", { p_slug: g.slug, p_emoji: "❤️", p_message: "" });
const { data: r2 } = await rec.rpc("reply_to_gift", { p_slug: g.slug, p_emoji: "", p_message: "ขอบคุณนะ" });
ok(r1 === true && r2 === true, "recipient replies (emoji + message)");
const { data: reps } = await owner.from("replies").select("*").eq("gift_id", g.id);
ok(reps?.length === 2, "owner sees replies");
const { error: eSeen } = await owner.from("replies").update({ seen: true }).eq("gift_id", g.id);
ok(!eSeen, "owner marks replies seen", eSeen?.message);
const { data: stranger } = await rec.from("replies").select("*");
ok((stranger ?? []).length === 0, "strangers can't read replies");
const { data: closed } = await friend.rpc("add_contribution", { p_token: g.group_token, p_name: "Late", p_message: "", p_flower: { kind: "rose", color: "#fff" } });
ok(closed === false, "group closes once delivered");

// ---------- scheduled gift
const { data: g2 } = await owner.from("gifts").insert({ owner_id: uid, type: "bouquet", payload: { v: 1 } }).select().single();
await owner.rpc("send_gift", { p_id: g2.id, p_unlock_at: new Date(Date.now() + 3600e3).toISOString() });
const { data: locked } = await rec.rpc("open_gift", { p_slug: g2.slug });
ok(locked?.locked === true && !locked.payload, "scheduled gift stays locked (no payload leak)");

// ---------- photobooth co-shoot
const strip = { v: 1, booth: "candy", layout: "strip4", filter: "rosy", slots: [{ photo: "http://127.0.0.1:54321/storage/v1/object/public/gift-media/o/a.jpg" }, { photo: null }, { photo: null }, { photo: null }] };
const { data: b } = await owner.from("gifts").insert({ owner_id: uid, type: "photobooth", payload: strip, group_mode: true }).select().single();
const { data: bg } = await friend.rpc("get_group", { p_token: b.group_token });
ok(bg?.booth?.slots === 4 && JSON.stringify(bg.booth.owner_filled) === "[0]", "get_group tells friends which slots are free");
ok((await friend.rpc("claim_slot", { p_token: b.group_token, p_name: "Mind", p_slot: 0, p_photo: "http://127.0.0.1:54321/storage/v1/object/public/gift-media/f/b.jpg" })).data === "taken", "can't take the owner's slot");
ok((await friend.rpc("claim_slot", { p_token: b.group_token, p_name: "Mind", p_slot: 1, p_photo: "http://127.0.0.1:54321/storage/v1/object/public/gift-media/f/b.jpg" })).data === "ok", "friend claims slot 2");
ok((await friend.rpc("claim_slot", { p_token: b.group_token, p_name: "Ploy", p_slot: 1, p_photo: "http://127.0.0.1:54321/storage/v1/object/public/gift-media/f/c.jpg" })).data === "taken", "second friend can't take the same slot");
ok((await friend.rpc("claim_slot", { p_token: b.group_token, p_name: "Ploy", p_slot: 9, p_photo: "http://127.0.0.1:54321/storage/v1/object/public/gift-media/f/c.jpg" })).data === "bad_slot", "out-of-range slot rejected");
ok((await friend.rpc("claim_slot", { p_token: b.group_token, p_name: "Ploy", p_slot: 2, p_photo: "javascript:alert(1)" })).data === "bad_photo", "non-http photo rejected");
ok((await friend.rpc("claim_slot", { p_token: b.group_token, p_name: "Ploy", p_slot: 2, p_photo: "https://evil.example/x.jpg" })).data === "bad_photo", "external (non-storage) photo rejected");
const { data: now } = await friend.rpc("server_now");
ok(!!now && Math.abs(new Date(now) - Date.now()) < 60e3, "server_now for synced countdown");

// ---------- storage
const png = new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" });
const { error: up1 } = await owner.storage.from("gift-media").upload(`${uid}/t.png`, png, { contentType: "image/png" });
ok(!up1, "upload into own folder", up1?.message);
const { error: up2 } = await owner.storage.from("gift-media").upload(`someone-else/t.png`, png, { contentType: "image/png" });
ok(!!up2, "cannot upload into another user's folder");

await owner.from("gifts").delete().in("id", [g.id, g2.id, b.id]);
console.log(failed ? `\n${failed} check(s) FAILED` : "\nall checks passed");
process.exit(failed ? 1 : 0);
