// Local production server on 3218. Supabase and our own API are synthetic; writes stay in memory.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const origin = "http://127.0.0.1:3218";
const user = { id: "10000000-0000-0000-0000-000000000005", role: "authenticated", is_anonymous: false, user_metadata: { username: "QA" }, app_metadata: { line_sub: "Uqa" } };
const session = { access_token: "local-test", refresh_token: "local", token_type: "bearer", expires_in: 3600, expires_at: Math.ceil(Date.now() / 1000) + 3600, user };
const shots = process.env.SHOTS;
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  for (const width of [320, 390, 1440]) {
    let rows = [], line = { on: true, line: true, friend: false, addUrl: "https://line.me/R/ti/p/%40qa", gifts: false, dates: false }, posted = [];
    const context = await browser.newContext({ timezoneId: "Asia/Bangkok", viewport: { width, height: 850 } });
    const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://example.supabase.co").hostname.split(".")[0];
    await context.addCookies([{ name: `sb-${ref}-auth-token`, value: "base64-" + Buffer.from(JSON.stringify(session)).toString("base64url"), url: origin }]);
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.route("**/*", async route => {
      const req = route.request(), url = new URL(req.url());
      const send = (json, status = 200) => route.fulfill({ json, status });
      if (url.pathname === "/api/line/notify") {
        if (req.method() === "GET") return send(line);
        const change = req.postDataJSON();
        posted.push(change);
        line = { ...line, ...change };
        return send(change);
      }
      if (url.pathname.endsWith("/auth/v1/user")) return send(user);
      if (url.pathname.endsWith("/rest/v1/gifts")) return send([]);
      if (url.pathname.endsWith("/rest/v1/important_dates")) {
        if (req.method() === "POST") {
          if (rows.length >= 2) return send({ message: "too_many_dates", code: "P0001" }, 400);
          rows.push({ id: String(rows.length + 1), ...req.postDataJSON() });
          return send(null, 201);
        }
        if (req.method() === "DELETE") { rows = rows.filter(r => "eq." + r.id !== url.searchParams.get("id")); return send(null); }
        return send(rows);
      }
      return url.origin === origin && req.method() === "GET" ? route.continue() : route.abort();
    });
    await page.goto(origin + "/dates");
    const remind = page.getByLabel("เตือนวันสำคัญทาง LINE");
    await page.getByRole("link", { name: "เพิ่มเพื่อนใน LINE" }).waitFor();
    assert(await remind.isDisabled(), "a switch works before adding the account");
    line = { ...line, friend: true };
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await page.getByRole("link", { name: "เพิ่มเพื่อนใน LINE" }).waitFor({ state: "detached" });
    await remind.check();
    assert.deepEqual(posted, [{ dates: true }]);

    const add = async (name, day, month) => {
      await page.getByLabel("ชื่อวัน").fill(name);
      await page.getByLabel("เดือน").selectOption(String(month));
      await page.getByLabel("วันที่").selectOption(String(day));
      await page.getByRole("button", { name: "บันทึกวันนี้ไว้" }).click();
    };
    await add("วันเกิดแม่", 31, 1);
    await page.getByText("31 มกราคม").waitFor();
    // a shorter month pulls the day back instead of saving 31 February
    await page.getByLabel("วันที่").selectOption("31");
    await page.getByLabel("เดือน").selectOption("2");
    assert.equal(await page.getByLabel("วันที่").inputValue(), "29");
    await add("วันครบรอบที่ชื่อยาวมาก".repeat(2), 14, 2);
    await page.getByText("14 กุมภาพันธ์").waitFor();
    assert.deepEqual(rows.map(r => [r.month, r.day, r.days_before]), [[1, 31, 3], [2, 14, 3]]);
    await add("เกิน", 1, 3);
    await page.getByText("เก็บได้ไม่เกิน 30 วัน").waitFor();
    if (shots) await page.screenshot({ path: `${shots}/dates-${width}.png`, fullPage: true });
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const axe = () => page.evaluate(async () => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      violations: (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } })).violations.map(v => [v.id, v.nodes[0].html.slice(0, 120)]),
    }));
    assert.deepEqual(await axe(), { overflow: 0, violations: [] });
    await page.getByRole("button", { name: "ลบ วันเกิดแม่" }).click();
    await page.getByRole("button", { name: "ยืนยัน" }).click();
    await page.getByText("31 มกราคม").waitFor({ state: "detached" });
    assert.equal(rows.length, 1);

    await page.goto(origin + "/my");
    await page.getByLabel("แจ้งทาง LINE เมื่อผู้รับเปิดหรือตอบกลับ").check();
    assert.deepEqual(posted.at(-1), { gifts: true });
    if (shots) await page.screenshot({ path: `${shots}/my-${width}.png` });
    // not set up yet: /my looks as it did before
    line = { on: false };
    await page.reload();
    await page.getByText("ยังไม่มีของขวัญเลย").waitFor();
    assert.equal(await page.getByText("ตั้งเตือนวันสำคัญ").count(), 0);
    await context.close();
    console.log("PASS LINE switches and important dates", width);
  }
} finally {
  await browser.close();
}
