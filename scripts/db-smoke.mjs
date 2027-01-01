// End-to-end check of the gift core against local Supabase.
// Usage: node --env-file=.env.local scripts/db-smoke.mjs
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error("set NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY");

if (!["localhost", "127.0.0.1"].includes(new URL(url).hostname)) throw Error("Local Supabase only");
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
ok(Math.abs(hours - 1) < 0.01, "Starter link lasts 1 h", `${hours.toFixed(2)} h`);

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
// claim_slot only takes a photo that really is in the bucket
const { data: { user: booth } } = await friend.auth.signInAnonymously();
const friendPath = `${booth.id}/${crypto.randomUUID()}.jpg`;
await friend.storage.from("gift-media").upload(friendPath, new Blob([new Uint8Array([255, 216, 255])], { type: "image/jpeg" }), { contentType: "image/jpeg" });
const friendPhoto = friend.storage.from("gift-media").getPublicUrl(friendPath).data.publicUrl;
const { data: bg } = await friend.rpc("get_group", { p_token: b.group_token });
ok(bg?.booth?.slots === 4 && JSON.stringify(bg.booth.owner_filled) === "[0]", "get_group tells friends which slots are free");
ok((await friend.rpc("claim_slot", { p_token: b.group_token, p_name: "Mind", p_slot: 0, p_photo: friendPhoto })).data === "taken", "can't take the owner's slot");
ok((await friend.rpc("claim_slot", { p_token: b.group_token, p_name: "Mind", p_slot: 1, p_photo: friendPhoto })).data === "ok", "friend claims slot 2");
ok((await friend.rpc("claim_slot", { p_token: b.group_token, p_name: "Ploy", p_slot: 1, p_photo: friendPhoto })).data === "taken", "second friend can't take the same slot");
ok((await friend.rpc("claim_slot", { p_token: b.group_token, p_name: "Ploy", p_slot: 9, p_photo: friendPhoto })).data === "bad_slot", "out-of-range slot rejected");
ok((await friend.rpc("claim_slot", { p_token: b.group_token, p_name: "Ploy", p_slot: 2, p_photo: "javascript:alert(1)" })).data === "bad_photo", "non-http photo rejected");
ok((await friend.rpc("claim_slot", { p_token: b.group_token, p_name: "Ploy", p_slot: 2, p_photo: "https://evil.example/x.jpg" })).data === "bad_photo", "external (non-storage) photo rejected");
ok((await friend.rpc("claim_slot", { p_token: b.group_token, p_name: "Ploy", p_slot: 2, p_photo: friendPhoto.replace(/[^/]+$/, crypto.randomUUID() + ".jpg") })).data === "bad_photo", "photo that was never uploaded rejected");
ok((await friend.rpc("add_contribution", { p_token: b.group_token, p_name: "Ploy", p_message: "", p_flower: { slot: 2, photo: "https://evil.example/x.jpg" } })).data === false, "no way around claim_slot");
const { data: now } = await friend.rpc("server_now");
ok(!!now && Math.abs(new Date(now) - Date.now()) < 60e3, "server_now for synced countdown");

// ---------- storage
const png = new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" });
const { error: up1 } = await owner.storage.from("gift-media").upload(`${uid}/t.png`, png, { contentType: "image/png" });
ok(!up1, "upload into own folder", up1?.message);
const { error: up2 } = await owner.storage.from("gift-media").upload(`someone-else/t.png`, png, { contentType: "image/png" });
ok(!!up2, "cannot upload into another user's folder");

// ---------- cake: friends' candles, melt clock, public showcase
const cake = { v: 1, shape: "heart", writing: { text: "HBD มายด์" }, cookie: { text: "25" }, photo: "http://x/p.jpg", card: { to: "มายด์", text: "secret", from: "ต้น" }, media: { photos: ["a"], voice: "v", music: "m" }, floating: "hi", toppers: [] };
const { data: ck, error: eCake } = await owner.from("gifts").insert({ owner_id: uid, type: "cake", payload: cake, group_mode: true, sender_name: "ต้น", recipient_name: "มายด์" }).select().single();
ok(!eCake && ck?.type === "cake", "insert cake gift", eCake?.message);
ok((await friend.rpc("add_contribution", { p_token: ck.group_token, p_name: "Ploy", p_message: "ขอให้มีความสุข", p_flower: { kind: "candle", color: "#FFB3C7", style: "stick" } })).data === true, "friend plants a candle with a wish");
await owner.rpc("send_gift", { p_id: ck.id, p_unlock_at: null });
const { data: ckOpen } = await rec.rpc("open_gift", { p_slug: ck.slug });
ok(ckOpen?.unlock_at && ckOpen?.server_now && ckOpen.contributions?.[0]?.message === "ขอให้มีความสุข", "open_gift returns unlock_at + server_now + wishes");
ok((await friend.rpc("add_contribution", { p_token: ck.group_token, p_name: "Late", p_message: "", p_flower: { kind: "candle", color: "#fff", style: "stick" } })).data === false, "no more candles after delivery");

const thumbPath = `${uid}/${crypto.randomUUID()}.png`;
await owner.storage.from("gift-media").upload(thumbPath, png, { contentType: "image/png" });
const liker = client();
const { data: likerSession } = await liker.auth.signInAnonymously();
const likerPath = `${likerSession.user.id}/${crypto.randomUUID()}.png`;
await liker.storage.from("gift-media").upload(likerPath, png, { contentType: "image/png" });
const { error: eStranger } = await liker.rpc("showcase_publish", { p_gift: ck.id, p_title: "x", p_thumb: likerPath });
ok(!!eStranger && /not_found/.test(eStranger.message), "signed-in stranger can't publish someone else's cake", eStranger?.message);
const tryThumb = async (t) => (await owner.rpc("showcase_publish", { p_gift: ck.id, p_title: "เค้กหัวใจ", p_thumb: t })).error;
ok(!!(await tryThumb(`https://evil.example/x?/storage/v1/object/public/gift-media/${thumbPath}`)), "thumbnail URL on another host rejected");
ok(!!(await tryThumb(likerPath)), "thumbnail from another user's folder rejected");
ok(!!(await tryThumb(`${uid}/${crypto.randomUUID()}.png`)), "thumbnail that was never uploaded rejected");
const { data: entryId, error: ePub } = await owner.rpc("showcase_publish", { p_gift: ck.id, p_title: "เค้กหัวใจ", p_thumb: thumbPath });
ok(!ePub && !!entryId, "owner publishes to the showcase", ePub?.message);
const { data: pub } = await rec.rpc("showcase_get", { p_id: entryId });
const dsg = pub?.design ?? {};
ok(pub && dsg.shape === "heart" && dsg.writing?.text === "" && dsg.cookie?.text === "" && dsg.photo === null && dsg.card?.text === "" && dsg.media?.photos?.length === 0 && dsg.floating === "" && !JSON.stringify(pub).includes("มายด์"),
  "showcase strips words, photo, card, media and names");
const l1 = (await liker.rpc("showcase_like", { p_id: entryId, p_on: true })).data;
const l2 = (await liker.rpc("showcase_like", { p_id: entryId, p_on: true })).data;
ok(l1?.likes === 1 && l2?.likes === 1, "one like per account (second like is a no-op)");
const { data: listed } = await rec.rpc("showcase_list", { p_sort: "top", p_limit: 10, p_offset: 0 });
ok(listed?.some((e) => e.id === entryId && e.likes === 1 && !("design" in e)), "showcase_list shows the entry (no design payload)");
const reporters = [liker, client(), client()];
for (const r of reporters.slice(1)) await r.auth.signInAnonymously();
for (const r of reporters) await r.rpc("showcase_report", { p_id: entryId });
const { data: afterReports } = await rec.rpc("showcase_get", { p_id: entryId });
ok(afterReports?.id === entryId, "reports alone do not hide an entry");
ok((await owner.rpc("showcase_unpublish", { p_gift: ck.id })).data === true, "owner removes their entry");

// ---------- บอกรัก (ask): answer stats + private reaction clip
const { data: ak } = await owner.from("gifts").insert({ owner_id: uid, type: "ask", payload: { v: 1 }, sender_name: "ต้น", recipient_name: "มายด์" }).select().single();
ok((await rec.rpc("answer_gift", { p_slug: ak.slug, p_no_attempts: 1, p_think_ms: 10, p_quiz: [] })).data === "not_found", "can't answer an unsent ask");
await owner.rpc("send_gift", { p_id: ak.id, p_unlock_at: null });
ok((await owner.rpc("answer_gift", { p_slug: ak.slug, p_no_attempts: 3, p_think_ms: 4000, p_quiz: [] })).data === "preview", "owner's own preview records no answer");
ok(((await owner.from("answers").select("*").eq("gift_id", ak.id)).data ?? []).length === 0, "…and leaves no answer row");
ok((await rec.rpc("answer_gift", { p_slug: ak.slug, p_no_attempts: 5000, p_think_ms: 12345, p_quiz: [1, 0] })).data === "ok", "recipient answers yes");
ok((await rec.rpc("answer_gift", { p_slug: ak.slug, p_no_attempts: 1, p_think_ms: 1, p_quiz: [] })).data === "already", "first answer wins");
const { data: ans } = await owner.from("answers").select("*").eq("gift_id", ak.id).single();
ok(ans?.no_attempts === 999 && ans.think_ms === 12345 && JSON.stringify(ans.quiz) === "[1,0]" && ans.seen === false, "owner sees the answer (attempts clamped)", JSON.stringify(ans));
ok(((await rec.from("answers").select("*")).data ?? []).length === 0, "strangers can't read answers");

const { data: ak2 } = await owner.from("gifts").insert({ owner_id: uid, type: "ask", payload: { v: 1 } }).select().single();
await owner.rpc("send_gift", { p_id: ak2.id, p_unlock_at: new Date(Date.now() + 3600e3).toISOString() });
ok((await rec.rpc("answer_gift", { p_slug: ak2.slug, p_no_attempts: 0, p_think_ms: 1, p_quiz: [] })).data === "locked", "no answer before the gift unlocks");

const webm = new Blob([new Uint8Array([26, 69, 223, 163])], { type: "video/webm" });
const viewer = client();
const { data: viewerSession } = await viewer.auth.signInAnonymously();
const vid = viewerSession.user.id;
const clipPath = `${vid}/${ak.slug}/${crypto.randomUUID()}.webm`;
const { error: eUp } = await viewer.storage.from("ask-clips").upload(clipPath, webm, { contentType: "video/webm" });
ok(!eUp, "recipient uploads a reaction clip for the answered gift", eUp?.message);
const { error: eUp2 } = await viewer.storage.from("ask-clips").upload(`${vid}/${ak2.slug}/${crypto.randomUUID()}.webm`, webm, { contentType: "video/webm" });
ok(!!eUp2, "no clip upload for a gift that isn't answered/open");
ok((await viewer.rpc("attach_clip", { p_slug: ak.slug, p_path: `${vid}/${ak.slug}/${crypto.randomUUID()}.webm` })).data === false, "can't attach a clip that was never uploaded");
ok((await viewer.rpc("attach_clip", { p_slug: ak.slug, p_path: clipPath })).data === true, "recipient attaches the clip");
const { error: eUp3 } = await viewer.storage.from("ask-clips").upload(`${vid}/${ak.slug}/${crypto.randomUUID()}.webm`, webm, { contentType: "video/webm" });
ok(!!eUp3, "only one clip per answer");
const { error: eView } = await viewer.storage.from("ask-clips").download(clipPath);
ok(!!eView, "the uploader can't read the clip back");
const { error: eAnon } = await rec.storage.from("ask-clips").download(clipPath);
ok(!!eAnon, "no session can't read the clip");
const { error: eLiker } = await liker.storage.from("ask-clips").createSignedUrl(clipPath, 60);
ok(!!eLiker, "another signed-in user can't get a link to the clip");
const { data: signed, error: eSign } = await owner.storage.from("ask-clips").createSignedUrl(clipPath, 60);
ok(!eSign && signed?.signedUrl && (await fetch(signed.signedUrl)).ok, "owner gets a signed link to the clip", eSign?.message);
const { data: removed, error: eRm } = await owner.storage.from("ask-clips").remove([clipPath]);
await owner.rpc("forget_clip", { p_gift: ak.id });
const { data: ans2 } = await owner.from("answers").select("clip_path").eq("gift_id", ak.id).single();
ok(!eRm && removed?.length === 1 && ans2.clip_path === null, "owner deletes the clip", eRm?.message);

await owner.from("gifts").delete().in("id", [g.id, g2.id, b.id, ck.id, ak.id, ak2.id]);
console.log(failed ? `\n${failed} check(s) FAILED` : "\nall checks passed");
process.exit(failed ? 1 : 0);
