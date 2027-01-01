// Local production server on 3218. "off": built without NEXT_PUBLIC_GA_ID. Otherwise built with G-CITEST0000.
// Google and Supabase are never contacted: both are answered here.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const off = process.argv[2] === "off";
await import("./ts-imports.mjs");
const { cardOccasion } = await import("../src/lib/season.ts");
const origin = "http://127.0.0.1:3218";
const id = "10000000-0000-0000-0000-000000000009";
const slug = "secret-slug", names = ["ชื่อลับหนึ่ง", "ชื่อลับสอง"];
const user = { id, role: "authenticated", is_anonymous: true, user_metadata: {}, app_metadata: {} };
const shots = "analytics-shots";
mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });

/** A new visitor. `google` collects every request that would have left for Google. */
async function visitor(width = 390) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, timezoneId: "Asia/Bangkok", reducedMotion: "reduce" });
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
  const google = [], crashes = [];
  let row = null;
  await context.route("**/*", async (route) => {
    const req = route.request(), url = new URL(req.url());
    const send = (json) => route.fulfill({ json });
    if (/google|doubleclick/.test(url.hostname)) {
      google.push(url.href);
      return route.fulfill({ contentType: "text/javascript", body: 'document.cookie = "_ga=GA1.1.1.1; path=/";' });
    }
    if (url.href === origin + "/api/site") return send({ free: true, payments: false });
    if (url.pathname.endsWith("/auth/v1/signup")) return send({ access_token: "local-test", refresh_token: "local", token_type: "bearer", expires_in: 3600, user });
    if (url.pathname.endsWith("/auth/v1/user")) return send(user);
    if (url.pathname.endsWith("/rest/v1/gifts")) {
      if (req.method() === "POST") row = { ...req.postDataJSON(), id, status: "draft", tier: "free", package: "starter", updated_at: "2026-12-20T00:00:00.000Z" };
      return send(req.method() === "POST" ? row : row ? [row] : []);
    }
    if (url.pathname.endsWith("/rpc/publish_draft")) return send({ ...row, status: "sent", slug, expires_at: "2030-05-16T10:45:00Z" });
    return url.origin === origin && req.method() === "GET" ? route.continue() : route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on("pageerror", (error) => crashes.push(error.message));
  const bar = page.getByRole("region", { name: "การใช้คุกกี้" });
  /** What gtag was told, as plain lists. */
  const told = () => page.evaluate(() => (window.dataLayer ?? []).map((a) => [...a].map((x) => (x instanceof Date ? "date" : x))));
  const stopped = () => page.evaluate(() => window["ga-disable-G-CITEST0000"]);
  return { context, page, bar, google, crashes, told, stopped };
}
const events = (list, name) => list.filter((a) => a[0] === "event" && a[1] === name).map((a) => a[2]);
const configs = (list) => list.filter((a) => a[0] === "config").map((a) => a[2]);
/** The addresses: Google's tag only keeps to the cleaned ones when they come through "set". */
const sets = (list) => list.filter((a) => a[0] === "set").map((a) => a[1]);

/** The ad's landing page: a new card opens on the season's design, and every other occasion is one tap away. */
async function cardCovers(page) {
  const chip = (name) => page.getByRole("button", { name, exact: true });
  const [name, words] = { christmas: ["คริสต์มาส", /Christmas/], newyear: ["ปีใหม่", /New Year/], valentine: ["วาเลนไทน์", /You/], birthday: ["วันเกิด", /HBD/] }[cardOccasion(new Date())];
  await chip(name).waitFor();
  assert.equal(await chip(name).getAttribute("aria-pressed"), "true");
  const parts = page.getByLabel("เลือกชิ้นบนการ์ด");
  assert.match(await parts.innerText(), words);
  await chip("ปีใหม่").click();
  await page.getByRole("button", { name: "เมืองข้ามปี" }).waitFor();
  await page.waitForTimeout(1500); // covers are drawn one by one
  await page.screenshot({ path: `${shots}/card-${off ? "off" : "on"}.png` });
  await chip("คริสต์มาส").click();
  await page.getByRole("button", { name: "หมู่บ้านหิมะ" }).click();
  assert.match(await parts.innerText(), /Christmas/);
  await chip("ปีใหม่").click();
  await page.getByRole("button", { name: "เมืองข้ามปี" }).click();
  assert.match(await parts.innerText(), /New Year/);
}

try {
  if (off) {
    const v = await visitor();
    for (const path of ["/", "/privacy", "/card"]) {
      await v.page.goto(origin + path, { waitUntil: "networkidle" });
      assert.equal(await v.bar.count(), 0, path);
      assert.equal(await v.page.locator("#analytics").count(), 0, path);
    }
    await cardCovers(v.page);
    assert.deepEqual([v.google, await v.told(), v.crashes], [[], [], []]);
    console.log("PASS no ID: no question, no tag, no requests; the card opens on New Year with Christmas still there");
  } else {
    // saying no
    const no = await visitor(320);
    await no.page.goto(origin + "/", { waitUntil: "networkidle" });
    await no.bar.waitFor();
    await no.page.screenshot({ path: `${shots}/home-320.png` });
    await no.page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    assert.deepEqual(await no.page.evaluate(async () => (await window.axe.run(".consent-bar")).violations.map((v) => v.id)), []);
    await no.page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    const footer = await no.page.locator("footer").last().boundingBox(), box = await no.bar.boundingBox();
    assert(footer.y + footer.height <= box.y + 1, `the bar covers the footer by ${footer.y + footer.height - box.y}px`);
    assert.equal(await no.page.evaluate(() => document.documentElement.scrollWidth), 320);
    await no.page.getByRole("button", { name: "ไม่อนุญาต" }).click();
    await no.bar.waitFor({ state: "hidden" });
    await no.page.goto(origin + "/card?gclid=ad", { waitUntil: "networkidle" });
    assert.equal(await no.bar.count(), 0, "asked once");
    assert.deepEqual([no.google, await no.told(), await no.context.cookies(), no.crashes], [[], [], [], []]);
    console.log("PASS no: nothing loaded, sent or stored");

    // an ad click that ends in a sent card
    const ad = await visitor();
    await ad.page.goto(origin + "/card?gclid=ad&fbclid=drop-me", { waitUntil: "networkidle" });
    await ad.bar.waitFor();
    assert.deepEqual([ad.google, await ad.told()], [[], []], "nothing before the answer");
    await ad.page.screenshot({ path: `${shots}/card-question.png` });
    await ad.page.getByRole("button", { name: "อนุญาต", exact: true }).click();
    await ad.bar.waitFor({ state: "hidden" });
    await ad.page.waitForFunction(() => document.cookie.includes("_ga="));
    assert.deepEqual(ad.google, ["https://www.googletagmanager.com/gtag/js?id=G-CITEST0000"]);
    const start = await ad.told();
    assert.deepEqual(start.map((a) => a[0]), ["js", "set", "config", "event"], "the clean address comes before anything that could send");
    assert.deepEqual(configs(start), [{ send_page_view: false }]);
    assert.deepEqual(sets(start), [{
      page_location: origin + "/card?gclid=ad", page_title: "/card", page_referrer: "",
      allow_google_signals: false, allow_ad_personalization_signals: false,
    }]);
    await cardCovers(ad.page);
    await ad.page.getByRole("button", { name: "ส่ง", exact: true }).click();
    await ad.page.getByLabel("ถึง", { exact: true }).fill(names[0]);
    await ad.page.getByLabel("จาก", { exact: true }).fill(names[1]);
    await ad.page.getByRole("button", { name: /^สร้างลิงก์การ์ด/ }).click();
    await ad.page.locator(`input[value$="/g/${slug}"]`).waitFor();
    await ad.page.getByRole("button", { name: "คัดลอก", exact: true }).click();
    await ad.page.getByRole("button", { name: "คัดลอกแล้ว" }).waitFor();
    const popup = ad.context.waitForEvent("page");
    await ad.page.getByRole("link", { name: "ส่งทาง LINE" }).click();
    await (await popup).close();
    let told = await ad.told();
    assert.equal(events(told, "page_view").length, 1);
    assert.deepEqual(events(told, "gift_start"), [{ gift_type: "card" }]);
    assert.deepEqual(events(told, "gift_created"), [{ gift_type: "card", plan: "starter" }]);
    assert.deepEqual(events(told, "share"), [{ method: "copy_link", content_type: "gift" }, { method: "line", content_type: "gift" }]);
    // on to a private page without a reload
    assert.equal(await ad.stopped(), false);
    await ad.page.getByRole("link", { name: "ของขวัญของฉัน" }).first().click();
    await ad.page.waitForURL(origin + "/my");
    await ad.page.waitForFunction(() => window["ga-disable-G-CITEST0000"] === true);
    assert.equal((await ad.told()).length, told.length, "nothing new on a private page");
    const text = JSON.stringify(told);
    for (const secret of [slug, id, "/g/", "fbclid", ...names]) assert(!text.includes(secret), secret);
    // and a gift opened by someone who once said yes
    for (const path of ["/g/" + slug, "/join/" + slug, "/line/share?g=" + slug]) {
      ad.google.length = 0;
      await ad.page.goto(origin + path, { waitUntil: "networkidle" });
      assert.deepEqual([ad.google, await ad.told(), await ad.bar.count()], [[], [], 0], path);
    }
    assert.deepEqual(ad.crashes, []);
    console.log("PASS yes: page, start, gift and shares counted once; no names, ids or gift links; private pages silent");

    // answering on a later page, then taking it back
    const late = await visitor(1440);
    await late.page.goto(origin + "/?gclid=ad&edit=" + id, { waitUntil: "networkidle" });
    await late.page.locator('footer a[href="/terms"]').click();
    await late.page.waitForURL(origin + "/terms");
    await late.page.screenshot({ path: `${shots}/terms-1440.png` });
    await late.page.getByRole("button", { name: "อนุญาต", exact: true }).click();
    await late.page.waitForFunction(() => document.cookie.includes("_ga="));
    await late.page.locator('footer a[href="/privacy"]').click();
    await late.page.waitForURL(origin + "/privacy");
    await late.page.getByText("ตอนนี้คุณเลือก อนุญาต").waitFor();
    const all = await late.told();
    const [first, second, ...more] = sets(all);
    assert.deepEqual([first.page_location, first.page_title, more.length], [origin + "/?gclid=ad", "/", 0], "the ad click is kept");
    assert.deepEqual(second, { page_location: origin + "/privacy", page_title: "/privacy", page_referrer: origin + "/?gclid=ad" });
    assert.equal(events(all, "page_view").length, 2, "one page view per page");
    assert(!JSON.stringify(all).includes(id), "the ?edit= id stays here");
    await late.page.locator("#analytics").scrollIntoViewIfNeeded();
    await late.page.screenshot({ path: `${shots}/privacy-1440.png` });
    await late.page.getByRole("button", { name: "เลือกใหม่" }).click();
    await late.bar.waitFor();
    assert.equal(await late.stopped(), true);
    assert.deepEqual(await late.context.cookies(), [], "cookies are deleted");
    await late.page.getByRole("button", { name: "ไม่อนุญาต" }).click();
    await late.page.getByText("ตอนนี้คุณเลือก ไม่อนุญาต").waitFor();
    assert.equal((await late.told()).length, all.length, "nothing new after taking it back");
    assert.deepEqual(late.crashes, []);
    console.log("PASS late yes keeps the ad click; taking it back stops the tag and deletes its cookies");
  }
} finally {
  await browser.close();
}
