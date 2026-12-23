// Run with node --experimental-strip-types scripts/christmas-decor-test.mjs
import assert from "node:assert/strict";
import "./ts-imports.mjs";
import { project } from "../src/components/christmas/orbit.ts";
import { colorNames, colors, fit, lightNames, lights, limit, pieces, placePiece, ornaments, shelves } from "../src/lib/ornaments.ts";
const C = await import("../src/lib/christmas.ts"), G = await import("../src/lib/globe.ts");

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
// Gifts store positions in these lists: what shipped first must stay first.
const starts = (list, first) => assert.deepEqual(list.slice(0, first.length), first);
starts(ornaments, "ลูกแก้ว หัวใจ ดาว ของขวัญ โบ ระฆัง เกล็ดหิมะ ถุงเท้า ไม้เท้า ขนมปังขิง จันทร์เสี้ยว ดอกไม้ หมวกซานต้า มนุษย์หิมะ ต้นสน พวงมาลัย บ้านหิมะ เทียน ลูกอม ดาวประกาย ถุงมือ โกโก้ ซองจดหมาย ฮอลลี่ กวางน้อย หมี กระต่าย เพนกวิน แมว ลูกสน".split(" "));
starts(colors, ["#e94c59", "#ffbf47", "#95dced", "#f698c8", "#ae96ee", "#62d8ac", "#fff6de", "#4274cf", "#b72f68", "#fa8947"]);
starts(C.themes.map((t) => t.tree), ["#197562", "#378c99", "#be627e", "#92caca", "#34866c"]);
starts(C.toppers.map((t) => t.kind), [2, 4, 1, 6]);
starts(G.skies.map((t) => t.sky), ["#16345e", "#722f58", "#063f42", "#403775", "#663238"]);
starts(G.options.friend, ["มนุษย์หิมะ", "หมีน้ำผึ้ง", "กระต่ายหิมะ"]);
starts(G.options.stand, ["ไม้", "ทับทิม", "มรกต", "อเมทิสต์"]);
assert.equal(ornaments.length, shelves.length * 10);
assert.equal(colorNames.length, colors.length);
assert.equal(lightNames.length, lights.length);
for (const list of [ornaments, colors, colorNames, lightNames, ...Object.values(C.options), ...Object.values(G.options)]) assert.equal(new Set(list).size, list.length);

// A gift saved before these choices existed keeps the look it had: every new field reads as 0.
const oldTree = C.normalizeTree({ frost: 2, lights: 3, topper: 3, theme: 4, wishes: [] }), oldGlobe = G.normalizeGlobe({ friend: 2, stand: 3, snow: 2, accent: 10, theme: 4 });
for (const key of ["style", "garland", "balls", "pot", "floor", "view", "weather"]) assert.equal(oldTree[key], 0);
for (const key of ["place", "pine", "toy"]) assert.equal(oldGlobe[key], 0);
assert.deepEqual([oldTree.frost, oldTree.lights, oldTree.topper, oldTree.theme], [2, 3, 3, 4]);
assert.deepEqual([oldGlobe.friend, oldGlobe.stand, oldGlobe.snow, oldGlobe.accent, oldGlobe.theme], [2, 3, 2, 10, 4]);
// The editors compare saved and current gifts as text, so both must write their fields in one order.
for (const [fresh, tidy] of [[C.newTree, C.normalizeTree], [G.newGlobe, G.normalizeGlobe]]) assert.equal(JSON.stringify(tidy(fresh())), JSON.stringify(fresh()));
for (const [options, tidy] of [[C.options, C.normalizeTree], [G.options, G.normalizeGlobe]]) for (const [key, names] of Object.entries(options)) {
  assert.equal(tidy({ [key]: names.length - 1 })[key], names.length - 1);
  assert.equal(tidy({ [key]: names.length })[key], 0);
}
console.log("Christmas decoration checks passed");
