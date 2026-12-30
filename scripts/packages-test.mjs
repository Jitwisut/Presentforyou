// What a package gives, and that the brand mark is drawn on free gifts only.
import assert from "node:assert/strict";
import { deleteWarning, orderPlan, PACKAGE_ORDERS, PACKAGES, paidPackage, upgradesFor } from "../src/lib/packages.ts";
import { clock, timeLeft } from "../src/lib/keep.ts";
import { drawMark, markShown, showMark, watchMark } from "../src/lib/watermark.ts";

assert.equal(paidPackage({ package: "starter", tier: "free" }), null);
assert.equal(paidPackage({ package: "lover", tier: "days_15" }).duration, "15 วัน");
assert.equal(paidPackage({ package: "forever", tier: "year" }).duration, PACKAGES.forever.duration);
// sent before Forever became one year: the label must match the link's real lifetime
assert.equal(paidPackage({ package: "forever", tier: "month" }).duration, "30 วัน");

let drawn = 0, told = 0;
const ctx = new Proxy({}, { get: (_, key) => () => { if (key === "fillText" || key === "drawImage") drawn++; }, set: () => true });
const stop = watchMark(() => told++);
drawMark(ctx, 0, 0, 100);
assert.equal(drawn, 1);
showMark(false);
showMark(false);
drawMark(ctx, 0, 0, 100);
assert.deepEqual([drawn, told, markShown()], [1, 1, false]);
stop();
showMark(true);
drawMark(ctx, 0, 0, 100);
assert.deepEqual([drawn, told], [2, 1]);
console.log("PASS package durations and brand mark");

// After sending: what a gift can still move up to, and for how much.
const now = Date.now(), at = (h) => new Date(now + h * 3_600_000).toISOString();
const sent = (more) => ({ status: "sent", tier: "free", package: "starter", ask_plan: "free", doll_plan: "free", expires_at: at(0.5), ...more });
assert.deepEqual(upgradesFor(sent(), now), ["lover", "forever"]);
assert.deepEqual(upgradesFor(sent({ expires_at: at(-24 * 7 + 1) }), now), ["lover", "forever"]);
assert.deepEqual(upgradesFor(sent({ expires_at: at(-24 * 7 - 1) }), now), []);
assert.deepEqual(upgradesFor(sent({ package: "lover", tier: "days_15" }), now), ["forever"]);
assert.deepEqual(upgradesFor(sent({ package: "forever", tier: "year", ask_plan: "ultimate" }), now), []);
assert.deepEqual(upgradesFor(sent({ package: "forever", tier: "year" }), now), []);
assert.deepEqual(upgradesFor(sent({ tier: "days_7" }), now), [], "old paid gifts");
assert.deepEqual(upgradesFor(sent({ status: "draft", expires_at: null }), now), ["lover", "forever"]);
const price = (g) => PACKAGE_ORDERS[orderPlan("forever", g)].price;
assert.deepEqual([price(), price(sent()), price(sent({ package: "lover" })), price(sent({ package: "lover", free_unlocked_at: at(-1) }))], [59, 59, 20, 59]);
assert.deepEqual([clock(65_000), clock(-5), clock(3 * 86_400_000), timeLeft(90 * 60_000), timeLeft(20_000)], ["1:05", "0:00", "3 วัน", "1 ชั่วโมง 30 นาที", "ไม่ถึงนาที"]);
console.log("PASS upgrades after sending");

// Deleting: only a payment that would be lost is named.
const draft = (more) => sent({ status: "draft", expires_at: null, ...more });
assert.match(deleteWarning(draft({ package: "lover", tier: "days_15" }), now), /จ่ายเงินแล้ว \(Lover\)/);
assert.match(deleteWarning(sent({ package: "forever", tier: "year", expires_at: at(1) }), now), /จ่ายเงินแล้ว \(Forever\)/);
assert.match(deleteWarning(draft({ tier: "days_7" }), now), /แพ็กเกจเดิม/, "old paid gifts");
assert.equal(deleteWarning(sent({ package: "lover", tier: "days_15", expires_at: at(-1) }), now), null, "the link already ended");
assert.equal(deleteWarning(draft({ package: "forever", tier: "year", free_unlocked_at: at(-1) }), now), null, "free mode");
assert.equal(deleteWarning(draft(), now), null);
console.log("PASS delete warning");
