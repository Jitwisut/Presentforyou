// Run after npm run build. Both the API and the fixtures bind to loopback only.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import { PACKAGES } from "../src/lib/packages.ts";

const id = "00000000-0000-0000-0000-000000000001";
const origin = "http://127.0.0.1:3241";
const auth = { Authorization: "Bearer local-fixture" };
const now = new Date().toISOString();
const pushJobs = [];
let promotion = false, flagError = false;
let role = "viewer", unavailable = false, pending = true, attempts = 0, paid = false, plan, ownerQuery;
const mock = createServer(async (req, res) => {
  const url = new URL(req.url, origin);
  const route = url.pathname.split("/").at(-1);
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  const send = (value, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(value));
  };
  switch (route) {
    case "admins": return send(role ? [{ user_id: id, role }] : []);
    case "user": return send({ id, role: "authenticated" });
    case "payment_accounts": return send([{ number: "0800000000", holder_name: "QA only" }]);
    case "site_settings":
      if (url.searchParams.get("key") === "eq.free_mode") return flagError ? send({}, 503) : send([{ value: promotion, updated_at: now }]);
      return unavailable ? send({ message: "unavailable" }, 400) : send([{ value: true }]);
    case "gifts": return send([{ type: "jar", status: "draft", package: paid ? "forever" : "starter", tier: paid ? "year" : "free" }]);
    case "ask_checkout":
      plan = body;
      return send({ id, created_at: now });
    case "ask_orders":
      ownerQuery = url.searchParams;
      // checkout asks for orders of another package: "plan=neq.<the one wanted>"
      if (!plan || ownerQuery.get("plan") === "neq." + plan.p_plan) return send([]);
      return send([{ id, plan: plan.p_plan, baht: plan.p_baht, created_at: now, paid_at: paid ? now : null }]);
    case "push_due_water":
    case "push_due_dates":
      pushJobs.push(route);
      return send([]);
    case "retire_expired_clips": return send(null);
    case "media_cleanup_due": return send([]);
    case "clip_cleanup": return send(pending ? [{ path: "fixture/test.mp4" }] : []);
    case "ask-clips":
      attempts++;
      if (attempts === 1) return send({ message: "simulated storage outage" }, 400);
      return send([{ name: "fixture/test.mp4" }]);
    case "finish_clip_cleanup":
      if (body.paths?.[0] === "fixture/test.mp4") pending = false;
      return send(null);
    default: return send({ message: "Unexpected fixture route" }, 404);
  }
});
mock.listen(3242, "127.0.0.1");
await once(mock, "listening");
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3241"], {
  stdio: "inherit",
  env: { ...process.env, SUPABASE_INTERNAL_URL: "http://127.0.0.1:3242",
    SUPABASE_SERVICE_ROLE_KEY: "local-fixture", SLIP2GO_API_URL: "https://fixture.slip2go.com",
    ASK_PAYMENTS_ENABLED: "true", PROMPTPAY_ID: "0800000000", PROMPTPAY_NAME_TH: "QA only", SLIP2GO_SECRET_KEY: "fixture", CRON_SECRET: "local-fixture" },
});
try {
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw Error("Local server unavailable");
    if (await fetch(origin + "/").then(r => r.ok, () => false)) break;
    await delay(100);
  }
  const session = { access_token: "local-fixture", refresh_token: "test", expires_at: Math.ceil(Date.now()/1000)+3600, user: { id } };
  const cookie = "sb-admin-auth=base64-" + Buffer.from(JSON.stringify(session)).toString("base64url");
  const admin = async () => (await fetch(origin + "/admin/payments", { headers: { cookie } })).text();
  const viewer = await admin();
  assert.match(viewer, /บัญชีนี้ดูได้อย่างเดียว/);
  assert(!viewer.includes("0800000000"));
  assert(viewer.includes("•••••••000"));
  role = "owner";
  assert((await admin()).includes("0800000000"));
  role = null;
  const revoked = await fetch(origin + "/admin/payments", { headers: { cookie }, redirect: "manual" });
  assert.match(revoked.headers.get("location") ?? (await revoked.text()), /admin\/login/);
  console.log("PASS viewer redaction, owner access and revoked admin role");
  for (const task of ["water", "dates"]) {
    const url = origin + "/api/cron/push-" + task;
    assert.equal((await fetch(url)).status, 401);
    assert.equal((await fetch(url, { headers: { Authorization: "Bearer wrong" } })).status, 401);
    const response = await fetch(url, { headers: auth });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { sent: 0, gone: 0, failed: 0 });
  }
  assert.deepEqual(pushJobs, ["push_due_water", "push_due_dates"]);
  console.log("PASS only authorized daily jobs read Push reminders");
  const cleanup = headers => fetch(origin + "/api/cron/purge-clips", { headers });
  assert.equal((await cleanup({})).status, 401);
  assert.equal((await cleanup(auth)).status, 500);
  assert(pending);
  assert.deepEqual(await (await cleanup(auth)).json(), { deleted: 1, media: 0 });
  assert(!pending);
  assert.deepEqual(await (await cleanup(auth)).json(), { deleted: 0, media: 0 });
  assert.equal(attempts, 2);
  console.log("PASS Storage outage, retry and empty queue");

  const payment = origin + "/api/ask/payment";
  const create = (pkg, more) => fetch(payment, { method: "POST", headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ giftId: id, plan: "pkg_" + pkg, ...more }) });
  promotion = true;
  assert.equal((await create("lover")).status, 409);
  assert.deepEqual(await (await fetch(origin + "/api/site")).json(), {free:true, payments:false});
  flagError = true;
  assert.equal((await create("lover")).status, 503);
  assert.equal((await fetch(origin + "/api/site")).status, 503);
  assert.equal(plan, undefined);
  promotion = flagError = false;
  unavailable = true;
  assert.equal((await create("lover")).status, 503);
  assert.equal(plan, undefined);
  unavailable = false;
  const site = await (await fetch(origin + "/api/site")).json();
  assert.equal(Date.parse(site.freeEnds) - Date.parse(now), 7 * 86_400_000, "free drafts end 7 days after free mode");
  for (const pkg of ["lover", "forever"]) {
    if (pkg === "forever") {
      // the Lover QR is still open: no second one until the sender says it was not paid
      const refused = await create(pkg);
      assert.equal(refused.status, 409);
      const { code, error } = await refused.json();
      assert.equal(code, "open_order");
      assert.match(error, /Lover 39 บาท/);
      assert.equal(plan.p_plan, "pkg_lover");
    }
    const result = await (await create(pkg, pkg === "forever" ? { replace: true } : {})).json();
    assert.equal(result.amount, PACKAGES[pkg].price);
    assert.equal(plan.p_baht, result.amount);
    assert.match(result.qr, /^data:image\/png;base64,/);
  }
  const status = payment + "?gift=" + id;
  assert.equal((await fetch(status)).status, 401);
  const lookup = async () => (await (await fetch(status, { headers: auth })).json()).order;
  assert.equal((await lookup()).paid_at, null);
  assert.equal(ownerQuery.get("owner_id"), "eq." + id);
  assert.equal(ownerQuery.get("gift_id"), "eq." + id);
  // Simulate a lost success response after the database already committed.
  paid = true;
  assert.equal((await lookup()).paid_at, now);
  assert.equal((await create("forever")).status, 409);
  console.log("PASS QR amounts, one open QR, status recovery and duplicate checkout rejection");
} finally {
  server.kill("SIGTERM");
  mock.close();
}
