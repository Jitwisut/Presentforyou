// Run after npm run build. The database and LINE are fixtures on loopback; no real message is ever sent.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import { bangkokToday, daysIn, daysUntil } from "../src/lib/dates.ts";
import { buildNotice, noticeText } from "../src/lib/lineNotice.ts";

const base = { recipient_name: " มายด์\n", title: null, on_date: null, days_left: null };
assert.equal(noticeText({ ...base, kind: "opened" }).title, "มายด์ เปิดของขวัญแล้ว");
assert.equal(noticeText({ ...base, recipient_name: null, kind: "reply" }).title, "ผู้รับ เขียนข้อความตอบกลับ");
const day = { ...base, kind: "date", title: "วันเกิดแม่", on_date: "2027-01-02" };
assert.match(noticeText({ ...day, days_left: 3 }).title, /^อีก 3 วัน วันเกิดแม่$/);
assert.match(noticeText({ ...day, days_left: 0 }).title, /^วันนี้/);
assert.match(noticeText({ ...day, days_left: 3 }).line, /2 มกราคม/);
assert(JSON.stringify(buildNotice(day, p => "https://x.test" + p)).includes("https://x.test/gifts"));
assert.equal(daysUntil(1, 2, "2026-12-30"), 3);
assert.equal(daysUntil(12, 30, "2026-12-30"), 0);
assert.equal(daysUntil(2, 29, "2026-12-31"), 59); // 28 February 2027
assert.equal(daysUntil(12, 29, "2026-12-30"), 364);
assert.deepEqual([daysIn(2), daysIn(4), daysIn(12)], [29, 30, 31]);
assert.equal(bangkokToday(new Date("2026-12-30T18:00:00Z")), "2026-12-31");
console.log("PASS wording and dates");

const sub = "U0123456789abcdef0123456789abcdef";
const row = n => ({ ...base, id: `00000000-0000-0000-0000-00000000000${n}`, line_sub: sub, kind: "opened" });
let waiting = [], finished = [], pushes = [], saved = null, friend = true, answer = () => [200, {}], queued = 0, user;
const mock = createServer(async (req, res) => {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  const send = (value, status = 200) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(value)); };
  const path = new URL(req.url, "http://x").pathname;
  if (path.startsWith("/v2/bot/")) {
    assert.equal(req.headers.authorization, "Bearer line-fixture");
    if (path === "/v2/bot/info") return send({ basicId: "@fixture" });
    if (path === "/v2/bot/profile/" + sub) return friend ? send({ userId: sub }) : send({ message: "Not found" }, 404);
    if (path === "/v2/bot/message/push") {
      pushes.push({ key: req.headers["x-line-retry-key"], ...body });
      const [status, value] = answer(pushes.length);
      return send(value, status);
    }
  }
  switch (path.split("/").at(-1)) {
    case "user": return user ? send(user) : send({ message: "bad" }, 401);
    case "claim_line_outbox": return send(waiting.splice(0));
    case "finish_line_outbox": finished.push(body); return send(null);
    case "queue_date_reminders": queued++; return send(1);
    case "line_settings":
      if (req.method === "POST") { saved = { ...saved, ...body }; return send(null, 201); }
      return send(saved ? [saved] : []);
    default: return send({ message: "Unexpected fixture route " + path }, 404);
  }
});
mock.listen(3244, "127.0.0.1");
await once(mock, "listening");
const env = { ...process.env, SUPABASE_INTERNAL_URL: "http://127.0.0.1:3244", SUPABASE_SERVICE_ROLE_KEY: "local-fixture",
  CRON_SECRET: "cron-fixture", LINE_API_URL: "http://127.0.0.1:3244" };
const start = (port, extra) => spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)],
  { stdio: ["ignore", "ignore", "inherit"], env: { ...env, ...extra } });
const servers = [start(3243, { LINE_CHANNEL_ACCESS_TOKEN: "line-fixture" }), start(3245, { LINE_CHANNEL_ACCESS_TOKEN: "" })];
const on = "http://127.0.0.1:3243", off = "http://127.0.0.1:3245";
try {
  for (const origin of [on, off]) {
    let up = false;
    for (let i = 0; i < 150 && !(up = await fetch(origin + "/robots.txt").then(r => r.ok, () => false)); i++) await delay(100);
    assert(up, "Local server unavailable");
  }
  const auth = { Authorization: "Bearer someone" };
  const settings = (origin, change) => fetch(origin + "/api/line/notify", change ? { method: "POST", headers: auth, body: JSON.stringify(change) } : { headers: auth });
  const cron = (origin, secret = "cron-fixture") => fetch(origin + "/api/cron/line-reminders", { headers: { Authorization: "Bearer " + secret } });

  // without a token nothing is claimed, queued or sent
  waiting = [row(1)];
  assert.equal((await fetch(off + "/api/line/flush", { method: "POST" })).status, 204);
  assert.deepEqual(await (await cron(off)).json(), { off: true });
  assert.deepEqual(await (await settings(off)).json(), { on: false });
  assert.equal(waiting.length, 1);
  assert.equal(queued, 0);
  console.log("PASS off without a token");

  assert.equal((await settings(on)).status, 401);
  user = { id: row(9).id, is_anonymous: true, app_metadata: {} };
  assert.equal((await settings(on)).status, 401);
  user = { id: row(9).id, app_metadata: { provider: "google" } };
  assert.deepEqual(await (await settings(on)).json(), { on: true, line: false });
  assert.equal((await settings(on, { gifts: true })).status, 409);
  user = { id: row(9).id, app_metadata: { line_sub: sub } };
  friend = false;
  assert.deepEqual(await (await settings(on, { gifts: true })).json(), { error: "need_friend" });
  assert.equal(saved, null);
  assert.equal((await settings(on, { gifts: false })).status, 200);
  friend = true;
  assert.equal((await settings(on, { gifts: true, extra: 1 })).status, 200);
  assert.equal((await settings(on, { gifts: "yes" })).status, 400);
  assert.equal(saved.extra, undefined);
  assert.deepEqual(await (await settings(on)).json(), { on: true, line: true, friend: true, addUrl: "https://line.me/R/ti/p/%40fixture", gifts: true, dates: false });
  console.log("PASS switches need a LINE account that added us");

  assert.equal((await fetch(on + "/api/line/flush", { method: "POST" })).status, 204);
  for (let i = 0; i < 50 && !finished.length; i++) await delay(50);
  assert.equal(pushes[0].to, sub);
  assert.equal(pushes[0].key, row(1).id);
  assert.deepEqual(finished, [{ p_id: row(1).id, p_failed: null }]);

  assert.equal((await cron(on, "wrong")).status, 401);
  finished = []; pushes = [];
  const replies = { [row(1).id]: [409, {}], [row(2).id]: [429, { message: "You have reached your monthly limit." }],
    [row(3).id]: [429, { message: "The API rate limit has been exceeded. Try again later." }], [row(4).id]: [500, {}],
    [row(5).id]: [400, {}], [row(6).id]: [401, {}] };
  answer = n => replies[pushes[n - 1].key];
  waiting = [1, 2, 3, 4, 5, 6].map(row).concat({ ...row(7), line_sub: null });
  assert.deepEqual(await (await cron(on)).json(), { queued: 1, claimed: 7, sent: 1 });
  const done = Object.fromEntries(finished.map(f => [f.p_id.at(-1), f.p_failed]));
  assert.deepEqual(done, { 1: null, 2: "quota", 5: "refused", 7: "no_line" }, "3, 4 and 6 wait for another try");
  console.log("PASS sending, retry key, quota and retries");
} finally {
  for (const server of servers) server.kill("SIGTERM");
  mock.close();
}
