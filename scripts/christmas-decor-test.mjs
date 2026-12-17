// Run with node --experimental-strip-types scripts/christmas-decor-test.mjs
import assert from "node:assert/strict";
import { project } from "../src/components/christmas/orbit.ts";
import { fit, limit, pieces, placePiece, ornaments } from "../src/lib/ornaments.ts";

assert.deepEqual(pieces(undefined, false), []);
assert.equal(pieces(Array(100).fill({}), true).length, limit);
assert.deepEqual(pieces([null, { kind: 432, color: -1, size: 1000, turn: 720 }], false), [
  { kind: 0, color: 0, size: 22, turn: 180, x: 50, y: 30 },
]);

// A saved decoration must land on the same pixel after normalization.
for (const globe of [true, false]) {
  for (let size = 7; size <= 22; size++) {
    for (let x = 0; x <= 100; x++) {
      for (let y = 0; y <= 100; y++) {
        const item = fit({ x, y, size, turn: -45, color: 9, kind: 11 }, globe);
        assert.deepEqual(fit(item, globe), item);
        if (globe) {
          assert.ok(Math.hypot(item.x - 50, item.y - 50) + size / 2 <= 50);
          assert.ok(item.y + size / 2 <= 82);
        }
      }
    }
  }
}
for (const x of [94, 180, 266]) {
  assert.equal(project(x, 290, 0).x, x);
  assert.equal(project(x, 290, Math.PI).visible, false);
  assert.ok(Math.abs(project(x, 290, 2 * Math.PI).x - x) < 1e-6);
}
for (const round of [false, true]) {
  const layout = [];
  for (let i = 0; i < limit; i++) {
    const item = placePiece(i % ornaments.length, 2, layout, round);
    assert.ok(!layout.some((p) => p.x === item.x && p.y === item.y));
    layout.push(item);
  }
  assert.deepEqual(pieces(layout, round), layout);
}
console.log("Christmas decoration checks passed");
