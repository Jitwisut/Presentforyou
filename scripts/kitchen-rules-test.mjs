// The rules of ครัวสองเรา, without a browser: node scripts/kitchen-rules-test.mjs
import assert from "node:assert/strict";
import * as k from "../src/lib/kitchen.ts";

let trays = 0;
for (let room = 0; room < 400; room++) for (const seat of [0, 1]) for (let i = 0; i < k.PICKS; i++) {
  const { jars, answer } = k.trayFor(`room${room}`, 1 + (room % 3), seat, i), want = jars[answer];
  assert.equal(jars.length, k.TRAY);
  for (const trait of ["shape", "face", "lid", "color"])
    assert.ok(jars.some((j, n) => n !== answer && j[trait] === want[trait]), `${trait} alone gives it away`);
  assert.equal(new Set(jars.map((j) => `${j.shape}${j.face}${j.lid}`)).size, k.TRAY, "jars must differ without colour");
  assert.deepEqual(k.trayFor(`room${room}`, 1 + (room % 3), seat, i), { jars, answer }, "both phones get the same tray");
  if (i > 0) {
    const last = k.trayFor(`room${room}`, 1 + (room % 3), seat, i - 1);
    assert.ok(!k.sameJar(want, last.jars[last.answer]), "the same jar twice in a row looks like nothing happened");
  }
  trays++;
}

// a whole game over a bad network: lost, late and repeated messages, and both players picking at once
for (let run = 0; run < 300; run++) {
  let phones = [k.newKitchen(), k.newKitchen()];
  const old = [], room = `r${run}`, held = [false, false];
  let now = 1e12;
  for (let step = 0; step < 60000 && phones.some((p) => k.roundOf(p) !== 7); step++) {
    const seat = Math.random() < 0.5 ? 0 : 1;
    phones[seat] = k.setReady(phones[seat], seat);
    const at = phones[seat].picks[seat].length;
    if (Math.random() < 0.4) phones[seat] = k.pickJar(phones[seat], seat, at, Math.floor(Math.random() * k.TRAY));
    // stage 2: hands that press, slip and let go at any moment, sometimes on a phone that has just been reloaded
    now += Math.random() * 400;
    const b = k.bowlOf(phones[seat]);
    if (k.roundOf(phones[seat]) === 4) {
      const { fill } = k.bowlFor(room, 1, b);
      if (Math.random() < 0.2) {
        held[seat] = !held[seat];
        phones[seat] = held[seat] ? k.pressWhisk(phones[seat], seat, b, now) : k.releaseWhisk(phones[seat], seat, b, now, fill);
      } else if (Math.random() < 0.02) held[seat] = false;
      phones[seat] = k.tidyWhisk(phones[seat], seat, b, held[seat], now, fill);
    }
    // stage 3: place, move, finish, then blow with hands that let go now and then
    if (k.roundOf(phones[seat]) === 5) {
      if (Math.random() < 0.5) phones[seat] = k.placePiece(phones[seat], seat, Math.floor(Math.random() * 6), Math.random() * 2 - 1, Math.random() * 2 - 1);
      else if (Math.random() < 0.2) phones[seat] = k.finishHalf(phones[seat], seat);
    }
    if (k.roundOf(phones[seat]) === 6) {
      if (Math.random() < 0.1) held[seat] = !held[seat];
      if (held[seat]) phones[seat] = k.startBlow(phones[seat], seat, now);
      phones[seat] = k.tendBlow(phones[seat], seat, held[seat], now);
    }
    old.push(structuredClone(phones[seat]));
    if (Math.random() < 0.5) phones[1 - seat] = k.mergeKitchen(phones[1 - seat], old[Math.floor(Math.random() * old.length)]);
    if (Math.random() < 0.3) phones[1 - seat] = k.mergeKitchen(phones[1 - seat], k.normalizeKitchen(phones[seat]));
  }
  // the regular message that always follows
  phones = [k.mergeKitchen(phones[0], phones[1]), k.mergeKitchen(phones[1], phones[0])];
  assert.deepEqual(phones[0], phones[1]);
  assert.equal(k.bowlOf(phones[0]), k.BOWLS);
  assert.equal(k.slips("r", phones[0]).length, k.PICKS * 2);
}

const both = k.setReady(k.setReady(k.newKitchen(), 0), 1);
assert.equal(k.pickJar(both, 0, 0, 1), both, "the reader cannot pick");
const one = k.pickJar(both, 1, 0, 2);
assert.equal(k.pickJar(one, 1, 0, 3), one, "a double tap does not answer the next tray");
assert.equal(k.mergeKitchen(one, both), one, "an old message changes nothing");
assert.deepEqual(k.mergeKitchen(one, k.newKitchen(2)), k.newKitchen(2), "a new game replaces the old one");

// stage 2, by hand
let w = structuredClone(both);
w.picks = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]];
assert.equal(k.roundOf(w), 4);
const T = 1e12, bowl = k.bowlFor("room", 1, 0), play = (s, up0, up1) => k.releaseWhisk(k.releaseWhisk(k.pressWhisk(k.pressWhisk(s, 0, 0, T), 1, 0, T + 900), 0, 0, up0, bowl.fill), 1, 0, up1, bowl.fill);
const start = T + 900 + k.LEAD, ideal = start + bowl.level * bowl.fill;
assert.equal(k.pressWhisk(w, 0, 1, T), w, "no skipping a bowl");
assert.deepEqual(k.releaseWhisk(k.pressWhisk(w, 0, 0, T), 0, 0, T + 5000, bowl.fill).whisk[0][0], { v: 2, down: 0, up: 0 }, "holding alone is not an answer");
assert.equal(k.bowlOf(play(w, start + 100, ideal)), 0, "letting go at once is a slip");
const good = k.whiskedFor("room", play(w, ideal - 200, ideal + 200), 0);
assert.ok(good.good && Math.abs(good.gap - 400) < 1);
assert.equal(k.whiskedFor("room", play(w, ideal - 900, ideal + 900), 0).together, false);
assert.equal(k.whiskedFor("room", play(w, start + 700, start + 700), 0).height, "low");
assert.equal(k.whiskedFor("room", play(w, start + 1e6, start + 1e6), 0).height, "over", "a forgotten finger runs over, no further");
const loose = k.pressWhisk(k.pressWhisk(w, 0, 0, T), 1, 0, T);
assert.ok(k.tidyWhisk(loose, 0, 0, false, T + 4000, bowl.fill).whisk[0][0].up, "a hold nobody is holding is let go");
assert.equal(k.tidyWhisk(loose, 0, 0, true, T + 4000, bowl.fill), loose);
const before = { ...w };
for (const key of ["whisk", "deco", "blow", "out", "notes"]) delete before[key];
assert.deepEqual(k.normalizeKitchen(before), w, "rooms from before stages 2 and 3 still open");

// stage 3, by hand
let d = play(play(play(w, ideal, ideal), 0, 0), 0, 0);
for (let b = 0; b < k.BOWLS; b++) for (const seat of [0, 1]) d.whisk[seat][b] = { v: 2, down: T, up: T + 5000 };
assert.equal(k.roundOf(d), 5);
assert.equal(k.finishHalf(d, 0), d, "an empty half is not finished");
for (let i = 0; i < 500; i++) for (const seat of [0, 1]) {
  const [u, v] = k.onHalf(seat, Math.random() * 3 - 1.5, Math.random() * 3 - 1.5);
  assert.ok(seat ? u > 0 : u < 0, "a piece stays on its own half");
  assert.ok(Math.hypot(u, v) < 0.72);
}
for (const seat of [0, 1]) assert.equal(new Set(Array.from({ length: 6 }, (_, i) => k.easySpot(seat, i).join())).size, 6);
d = k.finishHalf(k.placePiece(d, 0, 0, -0.3, 0), 0);
assert.equal(k.placePiece(d, 0, 1, -0.3, 0), d, "a finished half stays as it is");
d = k.finishHalf(k.placePiece(d, 1, 0, 0.3, 0), 1);
assert.equal(k.roundOf(d), 6);
let f = k.startBlow(d, 0, T);
assert.equal(k.tendBlow(f, 0, true, T + 60_000), f, "one breath is not enough");
f = k.startBlow(f, 1, T + 1000);
assert.equal(k.tendBlow(f, 0, true, T + 1000 + k.LEAD + k.BREATH - 1), f);
assert.equal(k.roundOf(k.tendBlow(f, 0, true, T + 1000 + k.LEAD + k.BREATH)), 7);
assert.equal(k.roundOf(k.tendBlow(k.stopBlow(f, 1), 0, true, T + 60_000)), 6);
const told = { ...f, notes: ["รัก", null] };
assert.deepEqual(k.mergeKitchen(k.mergeKitchen(f, told), f).notes, ["รัก", null], "a note that arrived is not lost again");
for (const bad of [{ ...w, whisk: [] }, { ...w, deco: [{ v: 0, spots: [[5, 5]], done: true }] }, { ...w, blow: 3 }, { ...w, whisk: [[{ v: 1, down: "x", up: 0 }], []] },null, 3, {}, { game: 1, ready: [], picks: [[9], []] }, { game: 1, ready: [], picks: [[0, 0, 0, 0, 0, 0, 0], []] }, { game: 1e9, ready: [], picks: [[], []] }])
  assert.equal(k.normalizeKitchen(bad), null);
for (let i = 0; i < 500; i++) assert.match(k.newRoom(), k.ROOM_PATTERN);
console.log(`kitchen rules ok (${trays} trays, 300 bad-network games of all three stages)`);
