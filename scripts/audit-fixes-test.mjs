// node --conditions=react-server scripts/audit-fixes-test.mjs
// The server and payload half of the fixes from the audit of 2027-01-01. Every outside call is a fixture; nothing leaves this computer.
import assert from "node:assert/strict";
import { test } from "node:test";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.test";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
process.env.SUPABASE_SERVICE_ROLE_KEY = "service-fixture";
process.env.NEXT_PUBLIC_SITE_URL = "https://site.test";
process.env.LINE_CHANNEL_ID = "1";
process.env.LINE_CHANNEL_SECRET = "line-fixture";
process.env.CRON_SECRET = "cron-fixture";
delete process.env.SUPABASE_INTERNAL_URL;
delete process.env.NEXT_PUBLIC_LIFF_ID;
await import("./ts-imports.mjs");

const calls = [];
let answer = () => undefined;
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(input instanceof Request ? input.url : input);
  const body = typeof init.body === "string" && init.body.startsWith("{") ? JSON.parse(init.body) : init.body;
  const call = { host: url.host, path: url.pathname, method: init.method ?? "GET", body };
  calls.push(call);
  const value = answer(call);
  assert(value !== undefined, `unexpected call ${call.method} ${url}`);
  return Response.json(value);
};
const route = (path) => import(`../src/app/api/${path}/route.ts`);
const base = "https://db.test/storage/v1/object/public/gift-media/";

test("LINE sign-in: the token is in a cookie of this browser, never in the address", async () => {
  const sub = "U0123456789abcdef0123456789abcdef";
  const callback = await route("auth/line/callback"), session = await route("auth/line/session");
  answer = ({ path }) => path.endsWith("/token") ? { id_token: "id" } : path.endsWith("/verify") ? { sub, nonce: "n", name: "มายด์" }
    : path.endsWith("/auth_user_by_email") ? [{ id: "1", line_sub: sub }] : path.endsWith("/generate_link") ? { hashed_token: "hash-fixture", id: "1" } : undefined;
  const cookie = "pfy_line=" + encodeURIComponent(JSON.stringify({ state: "state", nonce: "n", next: "/jar" }));
  const go = (state) => callback.GET(new Request(`https://site.test/api/auth/line/callback?code=c&state=${encodeURIComponent(state)}`, { headers: { cookie } }));

  const ok = await go("state");
  assert.equal(ok.headers.get("location"), "https://site.test/auth/callback?line=1&next=%2Fjar");
  const set = ok.headers.getSetCookie().find((c) => c.startsWith("pfy_line_session="));
  assert.match(set, /^pfy_line_session=hash-fixture; Path=\/api\/auth\/line; HttpOnly; SameSite=Lax; Max-Age=120/);

  // same number of letters as the real state, more bytes: used to throw
  for (const wrong of ["stats", "กกกกก"]) {
    const res = await go(wrong);
    assert.equal(res.headers.get("location"), "https://site.test/login?error=line_failed");
    assert(!res.headers.getSetCookie().some((c) => c.startsWith("pfy_line_session=")));
  }

  const used = await session.POST(new Request("https://site.test/api/auth/line/session", { method: "POST", headers: { cookie: set.split(";")[0] } }));
  assert.deepEqual(await used.json(), { token_hash: "hash-fixture" });
  assert.match(used.headers.get("set-cookie"), /^pfy_line_session=; .*Max-Age=0/);
  for (const headers of [{}, { cookie: "pfy_line_session=%E0%A4%A" }]) {
    assert.equal((await session.POST(new Request("https://site.test/api/auth/line/session", { method: "POST", headers }))).status, 401);
  }
});

test("sign-up: an address over its own limit does not use up the site's", async () => {
  const { signupAllowed } = await import("../src/lib/authServer.ts");
  const req = new Request("https://site.test", { headers: { "x-real-ip": "203.0.113.1" } });
  const keys = async (reply) => {
    calls.length = 0;
    answer = ({ body }) => reply(body.p_key);
    const allowed = await signupAllowed(req);
    return [allowed, calls.map((c) => c.body.p_key.split(":")[0])];
  };
  assert.deepEqual(await keys(() => true), [true, ["ip", "all"]]);
  assert.deepEqual(await keys((key) => key === "all"), [false, ["ip"]]);
  assert.deepEqual(await keys((key) => key !== "all"), [false, ["ip", "all"]]);
});

test("a gift that is still locked shows no picture of what is inside", async () => {
  const { giftCoverUrl } = await import("../src/lib/lineCoverServer.ts");
  answer = ({ path }) => path.endsWith("/gifts") ? { owner_id: "owner" } : path.includes("/object/list/") ? [{ name: "cover-slug1-1700000000000.jpg" }] : undefined;
  const cover = base + "owner/cover-slug1-1700000000000.jpg";
  assert.equal(await giftCoverUrl("slug1", { type: "cake", locked: true }), null);
  assert.equal(await giftCoverUrl("slug1", { type: "cake", locked: false }), cover);
  assert.equal(await giftCoverUrl("slug1", { type: "countdown", locked: true }), cover);
});

test("the daily cleanup removes files of deleted gifts, also when no clip is waiting", async () => {
  const { GET } = await route("cron/purge-clips");
  let waiting = ["a/1.jpg", "a/2.webm"], removed = [];
  answer = ({ path, method, body }) => {
    if (path.endsWith("/retire_expired_clips")) return null;
    if (path.endsWith("/clip_cleanup")) return [];
    if (path.endsWith("/media_cleanup_due")) return waiting;
    if (method === "DELETE" && path.endsWith("/object/gift-media")) return removed.push(...body.prefixes), [];
    if (path.endsWith("/finish_media_cleanup")) return waiting = waiting.filter((p) => !body.paths.includes(p)), null;
  };
  const run = (key) => GET(new Request("https://site.test", { headers: { authorization: "Bearer " + key } }));
  assert.equal((await run("wrong")).status, 401);
  assert.deepEqual(await (await run("cron-fixture")).json(), { deleted: 0, media: 2 });
  assert.deepEqual(removed, ["a/1.jpg", "a/2.webm"]);
  assert.deepEqual(waiting, []);
});

test("photos and voice only load from our own storage", async () => {
  const [{ normalizeDoll, allowedDoll }, { normalizeCake }, { normalizeBouquet }, { normalizeAsk }, S] = await Promise.all(
    ["doll", "cake", "bouquet", "ask", "strip"].map((f) => import(`../src/lib/${f}.ts`)));
  const own = base + "u/a.jpg";
  const bad = ["https://evil.test/a.jpg", "https://evil.test/storage/v1/object/public/gift-media/u/a.jpg", "https://db.test.evil.test/storage/v1/object/public/gift-media/a.jpg", "javascript:alert(1)", own + '" onload="x', 5];
  const media = { photos: [...bad, own], voice: bad[0], music: null };
  for (const doc of [normalizeDoll({ media }), normalizeCake({ media }), normalizeBouquet({ media })]) {
    assert.deepEqual([doc.media.photos, doc.media.voice], [[own], null]);
  }
  assert.equal(normalizeCake({ photo: bad[1] }).photo, null);
  assert.equal(normalizeCake({ photo: own }).photo, own);
  const ask = normalizeAsk({ pages: [{ kind: "photo", photos: media.photos }], media });
  assert.deepEqual([ask.pages[0].photos, ask.media.voice], [[own], null]);

  const strip = S.newStrip("candy");
  strip.slots[0].photo = bad[1];
  strip.slots[1].photo = own;
  strip.media.voice = bad[0];
  const shown = S.mergeShots(S.sentStrip(strip), [{ name: "x", flower: { slot: 0, photo: bad[1] } }, { name: "y", flower: { slot: 2, photo: own } }]);
  assert.deepEqual([...shown.slots.slice(0, 3).map((s) => s.photo), shown.media.voice], [null, own, own, null]);

  const pair = { ...normalizeDoll({}), animal: "fox", partner: "lion", name: "kept" };
  const plain = allowedDoll(pair, null);
  assert.deepEqual([plain.animal, plain.partner, plain.name], ["bear", null, "kept"]);
  assert.deepEqual([allowedDoll(pair, "duo").animal, allowedDoll(pair, "duo").partner], ["fox", "lion"]);
  assert.deepEqual([allowedDoll(pair, "single").animal, allowedDoll(pair, "single").partner], ["fox", null]);
});
