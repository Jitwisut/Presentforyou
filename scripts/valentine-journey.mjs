// Playwright on NODE_PATH and a local Next server on port 3218. Nothing is sent; Supabase is a fixture.
// From the Valentine page to an editor with the design in it, without losing a draft that was already there.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const origin = "http://127.0.0.1:3218", shots = process.env.SHOTS;
const id = "10000000-0000-0000-0000-000000000009";
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const errors = [];

async function visitor(width = 390, day = "2027-01-20T10:00:00+07:00") {
  const context = await browser.newContext({ timezoneId: "Asia/Bangkok", viewport: { width, height: 850 } });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.clock.setFixedTime(new Date(day));
  const v = { page, row: null };
  await page.route("**/*", (route) => {
    const req = route.request(), url = new URL(req.url());
    if (url.href === origin + "/api/site") return route.fulfill({ json: { free: false, payments: false } });
    if (url.pathname.endsWith("/rest/v1/gifts")) return route.fulfill({ json: v.row });
    return url.origin === origin && req.method() === "GET" ? route.continue() : route.abort();
  });
  v.go = (path) => page.goto(origin + path);
  v.offer = page.getByText("คุณมีแบบร่างค้างอยู่");
  v.drafts = () => page.evaluate(() => Object.entries(localStorage).filter(([, x]) => x.startsWith("{") && /"giftId"/.test(x)).map(([k, x]) => [k, JSON.parse(x)]));
  /** until the editor has written down what it shows */
  v.saved = async (test, what) => {
    for (let i = 0; i < 80; i++) { const [d] = await v.drafts(); if (d && test(d[1])) return d; await page.waitForTimeout(250); }
    assert.fail(what + ": " + JSON.stringify((await v.drafts())[0])?.slice(0, 300));
  };
  return v;
}
const isCard = (d) => d.doc.occasion === "valentine", isRose = (d) => d.payload.stems.some((s) => s.id.startsWith("valentine-"));

async function card() {
  const v = await visitor(), { page } = v;
  // a card that was opened once and never touched gives way
  await v.go("/card");
  await page.getByRole("button", { name: "ตรุษจีน", exact: true }).waitFor();
  await v.saved(() => true, "plain card");
  await v.go("/card?start=valentine");
  const [key] = await v.saved(isCard, "untouched draft is replaced");
  assert.equal(await v.offer.count(), 0);
  // the sender's own work stays until they say otherwise, and the change can be undone
  const own = async (more = {}) => {
    await v.go("/about");
    await page.evaluate(([k, m]) => { const d = JSON.parse(localStorage.getItem(k)); d.doc = { ...d.doc, occasion: "birthday", template: 2, to: "มายด์" }; localStorage.setItem(k, JSON.stringify({ ...d, ...m })); }, [key, more]);
    await v.go("/card?start=valentine");
    await v.offer.waitFor();
    await v.saved((d) => d.doc.occasion === "birthday" && d.doc.to === "มายด์", "draft kept");
  };
  await own();
  if (shots) await page.screenshot({ path: shots + "/offer.png" });
  await page.getByRole("button", { name: "ทำแบบร่างเดิมต่อ" }).click();
  assert.equal(await v.offer.count(), 0);
  await own();
  await page.getByRole("button", { name: "ใช้แบบวาเลนไทน์" }).click();
  await v.saved((d) => isCard(d) && d.doc.to === "มายด์", "design applied, name kept");
  await page.getByRole("button", { name: "เลิกทำ", exact: true }).click();
  await v.saved((d) => d.doc.occasion === "birthday", "undo");
  // a draft that is already a gift on the server keeps its identity
  const [[, saved]] = await v.drafts();
  v.row = { id, type: "card", status: "draft", slug: "qa", updated_at: "2027-01-19T00:00:00Z", payload: saved.doc, package: "forever", tier: "year", group_mode: false, extras: {}, opened_at: null, unlock_at: null, draft_unlock_at: null };
  await own({ giftId: id, version: v.row.updated_at });
  await page.getByRole("button", { name: "ใช้แบบวาเลนไทน์" }).click();
  await v.saved((d) => isCard(d) && d.giftId === id, "same gift");
  // an edit link wins over the design
  v.row = { ...v.row, payload: { ...saved.doc, to: "ของเดิม" } };
  await v.go(`/card?edit=${id}&start=valentine`);
  await page.getByRole("button", { name: "ตรุษจีน", exact: true }).waitFor();
  assert.equal(await v.offer.count(), 0);
  assert((await v.drafts()).some(([, d]) => d.doc.to === "ของเดิม" && d.doc.occasion === "birthday"));
  console.log("PASS card: fresh, untouched, own draft, saved gift, edit link");
}

async function bouquet() {
  const v = await visitor(), { page } = v;
  await v.go("/bouquet?start=nonsense");
  const [key] = await v.saved((d) => d.payload.stems.length === 0, "unknown design is ignored");
  await v.go("/bouquet?start=valentine");
  await v.saved(isRose, "roses");
  await page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); d.payload.stems = d.payload.stems.slice(0, 2).map((s, i) => ({ ...s, id: "own" + i })); d.payload.card.text = "เขียนเอง"; window.__own = JSON.stringify(d); }, key);
  const own = await page.evaluate(() => window.__own);
  await v.go("/about");
  await page.evaluate(([k, d]) => localStorage.setItem(k, d), [key, own]);
  await v.go("/bouquet?start=valentine");
  await v.offer.waitFor();
  const use = page.getByRole("button", { name: "ใช้แบบวาเลนไทน์" }), dialog = page.getByRole("dialog");
  await use.click();
  await dialog.getByRole("button", { name: "ยกเลิก" }).click();
  await dialog.waitFor({ state: "hidden" });
  await v.saved((d) => d.payload.stems.length === 2, "cancel keeps the flowers");
  await use.click();
  await dialog.getByRole("button", { name: "ยืนยัน" }).click();
  await v.saved((d) => isRose(d) && d.payload.card.text === "เขียนเอง", "roses around the sender's words");
  // the shortcut for the day itself
  await page.getByRole("button", { name: /ขั้น 4/ }).click();
  const day = page.getByRole("button", { name: "14 ก.พ. 9 โมงเช้า" });
  await day.click();
  assert.equal(await day.getAttribute("aria-pressed"), "true");
  assert.equal(await page.getByLabel("วันและเวลาเปิดของขวัญ").inputValue(), "2027-02-14T09:00");
  await page.getByText(/แพ็ก Starter เปิดได้ 1 ชั่วโมง จึงควรเลือก/).waitFor();
  if (shots) { await day.scrollIntoViewIfNeeded(); await page.screenshot({ path: shots + "/schedule.png" }); }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  const later = await visitor(390, "2027-03-01T10:00:00+07:00");
  await later.go("/bouquet?start=valentine");
  await later.saved(isRose, "roses in March");
  await later.page.getByRole("button", { name: /ขั้น 4/ }).click();
  await later.page.getByRole("button", { name: "ตั้งเวลาเปิด" }).waitFor();
  assert.equal(await later.page.getByRole("button", { name: /14 ก.พ./ }).count(), 0);
  console.log("PASS bouquet: design, own flowers, 14 February shortcut");
}

async function pages() {
  for (const width of [360, 1280]) {
    const v = await visitor(width), { page } = v;
    await v.go("/gifts/valentine");
    const designs = page.locator("#designs");
    assert.deepEqual(await designs.getByRole("link").evaluateAll((a) => a.map((x) => x.getAttribute("href"))), ["bouquet", "card", "ask"].map((t) => `/${t}?start=valentine`));
    await designs.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.querySelectorAll("#designs img")].every((i) => i.complete && i.naturalWidth === 480));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    if (shots) { await page.evaluate(() => document.querySelector("#designs").scrollIntoView()); await page.screenshot({ path: `${shots}/page-${width}.png` }); }
    if (width === 360) {
      await designs.getByRole("link", { name: /หนังสือ Be Mine/ }).click();
      await page.waitForURL("**/ask?start=valentine");
      await v.saved((d) => d.doc.template === "valentine", "book");
      await page.evaluate(() => localStorage.clear());
      await v.go("/ask");
      await v.saved((d) => d.doc.template === "partner", "plain book");
      await v.go("/ask?start=valentine");
      await v.saved((d) => d.doc.template === "valentine", "untouched book is replaced");
      assert.equal(await v.offer.count(), 0);
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href").then((h) => new URL(h).search), "");
    }
  }
  const v = await visitor();
  await v.go("/wishes/valentine");
  assert.equal(await v.page.locator('a[href="/bouquet?start=valentine"]').count(), 1);
  await v.go("/gifts/birthday");
  assert.equal(await v.page.locator('a[href*="start="]').count(), 0);
  console.log("PASS pages: links, pictures, widths, canonical");
}

try {
  await Promise.all([card(), bouquet(), pages()]);
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
