// ห้องสองฝั่ง between two browsers against LOCAL Supabase, each stage in a room of its own: the stars (with the way on to
// the letters), the letters opened directly (with the way on to the bridge), and the bridge opened directly (to the end and
// into another game). STAGE=1, 2 or 3 runs one of them.
// BASE=http://localhost:3040 SHOTS=/some/dir node scripts/windows-journey.mjs
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { chromium, webkit } from "playwright";
import { distance, FACES, FACTS, KINDS, LONG, SHORT, TEXT } from "../src/lib/windows.ts";

const BASE = process.env.BASE ?? "http://localhost:3040";
assert.match(new URL(BASE).hostname, /^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)$/, "local only");
const shot = async (page, name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
const browsers = await Promise.all([chromium.launch(), webkit.launch()]);

/** A phone with its own storage. `cut` lets the test drop its live connection, as a sleeping phone does. */
async function phone(run, browser, name, { height = 844, reducedMotion = "no-preference" } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height }, deviceScaleFactor: 2, hasTouch: true, locale: "th-TH", reducedMotion });
  // free mode on, as on the live site: its bar must stay out of the room
  await context.route("**/api/site", (route) => route.fulfill({ json: { free: true, payments: true } }));
  const page = await context.newPage();
  // no share sheet in a test: saving a picture downloads it
  await page.addInitScript(() => Object.defineProperty(navigator, "canShare", { value: undefined, configurable: true }));
  run.pages.push([name, page]);
  page.setDefaultTimeout(15_000);
  page.cut = { blocked: false, sockets: new Set() };
  await page.routeWebSocket(/\/realtime\//, (ws) => {
    if (page.cut.blocked) return void ws.close({ code: 1011 });
    ws.connectToServer();
    page.cut.sockets.add(ws);
  });
  page.on("pageerror", (e) => run.errors.push(`${name}: ${e.stack ?? e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/WebSocket|favicon/.test(m.text())) run.errors.push(`${name}: ${m.text()}`); });
  return page;
}

/** a name split over two lines of a button */
const spaced = (label) => new RegExp(`^${label.replace(/ (?=\S+$)/, "\\s*")}$`);
const button = (page, name) => page.getByRole("button", { name, exact: true });
const heading = (page, name) => page.getByRole("heading", { level: 1, name, exact: true });
const sky = (page) => page.locator("[data-sky]");
const box = (page) => page.getByRole("group", { name: TEXT.box, exact: true });
const inBox = (page, kind) => box(page).getByRole("button", { name: new RegExp(`^${KINDS[kind]}`) });
const hungCount = (page) => page.locator('[data-side="hung"]').count();
const hung = (page, kind) => page.locator(`[data-side="hung"][data-star="${kind}"]`);
const read = (page, side) => page.locator(`[data-side="${side}"]`).evaluateAll((all) => all.map((e) => ({ kind: Number(e.dataset.star), at: [Number(e.dataset.x), Number(e.dataset.y)] })));
const spotOf = async (page, kind) => [Number(await hung(page, kind).getAttribute("data-x")), Number(await hung(page, kind).getAttribute("data-y"))];
/** waits for a hung star to be there: what follows a key or a tap is not on the page at once */
const hungAt = (page, kind, [x, y]) => page.waitForFunction(({ kind, x, y }) => {
  const star = document.querySelector(`[data-side="hung"][data-star="${kind}"]`);
  return !!star && Math.hypot(star.dataset.x - x, star.dataset.y - y) < 0.012;
}, { kind, x, y }).catch(async () => assert.fail(`star ${kind} at ${await spotOf(page, kind)}, expected ${x},${y}`));
/** a button clicked before React has taken the server's page over does nothing at all */
async function press(page, name) {
  const target = button(page, spaced(name)).and(page.locator("button"));
  await target.waitFor();
  await page.waitForFunction((name) => [...document.querySelectorAll("button")].some((b) => b.textContent.trim() === name && Object.keys(b).some((k) => k.startsWith("__reactProps"))), name);
  await target.click();
}

/** One h1, nothing wider than the phone, every control named and big enough for a finger. */
async function screenOk(page, where) {
  await page.locator("h1").first().waitFor();
  assert.equal(await page.locator("h1").count(), 1, `${where}: one h1`);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} is wider than the phone`);
  const bad = await page.evaluate(() => [...document.querySelectorAll("main button, main input, main a.btn")].flatMap((e) => {
    const r = e.getBoundingClientRect();
    if (!r.width) return [];
    const name = (e.getAttribute("aria-label") || e.labels?.[0]?.textContent || e.textContent || "").trim();
    const what = name || e.outerHTML.slice(0, 80);
    return [...(name ? [] : [`no name: ${what}`]), ...(r.width < 43.5 || r.height < 43.5 ? [`${what}: ${Math.round(r.width)}x${Math.round(r.height)}`] : [])];
  }));
  assert.deepEqual(bad, [], `${where}: controls`);
  if (!/^\/windows\/./.test(new URL(page.url()).pathname)) return;
  assert.equal(await page.getByText("ช่วงนี้ส่งฟรีทุกแพ็ก").count(), 0, `${where}: the promotion is in the room`);
  const bar = await button(page, "ออกจากห้อง").locator("..").boundingBox();
  assert.ok(bar.height <= 45, `${where}: the title bar is ${bar.height}px high, not one row`);
}
/** during play the sky, the box and the button must be on the screen together */
async function playFits(page, where) {
  await screenOk(page, where);
  await page.evaluate(() => scrollTo(0, 0));
  const { span, room, scroll } = await page.evaluate(() => {
    const top = document.querySelector("[data-sky]").getBoundingClientRect().top;
    const last = [...document.querySelectorAll("main button")].at(-1);
    return { span: (last ?? document.querySelector("[data-sky]")).getBoundingClientRect().bottom - top, room: innerHeight, scroll: document.documentElement.scrollHeight - innerHeight };
  });
  assert.ok(span <= room, `${where}: from the sky to the last button is ${span}px on a ${room}px phone`);
  if (scroll > 0) console.log(`note: ${where} scrolls ${scroll}px`);
}

/** every place among these that the page holds, drawn or written */
async function placesIn(page, stars) {
  return page.evaluate((stars) => [...document.querySelectorAll("main, main *")].flatMap((e) => {
    // path outlines are shapes, not places, and full of small numbers
    const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent);
    const text = [...e.attributes].filter((a) => a.name !== "d" && a.name !== "class").map((a) => a.value).concat(own).join(" ");
    const numbers = (text.match(/\d*\.?\d+/g) ?? []).map(Number);
    const has = (v) => numbers.some((n) => Math.abs(n - v) < 1e-6 || Math.abs(n - v * 100) < 1e-6);
    return stars.filter((s) => has(s.at[0]) && has(s.at[1])).map((s) => `${s.kind} in <${e.tagName} ${text.slice(0, 80)}>`);
  }), stars);
}
const holdsNone = async (page, stars, where) => assert.deepEqual(await placesIn(page, stars), [], where);

async function pointOn(page, [x, y]) {
  await sky(page).scrollIntoViewIfNeeded();
  // a late font or a banner moves the sky: measure until it holds still
  await page.evaluate(() => document.fonts.ready.then(() => {}));
  let b = await sky(page).boundingBox();
  for (let was = null; JSON.stringify(b) !== was; b = await sky(page).boundingBox()) {
    was = JSON.stringify(b);
    await page.waitForTimeout(50);
  }
  return [b.x + b.width * x, b.y + b.height * y];
}
const tapSky = async (page, at) => page.touchscreen.tap(...(await pointOn(page, at)));
/** cuts the live connection and keeps it cut until `mend` */
async function cut(page) {
  page.cut.blocked = true;
  for (const ws of page.cut.sockets) await ws.close({ code: 1011 });
  page.cut.sockets.clear();
}
const mend = (page) => { page.cut.blocked = false; };
/** takes a star from the box and hangs it */
async function hang(page, kind, at) {
  const before = await hungCount(page);
  await inBox(page, kind).tap();
  await tapSky(page, at);
  await hung(page, kind).waitFor({ state: "attached" });
  assert.equal(await hungCount(page), before + 1);
  await hungAt(page, kind, at);
}
/** the emptiest spot of the sky */
function free(taken) {
  let best = [0.5, 0.5], room = -1;
  // three decimals, so a place of ours is never mistaken for a number of the scenery
  for (let x = 0.123; x <= 0.88; x += 0.02) for (let y = 0.123; y <= 0.88; y += 0.02) {
    const gap = Math.min(...taken.map((t) => distance([x, y], t)));
    if (gap > room) [best, room] = [[x, y], gap];
  }
  assert.ok(room > 0.14, "no empty spot left for the test");
  return best;
}
const theirCount = (page, n, need) => page.getByText(`อีกคนแขวนแล้ว ${n} จาก ${need} ดวง`).waitFor();

async function revealOk(pages, score, total, where) {
  await Promise.all(pages.map(async (page) => {
    await page.getByRole("heading", { level: 1, name: /^ที่จริงมันคือ / }).waitFor();
    await page.getByText(`ตรงกัน ${score} จาก ${total} ดวง`, { exact: true }).waitFor();
    await page.getByText(TEXT.told, { exact: true }).waitFor();
    await page.getByText(TEXT.hung, { exact: true }).waitFor();
    assert.equal(await page.locator("[data-sky], [data-star]").count(), 0);
    await screenOk(page, where);
  }));
  const title = (page) => page.locator("h1").innerText();
  assert.equal(await title(pages[0]), await title(pages[1]), "both see the same figure");
}

/* ------------------------------------------------------------------ stage 1 */

async function stage1(run) {
  const [host, guest, third] = await Promise.all([
    phone(run, browsers[0], "host"),
    phone(run, browsers[1], "guest", { height: 664, reducedMotion: "reduce" }),
    phone(run, browsers[0], "third"),
  ]);
  const both = [host, guest];

  // ------------------------------------------------------------- landing, invite, lobby
  await host.goto(`${BASE}/windows`);
  await heading(host, TEXT.name).waitFor();
  await screenOk(host, "landing");
  await host.getByText("ช่วงนี้ส่งฟรีทุกแพ็ก").waitFor();
  await shot(host, "1-landing");
  await press(host, TEXT.open);
  await heading(host, TEXT.invite).waitFor();
  await host.getByAltText("QR เข้าห้อง").waitFor();
  await screenOk(host, "invite");
  await shot(host, "2-invite");
  const link = host.url();
  assert.match(link, /\/windows\/[^/]+$/);

  await guest.goto(link);
  await Promise.all(both.map((p) => button(p, TEXT.ready).waitFor()));
  await third.goto(link);
  await heading(third, TEXT.full).waitFor();
  await screenOk(third, "full");
  // it would otherwise take the seat if a drop below lasted long enough
  await third.goto("about:blank");
  console.log("ok  two seats, the third visitor is refused");

  await host.getByLabel(TEXT.city).fill("กรุงเทพ");
  await guest.getByLabel(TEXT.city).fill("โอซาก้า");
  await Promise.all([screenOk(host, "lobby"), screenOk(guest, "lobby"), shot(guest, "3-lobby")]);
  await button(host, TEXT.ready).click();
  await guest.getByText(TEXT.otherReady, { exact: true }).waitFor();
  await Promise.all([screenOk(host, "lobby, waiting"), screenOk(guest, "lobby, other ready")]);
  await button(guest, TEXT.ready).click();

  // ------------------------------------------------------------- round 1: the guest hangs
  await heading(host, TEXT.youTell).waitFor();
  await heading(guest, TEXT.youHang).waitFor();
  await Promise.all([screenOk(host, "briefing"), screenOk(guest, "briefing"), shot(guest, "4-briefing")]);
  await Promise.all(both.map((p) => button(p, TEXT.start).click()));
  await Promise.all(both.map((p) => sky(p).waitFor()));
  await host.getByRole("group", { name: TEXT.sky, exact: true }).waitFor();
  await host.getByText("กรุงเทพ", { exact: true }).waitFor();
  await guest.getByText("โอซาก้า", { exact: true }).waitFor();

  const told = await read(host, "told");
  assert.equal(told.length, 5);
  assert.equal(await box(host).count(), 0, "the teller has no box");
  assert.equal(await button(host, TEXT.finish).count(), 0);
  assert.equal(await guest.locator("[data-star]").count(), 0, "the hanger's sky starts empty");
  assert.equal(new Set((await placesIn(host, told)).map((f) => f.split(" ")[0])).size, 5, "the search finds them where they are shown");
  await holdsNone(guest, told, "the hanger can find where the stars belong");
  assert.equal(await box(guest).getByRole("button").count(), KINDS.length);
  assert.ok(await button(guest, TEXT.finish).isDisabled());
  await Promise.all([playFits(host, "teller"), playFits(guest, "hanger"), shot(host, "5-teller"), shot(guest, "5-hanger")]);

  const wrong = KINDS.map((_, k) => k).find((k) => !told.some((s) => s.kind === k));
  const [a, b, c, d, e] = told;
  const off = free(told.map((s) => s.at));
  for (const star of [a, b, c]) await hang(guest, star.kind, star.at);
  await hang(guest, d.kind, off);
  await hang(guest, wrong, e.at);
  await theirCount(host, 5, 5);
  assert.equal(await hungCount(host), 0, "the teller's sky holds no hung stars");
  await holdsNone(host, [{ kind: d.kind, at: await spotOf(guest, d.kind) }], "the teller can find where a star was hung");

  // a sixth star does not go up
  await inBox(guest, e.kind).tap();
  await tapSky(guest, free([...told.map((s) => s.at), off]));
  await guest.getByText("ดาวครบแล้ว เก็บลงสักดวงก่อนนะ").waitFor();
  assert.equal(await hungCount(guest), 5);

  // drag it somewhere else
  const away = free([...told.map((s) => s.at), off]);
  await guest.mouse.move(...(await pointOn(guest, off)));
  await guest.mouse.down();
  await guest.mouse.move(...(await pointOn(guest, away)), { steps: 12 });
  await guest.mouse.up();
  await guest.waitForTimeout(300);
  await hungAt(guest, d.kind, away);
  assert.equal(await hungCount(guest), 5, "a drag moves a star, it does not add one");

  // arrow keys
  await guest.mouse.click(...(await pointOn(guest, away)));
  const step = away[0] < 0.5 ? ["ArrowRight", 0.02, 0] : ["ArrowLeft", -0.02, 0];
  await guest.keyboard.press(step[0]);
  await guest.keyboard.press("ArrowDown");
  await hungAt(guest, d.kind, [away[0] + step[1], Math.min(0.93, away[1] + 0.02)]);

  // take it down and hang it again
  await guest.mouse.click(...(await pointOn(guest, await spotOf(guest, d.kind))));
  await button(guest, TEXT.takeDown).waitFor();
  await playFits(guest, "hanger with a star picked");
  await button(guest, TEXT.takeDown).click();
  await hung(guest, d.kind).waitFor({ state: "detached" });
  assert.ok(await button(guest, TEXT.finish).isDisabled(), "four of five is not enough");
  await theirCount(host, 4, 5);
  await hang(guest, d.kind, off);

  // a reload in the middle brings the same sky back
  const before = await read(guest, "hung");
  await guest.reload();
  await sky(guest).waitFor();
  await guest.locator('[data-side="hung"]').nth(4).waitFor({ state: "attached" });
  assert.deepEqual(await read(guest, "hung"), before);
  await theirCount(host, 5, 5);
  await shot(guest, "6-hung");
  await button(guest, TEXT.finish).click();
  await revealOk(both, 3, 5, "reveal 1");
  assert.equal(await host.locator(".sky-draw").first().evaluate((l) => getComputedStyle(l).animationName), "sky-draw");
  assert.equal(await guest.locator(".sky-draw").first().evaluate((l) => getComputedStyle(l).animationName), "none", "reduced motion draws no lines");
  await host.waitForTimeout(3000);
  await Promise.all([shot(host, "7-reveal-teller"), shot(guest, "7-reveal-hanger")]);
  console.log("ok  round 1: a wrong kind, a misplaced star, the limit, drag, arrows, take down, reload, score");

  // ------------------------------------------------------------- round 2: roles swap, the teller drops
  await Promise.all(both.map((p) => button(p, TEXT.next).click()));
  await heading(host, TEXT.youHang).waitFor();
  await heading(guest, TEXT.youTell).waitFor();
  await Promise.all([screenOk(host, "briefing 2"), screenOk(guest, "briefing 2")]);
  await Promise.all(both.map((p) => button(p, TEXT.start).click()));
  await Promise.all(both.map((p) => sky(p).waitFor()));
  const second = await read(guest, "told");
  assert.equal(second.length, 5);
  assert.equal(await host.locator("[data-star]").count(), 0);
  await holdsNone(host, second, "the hanger can find where the stars belong (round 2)");

  await cut(guest);
  await guest.getByText(TEXT.offline).waitFor();
  await host.getByText(TEXT.gone).waitFor();
  await Promise.all([playFits(guest, "teller, offline"), playFits(host, "hanger, other away")]);
  await shot(guest, "8-offline");

  // the first one without a pointer: Enter puts it in the middle, a tap moves it
  // (far from the middle, or the tap would only pick it up again)
  second.sort((x, y) => distance(y.at, [0.5, 0.5]) - distance(x.at, [0.5, 0.5]));
  await inBox(host, second[0].kind).focus();
  await host.keyboard.press("Enter");
  await sky(host).focus();
  await host.keyboard.press("Enter");
  await hung(host, second[0].kind).waitFor({ state: "attached" });
  await hungAt(host, second[0].kind, [0.5, 0.5]);
  await tapSky(host, second[0].at);
  await hungAt(host, second[0].kind, second[0].at);
  for (const star of second.slice(1, 3)) await hang(host, star.kind, star.at);
  mend(guest);
  await theirCount(guest, 3, 5);
  await guest.getByText(TEXT.offline).waitFor({ state: "detached" });
  await host.getByText(TEXT.gone).waitFor({ state: "detached" });
  for (const star of second.slice(3)) await hang(host, star.kind, star.at);
  await button(host, TEXT.finish).click();
  await revealOk(both, 5, 5, "reveal 2");
  console.log("ok  round 2: hung by keyboard too, the teller dropped and caught up");

  // ------------------------------------------------------------- round 3: both at once
  await Promise.all(both.map((p) => button(p, TEXT.next).click()));
  await Promise.all(both.map((p) => heading(p, TEXT.together).waitFor()));
  await Promise.all([screenOk(host, "briefing 3"), screenOk(guest, "briefing 3")]);
  await Promise.all(both.map((p) => button(p, TEXT.start).click()));
  await Promise.all(both.map((p) => sky(p).waitFor()));
  const [forGuest, forHost] = await Promise.all(both.map((p) => read(p, "told")));
  assert.equal(forGuest.length, 4);
  assert.equal(forHost.length, 4);
  assert.equal(new Set([...forGuest, ...forHost].map((s) => s.kind)).size, 8);
  await holdsNone(host, forHost, "the host can find where their own stars belong");
  await holdsNone(guest, forGuest, "the guest can find where their own stars belong");
  for (const [page, mine] of [[host, forHost], [guest, forGuest]]) {
    assert.equal(await box(page).getByRole("button").count(), 4, "only your own kinds");
    for (const star of mine) assert.equal(await inBox(page, star.kind).count(), 1);
  }
  await Promise.all([playFits(host, "both (host)"), playFits(guest, "both (guest)"), shot(host, "9-both"), shot(guest, "9-both-small")]);
  for (let i = 0; i < 4; i++) await Promise.all([hang(host, forHost[i].kind, forHost[i].at), hang(guest, forGuest[i].kind, forGuest[i].at)]);
  await Promise.all(both.map((p) => theirCount(p, 4, 4)));
  await Promise.all([playFits(host, "both, full"), playFits(guest, "both, full")]);
  await button(host, TEXT.finish).click();
  await host.getByText(TEXT.waiting).waitFor();
  await guest.getByText("อีกคนแขวนครบแล้ว").waitFor();
  await screenOk(host, "waiting");
  await button(guest, TEXT.finish).click();
  await revealOk(both, 8, 8, "reveal 3");
  await host.waitForTimeout(3000);
  await Promise.all([shot(host, "10-reveal"), shot(guest, "10-reveal-small")]);
  console.log("ok  round 3: both hung at once");

  // ------------------------------------------------------------- the shared sky, and on to the letters
  await Promise.all(both.map((p) => button(p, TEXT.next).click()));
  await Promise.all(both.map((p) => heading(p, TEXT.ending).waitFor()));
  await Promise.all(both.map((p) => p.getByText("ตรงกันทั้งหมด 16 จาก 18 ดวง", { exact: true }).waitFor()));
  assert.equal(await button(host, TEXT.again).count(), 0, "the game is not over yet");
  await host.waitForTimeout(3500);
  await Promise.all([screenOk(host, "sky"), screenOk(guest, "sky"), shot(host, "11-sky"), shot(guest, "11-sky-small")]);
  await button(host, TEXT.onward).click();
  // each goes on when ready; the other one stays under the sky
  await heading(host, TEXT.youWrite).waitFor();
  assert.equal(await heading(guest, TEXT.ending).count(), 1);
  await button(guest, TEXT.onward).click();
  await heading(guest, TEXT.youLook).waitFor();
  await Promise.all(both.map((p) => p.getByText(TEXT.stage2, { exact: true }).waitFor()));
  console.log("ok  1: the shared sky, then round 4's briefing");
}

/* ------------------------------------------------------------------ stage 2 */

const PICTURE = `svg[role="img"][aria-label^="${TEXT.photo}"]`;
const SECRET = ["weather", "place", "clock", "scarf", "snack", "birds", "thief", "left", "ride", "sleeper", "brown-scarf", "held"].map((k) => `[data-${k}]`).join(",");
const words = (page) => page.getByRole("group", { name: TEXT.words, exact: true });
const blank = (page, i) => page.locator(`button[data-blank="${i}"]`);
const picked = (page, fact, word) => blank(page, fact).and(page.getByRole("button", { name: new RegExp(word) }));
const filledLine = (page, n, need) => page.getByText(`อีกคนเติมแล้ว ${n} จาก ${need} คำ`).first().waitFor();

/** the facts a letter asks for, read by opening each blank in turn */
async function asked(page, n) {
  const facts = [];
  for (let i = 0; i < n; i++) {
    await blank(page, i).click();
    const offered = await words(page).locator("button[data-word]").evaluateAll((all) => all.map((b) => [Number(b.dataset.word), b.textContent.trim()]));
    assert.equal(offered.length, 4);
    const fact = FACTS.find((f) => offered.every(([w, text]) => text.includes(f.words[w])));
    assert.ok(fact, `blank ${i} offers ${offered.map((o) => o[1])}`);
    facts.push(fact);
  }
  assert.equal(new Set(facts.map((f) => f.key)).size, n);
  return facts;
}
/** what really happened, read off the photo */
async function truth(page) {
  const photo = page.locator("svg[data-photo]");
  assert.equal(await photo.count(), 1);
  const facts = {};
  for (const f of FACTS) {
    const v = await photo.getAttribute(`data-${f.key}`);
    assert.match(v ?? "", /^[0-3]$/, `data-${f.key}`);
    facts[f.key] = Number(v);
  }
  // somebody who cannot see it gets all of it in words
  const label = await photo.getAttribute("aria-label");
  assert.ok(label.startsWith(TEXT.photo));
  for (const f of FACTS) assert.ok(label.includes(f.words[facts[f.key]]), `the description misses ${f.words[facts[f.key]]}: ${label}`);
  return facts;
}
/** taps a blank, then a word; `wrong` takes the next one along */
async function fill(page, i, fact, facts, wrong = false) {
  const word = (facts[fact.key] + (wrong ? 1 : 0)) % 4;
  await blank(page, i).tap();
  await words(page).locator(`button[data-word="${word}"]`).tap();
  await picked(page, i, fact.words[word]).waitFor();
}
const photoOn = (page) => page.locator(`[data-photo], ${PICTURE}, ${SECRET}`).count();
const holdsNoPhoto = async (page, where) => assert.equal(await photoOn(page), 0, where);
/** the lines of these facts that are written out on the page */
async function linesOn(page, facts) {
  // the photo's own description tells the same day in much the same words, so it is left out of the search
  const html = await page.locator("main").evaluate((main) => {
    const copy = main.cloneNode(true);
    copy.querySelectorAll("svg[data-photo]").forEach((photo) => photo.remove());
    return copy.innerHTML;
  });
  return facts.flatMap((f) => f.lines).filter((line) => line.split("___").every((half) => html.includes(half)));
}
async function holdsNoLetter(page, facts, where) {
  assert.equal(await page.locator("[data-blank], [data-word]").count(), 0, where);
  assert.equal(await page.getByRole("group", { name: TEXT.letter, exact: true }).count() + await words(page).count(), 0, where);
  assert.deepEqual(await linesOn(page, facts), [], where);
}
/** `bottom` must be on the screen together with `top`, without any scrolling when `still` */
async function together(page, top, bottom, where, still = true) {
  await screenOk(page, where);
  await page.evaluate(() => scrollTo(0, 0));
  const a = await top.boundingBox(), b = await bottom.boundingBox();
  const { room, scroll } = await page.evaluate(() => ({ room: innerHeight, scroll: document.documentElement.scrollHeight - innerHeight }));
  const span = still ? b.y + b.height : b.y + b.height - a.y;
  assert.ok(span <= room + 0.5, `${where}: needs ${Math.round(span)}px of a ${room}px phone`);
  if (scroll > 0) console.log(`note: ${where} scrolls ${scroll}px`);
}
const writerFits = (page, where) => together(page, page.getByRole("group", { name: TEXT.letter, exact: true }), button(page, TEXT.send), where);
const lookerFits = (page, where) => together(page, page.locator("svg[data-photo]"), page.locator("svg[data-photo]"), where);

async function postRevealOk(pages, scores, need, where) {
  await Promise.all(pages.map(async (page) => {
    await heading(page, "จดหมายมาถึงแล้ว").waitFor();
    for (const score of new Set(scores))
      assert.equal(await page.getByText(`ตรงกับรูป ${score} จาก ${need} คำ`, { exact: true }).count(), scores.filter((x) => x === score).length, `${where}: ${score} of ${need}`);
    await page.getByText(TEXT.really, { exact: true }).first().waitFor();
    await page.getByText(TEXT.told2, { exact: true }).first().waitFor();
    assert.equal(await page.locator(`[data-photo], [data-blank], ${SECRET}`).count(), 0);
    await screenOk(page, where);
  }));
}

async function stage2(run) {
  const [host, guest] = await Promise.all([
    phone(run, browsers[0], "host2"),
    phone(run, browsers[1], "guest2", { height: 664 }),
  ]);
  const both = [host, guest];
  await host.goto(`${BASE}/windows`);
  await press(host, TEXT.skip);
  await heading(host, TEXT.invite).waitFor();
  await guest.goto(host.url());
  await Promise.all(both.map((p) => button(p, TEXT.ready).waitFor()));
  await host.getByLabel(TEXT.city).fill("เชียงใหม่");
  await guest.getByLabel(TEXT.city).fill("ซัปโปโร");
  await button(host, TEXT.ready).click();
  await guest.getByText(TEXT.otherReady, { exact: true }).waitFor();
  await button(guest, TEXT.ready).click();

  // ------------------------------------------------------------- round 4: the opener writes
  await heading(host, TEXT.youWrite).waitFor();
  await heading(guest, TEXT.youLook).waitFor();
  await Promise.all(both.map((p) => p.getByText(TEXT.stage2, { exact: true }).waitFor()));
  await Promise.all(both.map((p) => p.getByText("รอบ 1 จาก 3").waitFor()));
  await Promise.all([screenOk(host, "briefing 4 writer"), screenOk(guest, "briefing 4 looker"), shot(guest, "20-briefing")]);
  await Promise.all(both.map((p) => button(p, TEXT.start).click()));
  await blank(host, 0).waitFor();
  await guest.locator("svg[data-photo]").waitFor();
  assert.equal(await host.locator("[data-blank]").count(), LONG);
  // the guest's city is what the letter is addressed to
  await host.getByText("ซัปโปโร").first().waitFor();
  assert.equal(await words(host).locator("button").count(), 4, "the first blank is open by itself");
  assert.ok(await button(host, TEXT.send).isDisabled());
  await holdsNoPhoto(host, "the writer can see the photo");
  const facts = await asked(host, LONG), photo = await truth(guest);
  // the two searches do find what they look for where it is meant to be
  assert.ok(await photoOn(guest) > 0);
  assert.equal((await linesOn(host, facts)).length, LONG);
  await holdsNoLetter(guest, facts, "the one with the photo can see the letter");
  await filledLine(guest, 0, LONG);
  await Promise.all([writerFits(host, "writer 4"), lookerFits(guest, "looker 4"), shot(host, "21-letter"), shot(guest, "21-photo")]);

  // a double tap fills one blank: the next blank's words come up under the same finger
  await blank(host, 0).tap();
  const word = words(host).locator("button[data-word]").first();
  await word.scrollIntoViewIfNeeded();
  const spot = await word.boundingBox();
  for (let i = 0; i < 2; i++) {
    await host.touchscreen.tap(spot.x + spot.width / 2, spot.y + spot.height / 2);
    await host.waitForTimeout(100);
  }
  await host.waitForTimeout(500);
  assert.match(await button(host, TEXT.send).textContent(), /1\/5$/, "a double tap filled two blanks");
  await filledLine(guest, 1, LONG);

  // a wrong word, then another one in its place
  await fill(host, 0, facts[0], photo, true);
  await words(host).getByText(facts[1].words[0]).waitFor(); // choosing moves on to the next empty blank
  await filledLine(guest, 1, LONG);
  const unchanged = await guest.locator("main").innerHTML();
  await fill(host, 0, facts[0], photo);
  await guest.waitForFunction((word) => Object.entries(localStorage).some(([k, v]) => /^windows:[a-z0-9]+$/.test(k) && JSON.parse(v).state.letters[0][0].words[0] === word), photo[facts[0].key]);
  assert.equal(await guest.locator("main").innerHTML(), unchanged, "which word was chosen shows on the other phone");
  // this one stays wrong
  await fill(host, 1, facts[1], photo, true);
  await filledLine(guest, 2, LONG);

  // a reload with the letter half filled
  await host.reload();
  await picked(host, 0, facts[0].words[photo[facts[0].key]]).waitFor();
  await picked(host, 1, facts[1].words[(photo[facts[1].key] + 1) % 4]).waitFor();
  assert.ok(await button(host, TEXT.send).isDisabled());

  // the one with the photo drops while the letter goes on
  await cut(guest);
  await guest.getByText(TEXT.offline).waitFor();
  await host.getByText(TEXT.gone).waitFor();
  await fill(host, 2, facts[2], photo);
  await fill(host, 3, facts[3], photo);
  await shot(guest, "22-offline");
  mend(guest);
  await filledLine(guest, 4, LONG);
  await guest.getByText(TEXT.offline).waitFor({ state: "detached" });
  await host.getByText(TEXT.gone).waitFor({ state: "detached" });
  assert.ok(await button(host, TEXT.send).isDisabled(), "four of five is not enough");
  await fill(host, 4, facts[4], photo);
  await filledLine(guest, LONG, LONG);
  await holdsNoPhoto(host, "the writer can see the photo (filled)");
  await holdsNoLetter(guest, facts, "the one with the photo can see the letter (filled)");
  await writerFits(host, "writer 4, full");
  await button(host, TEXT.send).click();
  await postRevealOk(both, [4], LONG, "reveal 4");
  await host.waitForTimeout(3000);
  await Promise.all([shot(host, "23-reveal"), shot(guest, "23-reveal-small")]);
  console.log("ok  2: round 4: changed, wrong, reloaded, dropped, sent");

  // ------------------------------------------------------------- round 5: roles swap
  await Promise.all(both.map((p) => button(p, TEXT.next).click()));
  await heading(guest, TEXT.youWrite).waitFor();
  await heading(host, TEXT.youLook).waitFor();
  await Promise.all([screenOk(host, "briefing 5"), screenOk(guest, "briefing 5")]);
  await Promise.all(both.map((p) => button(p, TEXT.start).click()));
  await blank(guest, 0).waitFor();
  await holdsNoPhoto(guest, "the writer can see the photo (round 5)");
  const facts5 = await asked(guest, LONG), photo5 = await truth(host);
  await holdsNoLetter(host, facts5, "the one with the photo can see the letter (round 5)");
  await Promise.all([writerFits(guest, "writer 5"), lookerFits(host, "looker 5")]);
  for (let i = 0; i < LONG; i++) await fill(guest, i, facts5[i], photo5);
  await button(guest, TEXT.send).click();
  await postRevealOk(both, [5], LONG, "reveal 5");
  console.log("ok  2: round 5, all right");

  // ------------------------------------------------------------- round 6: both letters at once
  await Promise.all(both.map((p) => button(p, TEXT.next).click()));
  await Promise.all(both.map((p) => heading(p, TEXT.swap).waitFor()));
  await Promise.all([screenOk(host, "briefing 6"), screenOk(guest, "briefing 6")]);
  await Promise.all(both.map((p) => button(p, TEXT.start).click()));
  await Promise.all(both.map((p) => blank(p, 0).waitFor()));
  const [mine, theirs] = await Promise.all(both.map((p) => asked(p, SHORT)));
  // each sees the sentences of their own letter and none of the other's
  assert.equal((await linesOn(host, mine)).length, SHORT);
  assert.deepEqual([await linesOn(host, theirs), await linesOn(guest, mine)], [[], []], "the other one's letter is on this phone");
  // the photo each one holds answers the other one's letter
  const [forTheirs, forMine] = await Promise.all(both.map((p) => truth(p)));
  for (const p of both) assert.equal(await p.locator("[data-blank]").count(), SHORT);
  for (const p of both) await together(p, p.locator("svg[data-photo]"), words(p), `round 6 ${p === host ? "host" : "guest"}`, false);
  await Promise.all([shot(host, "24-both"), shot(guest, "24-both-small")]);
  for (let i = 0; i < SHORT; i++) await Promise.all([fill(host, i, mine[i], forMine), fill(guest, i, theirs[i], forTheirs, i === 2)]);
  await Promise.all(both.map((p) => filledLine(p, SHORT, SHORT)));
  await button(host, TEXT.send).click();
  await host.getByText(TEXT.waitingLetter).waitFor();
  assert.equal(await host.locator("[data-blank], [data-word]").count(), 0);
  assert.equal(await host.locator("svg[data-photo]").count(), 1, "the photo stays, to answer from");
  await screenOk(host, "waiting for the other letter");
  await button(guest, TEXT.send).click();
  await postRevealOk(both, [4, 3], SHORT, "reveal 6");
  await host.waitForTimeout(3000);
  await Promise.all([shot(host, "25-reveal"), shot(guest, "25-reveal-small")]);
  console.log("ok  2: round 6, both at once");

  // ------------------------------------------------------------- the end, and another game
  await Promise.all(both.map((p) => button(p, TEXT.next).click()));
  await Promise.all(both.map((p) => heading(p, TEXT.postEnding).waitFor()));
  await Promise.all(both.map((p) => p.getByText("ตรงกับรูปทั้งหมด 16 จาก 18 คำ", { exact: true }).waitFor()));
  await host.waitForTimeout(3000);
  await Promise.all([screenOk(host, "post ending"), screenOk(guest, "post ending"), shot(host, "26-ending"), shot(guest, "26-ending-small")]);
  assert.equal(await button(host, TEXT.again).count(), 0, "the game is not over yet");
  await button(host, TEXT.onward).click();
  await heading(host, TEXT.planks).waitFor();
  assert.equal(await heading(guest, TEXT.postEnding).count(), 1);
  await button(guest, TEXT.onward).click();
  await heading(guest, TEXT.planks).waitFor();
  await Promise.all(both.map((p) => p.getByText(TEXT.stage3, { exact: true }).waitFor()));
  console.log("ok  2: the album, then round 7's briefing");
}

/* ------------------------------------------------------------------ stage 3 */

const pad = (page) => page.locator("main button[data-held]");
const faceButton = (page, face) => page.locator(`button[data-face="${face}"]`);
const centre = async (locator) => {
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  return [b.x + b.width / 2, b.y + b.height / 2];
};
/** pair `n` (1 to 6) is open on both phones; gives the face each seat has to press, read off the OTHER phone */
async function pairOpen(pages, n) {
  await Promise.all(pages.map(async (page) => {
    await page.getByText(`แผ่นที่ ${n} จาก 6`, { exact: true }).waitFor();
    await page.waitForFunction(() => !!document.querySelector("[data-tell]") && !document.querySelector('button[data-face][aria-disabled="true"]'));
    assert.equal(await page.locator("[data-tell]").count(), 1, "one face to describe, never your own as well");
    // nothing on the six buttons but their drawing and name tells them apart
    const looks = await page.locator("button[data-face]").evaluateAll((all) => all.map((b) => [...b.attributes].filter((a) => a.name !== "data-face" && a.name !== "aria-label").map((a) => `${a.name}=${a.value}`).join(" ")));
    assert.equal(looks.length, 6);
    assert.equal(new Set(looks).size, 1, `the buttons give something away: ${looks}`);
  }));
  const shown = await Promise.all(pages.map((page) => page.locator("[data-tell]").getAttribute("data-tell").then(Number)));
  assert.notEqual(shown[0], shown[1], "the face on this phone is the one this phone has to press");
  for (const [i, page] of pages.entries()) await page.getByRole("img", { name: `${TEXT.tellFace}: ${FACES[shown[i]]}`, exact: true }).waitFor();
  return [shown[1], shown[0]];
}
/** both press as good as together: the places are measured first, so nothing waits in between */
async function pressTogether(pages, faces) {
  const spots = await Promise.all(pages.map((page, i) => centre(faceButton(page, faces[i]))));
  await Promise.all(pages.map((page, i) => page.mouse.click(...spots[i])));
}
const laidAs = (pages, i, straight) => Promise.all(pages.map((page) => page.locator(`[data-pair="${i}"][data-straight="${straight}"]`).waitFor({ state: "attached" })));
const stored = (page) => page.evaluate(() => Object.entries(localStorage).filter(([k]) => /^windows:[a-z0-9]+$/.test(k)).map(([, v]) => JSON.parse(v).state)[0]);

/** everything the walk needs, in one look that never waits */
const peek = (page) => page.evaluate(() => {
  const pad = document.querySelector("main button[data-held]"), wave = document.querySelector("[data-wave]");
  const walker = (who) => document.querySelector(`[data-walker="${who}"]`)?.dataset;
  return {
    title: document.querySelector("main h1")?.textContent ?? "",
    held: pad?.dataset.held === "true", pad: !!pad, open: pad?.getAttribute("aria-disabled") === "false",
    left: wave ? Number(wave.dataset.left) : null,
    at: Number(walker("me")?.at ?? 0), hits: Number(walker("me")?.hits ?? 0),
    otherAt: Number(walker("other")?.at ?? 0), otherHits: Number(walker("other")?.hits ?? 0),
  };
});
async function padDown(page) {
  await page.mouse.up();
  await page.mouse.move(...(await centre(pad(page))));
  await page.mouse.down();
}

async function stage3(run) {
  const [host, guest] = await Promise.all([
    phone(run, browsers[0], "host3"),
    phone(run, browsers[1], "guest3", { height: 664 }),
  ]);
  const both = [host, guest];
  await host.goto(`${BASE}/windows`);
  await press(host, TEXT.skip3);
  await heading(host, TEXT.invite).waitFor();
  await guest.goto(host.url());
  await Promise.all(both.map((p) => button(p, TEXT.ready).waitFor()));
  await host.getByLabel(TEXT.city).fill("ขอนแก่น");
  await guest.getByLabel(TEXT.city).fill("โซล");
  await button(host, TEXT.ready).click();
  await guest.getByText(TEXT.otherReady, { exact: true }).waitFor();
  await button(guest, TEXT.ready).click();

  // ------------------------------------------------------------- round 7: the planks
  await Promise.all(both.map((p) => heading(p, TEXT.planks).waitFor()));
  await Promise.all(both.map((p) => p.getByText(TEXT.stage3, { exact: true }).waitFor()));
  await Promise.all(both.map((p) => p.getByText("รอบ 1 จาก 3").waitFor()));
  await Promise.all([screenOk(host, "briefing 7"), screenOk(guest, "briefing 7"), shot(guest, "30-briefing")]);
  await button(host, TEXT.start).click();
  // the first one there waits
  await host.getByText(TEXT.waitingOther).first().waitFor();
  assert.equal(await host.locator("[data-tell]").count(), 0, "no face before both are there");
  assert.equal(await host.locator('button[data-face][aria-disabled="true"]').count(), 6);
  await button(guest, TEXT.start).click();

  let faces = await pairOpen(both, 1);
  for (const [page, width, height] of [[host, 320, 844], [guest, 320, 664]]) {
    await page.setViewportSize({ width, height });
    await screenOk(page, "planks on a narrow phone");
    await page.setViewportSize({ width: 390, height });
  }
  const planksFit = (page, where) => together(page, heading(page, TEXT.planks), page.getByRole("group", { name: TEXT.faces, exact: true }), where);
  await Promise.all([planksFit(host, "planks"), planksFit(guest, "planks, small"), shot(host, "31-planks"), shot(guest, "31-planks-small")]);

  // pair 1: straight
  await pressTogether(both, faces);
  await laidAs(both, 0, true);
  await Promise.all(both.map((p) => p.getByText(TEXT.straight).first().waitFor()));
  console.log("ok  3: a straight pair");

  // pair 2: right faces, too far apart; the first press is a secret until the other one is made to wait
  faces = await pairOpen(both, 2);
  const before = await guest.locator("main").innerHTML();
  await faceButton(host, faces[0]).click();
  await host.getByRole("status").filter({ hasText: TEXT.pressed }).waitFor();
  await faceButton(host, (faces[0] + 1) % 6).click({ force: true }); // it says it is off: press anyway
  assert.equal(await faceButton(host, faces[0]).getAttribute("aria-pressed"), "true", "a press stands");
  await guest.waitForFunction(() => Object.entries(localStorage).some(([k, v]) => /^windows:[a-z0-9]+$/.test(k) && JSON.parse(v).state.bridge[0].picks[1]));
  assert.equal(await guest.locator("main").innerHTML(), before, "the other one's press shows at once");
  await guest.getByText(TEXT.late, { exact: true }).waitFor();
  await faceButton(guest, faces[1]).click();
  await laidAs(both, 1, false);
  await Promise.all(both.map((p) => p.getByText(TEXT.crooked).first().waitFor()));
  console.log("ok  3: pressed too far apart");

  // pair 3: one wrong face, and a second tap right behind it that must not count for the next pair
  faces = await pairOpen(both, 3);
  await pressTogether(both, [faces[0], (faces[1] + 1) % 6]);
  await pressTogether(both, faces);
  await laidAs(both, 2, false);
  faces = await pairOpen(both, 4);
  assert.equal(await host.locator('button[data-face][aria-pressed="true"]').count() + await guest.locator('button[data-face][aria-pressed="true"]').count(), 0, "a double tap pressed for the next pair");
  console.log("ok  3: a wrong face, a double tap");

  // pair 4: reloaded after pressing
  await faceButton(host, faces[0]).click();
  await host.getByRole("status").filter({ hasText: TEXT.pressed }).waitFor();
  await host.reload();
  await host.locator(`button[data-face="${faces[0]}"][aria-pressed="true"]`).waitFor();
  await host.waitForTimeout(900); // a quick reload would otherwise still make a straight plank
  await faceButton(guest, faces[1]).and(guest.locator('[aria-disabled="false"]')).click();
  await laidAs(both, 3, false);
  faces = await pairOpen(both, 5);
  await pressTogether(both, faces);
  await laidAs(both, 4, true);
  faces = await pairOpen(both, 6);
  await pressTogether(both, faces);
  await Promise.all(both.map((p) => heading(p, TEXT.laid).waitFor()));
  await Promise.all(both.map((p) => p.getByText(/^ตรง 3 จาก 6 แผ่น/).waitFor()));
  for (const p of both) assert.equal(await p.locator("tbody tr").count(), 6);
  await Promise.all([screenOk(host, "bridge laid"), screenOk(guest, "bridge laid"), shot(host, "32-laid"), shot(guest, "32-laid-small")]);
  console.log("ok  3: a reload after a press; six pairs, three straight");

  // ------------------------------------------------------------- round 8: the walk
  await Promise.all(both.map((p) => button(p, TEXT.next).click()));
  await Promise.all(both.map((p) => heading(p, TEXT.walk).waitFor()));
  await Promise.all([screenOk(host, "briefing 8"), screenOk(guest, "briefing 8")]);
  await button(host, TEXT.start).click();
  await pad(host).waitFor();
  assert.equal(await pad(host).getAttribute("aria-disabled"), "false", "the other phone is there");
  await host.setViewportSize({ width: 320, height: 844 });
  await screenOk(host, "walk on a narrow phone");
  await host.setViewportSize({ width: 390, height: 844 });
  await button(guest, TEXT.start).click();
  await pad(guest).waitFor();
  for (const [i, straight] of [true, false, false, false, true, true].entries()) await laidAs(both, i, straight);
  const walkFits = (page, where) => together(page, heading(page, TEXT.walk), pad(page), where);
  await Promise.all([walkFits(host, "walk"), walkFits(guest, "walk, small")]);

  /** one look at both phones; `walkers` walk while the other phone shows no wave about to hit them */
  async function tick(walkers = []) {
    const seen = await Promise.all(both.map(peek));
    await Promise.all(walkers.map(async (i) => {
      const me = seen[i], left = seen[1 - i].left;
      if (!me.pad || me.title !== TEXT.walk) return;
      if (left !== null && left <= 800) { if (me.held) await both[i].mouse.up(); }
      else if (!me.held && me.open) await padDown(both[i]);
    }));
    await host.waitForTimeout(60);
    return seen;
  }
  async function until(what, walkers, test) {
    for (const end = Date.now() + 90_000; Date.now() < end;) {
      const seen = await tick(walkers);
      if (test(seen)) return seen;
    }
    assert.fail(`never happened: ${what} ${JSON.stringify(await Promise.all(both.map(peek)))}`);
  }

  // one wave hit: the host walks on through it
  await until("the start", [], ([a]) => a.open);
  await padDown(host);
  let far = 0, warned = false;
  let [a] = await until("a wave hits", [], ([a, b]) => {
    if (a.hits === 0) far = Math.max(far, a.at);
    warned ||= b.left !== null && b.left <= 0;
    return a.hits >= 1;
  });
  assert.ok(warned, "the other phone never showed the wave that hit");
  assert.equal(a.hits, 1);
  assert.ok(a.at < far || a.at === 0, `not knocked back: ${far} -> ${a.at}`);
  await host.getByText(TEXT.splash).first().waitFor();
  await shot(host, "33-splash");
  await host.waitForTimeout(400);
  const down = await peek(host);
  assert.deepEqual([down.held, down.at, down.hits], [false, a.at, 1], "the finger left on the button walks on after a hit");
  await padDown(host);
  await host.waitForFunction((at) => Number(document.querySelector('[data-walker="me"]').dataset.at) > at, a.at);
  console.log("ok  3: a wave hit, knocked back, and a new press to go on");

  // one avoided: the host stops because the guest's phone says so
  const [, told] = await until("a warning on the other phone", [1], ([me, b]) => me.held && b.left !== null && b.left > 200 && b.left <= 700);
  await host.mouse.up();
  assert.ok(told.left > 0);
  await shot(guest, "34-warning");
  const stopped = (await until("stopped", [1], ([me]) => !me.held))[0];
  const passedBy = await until("the wave passes", [1], ([, b]) => b.left === null || b.left < -700 || b.left > 1500);
  assert.deepEqual([passedBy[0].hits, passedBy[0].at], [1, stopped.at], "a wave that was warned of still hit");
  console.log("ok  3: a wave avoided because the other phone showed it");

  // reload in the middle of a step
  [a] = await until("a clear stretch", [1], ([me, b]) => me.open && !me.held && (b.left === null || b.left > 2600));
  await padDown(host);
  await host.waitForTimeout(600);
  const going = await peek(host);
  assert.ok(going.held && going.at > a.at, "not walking");
  await host.reload();
  await host.mouse.up();
  await pad(host).waitFor();
  await host.waitForTimeout(800);
  const backed = await peek(host);
  assert.equal(backed.hits, going.hits, "the time the page was gone met a wave");
  assert.ok(backed.at >= a.at - 0.001 && backed.at <= going.at + 0.02, `reload: ${a.at} .. ${going.at}, then ${backed.at}`);
  await host.waitForTimeout(600);
  const still = await peek(host);
  assert.deepEqual([still.at, still.held], [backed.at, false], "walks by itself after a reload");
  await until("both phones agree", [], ([x, y]) => Math.abs(y.otherAt - x.at) < 0.001 && y.otherHits === x.hits && Math.abs(x.otherAt - y.at) < 0.001);
  console.log("ok  3: reload while walking");

  // and home, warning each other
  let middle = false;
  await until("both are across", [0, 1], (seen) => {
    middle ||= seen.some((s) => s.title === TEXT.walk && !s.pad && s.at === 1);
    return seen.every((s) => s.title === TEXT.hug);
  });
  await Promise.all(both.map((p) => p.mouse.up()));
  assert.ok(middle, "nobody was seen waiting in the middle");
  const hits = (await stored(host)).bridge.reduce((n, b) => n + b.hits, 0);
  assert.equal(hits, 1, "a careful pair was hit");

  // ------------------------------------------------------------- round 9: the hug
  await Promise.all(both.map((p) => heading(p, TEXT.hug).waitFor()));
  await Promise.all(both.map((p) => p.locator('[data-glass="0"]').waitFor({ state: "attached" })));
  await Promise.all(both.map((p) => pad(p).and(p.locator('[aria-disabled="false"]')).waitFor()));
  const hugFits = (page, where) => together(page, heading(page, TEXT.hug), pad(page), where);
  await Promise.all([hugFits(host, "hug"), hugFits(guest, "hug, small"), shot(guest, "35-glass")]);
  await padDown(host);
  await guest.getByText("อีกคนกดรออยู่แล้ว กดเลย!").waitFor();
  // longer than the hug itself: one alone does nothing
  await host.waitForTimeout(3000);
  assert.equal(await host.locator("[data-glass]").getAttribute("data-glass"), "0");
  await pad(guest).focus();
  await guest.keyboard.down("Space");
  await Promise.all(both.map((p) => p.waitForFunction(() => Number(document.querySelector("[data-glass]")?.dataset.glass) > 0.3)));
  await shot(host, "36-cracks");
  await guest.keyboard.up("Space");
  await Promise.all(both.map((p) => p.locator('[data-glass="0"]').waitFor({ state: "attached" })));
  await host.waitForTimeout(1500);
  assert.equal(await heading(host, TEXT.hug).count(), 1, "letting go early still ended in a hug");
  await guest.keyboard.down("Space");
  await Promise.all(both.map((p) => heading(p, TEXT.met).waitFor()));
  await guest.keyboard.up("Space");
  await host.mouse.up();
  console.log("ok  3: an early release, then the hug (mouse and keyboard)");

  // ------------------------------------------------------------- the ending, the picture, another game
  const numbers = async (page) => {
    await page.getByText("ต่อสะพานตรง 3 จาก 6 แผ่น", { exact: true }).waitFor();
    await page.getByText(`ฝ่าคลื่นมาด้วยกัน โดนซัด ${hits} ครั้ง`, { exact: true }).waitFor();
    assert.equal(await page.getByText(/แขวนดาวตรง|เติมจดหมายตรง/).count(), 0, "numbers for stages that were skipped");
    await page.getByText("ขอนแก่น", { exact: true }).waitFor();
    await page.getByText("โซล", { exact: true }).waitFor();
  };
  await Promise.all(both.map(numbers));
  await host.waitForTimeout(500);
  await Promise.all([screenOk(host, "the end"), screenOk(guest, "the end"), shot(host, "37-end"), shot(guest, "37-end-small")]);
  for (const [name, page] of [["host", host], ["guest", guest]]) {
    const [download] = await Promise.all([page.waitForEvent("download"), button(page, TEXT.save).click()]);
    assert.equal(download.suggestedFilename(), "our-bridge.png");
    const file = `${dir}/our-bridge-${name}.png`;
    await download.saveAs(file);
    const png = readFileSync(file);
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "not a PNG");
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1920]);
    assert.ok(png.length > 60_000, `the picture is only ${png.length} bytes`);
    assert.equal(await page.getByRole("alert").filter({ hasText: "ไม่สำเร็จ" }).count(), 0);
  }
  await guest.reload();
  await heading(guest, TEXT.met).waitFor();
  await numbers(guest);
  console.log("ok  3: the ending and the picture on both engines, still there after a reload");

  await button(guest, TEXT.again).and(guest.locator("button")).click();
  await Promise.all(both.map((p) => heading(p, "เล่นกันอีกสักรอบ").waitFor()));
  await button(host, TEXT.ready).click();
  await guest.getByText(TEXT.otherReady, { exact: true }).waitFor();
  await button(guest, TEXT.ready).click();
  await Promise.all(both.map((p) => heading(p, TEXT.planks).waitFor()));
  await Promise.all(both.map((p) => button(p, TEXT.start).click()));
  await pairOpen(both, 1);
  assert.equal(await host.locator("[data-pair]").count(), 0, "a new game starts with no planks");
  console.log("ok  3: play again starts with the bridge");
}

/* ------------------------------------------------------------------ run */

const dir = process.env.SHOTS ?? mkdtempSync(`${tmpdir()}/windows-journey-`);
const runs = [["1", stage1], ["2", stage2], ["3", stage3]].filter(([n]) => !process.env.STAGE || process.env.STAGE === n).map(([n, go]) => ({ n, go, pages: [], errors: [] }));
assert.ok(runs.length, "STAGE is 1, 2 or 3");
/** whatever goes wrong leaves a trace and a picture of every phone */
async function failed(run, error) {
  process.exitCode = 1;
  console.error(`FAILED stage ${run.n}:`, error?.stack ?? error);
  if (run.errors.length) console.error("page errors:", run.errors);
  for (const [name, page] of run.pages) {
    await page.screenshot({ path: `${dir}/failed-${name}.png`, fullPage: true, timeout: 5000 }).then(
      () => console.error(`  ${dir}/failed-${name}.png  ${page.url()}`), (e) => console.error(`  no picture of ${name}: ${e.message}`));
  }
}
for (const event of ["uncaughtException", "unhandledRejection"]) process.on(event, async (error) => {
  for (const run of runs) await failed(run, error);
  process.exit(1);
});
try {
  await Promise.all(runs.map(async (run) => {
    try {
      await run.go(run);
      assert.deepEqual(run.errors, []);
    } catch (error) {
      await failed(run, error);
    }
  }));
  if (!process.exitCode) console.log("windows journey ok");
} finally {
  await Promise.all(browsers.map((b) => b.close()));
}
