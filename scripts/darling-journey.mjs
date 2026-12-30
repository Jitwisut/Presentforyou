// Run after npm run build, with Playwright on NODE_PATH. Starts its own server; Supabase and payments are synthetic and nothing is charged.
// Darling from both sides: hiding a second gift and paying for it, duplicating a gift, and the recipient finding the second one.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";
const { chromium } = createRequire(import.meta.url)("playwright");

const origin = "http://127.0.0.1:3243", shots = "analytics-shots"; // the folder CI already keeps for a week
mkdirSync(shots, { recursive: true });
const id = "10000000-0000-0000-0000-000000000005";
const user = { id, role: "authenticated", is_anonymous: true, user_metadata: {}, app_metadata: {} };
const hours = h => new Date(Date.now() + h * 3_600_000).toISOString();
const pixel = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const hidden = {
  doll: { kind: "doll", pick: "cat", note: "ชิ้นนี้ของเธอคนเดียว" },
  bouquet: { kind: "bouquet", pick: "love", note: "กุหลาบช่อแรกของเรา" },
};
const peek = { type: "card", sender_name: "มีนา", recipient_name: "ต้น", unlock_at: hours(-1), expires_at: hours(700), locked: false, expired: false, extras: {} };

// the page looks a gift up on the server before the browser opens it
const mock = createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify(req.url.endsWith("/rpc/peek_gift") ? { ...peek, server_now: hours(0) } : null));
});
mock.listen(3244, "127.0.0.1");
await once(mock, "listening");
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3243"], {
  stdio: "inherit", env: { ...process.env, SUPABASE_INTERNAL_URL: "http://127.0.0.1:3244" },
});
let browser;
try {
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw Error("Local server unavailable");
    if (await fetch(origin + "/terms").then(r => r.ok, () => false)) break;
    await delay(100);
  }
  browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ timezoneId: "Asia/Bangkok", viewport: { width: 390, height: 850 } });
  page.setDefaultTimeout(20000);
  const crashes = [];
  page.on("pageerror", e => crashes.push(e.message));
  let row = null, opened = null;
  const saved = [], checkouts = [];
  await page.route("**/*", async route => {
    const req = route.request(), url = new URL(req.url());
    const send = (json, status = 200) => route.fulfill({ json, status });
    if (url.href === origin + "/api/site") return send({ free: false, payments: true, freeEnds: null });
    if (url.pathname === "/api/ask/payment") {
      if (req.method() === "GET") return send({ order: null });
      checkouts.push(req.postDataJSON());
      return send({ id: "o1", plan: "pkg_darling", amount: 49, qr: pixel, name: "ทดสอบ", expires: hours(24) });
    }
    if (url.pathname.endsWith("/auth/v1/signup")) return send({ access_token: "local-test", refresh_token: "local", token_type: "bearer", expires_in: 3600, user });
    if (url.pathname.endsWith("/auth/v1/user")) return send(user);
    if (url.pathname.endsWith("/rpc/open_gift")) return send(opened);
    if (url.pathname.endsWith("/rest/v1/gifts")) {
      if (req.method() === "POST") {
        saved.push(req.postDataJSON());
        row = { package: "starter", tier: "free", ask_plan: "free", doll_plan: "free", free_unlocked_at: null, ...req.postDataJSON(), id, slug: "qa-draft", group_token: "x", status: "draft",
          created_at: hours(-1), updated_at: hours(-1), unlock_at: null, expires_at: null, opened_at: null, replies: [], contributions: [], answers: null };
        return send(row);
      }
      if (req.method() === "PATCH") { saved.push(req.postDataJSON()); row = { ...row, ...req.postDataJSON() }; }
      return send((req.headers().accept ?? "").includes("vnd.pgrst.object") ? row : row ? [row] : []);
    }
    return url.origin === origin && req.method() === "GET" ? route.continue() : route.abort();
  });
  const btn = name => page.getByRole("button", { name });
  const dialog = page.getByRole("dialog");
  const noSideScroll = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);

  // the sender: picking Darling already hides a bear, and the choice travels with the draft to the checkout
  await page.goto(origin + "/jar");
  await btn("+ เพิ่มจดหมาย").click();
  await page.getByPlaceholder("เช่น คิดถึง", { exact: true }).fill("คิดถึง");
  await page.locator('textarea[rows="4"]').fill("น้ำผึ้งที่หนึ่ง");
  const picker = page.locator("[data-second-picker]");
  await btn(/^Darling/).click();
  await picker.getByText("ตุ๊กตาหมีถือจดหมาย").waitFor();
  await btn(/^Lover/).click(); // the bear was not the sender's own choice: nothing to ask
  await picker.getByText(/ลองเล่นได้ฟรี/).waitFor();
  await btn(/^Darling/).click();
  await picker.locator("summary").click();
  await picker.getByRole("button", { name: "แมว", exact: true }).click();
  await picker.locator("textarea").fill(hidden.doll.note);
  await picker.getByRole("button", { name: "ดูตัวอย่าง" }).click();
  await dialog.getByText(hidden.doll.note).waitFor();
  await dialog.locator("canvas").waitFor();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${shots}/darling-preview-doll.png` });
  await dialog.getByRole("button", { name: "ปิดตัวอย่าง" }).click();
  await dialog.waitFor({ state: "hidden" });
  await btn(/^Lover/).click();
  await dialog.getByText(/ใส่ของขวัญซ่อนไม่ได้/).first().waitFor();
  await dialog.getByRole("button", { name: "ยกเลิก" }).click();
  await dialog.waitFor({ state: "hidden" });
  await noSideScroll();
  await picker.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${shots}/darling-packages.png`, fullPage: true });
  await btn(/ชำระด้วย PromptPay.*49 บาท/).click();
  await page.getByAltText("QR พร้อมเพย์สำหรับชำระเงิน").waitFor();
  assert.deepEqual(checkouts, [{ giftId: id, plan: "pkg_darling" }]);
  assert.deepEqual(saved.at(-1).extras, { second: hidden.doll });
  console.log("PASS hiding a second gift and paying for it");

  // the same gift for somebody else: a new draft without the package or the old name
  row = { ...row, status: "sent", package: "darling", tier: "month", recipient_name: "ต้น", unlock_at: hours(-1), expires_at: hours(700), sent_at: hours(-1) };
  await page.goto(origin + "/my");
  await btn("ทำสำเนา").click();
  await dialog.getByText(/ชิ้นใหม่ต้องเลือกแพ็กใหม่/).first().waitFor();
  await dialog.getByRole("button", { name: "ยืนยัน" }).click();
  await page.waitForURL(`${origin}/jar?edit=${id}`);
  const copy = saved.at(-1);
  assert.equal(copy.recipient_name, "");
  assert.equal(copy.type, "jar");
  assert.deepEqual(copy.extras, { second: hidden.doll });
  assert.ok(!("package" in copy) && !("tier" in copy));
  await page.getByRole("button", { name: /^Darling ✓/ }).waitFor();
  console.log("PASS duplicate");

  // a countdown has no Darling
  row = null;
  await page.goto(origin + "/countdown");
  await btn(/^Forever/).first().waitFor();
  assert.equal(await btn(/^Darling/).count(), 0);
  assert.equal(await picker.count(), 0);

  // the recipient: nothing gives the second gift away before the card has been opened
  for (const [kind, second] of Object.entries(hidden)) {
    opened = { type: "card", payload: {}, sender_name: "มีนา", recipient_name: "ต้น", expires_at: hours(700), contributions: [], paid: true, extras: { second }, unlock_at: hours(-1), server_now: hours(0) };
    await page.goto(`${origin}/g/qa-${kind}`);
    await btn("แตะเพื่อเปิด").click();
    await btn("แตะเพื่อเปิดการ์ด").waitFor();
    assert.equal(await page.getByText(/ซ่อนอยู่/).count(), 0);
    await btn("แตะเพื่อเปิดการ์ด").click();
    await btn("แกะชิ้นที่สอง").click();
    await dialog.getByText(second.note).waitFor();
    await page.locator(`[data-second-gift=${kind}] canvas`).waitFor();
    await page.waitForTimeout(3000);
    await noSideScroll();
    await page.screenshot({ path: `${shots}/darling-found-${kind}.png` });
    await dialog.getByRole("button", { name: "กลับไปที่ของขวัญชิ้นแรก" }).click();
    await btn("เปิดดูอีกครั้ง").waitFor();
  }
  // a gift without one says nothing
  opened = { ...opened, extras: {} };
  await page.goto(origin + "/g/qa-none");
  await btn("แตะเพื่อเปิด").click();
  await btn("แตะเพื่อเปิดการ์ด").click();
  await btn("ปิดการ์ด").waitFor();
  assert.equal(await btn("แกะชิ้นที่สอง").count(), 0);
  console.log("PASS the recipient finds the second gift");

  opened = null;
  await page.goto(origin + "/#pricing");
  await page.locator("#pricing").screenshot({ path: `${shots}/darling-pricing.png` });
  assert.deepEqual(crashes, []);
} finally {
  await browser?.close();
  server.kill();
  mock.close();
}
