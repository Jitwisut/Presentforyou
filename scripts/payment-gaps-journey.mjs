// Playwright on NODE_PATH and a local Next server on port 3218. Supabase and payment responses are synthetic; nothing is charged.
// A free package that ran out, a second QR while the first is open, and deleting a gift that money was paid for.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const origin = "http://127.0.0.1:3218";
const id = "10000000-0000-0000-0000-000000000004";
const user = { id, role: "authenticated", is_anonymous: true, user_metadata: {}, app_metadata: {} };
const pixel = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const starter = { package: "starter", tier: "free", ask_plan: "free", doll_plan: "free", free_unlocked_at: null };
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ timezoneId: "Asia/Bangkok", viewport: { width: 390, height: 850 } });
  page.setDefaultTimeout(15000);
  const hours = h => new Date(Date.now() + h * 3_600_000).toISOString();
  let row = null, order = null, orderFails = false, deletes = 0;
  let ends = hours(48);
  const checkouts = [];
  await page.route("**/*", async route => {
    const req = route.request(), url = new URL(req.url());
    const send = (json, status = 200) => route.fulfill({ json, status });
    if (url.href === origin + "/api/site") return send({ free: false, payments: true, freeEnds: ends });
    if (url.pathname === "/api/ask/payment") {
      if (req.method() === "GET") return orderFails ? send({ error: "x" }, 503) : send({ order });
      const body = req.postDataJSON();
      checkouts.push(body);
      return body.replace ? send({ id: "o2", plan: body.plan, amount: 39, qr: pixel, name: "ทดสอบ", expires: hours(24) })
        : send({ code: "open_order", error: "มี QR ของ Forever 59 บาทค้างอยู่" }, 409);
    }
    if (url.pathname.endsWith("/auth/v1/signup")) return send({
      access_token: "local-test", refresh_token: "local", token_type: "bearer", expires_in: 3600, user,
    });
    if (url.pathname.endsWith("/auth/v1/user")) return send(user);
    if (url.pathname.endsWith("/rest/v1/gifts")) {
      if (req.method() === "DELETE") { deletes++; return send([]); }
      if (req.method() === "POST") {
        row = { ...starter, ...req.postDataJSON(), id, slug: "qa-draft", status: "draft", created_at: hours(-1), updated_at: hours(-1),
          package: "forever", tier: "year", free_unlocked_at: hours(-1), unlock_at: null, expires_at: null, opened_at: null, replies: [], contributions: [], answers: null };
        return send(row);
      }
      if (req.method() === "PATCH") row = { ...row, ...req.postDataJSON() };
      const one = (req.headers().accept ?? "").includes("vnd.pgrst.object");
      return send(one ? row : row ? [row] : []);
    }
    // the database puts the draft back on Starter and does not send it
    if (url.pathname.endsWith("/rpc/publish_draft")) return send(row = { ...row, ...starter });
    return url.origin === origin && req.method() === "GET" ? route.continue() : route.abort();
  });
  const btn = name => page.getByRole("button", { name });

  // sending with a free package that ran out: told why, and the packages are back
  await page.goto(origin + "/jar");
  await btn("+ เพิ่มจดหมาย").click();
  await page.getByPlaceholder("เช่น คิดถึง", { exact: true }).fill("คิดถึง");
  await page.locator('textarea[rows="4"]').fill("น้ำผึ้งที่หนึ่ง");
  await btn("สร้างลิงก์ของขวัญ").click();
  await page.getByText(/แพ็กฟรีของชิ้นนี้หมดเวลาแล้ว/).first().waitFor();
  assert.equal(await page.locator('textarea[rows="4"]').inputValue(), "น้ำผึ้งที่หนึ่ง");
  await btn(/^Lover/).click();
  console.log("PASS a free package that ran out");

  // another QR is open: say so first, and only go on when told to
  const pay = btn(/ชำระด้วย PromptPay/);
  const dialog = page.getByRole("dialog");
  await pay.click();
  await dialog.getByText(/QR ของ Forever 59 บาทค้างอยู่/).first().waitFor();
  await dialog.getByRole("button", { name: "ยกเลิก" }).click();
  await dialog.waitFor({ state: "hidden" });
  assert.deepEqual(checkouts.map(c => [c.plan, c.replace]), [["pkg_lover", undefined]]);
  await pay.click();
  await dialog.getByRole("button", { name: "ยืนยัน" }).click();
  await page.getByAltText("QR พร้อมเพย์สำหรับชำระเงิน").waitFor();
  assert.deepEqual(checkouts.map(c => c.replace), [undefined, undefined, true]);
  console.log("PASS one open QR at a time");

  // deleting names the money first; cancel keeps the gift
  const asks = async (more, text) => {
    row = { ...row, ...starter, ...more };
    await page.goto(origin + "/my");
    await btn("ลบของขวัญ").click();
    await dialog.getByText(text).first().waitFor();
    await dialog.getByRole("button", { name: "ยกเลิก" }).click();
    await dialog.waitFor({ state: "hidden" });
    assert.equal(deletes, 0);
  };
  await asks({ package: "lover", tier: "days_15" }, /จ่ายเงินแล้ว \(Lover\)/);
  order = { id: "o1", plan: "pkg_lover", baht: 39, paid_at: null, created_at: hours(-1) };
  await asks({}, /QR ของ Lover 39 บาทที่ยังไม่ยืนยัน/);
  order = { ...order, created_at: hours(-25) };
  await asks({}, /^ลบของขวัญชิ้นนี้\?/);
  orderFails = true;
  await asks({}, /ตรวจรายการชำระเงินไม่ได้/);
  console.log("PASS delete warnings");

  // the deadline shows on a draft that still has its free package
  row = { ...row, package: "lover", tier: "days_15", free_unlocked_at: hours(-1) };
  await page.goto(origin + "/my");
  await page.getByText(/ช่วงส่งฟรีจบแล้ว ส่งชิ้นนี้ภายใน/).waitFor();
  ends = hours(-1);
  await page.goto(origin + "/my");
  await page.getByText(/เมื่อกดส่งจะให้เลือกแพ็กใหม่/).waitFor();
  console.log("PASS free package deadline");

  // a free doll with a special animal and a partner: after the package ran out the screen follows, so a package can be bought
  order = null;
  orderFails = false;
  checkouts.length = 0;
  const pair = { v: 1, animal: "fox", partner: "lion", name: "ส้มจี๊ด", card: { to: "มายด์", text: "", from: "ต้น" } };
  const doll = () => ({ ...row, type: "crochet", payload: pair, package: "forever", tier: "year", doll_plan: "duo", free_unlocked_at: hours(-200), group_mode: false, draft_unlock_at: null, extras: {} });
  row = doll();
  await page.goto(origin + "/crochet?edit=" + id);
  await btn(/ขั้น 3/).click();
  await btn(/สร้างลิงก์ของขวัญ/).click();
  await page.getByText(/ตัวพิเศษกับตัวคู่เปลี่ยนกลับเป็นแบบฟรี/).first().waitFor();
  await btn(/^Lover/).click();
  await pay.click();
  await dialog.getByText(/QR ของ Forever 59 บาทค้างอยู่/).first().waitFor();
  assert.deepEqual([row.payload.animal, row.payload.partner, row.payload.name], ["bear", null, "ส้มจี๊ด"], "the save before paying would be refused");
  assert.deepEqual(checkouts.map(c => c.plan), ["pkg_lover"]);
  await dialog.getByRole("button", { name: "ยกเลิก" }).click();

  // and a copy of such a doll starts without a package, so it is a free animal too
  row = doll();
  await page.goto(origin + "/my");
  await btn("ทำสำเนา").click();
  await dialog.getByRole("button", { name: "ยืนยัน" }).click();
  await page.waitForURL(/\/crochet\?edit=/);
  assert.deepEqual([row.payload.animal, row.payload.partner, row.payload.name], ["bear", null, "ส้มจี๊ด"]);
  console.log("PASS a special doll after its free package, and its copy");
} finally { await browser.close(); }
