// Run with Playwright on NODE_PATH and a local Next server on port 3218.
import { createRequire } from "node:module";
const { chromium, webkit } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
const origin = "http://127.0.0.1:3218";

(async () => {
  const browser = process.env.UX_BROWSER === "webkit" ? await webkit.launch() :
    await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  console.log(browser.browserType().name(), browser.version());
  try {
    for (const width of [390, 1440]) {
      const p = await browser.newPage({ hasTouch: width === 390, isMobile: width === 390, viewport: { width, height: 844 } });
      p.setDefaultTimeout(20000);
      p.setDefaultNavigationTimeout(60000);
      let mode = "bouquet", replies = 0;
      const errors = [];
      // WebKit reports a same-origin request cancelled by navigation as a page error. It is not a crash.
      p.on("pageerror", error => {
        if (process.env.UX_BROWSER === "webkit" && /^\/127\.0\.0\.1:3218\/\S+ due to access control checks\.$/.test(error.message)) return;
        errors.push(error.message);
      });
      await p.route("**/*", async route => {
        const u = route.request().url();
        if (u === origin + "/api/site") return route.fulfill({ json: {free:false, payments:false} });
        if (u.includes("/rpc/get_group")) return route.fulfill({ json: {
          type: mode, booth: { layout: "strip4", booth: "candy", slots: 4, owner_filled: [] },
          contributions: [], closed: false, sender_name: "W".repeat(60), recipient_name: "น้ำผึ้ง".repeat(8)
        } });
        if (u.includes("/rpc/answer_gift")) replies++;
        if (u.includes("/rpc/showcase_list")) return route.fulfill({ json: [{ id:"1", title:"น้ำผึ้ง".repeat(6), thumb:"bad", likes:1234567, liked:true, mine:false }] });
        if (u.includes("/rpc/showcase_get")) {
          await new Promise(resolve => setTimeout(resolve, 900));
          return route.fulfill({ json: null });
        }
        return u.startsWith(origin + "/") && route.request().method() === "GET" ? route.continue() : route.abort();
      });
      const go = async path => {
        // Finish route prefetches before tearing down the previous WebKit document.
        if (p.url() !== "about:blank") await p.waitForLoadState("networkidle");
        await p.goto(origin + path, { waitUntil: "networkidle", timeout: 60000 });
      };
      const btn = name => p.getByRole("button", { name, exact: typeof name === "string" });
      await go("/");
      assert.equal(await p.locator('meta[name="google-site-verification"]').getAttribute("content"), "vbT2fdG4X9GeREaXb4viZPYrd5k2bLxdJB7Yvo-ff6U");
      for (mode of ["bouquet", "card", "cake", "crochet", "photobooth"]) {
        await go("/join/audit-missing");
        await p.locator("main h1").filter({hasText:"WWW"}).waitFor();
        await p.evaluate(() => document.fonts.ready);
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width, mode);
      }
      console.log(width,"PASS five invite screens");
      await go("/jar");
      await btn("+ เพิ่มจดหมาย").click();
      const letter = p.locator('textarea[rows="4"]');
      const note = "น้ำผึ้งที่หนึ่ง".repeat(12);
      await letter.fill(note);
      await btn("ลบจดหมายใบนี้").click();
      await p.getByRole("dialog").getByRole("button", {name: "ยกเลิก"}).click();
      assert.equal(await letter.inputValue(), note);
      await btn("ลบจดหมายใบนี้").click();
      await p.getByRole("dialog").getByRole("button", {name: "ยืนยัน"}).click();
      await btn("เลิกทำ").click();
      assert.equal(await letter.inputValue(), note);
      await p.waitForLoadState("networkidle");
      await p.context().setOffline(true);
      await p.getByText(/ออฟไลน์อยู่/).waitFor();
      await p.context().setOffline(false);
      await p.getByText(/ออฟไลน์อยู่/).waitFor({state:"hidden"});
      await btn("ตั้งเวลาเปิด").click();
      const time = p.getByLabel("วันและเวลาเปิดของขวัญ");
      await time.fill("2030-05-16T16:45");
      await p.reload();
      await time.waitFor();
      assert.equal(await time.inputValue(), "2030-05-16T16:45");
      assert.equal(await btn("ตั้งเวลาเปิด").getAttribute("aria-pressed"), "true");
      if (!await letter.count()) await p.locator("main button[aria-expanded]").last().click();
      assert.equal(await letter.inputValue(), note);
      console.log(width, "PASS offline, schedule, cancel deletion and undo");
      await go("/admin/orders?page=3&status=retry");
      assert.equal(new URL(p.url()).searchParams.get("next"), "/admin/orders?page=3&status=retry");
      await go("/cake/showcase");
      const cake = btn(/น้ำผึ้ง/).first();
      await cake.click({timeout:10000});
      const dialog = p.getByRole("dialog");
      await dialog.waitFor();
      await p.keyboard.press("Escape");
      await p.waitForTimeout(1200);
      assert.equal(await dialog.count(), 0);
      assert(await cake.evaluate(e => e === document.activeElement));
      await cake.click();
      await dialog.getByRole("alert").waitFor({timeout:5000});
      await btn("ปิด").click();
      console.log(width, "PASS admin return and showcase late response, focus, retry");
      await go("/auth/callback?error=access_denied&next=%2Fjar%3Fedit%3Ddemo");
      await p.waitForURL(/login\?error=callback/);
      assert.equal(new URL(p.url()).searchParams.get("next"), "/jar?edit=demo");
      // a sign-in token inside a link may belong to somebody else, so it is never used
      const verifies = [];
      const watch = r => { if (r.url().includes("/auth/v1/verify")) verifies.push(r.url()); };
      p.on("request", watch);
      await go("/auth/callback?token_hash=abcdef&type=magiclink&next=%2Fmy");
      await p.waitForURL(/login\?error=callback/);
      p.off("request", watch);
      assert.deepEqual(verifies, []);
      for (const path of ["/bouquet", "/cake", "/photobooth", "/crochet", "/ask"]) {
        await go(path);
        const active = p.locator('button[aria-current="step"]').first();
        await active.waitFor();
        const start = await active.innerText();
        await p.locator('button[aria-current="step"]').first().locator("..").getByRole("button").nth(1).click();
        await p.waitForURL(/#step-2$/);
        await p.goBack();
        await p.waitForFunction(text => document.querySelector('button[aria-current="step"]')?.innerText === text, start);
        await p.goForward();
        await p.waitForURL(/#step-2$/);
        await p.goBack();
        await p.waitForFunction(text => document.querySelector('button[aria-current="step"]')?.innerText === text, start);
        console.log(width, path, "PASS step history");
      }
      if (width === 390) await p.emulateMedia({ reducedMotion: "reduce" });
      await go("/ask");
      await btn(/ขั้น 6\s*ส่ง/).click();
      await p.goBack();
      await p.locator('button[aria-current="step"]').filter({hasText:"ขั้น 1"}).waitFor({timeout:6000});
      await p.goForward();
      await btn("ดูแบบที่ผู้รับจะเห็น").click();
      if (width === 390) await p.getByRole("dialog").getByText("โหมดอ่านแบบเรียบง่าย").waitFor();
      await btn("เปิดหนังสือ").click();
      const readToQuestion = async () => {
        for (let i = 0; i < 10 && !await btn(/จบโดยไม่ส่งคำตอบ/).count(); i++) {
          const choices = p.getByRole("dialog").locator("fieldset button");
          for (const choice of await choices.all()) {
            if (await p.getByRole("dialog").getByLabel("หน้าถัดไป").isEnabled()) break;
            await choice.click();
          }
          await p.getByRole("dialog").getByLabel("หน้าถัดไป").click();
        }
      };
      await readToQuestion();
      const decline = btn(/จบโดยไม่ส่งคำตอบ/);
      if (width === 390) await decline.tap({timeout:8000});
      else await decline.press("Enter",{timeout:8000});
      await p.getByText("จบการอ่านแล้ว").waitFor();
      assert.equal(replies,0);
      console.log(width,"PASS decline in preview");
      await go("/gifts/confession");
      await btn("ลองเปิดเล่มตัวอย่าง").click();
      await btn("เปิดหนังสือ").click();
      await readToQuestion();
      await btn(/ตอบรับ/).click();
      await p.getByText("ตัวอย่างเท่านั้น ไม่มีการส่งคำตอบ").waitFor();
      assert.equal(replies,0);
      await btn("ปิด").click();
      await p.getByRole("dialog").waitFor({state:"detached"});
      assert.equal(new URL(p.url()).pathname, "/gifts/confession");
      console.log(width,"PASS sample book on the confession page");
      assert.deepEqual(errors, []);
      await p.close();
    }
  } finally { await browser.close(); }
})();
