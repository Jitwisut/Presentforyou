// Local production server on 3218. Notifications from the first tap to the picture on the phone. The push service and Supabase are answered here.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const origin = "http://127.0.0.1:3218";
const shots = "analytics-shots";
mkdirSync(shots, { recursive: true });
const user = { id: "10000000-0000-0000-0000-000000000012", role: "authenticated", is_anonymous: true, user_metadata: {}, app_metadata: {} };
const key = "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";
const endpoint = "https://fcm.googleapis.com/fcm/send/qa";
const slug = "tree-qa";
const grow = (watered) => ({ grown: 2, need: 7, role: "recipient", owner_today: false, recipient_today: watered, today: "2026-12-30", notes: [] });

async function visitor(browser, { width = 390, configured = true, userAgent } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, timezoneId: "Asia/Bangkok", reducedMotion: "reduce", ...(userAgent && { userAgent }) });
  await context.grantPermissions(["notifications"], { origin });
  const calls = [], crashes = [];
  let saved = null, dates = [], watered = false;
  // a browser in a test has no push service behind it
  await context.addInitScript((endpoint) => {
    const make = (appKey) => ({
      endpoint, options: { applicationServerKey: appKey }, getKey: (n) => new Uint8Array(n === "auth" ? 16 : 65).fill(4).buffer,
      unsubscribe: async () => { localStorage.removeItem("qa-push"); return true; },
    });
    PushManager.prototype.subscribe = async function ({ applicationServerKey, userVisibleOnly }) {
      if (!userVisibleOnly) throw new Error("silent push");
      localStorage.setItem("qa-push", JSON.stringify([...applicationServerKey]));
      return make(applicationServerKey.buffer);
    };
    PushManager.prototype.getSubscription = async () => {
      const k = localStorage.getItem("qa-push");
      return k ? make(new Uint8Array(JSON.parse(k)).buffer) : null;
    };
  }, endpoint);
  await context.route("**/*", (route) => {
    const req = route.request(), url = new URL(req.url()), method = req.method();
    const send = (json, status = 200) => route.fulfill({ json, status });
    const body = () => req.postDataJSON() ?? {};
    if (url.href === origin + "/api/site") return send({ free: true, payments: false });
    if (url.href === origin + "/api/push") {
      if (method === "GET") return send({ key: configured ? key : null });
      calls.push([method, body(), !!req.headers().authorization]);
      if (method === "POST") {
        if (!req.headers().authorization && !body().tree && !saved) return send({ error: "unauthorized" }, 401);
        saved ??= { opened: true, water: true, dates: true, trees: [] };
        if (body().tree) saved.trees = [body().tree];
        return send(saved);
      }
      if (method === "PATCH") { const { endpoint: _, ...change } = body(); void _; Object.assign(saved, change); return send(saved); }
      if (body().tree) saved.trees = []; else saved = null;
      return send({ ok: true });
    }
    if (url.href === origin + "/api/push/dates") {
      if (method === "POST") dates = [...dates, { id: "d" + dates.length, ...body() }];
      if (method === "DELETE") dates = dates.filter((d) => d.id !== body().id);
      return send({ dates });
    }
    if (url.href === origin + "/api/push/event") { calls.push(["EVENT", body()]); return send({ ok: true }); }
    if (url.pathname.endsWith("/auth/v1/signup")) return send({ access_token: "local-test", refresh_token: "local", token_type: "bearer", expires_in: 3600, user });
    if (url.pathname.endsWith("/auth/v1/user")) return send(user);
    if (/\/rest\/v1\/(gifts|replies|answers)$/.test(url.pathname)) return send([]);
    const gift = { type: "grow", payload: { species: 0, from: "ก", to: "ข" }, paid: true, sender_name: "ก", recipient_name: "ข", expires_at: "2030-01-01T00:00:00Z", server_now: new Date().toISOString(), contributions: [], extras: null, grow: grow(watered) };
    if (url.pathname.endsWith("/rpc/open_gift")) return send(gift);
    if (url.pathname.endsWith("/rpc/water_grow")) { watered = true; return send({ grow: grow(true), payload: gift.payload }); }
    if (url.pathname.endsWith("/rpc/peek_gift")) return send({ type: "grow", sender_name: "ก", recipient_name: "ข", server_now: gift.server_now, expires_at: gift.expires_at });
    return url.origin === origin && method === "GET" ? route.continue() : route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on("pageerror", (e) => crashes.push(e.message));
  return { context, page, calls, crashes, box: page.getByRole("region", { name: "แจ้งเตือนในเครื่องนี้" }) };
}

// the full browser: Playwright's smaller headless one cannot show notifications
const browser = await chromium.launch({ channel: "chromium", args: ["--enable-unsafe-swiftshader"] });
try {
  // before the server is set up the site is as it was
  const off = await visitor(browser, { configured: false });
  await off.page.goto(origin + "/my", { waitUntil: "networkidle" });
  await off.page.getByText("ยังไม่มีของขวัญเลย").waitFor();
  assert.equal(await off.box.count(), 0);
  assert.equal(await off.page.getByText("ตั้งค่าการแจ้งเตือนและวันสำคัญ").isVisible(), false);
  assert.deepEqual([off.calls, off.crashes], [[], []]);
  await off.context.close();

  for (const width of [320, 390, 1440]) {
    const v = await visitor(browser, { width });
    await v.page.goto(origin + "/my", { waitUntil: "networkidle" });
    assert.equal(await v.box.isVisible(), false);
    const settings = v.page.getByText("ตั้งค่าการแจ้งเตือนและวันสำคัญ");
    await settings.click();
    await v.box.waitFor();
    assert.deepEqual(v.calls, [], "nothing is saved before a tap");
    assert.equal(await v.page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0);
    await v.box.screenshot({ path: `${shots}/push-off-${width}.png` });
    await v.box.getByRole("button", { name: "เปิดแจ้งเตือน" }).click();
    const opened = v.box.getByRole("checkbox", { name: "มีคนเปิดหรือตอบกลับ" });
    await opened.waitFor();
    assert.deepEqual(v.calls.map(([m, b, signed]) => [m, b.endpoint, b.p256dh?.length, b.auth?.length, signed])[0], ["POST", endpoint, 87, 22, true]);
    await opened.uncheck();
    await v.page.waitForFunction(() => !document.querySelector('[aria-labelledby="push-title"] input:disabled'));
    assert.deepEqual(v.calls.at(-1)[1], { endpoint, opened: false });
    await v.box.getByLabel("เดือน").selectOption("2");
    await v.box.getByLabel("วันที่").selectOption("14");
    await v.box.getByRole("button", { name: "เพิ่มวัน" }).click();
    await v.box.getByText("14 ก.พ.", { exact: true }).waitFor();
    assert.equal(await v.page.evaluate(() => document.documentElement.scrollWidth), width);
    await v.box.screenshot({ path: `${shots}/push-on-${width}.png` });
    await v.page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    assert.deepEqual(await v.page.evaluate(async () => (await window.axe.run('[aria-labelledby="push-title"]')).violations.map((x) => x.id)), []);
    await v.page.reload({ waitUntil: "networkidle" });
    await settings.click();
    await opened.waitFor();
    assert.equal(await opened.isChecked(), false, "kept");

    if (width === 390) {
      // a message arrives while the site is in the background
      const cdp = await v.context.newCDPSession(v.page);
      const registration = new Promise((done) => cdp.on("ServiceWorker.workerRegistrationUpdated", ({ registrations }) => registrations[0] && done(registrations[0].registrationId)));
      await cdp.send("ServiceWorker.enable");
      await cdp.send("ServiceWorker.deliverPushMessage", { origin, registrationId: await registration, data: JSON.stringify({ title: "มีคนเปิดของขวัญของคุณแล้ว", body: "แตะเพื่อดูในของขวัญของฉัน", url: "/my", tag: "opened" }) });
      const shown = () => v.page.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => [n.title, n.body, n.data.url]));
      for (let i = 0; i < 50 && !(await shown()).length; i++) await v.page.waitForTimeout(100);
      assert.deepEqual(await shown(), [["มีคนเปิดของขวัญของคุณแล้ว", "แตะเพื่อดูในของขวัญของฉัน", "/my"]]);
      // opening the site puts the waiting ones away
      await v.page.reload({ waitUntil: "networkidle" });
      for (let i = 0; i < 50 && (await shown()).length; i++) await v.page.waitForTimeout(100);
      assert.deepEqual(await shown(), []);
      await settings.click();
    }
    await v.box.getByRole("button", { name: "ปิดแจ้งเตือนทั้งหมดในเครื่องนี้" }).click();
    await v.box.getByRole("button", { name: "เปิดแจ้งเตือน" }).waitFor();
    assert.deepEqual(v.calls.at(-1).slice(0, 2), ["DELETE", { endpoint }]);
    assert.deepEqual(v.crashes, []);
    await v.context.close();
    console.log(width, "PASS off by default, on after a tap, each kind and day saved, all off again");
  }
} finally { await browser.close(); }

const manifest = await fetch(origin + `/g/${slug}/app.webmanifest`);
assert.match(manifest.headers.get("content-type"), /manifest\+json/);
const tree = await manifest.json();
assert.deepEqual([tree.start_url, tree.display, tree.scope], [`/g/${slug}`, "standalone", "/"]);
assert.equal((await fetch(origin + "/g/a%20b%3C/app.webmanifest")).status, 404);
for (const path of ["/api/cron/push-water", "/api/cron/push-dates"]) assert.equal((await fetch(origin + path)).status, 401, path);
assert.deepEqual(await (await fetch(origin + "/api/push")).json(), { key: null }, "a server without a database says no, not an error");
assert.equal((await fetch(origin + "/api/push", { method: "POST", body: JSON.stringify({ endpoint: "https://example.com/x" }) })).status, 400);
console.log("PASS the tree has its own icon address, and the server turns strangers away");
