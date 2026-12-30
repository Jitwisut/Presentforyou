// Which steps each browser gets, and when the install card may come back.
import assert from "node:assert/strict";
import "./ts-imports.mjs";
const { installWay, mayAsk, separateApp } = await import("../src/lib/install.ts");

const ios = (tail, os = "18_6") => `Mozilla/5.0 (iPhone; CPU iPhone OS ${os} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${tail}`;
const android = (tail, build = "") => `Mozilla/5.0 (Linux; Android 10; K${build}) AppleWebKit/537.36 (KHTML, like Gecko) ${tail}`;
const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
const ways = [
  [ios("Version/27.1 Mobile/15E148 Safari/604.1"), "ios-27"],
  [ios("Version/26.2 Mobile/15E148 Safari/604.1"), "ios-26"],
  [ios("Version/17.5 Mobile/15E148 Safari/604.1", "17_5"), "ios-old"],
  [ios("CriOS/141.0.0.0 Mobile/15E148 Safari/604.1", "26_1"), "ios-chrome"],
  [ios("FxiOS/140.0 Mobile/15E148 Safari/605.1.15"), "ios-other"],
  [ios("Mobile/15E148 Safari Line/15.1.0"), "line"],
  [android("Version/4.0 Chrome/141.0.0.0 Mobile Safari/537.36 Line/15.1.0", "; wv"), "line"],
  [android("Chrome/141.0.0.0 Mobile Safari/537.36"), "android"],
  // inside another app nothing can be installed
  [ios("Mobile/15E148 [FBAN/FBIOS;FBAV/480.0.0.0;FBBV/1]"), null],
  [ios("Mobile/15E148 Instagram 350.0.0.0 (iPhone15,2; iOS 18_6)"), null],
  [ios("Mobile/15E148"), null],
  [android("Version/4.0 Chrome/141.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0]", "; wv"), null],
  [android("Version/4.0 Chrome/141.0.0.0 Mobile Safari/537.36", "; wv"), null],
  [mac, null],
  ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36", null],
];
for (const [ua, way] of ways) assert.equal(installWay(ua), way, ua);
assert.equal(installWay(mac, 5), "ipad");
assert.deepEqual(["ios-26", "ipad", "line", "android", null].map(separateApp), [true, true, true, false, false]);

const day = 86_400_000, now = 1_800_000_000_000;
const saved = (c) => JSON.stringify(c);
assert.equal(mayAsk(null, now), true);
assert.equal(mayAsk("{broken", now), true);
assert.equal(mayAsk(saved({ at: now - 29 * day, times: 1 }), now), false, "quiet for a month");
assert.equal(mayAsk(saved({ at: now - 31 * day, times: 1 }), now), true, "one more time");
assert.equal(mayAsk(saved({ at: now - 400 * day, times: 2 }), now), false, "closed twice");
assert.equal(mayAsk(saved({ at: now - 400 * day, times: 1, done: true }), now), false, "installed");
const { seasonOf } = await import("../src/lib/season.ts");
// late evening in London is already the next day in Bangkok
for (const [when, what] of [["2026-12-24T03:00:00Z", "snow"], ["2026-12-26T18:00:00Z", "stars"], ["2027-01-03T03:00:00Z", "stars"], ["2027-01-04T03:00:00Z", "petals"], ["2027-02-14T03:00:00Z", "hearts"], ["2027-02-15T18:00:00Z", "petals"], ["2027-12-01T03:00:00Z", "snow"]]) assert.equal(seasonOf(new Date(when)), what, when);
console.log("PASS install steps per browser, and when the card stays away");
