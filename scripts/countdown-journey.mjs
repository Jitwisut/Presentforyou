// The whole countdown against LOCAL Supabase, with phones whose clocks are wrong.
// BASE=http://localhost:3030 SHOTS=/some/dir node --env-file=.env.local scripts/countdown-journey.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const { chromium, webkit } = createRequire(import.meta.url)("playwright");

assert.ok(["localhost", "127.0.0.1"].includes(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname), "local Supabase only");
const BASE = process.env.BASE ?? "http://localhost:3030";
const shot = async (page, name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
const sql = (q) => execFileSync("docker", ["exec", "supabase_db_presentforyou", "psql", "-U", "postgres", "-qtAc", q]).toString().trim();
const HOST_WISH = "ขอให้ปี 2027 เป็นปีที่ใจดีกับเรา", FRIEND_WISH = "ไปเที่ยวทะเลด้วยกันนะ";

const browsers = await Promise.all([chromium.launch(), webkit.launch()]);
const errors = [];
/** A phone whose Date is `skew` ms off. performance.now() stays true, so it can time what really happens. */
async function phone(browser, name, skew) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: "Asia/Bangkok", locale: "th-TH", acceptDownloads: true });
  await context.addInitScript(({ skew }) => {
    const Real = Date;
    window.Date = class extends Real {
      constructor(...a) { if (a.length) super(...a); else super(Real.now() + skew); }
      static now() { return Real.now() + skew; }
    };
    window.__seen = {};
    const real = () => performance.timeOrigin + performance.now();
    setInterval(() => {
      const main = document.querySelector("main")?.innerText ?? "";
      for (const [key, text] of [["headline", "สวัสดีปีใหม่"], ["host", "ใจดีกับเรา"], ["friend", "ไปเที่ยวทะเล"]])
        if (!window.__seen[key] && main.includes(text)) window.__seen[key] = real();
    }, 16);
  }, { skew });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  page.bodies = [];
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("503")) errors.push(`${name}: ${m.text()}`); });
  page.on("response", async (r) => { if (r.url().includes("/rpc/")) page.bodies.push({ name, rpc: r.url().split("/rpc/")[1], body: await r.text().catch(() => "") }); });
  return page;
}

let slug;
try {
  const [host, friend, watcher] = await Promise.all([phone(browsers[0], "host", 0), phone(browsers[1], "friend (webkit, +90 s)", 90_000), phone(browsers[0], "watcher (-47 s)", -47_000)]);

  // 1. the host makes the room
  await host.goto(`${BASE}/countdown`);
  await host.getByLabel("ชื่อของคุณ").fill("มายด์");
  await host.getByLabel("คำอวยพรของคุณ").fill(HOST_WISH);
  const time = host.getByLabel("ถึงเวลาเมื่อไหร่"), make = host.getByRole("button", { name: /เปิดห้อง \(/ });
  assert.match(await time.inputValue(), /^\d{4}-01-01T00:00$/);
  await host.getByRole("button", { name: "วันเกิด", exact: true }).click();
  assert.equal(await time.inputValue(), "", "a birthday kept the New Year time");
  assert.ok(await make.isDisabled());
  await host.getByRole("button", { name: /^ปีใหม่/ }).click();
  await make.click();
  const invite = await host.getByLabel("ลิงก์ชวนเพื่อน").inputValue();
  const room = await host.getByRole("link", { name: "เข้าห้องรอ" }).getAttribute("href");
  slug = room.split("/").pop();
  await host.getByRole("heading", { name: /ห้องพร้อมแล้ว/ }).scrollIntoViewIfNeeded();
  await shot(host, "1-sent");
  console.log("PASS host opens a room (New Year by default)");

  // 2. a friend writes and walks into the waiting room
  await friend.goto(invite.replace(new URL(invite).origin, BASE));
  await friend.getByLabel("ชื่อของคุณ").fill("ต้น");
  await friend.getByLabel("คำอวยพร", { exact: false }).last().fill(FRIEND_WISH);
  await friend.getByRole("button", { name: "ดาว", exact: true }).click();
  await shot(friend, "2-join");
  await friend.getByRole("button", { name: "ฝากพลุไว้ในห้อง" }).click();
  await friend.getByRole("link", { name: "เข้าห้องรอ" }).click();
  // the host's list has the invite and the names, and the room can be opened for editing
  await host.goto(`${BASE}/my`);
  await host.getByText("พลุจากเพื่อน (1)").click();
  assert.ok((await host.getByLabel("ลิงก์ชวนเพื่อน").inputValue()).includes("/join/"));
  assert.ok(!(await host.locator("main").innerText()).includes(FRIEND_WISH), "the host can read a wish early");
  await host.getByRole("link", { name: "แก้ไข" }).click();
  await host.getByRole("link", { name: "เข้าห้องรอ" }).waitFor();
  assert.equal(await host.getByLabel("คำอวยพรของคุณ").inputValue(), HOST_WISH);
  // the watcher's network drops the first calls for the clock and for the wishes
  const drop = { server_now: 6, open_gift: 2 };
  await watcher.route(/\/rpc\/(server_now|open_gift)/, (route) => {
    const rpc = route.request().url().split("/rpc/")[1];
    return drop[rpc]-- > 0 ? route.fulfill({ status: 503, json: { message: "down" } }) : route.continue();
  });
  await Promise.all([host.goto(`${BASE}/g/${slug}`), watcher.goto(`${BASE}/g/${slug}`)]);
  const all = [host, friend, watcher];
  await Promise.all(all.map((p) => p.getByText("มาแล้ว 2 คน").waitFor()));
  await friend.waitForTimeout(600);
  await shot(friend, "3-waiting");
  console.log("PASS friend writes a wish, everybody is in the waiting room");

  // 3. move the clock: 14 seconds to go (a trigger protects the time of a sent gift, hence replica mode)
  const at = Date.parse(sql(`set session_replication_role = replica; update gifts set unlock_at = now() + interval '14 seconds', expires_at = now() + interval '1 hour' where slug = '${slug}' returning to_json(unlock_at)#>>'{}'`));
  await Promise.all(all.map((p) => p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")))));
  await friend.getByRole("button", { name: "เข้าร่วม เปิดเสียง" }).click();
  await friend.waitForFunction(() => document.querySelector('[role="timer"]')?.textContent === "5");
  await shot(friend, "4-five");
  // (the host's own phone gets the host's own wish back when it saves the room)
  const leaks = all.flatMap((p) => p.bodies).filter((b) => /ใจดีกับเรา|ไปเที่ยวทะเล/.test(b.body) && !(b.name === "host" && b.rpc === "publish_draft"));
  assert.deepEqual(leaks, [], "a wish reached a phone before the time");
  console.log("PASS no wish reached a friend before the time, and the host cannot read them either");

  // 4. the moment
  await Promise.all(all.map((p) => p.waitForFunction(() => window.__seen.headline)));
  await friend.waitForTimeout(700);
  await Promise.all([shot(friend, "5-opening"), shot(host, "5-opening-host")]);
  await Promise.all(all.map((p) => p.waitForFunction(() => window.__seen.host)));
  await friend.waitForTimeout(500);
  await shot(friend, "6-wish-host");
  await Promise.all(all.map((p) => p.waitForFunction(() => window.__seen.friend)));
  await friend.waitForTimeout(500);
  await shot(friend, "7-wish-friend");
  const seen = await Promise.all(all.map((p) => p.evaluate(() => window.__seen)));
  for (const key of ["headline", "host", "friend"]) {
    const t = seen.map((s) => s[key]);
    const spread = Math.max(...t) - Math.min(...t);
    console.log(`     ${key}: ${t.map((x) => ((x - at) / 1000).toFixed(2)).join(" / ")} s after the time, spread ${Math.round(spread)} ms`);
    assert.ok(spread < 500, `${key} is ${Math.round(spread)} ms apart`);
  }
  console.log("PASS three phones with clocks 0, +90 and -47 s off are within half a second");

  // 5. afterwards
  await friend.getByRole("button", { name: "ดูพลุอีกครั้ง" }).waitFor();
  await friend.waitForTimeout(400);
  await shot(friend, "8-after");
  const [image] = await Promise.all([host.waitForEvent("download"), host.getByRole("button", { name: "บันทึกรูป" }).click()]);
  if (process.env.SHOTS) await image.saveAs(`${process.env.SHOTS}/9-story.png`);
  const [video] = await Promise.all([host.waitForEvent("download"), host.getByRole("button", { name: "บันทึกวิดีโอ" }).click()]);
  if (process.env.SHOTS) await video.saveAs(`${process.env.SHOTS}/9-story-video.${video.suggestedFilename().split(".").pop()}`);
  console.log(`PASS picture and video saved (${video.suggestedFilename()})`);

  // 6. ten minutes late
  sql(`set session_replication_role = replica; update gifts set unlock_at = now() - interval '10 minutes' where slug = '${slug}'`);
  await watcher.goto(`${BASE}/g/${slug}`);
  await watcher.getByRole("button", { name: "ดูพลุของทุกคน" }).click();
  await watcher.waitForFunction(() => /^[1-5]$/.test(document.querySelector('[role="timer"]')?.textContent ?? ""));
  await watcher.locator("p", { hasText: "สวัสดีปีใหม่" }).waitFor();
  await friend.goto(invite.replace(new URL(invite).origin, BASE));
  await friend.getByRole("link", { name: "เข้าไปดูพลุ" }).waitFor();
  console.log("PASS late visitors can watch, late writers are sent to the show");

  assert.deepEqual(errors, []);
  console.log("PASS no console errors");
} finally {
  if (errors.length) console.log(errors.join("\n"));
  if (slug) sql(`delete from gifts where slug = '${slug}'`);
  await Promise.all(browsers.map((b) => b.close()));
}
