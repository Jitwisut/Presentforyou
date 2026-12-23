// ครัวสองเรา between two browsers against LOCAL Supabase: every stage in a room of its own.
// STAGE=12 or STAGE=3 runs a part.
// BASE=http://localhost:3040 SHOTS=/some/dir node scripts/kitchen-journey.mjs
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { bowlFor, BOWLS, LEAD, newKitchen, newRoom, trayFor } from "../src/lib/kitchen.ts";

const BASE = process.env.BASE ?? "http://localhost:3040";
assert.match(new URL(BASE).hostname, /^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)$/, "local only");
const shot = async (page, name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
const errors = [];
const browsers = await Promise.all([chromium.launch({ args: ["--enable-unsafe-swiftshader"] }), webkit.launch()]);

/** A phone with its own storage. `sockets` lets the test cut its live connection, as a sleeping phone does. */
async function phone(browser, name, { height = 844, skew = 0 } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height }, deviceScaleFactor: 2, hasTouch: true, locale: "th-TH" });
  if (skew) await context.addInitScript((ms) => {
    const Real = Date;
    window.Date = class extends Real {
      constructor(...a) { if (a.length) super(...a); else super(Real.now() + ms); }
      static now() { return Real.now() + ms; }
    };
  }, skew);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  /** everything the live connection brought to this phone */
  page.heard = [];
  page.cut = { blocked: false, sockets: new Set() };
  await page.routeWebSocket(/\/realtime\//, (ws) => {
    if (page.cut.blocked) return void ws.close({ code: 1011 });
    const server = ws.connectToServer();
    server.onMessage((m) => { page.heard.push(m.toString()); ws.send(m); });
    page.cut.sockets.add(ws);
  });
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/WebSocket|favicon/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
  return page;
}
const order = (page) => page.getByRole("region", { name: "ขวดที่ต้องบอก" });
const tray = (page) => page.getByRole("region", { name: "ชั้นวางของคุณ" });
const button = (page, name) => page.getByRole("button", { name, exact: true });
const fits = async (page, where) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} is wider than the phone`);

/** `reader` says what they see, `picker` takes that jar (or, when `wrong`, another one). */
async function pick(reader, picker, { wrong = false, last = false } = {}) {
  const wanted = await order(reader).getByRole("img").getAttribute("aria-label");
  const jars = tray(picker).locator("button[aria-pressed]");
  assert.equal(await jars.count(), 6);
  const names = await jars.locator("svg").evaluateAll((all) => all.map((s) => s.getAttribute("aria-label")));
  assert.equal(names.filter((n) => n === wanted).length, 1, `exactly one ${wanted} in ${names}`);
  await jars.nth(wrong ? names.findIndex((n) => n !== wanted) : names.indexOf(wanted)).click();
  await button(picker, "ใส่ขวดนี้").click();
  // both phones move on
  if (!last) await reader.waitForFunction((old) => document.querySelector('section[aria-label="ขวดที่ต้องบอก"] svg')?.getAttribute("aria-label") !== old, wanted);
}

async function stage1() {
  const [host, guest, third] = await Promise.all([phone(browsers[0], "host"), phone(browsers[1], "guest", { height: 664 }), phone(browsers[0], "third")]);
  await host.goto(`${BASE}/kitchen`);
  await fits(host, "landing");
  await shot(host, "1-landing");
  await button(host, "เปิดครัว").click();
  await host.getByRole("heading", { name: "ชวนอีกคนเข้าครัว" }).waitFor();
  await host.getByAltText("QR เข้าครัว").waitFor();
  await shot(host, "2-invite");
  const link = host.url();

  await guest.goto(link);
  await Promise.all([host, guest].map((p) => button(p, "พร้อมแล้ว").waitFor()));
  await third.goto(link);
  await third.getByRole("heading", { name: "ครัวนี้เต็มแล้ว" }).waitFor();
  console.log("ok  two seats, the third visitor is refused");
  await host.getByLabel("เขียนถึงอีกคน").fill("SECRET-ONE รักนะ");
  await shot(host, "3-lobby");
  await button(host, "พร้อมแล้ว").click();
  await guest.getByText("อีกคนพร้อมแล้ว รอคุณอยู่").waitFor();
  await button(guest, "พร้อมแล้ว").click();

  // round 1: the guest picks, once wrongly, and reloads in the middle
  await host.getByRole("heading", { name: "คุณเป็นคนบอก" }).waitFor();
  await guest.getByRole("heading", { name: "คุณเป็นคนหยิบ" }).waitFor();
  await shot(guest, "4-briefing");
  await Promise.all([host, guest].map((p) => button(p, "เริ่มรอบนี้").click()));
  await order(host).waitFor(); await tray(guest).waitFor();
  assert.equal(await tray(host).count(), 0, "the reader must not see the tray");
  assert.equal(await order(guest).count(), 0, "the picker must not see the order");
  assert.equal(await host.locator("main svg").count(), 1, "the reader sees one jar only");
  await Promise.all([shot(host, "5-reader"), shot(guest, "5-picker"), fits(host, "reader"), fits(guest, "picker")]);
  await pick(host, guest, { wrong: true });
  await Promise.all([host, guest].map((p) => p.getByText("คนละขวด").waitFor()));
  await shot(host, "6-reader-wrong"); await shot(guest, "6-picker-wrong");
  await guest.reload();
  await tray(guest).getByText("ขวดที่ 2 จาก 3").waitFor();
  assert.equal(await button(guest, "พร้อมแล้ว").count(), 0);
  await pick(host, guest);
  await pick(host, guest, { last: true });
  console.log("ok  round 1, with a wrong jar and a reload");

  // round 2: roles swap, and the reader's connection drops while the other one keeps going
  await Promise.all([host, guest].map((p) => button(p, "เริ่มรอบนี้").click()));
  await pick(guest, host);
  const second = await order(guest).getByRole("img").getAttribute("aria-label");
  guest.cut.blocked = true;
  for (const ws of guest.cut.sockets) await ws.close({ code: 1011 });
  guest.cut.sockets.clear();
  await guest.getByText("เน็ตหลุด กำลังต่อให้ใหม่…").waitFor();
  await host.getByText("อีกคนออกไปแป๊บหนึ่ง").waitFor();
  await shot(guest, "7-offline");
  await tray(host).getByRole("button", { name: second }).click();
  await button(host, "ใส่ขวดนี้").click();
  guest.cut.blocked = false;
  await guest.waitForFunction((old) => document.querySelector('section[aria-label="ขวดที่ต้องบอก"] svg')?.getAttribute("aria-label") !== old, second, { timeout: 30_000 });
  await guest.getByText("เน็ตหลุด กำลังต่อให้ใหม่…").waitFor({ state: "detached" });
  assert.equal(await third.getByRole("heading", { name: "ครัวนี้เต็มแล้ว" }).count(), 1, "a short drop does not cost the guest their seat");
  await pick(guest, host, { last: true });
  console.log("ok  round 2, the guest dropped and caught up");

  // round 3: both at the same time
  await Promise.all([host, guest].map((p) => button(p, "เริ่มรอบนี้").click()));
  await Promise.all([host, guest].map((p) => tray(p).waitFor()));
  await shot(host, "8-both"); await shot(guest, "8-both-small");
  assert.ok(await guest.evaluate(() => document.documentElement.scrollHeight - innerHeight) < 40, "the last round fits a phone inside LINE");
  for (let i = 0; i < 3; i++) await Promise.all([
    pick(host, guest, { wrong: i === 1, last: i === 2 }),
    pick(guest, host, { last: i === 2 }),
  ]);
  await Promise.all([host, guest].map((p) => p.getByRole("heading", { name: "ตีครีมด้วยกัน" }).waitFor()));
  assert.ok(guest.heard.some((m) => m.includes("picks")), "the test listens to the live connection");
  assert.ok(!guest.heard.some((m) => m.includes("SECRET-ONE")), "the note has not left its writer's phone");
  assert.ok(await host.evaluate(() => Object.values(localStorage).some((v) => v.includes("SECRET-ONE"))), "and it is kept there");
  console.log("ok  round 3, both picked at once and both reached stage 2");
}

/** Both start with stage 1 behind them: one wrong jar each. The guest's phone is a minute and a half fast. */
async function stage2() {
  const room = newRoom(), state = newKitchen();
  state.ready = [true, true];
  for (const seat of [0, 1]) state.picks[seat] = Array.from({ length: 6 }, (_, k) => (trayFor(room, 1, seat, k).answer + (k === 4 ? 1 : 0)) % 6);
  const [host, guest] = await Promise.all([phone(browsers[0], "host 2"), phone(browsers[1], "guest 2", { height: 664, skew: 90_000 })]);
  for (const [page, isHost] of [[host, true], [guest, false]])
    await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: `kitchen:${room}`, value: JSON.stringify({ host: isHost, state }) });
  await host.goto(`${BASE}/kitchen/${room}`);
  await guest.goto(host.url());
  await Promise.all([host, guest].map((p) => button(p, "เริ่มด่านนี้").click()));
  const bowlOn = (p) => p.getByRole("region", { name: "ชามครีม" });
  const pad = (p) => p.locator("button[data-held]");
  const press = async (p) => {
    const box = await pad(p).boundingBox();
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await p.mouse.down();
  };
  const rising = (p) => p.waitForFunction(() => /ครีมขึ้นแล้ว|ฟังอีกคน|ตอนครีมถึง/.test(document.querySelector('section[aria-label="ชามครีม"] [role=status]')?.textContent ?? ""));
  const both = [host, guest];
  await Promise.all(both.map((p) => p.locator('button[aria-disabled="false"]').waitFor()));
  await Promise.all([fits(host, "whisk"), fits(guest, "whisk")]);
  assert.ok(await guest.evaluate(() => document.documentElement.scrollHeight - innerHeight) < 40, "the bowl and the button fit a phone inside LINE");

  // holding alone does nothing
  await press(host);
  await guest.getByText("อีกคนจับแล้ว กดเลย").waitFor();
  await host.mouse.up();
  await guest.getByText("กดค้างพร้อมกัน แล้วปล่อยพร้อมกัน").waitFor();

  // bowl 1: together, at the mark
  let bowl = bowlFor(room, 1, 0);
  await Promise.all(both.map(press));
  await Promise.all(both.map(rising));
  await host.waitForTimeout(bowl.level * bowl.fill - 250);
  await Promise.all([shot(host, "10-whisk"), shot(guest, "10-whisk-guest")]);
  await Promise.all(both.map((p) => p.mouse.up()));
  await Promise.all(both.map((p) => p.getByText("ชามที่ 1 · ครีมกำลังดี").waitFor()));
  await Promise.all(both.map((p) => p.getByText(/^ปล่อยพร้อมกัน ห่างกัน 0\.[0-3]/).waitFor()));
  console.log("ok  bowl 1, let go together although one phone's clock is 90 s off");

  // bowl 2: the host knows the mark, the guest sees the cream; they let go far apart
  assert.equal(await bowlOn(host).getByText("ถามอีกคนว่าต้องถึงไหน").count(), 0);
  assert.equal(await bowlOn(guest).getByText("ถามอีกคนว่าต้องถึงไหน").count(), 1);
  assert.equal(await bowlOn(host).locator("clipPath ~ g svg").count(), 0, "the one who knows the mark must not see the marks on the bowl");
  assert.equal(await bowlOn(guest).locator("h1 svg").count(), 0, "the one who sees the cream must not see which mark");
  await Promise.all(both.map(press));
  await Promise.all(both.map(rising));
  await host.waitForTimeout(1500);
  await Promise.all([shot(host, "11-knows"), shot(guest, "11-sees")]);
  await guest.mouse.up();
  await host.getByText("อีกคนปล่อยแล้ว!").waitFor();
  await host.waitForTimeout(900);
  await host.mouse.up();
  await Promise.all(both.map((p) => p.getByText(/^ปล่อยคนละจังหวะ/).waitFor()));

  // bowl 3: the guest's phone reloads while holding, and the game still moves on
  await Promise.all(both.map(press));
  await Promise.all(both.map(rising));
  await host.waitForTimeout(800);
  await guest.reload();
  await host.getByText("อีกคนปล่อยแล้ว!").waitFor();
  await host.mouse.up();
  await Promise.all(both.map((p) => p.getByRole("heading", { name: "แต่งเค้กคนละครึ่ง" }).waitFor()));
  console.log("ok  bowls 2 and 3, apart and with a reload in the middle");
}

/** Stages 1 and 2 are behind them (10 of 12 jars, 1 of 3 bowls), and each has written a note to the other. */
async function stage3() {
  const room = newRoom(), state = newKitchen();
  state.ready = [true, true];
  for (const seat of [0, 1]) {
    state.picks[seat] = Array.from({ length: 6 }, (_, k) => (trayFor(room, 1, seat, k).answer + (k === 4 ? 1 : 0)) % 6);
    state.whisk[seat] = Array.from({ length: BOWLS }, (_, b) => {
      const { level, fill } = bowlFor(room, 1, b), down = 1e12;
      return { v: 2, down, up: Math.round(down + LEAD + level * fill + (b && seat ? 1500 : 0)) };
    });
  }
  const [host, guest, third] = await Promise.all([phone(browsers[0], "host 3"), phone(browsers[1], "guest 3", { height: 664, skew: 90_000 }), phone(browsers[0], "third 3")]);
  const both = [host, guest], text = ["SECRET-HOST ขอบคุณที่อยู่ด้วยกัน", "SECRET-GUEST ปีหน้าไปเที่ยวกันนะ"];
  for (const seat of [0, 1])
    await both[seat].addInitScript(({ key, value, who }) => {
      if (location.protocol === "about:") return;
      if (!localStorage.getItem("kitchen-who")) localStorage.setItem("kitchen-who", who);
      if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    }, { key: `kitchen:${room}`, who: `who${seat}`, value: JSON.stringify({ host: seat === 0, seat, state, note: { game: 1, text: text[seat], to: `who${1 - seat}` } }) });
  await host.goto(`${BASE}/kitchen/${room}`);
  await guest.goto(host.url());
  await Promise.all(both.map((p) => button(p, "เริ่มด่านนี้").click()));
  await host.getByText("ครึ่งซ้าย").waitFor(); await guest.getByText("ครึ่งขวา").waitFor();
  const theme = (p) => p.getByRole("heading", { name: /ช่วยกันแต่งเป็น/ }).innerText();
  assert.equal(await theme(host), await theme(guest));
  await Promise.all(both.map((p) => p.locator("canvas").waitFor()));
  await host.waitForTimeout(3500);
  await Promise.all([fits(host, "decorating"), fits(guest, "decorating"), shot(host, "20-empty"), shot(guest, "20-empty-guest")]);

  // a tap on the own half puts a piece there, a tap on the other half does nothing
  const on = (p) => p.locator('[aria-label="วางแล้ว"]').count();
  const tap = async (p, x, y) => {
    const box = await p.locator("canvas").boundingBox();
    await p.mouse.move(box.x + box.width * x, box.y + box.height * y);
    await p.mouse.down(); await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(250);
  };
  await tap(host, 0.62, 0.45); await tap(guest, 0.38, 0.45);
  assert.deepEqual([await on(host), await on(guest)], [0, 0], "nobody can touch the other half");
  assert.ok(await button(host, "แต่งเสร็จแล้ว").isDisabled());
  await tap(host, 0.38, 0.45); await tap(guest, 0.62, 0.45);
  assert.deepEqual([await on(host), await on(guest)], [1, 1], "a tap on the own half places a piece");
  // dragging it for two seconds, far over the line: it stays on its own half, and the connection is not flooded
  const saved = (p, seat) => p.evaluate(({ key, seat }) => JSON.parse(localStorage.getItem(key)).state.deco[seat].spots, { key: `kitchen:${room}`, seat });
  const before = both.map((p) => p.heard.length), from = [await saved(host, 0), await saved(guest, 1)];
  const drag = async (p, x, way) => {
    const box = await p.locator("canvas").boundingBox(), at = (dx, dy) => p.mouse.move(box.x + box.width * (x + dx), box.y + box.height * (0.45 + dy));
    await at(0, 0); await p.mouse.down();
    const end = Date.now() + 2000;
    for (let i = 1; Date.now() < end; i++) { await at(way * 0.3 * Math.min(1, i / 40), 0.08 * Math.sin(i / 5)); await p.waitForTimeout(16); }
    await at(way * 0.3, 0.1); await p.waitForTimeout(100);
    await p.mouse.up(); await p.waitForTimeout(600);
  };
  await Promise.all([drag(host, 0.38, 1), drag(guest, 0.62, -1)]);
  assert.deepEqual([await on(host), await on(guest)], [1, 1], "a drag moves a piece, it does not add one");
  for (const seat of [0, 1]) {
    const mine = await saved(both[seat], seat), [u] = mine.find(Boolean), frames = both[seat].heard.length - before[seat];
    assert.notDeepEqual(mine, from[seat], "the drag moved the piece");
    assert.ok(seat ? u > 0 : u < 0, "still on its own half");
    assert.deepEqual(await saved(both[1 - seat], seat), mine, "the other phone has the last position");
    assert.ok(frames > 3 && frames < 45, `${frames} messages during a drag`);
    assert.equal(await both[seat].getByText("เน็ตหลุด").count(), 0);
  }
  await guest.reload();
  await guest.getByText("เหลือ 5 ชิ้น").waitFor();
  for (let i = 0; i < 5; i++) await button(host, "วางให้ที").click();
  for (let i = 0; i < 3; i++) await button(guest, "วางให้ที").click();
  await host.getByText("วางครบแล้ว").waitFor();
  await host.waitForTimeout(1500);
  await Promise.all([shot(host, "21-half"), shot(guest, "21-half-guest")]);
  await button(host, "แต่งเสร็จแล้ว").click();
  await guest.getByText("อีกคนแต่งเสร็จแล้ว รอดูของคุณอยู่").waitFor();
  await button(guest, "แต่งเสร็จแล้ว").click();
  await Promise.all(both.map((p) => p.getByRole("heading", { name: /ของเราสองคน/ }).waitFor()));
  console.log("ok  each decorated only their own half, with a reload");

  // one breath is not enough, and nothing of the notes has travelled yet
  await Promise.all(both.map((p) => p.locator('button[aria-disabled="false"]').waitFor()));
  await host.waitForTimeout(2500);
  await Promise.all([fits(host, "candles"), fits(guest, "candles"), shot(host, "22-candles"), shot(guest, "22-candles-guest")]);
  const press = async (p) => {
    const pad = p.locator("button[data-held]");
    await pad.scrollIntoViewIfNeeded();
    const box = await pad.boundingBox();
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await p.mouse.down();
  };
  await press(host);
  await guest.getByText("อีกคนกำลังเป่า ช่วยเร็ว").waitFor();
  await host.waitForTimeout(3000);
  assert.equal(await host.getByText("อีกคนเขียนถึงคุณว่า").count(), 0);
  await host.mouse.up();
  const stored = (p) => p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  for (const seat of [0, 1]) {
    const secret = text[1 - seat].split(" ")[0];
    assert.ok(both[seat].heard.some((m) => m.includes("deco")));
    assert.ok(!both[seat].heard.some((m) => m.includes(secret)), "a note travelled before the candles were out");
    assert.ok(!(await stored(both[seat])).includes(secret));
  }
  await Promise.all(both.map(press));
  await Promise.all(both.map((p) => p.getByRole("heading", { name: "อีกคนเขียนถึงคุณว่า" }).waitFor()));
  await Promise.all(both.map((p) => p.mouse.up()));
  await Promise.all(both.map((p, seat) => p.getByText(text[1 - seat]).waitFor()));
  console.log("ok  blown out together, and only then did the notes arrive");

  const score = (p) => p.getByText(/หยิบถูก/).innerText();
  assert.match(await score(host), /10 จาก 12 ขวด\s+ตีครีมเข้ากัน 1 จาก 3 ชาม/);
  assert.equal(await score(host), await score(guest));
  await host.waitForTimeout(2500);
  await Promise.all([fits(host, "result"), fits(guest, "result"), shot(host, "23-notes"), shot(guest, "23-notes-guest")]);
  const [cake] = await Promise.all([host.waitForEvent("download"), button(host, "เก็บรูปเค้ก").click()]);
  assert.equal(cake.suggestedFilename(), "our-kitchen-cake.png");
  if (process.env.SHOTS) await cake.saveAs(`${process.env.SHOTS}/23-cake.png`);
  await host.getByText("ดูขวดที่หยิบผิด (2)").click();
  await host.getByText("ที่หยิบ").first().waitFor();
  await host.getByText("ดูครีมทั้ง 3 ชาม").click();
  await host.getByText(/^ชามที่ 3/).waitFor();
  await third.goto(host.url());
  await third.getByRole("heading", { name: "ครัวนี้เต็มแล้ว" }).waitFor();

  // the guest reads it again with nobody else there
  await Promise.all([host.goto("about:blank"), third.goto("about:blank")]);
  await guest.reload();
  await guest.getByText(text[0]).waitFor();
  await host.goto(`${BASE}/kitchen/${room}`);
  await host.getByText(text[1]).waitFor();
  await third.goto(host.url());

  // another cake: the one who was still reading keeps the note, and both can write a new one
  await button(guest, "ทำอีกก้อน").click();
  await host.getByRole("heading", { name: "ทำอีกก้อนกัน" }).waitFor();
  await host.getByText(text[1]).waitFor();
  await guest.getByLabel("เขียนถึงอีกคน").fill("SECRET-AGAIN");
  await shot(guest, "24-again");
  await button(guest, "พร้อมแล้ว").click();
  await host.getByText("อีกคนพร้อมแล้ว รอคุณอยู่").waitFor();
  await button(host, "พร้อมแล้ว").click();
  await host.getByRole("heading", { name: "คุณเป็นคนบอก" }).waitFor();
  // the seat goes to whoever waits once the guest is really gone
  await guest.context().close();
  await third.getByRole("heading", { name: "คุณเป็นคนหยิบ" }).waitFor({ timeout: 25_000 });
  assert.ok(!host.heard.some((m) => m.includes("SECRET-AGAIN")));
  console.log("ok  read again alone, another cake, and the free seat goes to the visitor who waited");
}

try {
  // stage 3 draws two 3D cakes in software, which would spoil the split-second timing of stage 2: it runs on its own
  const only = process.env.STAGE;
  if (only !== "3") await Promise.all([stage1(), stage2()]);
  if (only !== "12") await stage3();
  assert.deepEqual(errors, []);
  console.log("kitchen journey ok");
} finally {
  await Promise.all(browsers.map((b) => b.close()));
}
