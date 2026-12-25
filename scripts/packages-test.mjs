// What a package gives, and that the brand mark is drawn on free gifts only.
import assert from "node:assert/strict";
import { PACKAGES, paidPackage } from "../src/lib/packages.ts";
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
