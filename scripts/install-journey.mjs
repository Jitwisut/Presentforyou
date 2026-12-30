// Local production server on 3218. The install card, in the browsers it is written for. Supabase is answered here.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium, webkit } from "playwright";

const origin = "http://127.0.0.1:3218";
const shots = "analytics-shots";
mkdirSync(shots, { recursive: true });
const id = "10000000-0000-0000-0000-000000000011", slug = "install-qa";
const guest = { id, role: "authenticated", is_anonymous: true, user_metadata: {}, app_metadata: {} };
const member = { ...guest, is_anonymous: false, email: "somchai@users.presentmellow.invalid", user_metadata: { username: "somchai" }, app_metadata: { provider: "email" } };
const session = (user) => ({ access_token: "local-test", refresh_token: "local", token_type: "bearer", expires_in: 3600, expires_at: 4102444800, user });
const iphone = (tail) => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${tail}`;
const UA = {
  "ios-27": iphone("Version/27.0 Mobile/15E148 Safari/604.1"),
  "ios-26": iphone("Version/26.1 Mobile/15E148 Safari/604.1"),
  "ios-old": iphone("Version/18.6 Mobile/15E148 Safari/604.1"),
  chrome: iphone("CriOS/141.0.0.0 Mobile/15E148 Safari/604.1"),
  line: iphone("Mobile/15E148 Safari Line/15.1.0"),
  facebook: iphone("Mobile/15E148 [FBAN/FBIOS;FBAV/480.0.0.0]"),
  android: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36",
  computer: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
};

async function visitor(browser, userAgent, { width = 390, user = guest, app = false } = {}) {
  const context = await browser.newContext({ userAgent, viewport: { width, height: 844 }, deviceScaleFactor: 2, timezoneId: "Asia/Bangkok", reducedMotion: "reduce" });
  const crashes = [];
  let row = null;
  if (app) await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  await context.route("**/*", (route) => {
    const req = route.request(), url = new URL(req.url());
    const send = (json) => route.fulfill({ json });
    if (url.href === origin + "/api/site") return send({ free: true, payments: false });
    if (url.href === origin + "/api/auth/providers") return send({ google: true, line: true });
    if (url.pathname.endsWith("/auth/v1/signup")) return send(session(user));
    if (url.pathname.endsWith("/auth/v1/user")) return send(user);
    if (/\/rest\/v1\/(replies|answers)$/.test(url.pathname)) return send([]);
    if (url.pathname.endsWith("/rest/v1/gifts")) {
      if (req.method() === "POST") row = { ...req.postDataJSON(), id, status: "draft", tier: "free", package: "starter", updated_at: "2026-12-20T00:00:00.000Z", created_at: "2026-12-20T00:00:00.000Z" };
      return send(req.method() === "POST" ? row : row ? [{ ...row, replies: [], contributions: [], answers: null }] : []);
    }
    if (url.pathname.endsWith("/rpc/publish_draft")) return send((row = { ...row, status: "sent", slug, expires_at: "2030-05-16T10:45:00Z" }));
    return url.origin === origin && req.method() === "GET" ? route.continue() : route.abort();
  });
  if (user !== guest) {
    // the cookie the site itself writes when somebody signs in
    const value = "base64-" + Buffer.from(JSON.stringify(session(user))).toString("base64url");
    const host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://example.supabase.co").hostname.split(".")[0];
    await context.addCookies([{ name: `sb-${host}-auth-token`, value, url: origin }]);
  }
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on("pageerror", (e) => { if (!/due to access control checks\.$/.test(e.message)) crashes.push(e.message); });
  const card = page.getByRole("region", { name: "ติดตั้ง presentmellow" });
  const my = async () => {
    await page.goto(origin + "/my", { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: "ของขวัญของฉัน", level: 1 }).waitFor();
    await page.getByText("ยังไม่มีของขวัญเลย").or(page.getByText("สร้างเมื่อ")).first().waitFor();
    await page.evaluate(() => document.fonts.ready);
  };
  return { context, page, card, crashes, my };
}

const manifest = await (await fetch(origin + "/manifest.webmanifest")).json();
assert.deepEqual([manifest.display, manifest.start_url, manifest.id], ["standalone", "/", "/"]);
for (const { src, sizes } of manifest.icons) {
  const png = Buffer.from(await (await fetch(origin + src)).arrayBuffer());
  assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src);
}
assert(manifest.icons.some((i) => i.sizes === "192x192") && manifest.icons.some((i) => i.purpose === "maskable"));
console.log("PASS manifest: full screen, icons are the size they say");

for (const engine of [webkit, chromium]) {
  const browser = await engine.launch(engine === chromium ? { args: ["--enable-unsafe-swiftshader"] } : {});
  try {
    if (engine === webkit) {
      const steps = { "ios-27": /ทางซ้ายของช่องที่อยู่เว็บ/, "ios-26": /ทางขวาของช่องที่อยู่เว็บ/, "ios-old": /แถบด้านล่างของ Safari/, chrome: /ของ Chrome/, line: /ในแอป LINE ไม่ได้/ };
      for (const [name, text] of Object.entries(steps)) for (const width of name === "ios-27" ? [320, 390, 844] : [390]) {
        const v = await visitor(browser, UA[name], { width });
        await v.my();
        await v.card.waitFor();
        assert.match(await v.card.innerText(), text, name);
        assert.equal(await v.page.evaluate(() => document.documentElement.scrollWidth), width, `${name} ${width}`);
        assert.equal(await v.card.getByText("เข้าสู่ระบบก่อนติดตั้ง").count(), name === "line" ? 0 : 1, name);
        await v.card.screenshot({ path: `${shots}/install-${name}-${width}.png` });
        assert.deepEqual(v.crashes, []);
        await v.context.close();
      }
      console.log("PASS iPhone: each browser gets its own steps");

      // closing it lasts, also on the next page
      const shut = await visitor(browser, UA["ios-26"]);
      await shut.my();
      await shut.card.getByRole("button", { name: "ปิดคำแนะนำติดตั้ง" }).click();
      await shut.card.waitFor({ state: "hidden" });
      await shut.my();
      assert.equal(await shut.card.count(), 0);
      await shut.context.close();

      // a member is told which account to use in the app
      const known = await visitor(browser, UA["ios-26"], { user: member });
      await known.my();
      await known.card.getByText("somchai").waitFor();
      await known.card.screenshot({ path: `${shots}/install-member.png` });
      await known.context.close();

      // inside the installed app: no card, but a word about the gifts left in Safari
      const app = await visitor(browser, UA["ios-26"], { app: true });
      await app.my();
      await app.page.getByText("ยังไม่ได้ย้ายมาที่นี่").waitFor();
      assert.equal(await app.card.count(), 0);
      await app.page.screenshot({ path: `${shots}/install-inside-app.png` });
      // the row of buttons: no browser bar here, so this is the way around
      const bar = app.page.getByRole("navigation", { name: "เมนูแอป" });
      assert.equal(await bar.getByRole("link", { name: "ของฉัน" }).getAttribute("aria-current"), "page");
      await app.page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      const last = await app.page.locator("main").boundingBox(), row = await bar.boundingBox();
      assert(last.y + last.height <= row.y + 1, "the bar covers the end of the page");
      await bar.getByRole("link", { name: "ทำของขวัญ" }).click();
      await app.page.waitForURL(origin + "/#products");
      await app.page.screenshot({ path: `${shots}/app-home.png` });
      await app.page.goto(origin + "/jar", { waitUntil: "networkidle" });
      assert.equal(await bar.count(), 0, "a builder keeps the whole screen");
      await app.page.goto(origin + "/login", { waitUntil: "networkidle" });
      await app.page.getByText("LINE จะให้กรอกอีเมลและรหัสผ่านของ LINE").waitFor();
      const start = app.page.waitForRequest((r) => r.url().includes("/api/auth/line/start"));
      await app.page.getByRole("button", { name: /LINE/ }).click();
      assert.equal(new URL((await start).url()).searchParams.get("app"), "1");
      await app.context.close();
      console.log("PASS closed stays closed; members and the installed app get the right words");
    } else {
      for (const name of ["facebook", "computer", "android"]) {
        const v = await visitor(browser, UA[name], { width: name === "computer" ? 1440 : 390 });
        await v.my();
        assert.equal(await v.card.count(), 0, name);
        assert.equal(await v.page.locator(".app-bar, .app-welcome").count(), 0, "a browser tab stays as it was");
        if (name === "android") {
          await v.page.evaluate(() => {
            const e = new Event("beforeinstallprompt", { cancelable: true });
            e.prompt = async () => { window.asked = e.defaultPrevented; };
            e.userChoice = Promise.resolve({ outcome: "accepted" });
            window.dispatchEvent(e);
          });
          await v.card.waitFor();
          assert.equal(await v.card.getByText("เข้าสู่ระบบก่อนติดตั้ง").count(), 0, "Chrome's app shares the browser's storage");
          await v.card.screenshot({ path: `${shots}/install-android.png` });
          await v.card.getByRole("button", { name: "ติดตั้ง", exact: true }).click();
          await v.card.waitFor({ state: "hidden" });
          assert.equal(await v.page.evaluate(() => window.asked), true);
        }
        await v.context.close();
      }
      console.log("PASS no card on a computer or inside Facebook; Android uses Chrome's own question");

      // under the share buttons of a gift that was just sent
      for (const width of [390, 1024]) {
        const v = await visitor(browser, UA["ios-26"], { width });
        await v.page.goto(origin + "/jar", { waitUntil: "networkidle" });
        assert.equal(await v.card.count(), 0, "not while making a gift");
        await v.page.getByRole("button", { name: "+ เพิ่มจดหมาย" }).click();
        await v.page.getByPlaceholder("เช่น คิดถึง", { exact: true }).fill("คิดถึง");
        await v.page.locator('textarea[rows="4"]').fill("น้ำผึ้งที่หนึ่ง");
        await v.page.getByRole("button", { name: "สร้างลิงก์ของขวัญ" }).click();
        await v.page.locator(`input[value*="${slug}"]`).waitFor();
        await v.card.waitFor();
        await v.card.scrollIntoViewIfNeeded();
        assert.equal(await v.page.evaluate(() => document.documentElement.scrollWidth), width);
        await v.page.screenshot({ path: `${shots}/install-after-send-${width}.png` });
        await v.page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
        assert.deepEqual(await v.page.evaluate(async () => (await window.axe.run('section[aria-label="ติดตั้ง presentmellow"]')).violations.map((x) => x.id)), []);
        await v.context.close();
      }
      // somebody opening a gift never sees it
      const open = await visitor(browser, UA["ios-26"]);
      await open.page.goto(origin + "/g/qa-missing", { waitUntil: "networkidle" });
      assert.equal(await open.card.count(), 0);
      await open.context.close();
      console.log("PASS shown after sending, not while making or opening a gift");
    }
  } finally { await browser.close(); }
}
