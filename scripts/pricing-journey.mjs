import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const origin = "http://127.0.0.1:3218";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(engine === chromium ? { args: ["--enable-unsafe-swiftshader"] } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const crashes = [];
    // WebKit reports a same-origin request cancelled by navigation as a page error. It is not a crash.
    page.on("pageerror", error => {
      if (engine === webkit && /^\/127\.0\.0\.1:3218\/\S+ due to access control checks\.$/.test(error.message)) return;
      crashes.push(error.message);
    });
    page.setDefaultTimeout(15000);
    let flags = { free: true, payments: false };
    await page.route("**/*", route => {
      const request = route.request();
      if (request.url() === origin + "/api/site") {
        return flags ? route.fulfill({ json: flags }) : route.fulfill({ status: 503 });
      }
      return request.url().startsWith(origin + "/") && request.method() === "GET" ? route.continue() : route.abort();
    });
    for (const path of ["/", "/grow", "/snowglobe", "/christmas", "/gifts/christmas", "/terms", "/crochet"]) {
      await page.goto(origin + path);
      await page.getByText(/ช่วงนี้ส่งฟรีทุกแพ็ก · Lover/).first().waitFor();
      assert.doesNotMatch(await page.locator("body").innerText(), /(39|59)\s*(บาท|฿)/, path);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, path);
    }
    // A crawler or a visitor whose price check fails still reads the regular price on the pages that explain the packages.
    flags = null;
    for (const path of ["/", "/terms", "/about"]) {
      const checked = page.waitForResponse(origin + "/api/site");
      await page.goto(origin + path);
      await checked;
      await page.waitForTimeout(300);
      const text = await page.locator("main").innerText();
      assert.match(text, /ปกติ 39 บาทต่อชิ้น[\s\S]*ปกติ 59 บาทต่อชิ้น/, path);
      assert.doesNotMatch(text, /ตรวจราคา/, path);
    }
    flags = { free: true, payments: false };
    await page.goto(origin + "/crochet");
    await page.getByText(/ช่วงนี้ส่งฟรีทุกแพ็ก · Lover/).first().waitFor();
    await page.getByRole("button", { name: /ตุ๊กตาคู่ · Forever/ }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByText("รับแพ็ก Forever ฟรี").waitFor();
    assert.doesNotMatch(await dialog.innerText(), /PromptPay|59 บาท/);
    const refresh = () => page.evaluate(() => window.dispatchEvent(new Event("focus")));
    flags = null;
    await refresh();
    await dialog.getByText("ตรวจอีกครั้ง").waitFor();
    flags = { free: false, payments: true };
    await dialog.getByText("ตรวจอีกครั้ง").click();
    await dialog.getByText(/ชำระด้วย PromptPay · 59 บาท/).waitFor();
    flags = { free: false, payments: false };
    await refresh();
    await dialog.getByText(/ยังไม่เปิดรับโอน/).waitFor();
    assert.equal(await dialog.getByRole("button", {name:/PromptPay/}).isEnabled(), false);
    assert.deepEqual(crashes, []);
    console.log(engine.name(), "PASS free, unavailable, retry, paid and paused checkout");
  } finally {
    await browser.close();
  }
}
