// Playwright on NODE_PATH. Supabase responses are synthetic and writes stay in memory.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const origin = "http://127.0.0.1:3218";
const id = "10000000-0000-0000-0000-000000000004";
const user = { id, role: "authenticated", is_anonymous: true, user_metadata: {}, app_metadata: {} };
const version = "2026-12-20T00:00:00.000Z";
const instant = "2030-05-16T09:45:00.000Z";
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  for (const width of [390, 1440]) {
    let row = null, publish = null, stale = false, updates = 0;
    const page = await browser.newPage({ timezoneId: "Asia/Bangkok", viewport: { width, height: 850 } });
    page.setDefaultTimeout(30000); // the 3D scene is drawn in software here, and a slow CI machine can hold up a click for over 10 seconds
    await page.route("**/*", async route => {
      const req = route.request();
      const url = new URL(req.url());
      const send = json => route.fulfill({ json });
      if (url.pathname.endsWith("/auth/v1/signup")) return send({
        access_token: "local-test", refresh_token: "local", token_type: "bearer", expires_in: 3600, user,
      });
      if (url.pathname.endsWith("/auth/v1/user")) return send(user);
      if (url.pathname.endsWith("/rest/v1/gifts")) {
        if (req.method() === "POST") {
          row = { ...req.postDataJSON(), id, status: "draft", tier: "free", package: "starter", updated_at: version };
          return send(row);
        }
        if (req.method() === "PATCH") {
          updates++;
          if (url.searchParams.get("updated_at") !== "eq." + row.updated_at || stale) return send([]);
          row = { ...row, ...req.postDataJSON() };
        }
        return send(row ? [row] : []);
      }
      if (url.pathname.endsWith("/rpc/publish_draft")) {
        publish = req.postDataJSON();
        return send({ ...row, status: "sent", slug: "qa-sent", unlock_at: instant, expires_at: "2030-05-16T10:45:00Z" });
      }
      return url.origin === origin && req.method() === "GET" ? route.continue() : route.abort();
    });
    const send = page.getByRole("button", { name: "สร้างลิงก์ของขวัญ" });
    const time = page.getByLabel("วันและเวลาเปิดของขวัญ");
    await page.goto(origin + "/jar");
    await page.getByRole("button", { name: "+ เพิ่มจดหมาย" }).click();
    await page.getByPlaceholder("เช่น คิดถึง", { exact: true }).fill("คิดถึง");
    await page.locator('textarea[rows="4"]').fill("น้ำผึ้งที่หนึ่ง");
    await page.getByRole("button", { name: "ตั้งเวลาเปิด" }).click();
    await time.fill("2020-05-16T16:45");
    await send.click();
    await page.getByText("เลือกวันและเวลาเปิดในอนาคต").waitFor();
    assert.equal(row, null);
    await time.fill("2030-05-16T16:45");
    await send.click();
    await page.locator('input[value*="qa-sent"]').waitFor();
    assert.equal(row.draft_unlock_at, instant);
    assert.deepEqual(publish, { p_id: id, p_unlock_at: instant, p_version: version });
    // Reopen the saved pre-publish snapshot with no device schedule.
    publish = null;
    await page.goto(origin + "/jar?edit=" + id);
    await time.waitFor();
    assert.equal(await time.inputValue(), "2030-05-16T16:45");
    stale = true;
    await send.click();
    await page.getByText(/ร่างถูกแก้ไขแล้ว/).waitFor();
    assert.equal(publish, null);
    assert.equal(updates, 1);
    row.updated_at = "2026-12-21T00:00:00.000Z";
    row.draft_unlock_at = "2030-05-16T10:45:00.000Z";
    await page.reload();
    await page.getByRole("button", { name: width === 390 ? "แก้ต่อจากร่างในเครื่อง" : "ใช้ฉบับจากเซิร์ฟเวอร์" }).click();
    await time.waitFor();
    assert.equal(await time.inputValue(), width === 390 ? "2030-05-16T16:45" : "2030-05-16T17:45");
    assert.equal(updates, 1);
    console.log(width, "PASS conflict choice without autosaving to server");
    await page.close();
    console.log(width, "PASS past time rejected, UTC saved, scheduled publish, edit recovery and stale write blocked");
  }
} finally { await browser.close(); }
