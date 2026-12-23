// Jars already sent keep their look: every list still starts with the same choices, an old payload comes out unchanged with
// zeros for the newer ones, and what the editor holds matches what the server gives back.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import "./ts-imports.mjs";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.test";
const J = await import("../src/lib/jar.ts"), S = await import("../src/lib/scenes.ts"), N = await import("../src/lib/nook.ts");
const M = await import("../src/components/jar/models.ts"), K = await import("../src/components/nook/models.ts"), F = await import("../src/components/jar/folds.ts");

const digest = (x) => createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 16);
assert.deepEqual(J.letterColors.slice(0, 8), ["#f698c8", "#ffbf47", "#95dced", "#ae96ee", "#62d8ac", "#fa8947", "#e94c59", "#fff6de"]);
assert.deepEqual(J.glasses.slice(0, 4).map((g) => [g.tint, g.sky, g.ground]), [["#e3f4ff", "#ffe9f1", "#fff6e6"], ["#ffd6e5", "#ffe0ec", "#fff1e4"], ["#d2f4e3", "#dff6ec", "#fff7e3"], ["#e4daff", "#ece4ff", "#fff1f4"]]);
assert.deepEqual(J.ribbons.slice(0, 5).map((r) => r.color), ["", "#f698c8", "#e8b94a", "#7bbfe8", "#e2475a"]);
assert.deepEqual(J.lids.slice(0, 3), ["จุกไม้ก๊อก", "ฝาทองเหลือง", "ผูกโบว์"]);
assert.equal(S.AUTO_SCENE, 5);
assert.deepEqual(S.scenes.slice(0, 6).map((s) => [s.fx, s.top ?? "", s.dark ?? false]), [[null, "", false], [null, "#ffc3a0", false], ["stars", "#1d2a5c", true], ["rain", "#b4c6d9", false], ["snow", "#cde2f6", false], [null, "", false]]);
assert.deepEqual([4, 12, 18, 22].map((h) => S.resolveScene(5, h)), [2, 0, 1, 2]);
assert.equal(J.letterColors.length, J.letterColorNames.length);
assert.ok(!J.letterColors.includes("#cfc7dd"), "the colour of a locked letter stays its own");

// order of the lists as they first went out: anything added later goes after these
const lists = { lids: J.lids, shapes: J.shapes, folds: J.folds, necks: J.necks, fillings: J.fillings, lamps: J.lamps, stickers: J.stickers, tagStyles: J.tagStyles, pals: N.pals, bases: N.bases, glasses: J.glasses.map((g) => g.name), ribbons: J.ribbons.map((r) => r.name), scenes: S.scenes.map((s) => s.name) };
const first = { lids: 16, shapes: 8, folds: 9, necks: 9, fillings: 9, lamps: 6, stickers: 9, tagStyles: 7, pals: 22, bases: 10, glasses: 12, ribbons: 12, scenes: 16 };
assert.equal(digest(Object.entries(first).map(([k, n]) => lists[k].slice(0, n))), "332efb217ed53b74");
for (const [k, l] of Object.entries(lists)) assert.equal(new Set(l).size, l.length, "no two alike in " + k);
assert.deepEqual(Object.values(N.palShelves).flat().sort((a, b) => a - b), N.pals.map((_, i) => i).slice(1), "every friend is on a shelf");

const old = { from: "ก", to: "ข", intro: "ค", glass: 3, lid: 2, ribbon: 4, tag: "ป้าย", scene: 5, letters: [
  { id: "a", label: "คิดถึง", color: 7, text: "ง", photo: "https://db.test/storage/v1/object/public/gift-media/x.jpg", voice: "", unlockAt: "" },
  { id: "b", label: "ท้อ", color: 0, unlockAt: "2027-01-01T00:00:00.000Z", locked: true }] };
const zeros = { shape: 0, fold: 0, neck: 0, filling: 0, lamp: 0, sticker: 0, tagStyle: 0, left: 0, right: 0, base: 0 };
const read = J.normalizeJar(old);
assert.deepEqual(read, { ...old, letters: [old.letters[0], { ...old.letters[1], text: "", photo: "", voice: "" }], ...zeros });
assert.deepEqual(Object.keys(read), Object.keys(J.newJar()), "same order, or a saved jar looks unsaved");
assert.equal(JSON.stringify(J.normalizeJar(J.newJar())), JSON.stringify(J.newJar()));
for (const { look } of J.jarSets) { const doc = { ...J.newJar(), ...J.dress(look) }; assert.equal(JSON.stringify(J.normalizeJar(doc)), JSON.stringify(doc)); }
for (const bad of [99, -1, 1.5, "2", null, {}]) assert.deepEqual(J.normalizeJar({ ...Object.fromEntries(Object.keys(zeros).map((k) => [k, bad])) }).shape, 0);

// Every choice builds, sits where it should and has no broken numbers.
const box = (clay) => { const g = clay.build(); g.computeBoundingBox(); assert.ok(Object.values(g.boundingBox.min).concat(Object.values(g.boundingBox.max)).every(Number.isFinite)); return g.boundingBox; };
J.lids.forEach((_, i) => { const b = box(M.lid(i, "")); assert.ok(b.max.y < 0.85 && b.min.y > -0.4, "lid " + i + " " + b.max.y); });
J.necks.forEach((_, i) => { if (i) box(M.neckwear(i, "")); box(M.neckwear(i, "#fff000")); });
assert.equal(M.neckwear(0, ""), null);
N.pals.forEach((name, i) => { const p = K.pal(i, "#ff8fb0"); if (!i) return assert.equal(p, null); const b = box(p); assert.ok(b.min.y > -0.06 && b.max.y < 1 && b.max.x < 0.5 && b.min.x > -0.5, `${name} ${b.min.y} ${b.max.y} ${b.min.x} ${b.max.x}`); });
N.bases.forEach((name, i) => { const g = K.ground(i); if (!i) return assert.equal(g, null); const b = box(g); assert.ok(b.max.x < 1.3, name); });
J.shapes.forEach((name, s) => {
  for (const [i] of J.fillings.entries()) if (i) box(M.filling(i, s));
  for (const [i] of J.lamps.entries()) if (i && i !== 3) box(M.lampString(i, s).clay);
  for (const [i] of J.stickers.entries()) if (i) box(M.stickered(i, s));
  for (let i = 0; i < J.JAR_MAX; i++) { const { pos: [x, y, z] } = M.rest(i, s); assert.ok(Math.hypot(x, z) < M.girth(s, y, Math.atan2(x, z)) - 0.1, `${name}: letter ${i} is inside the glass`); }
});
for (let f = 0; f < J.folds.length; f++) for (let i = 0; i < 8; i++) {
  M.letter(f, i, "#ff8fb0");
  const { "--fold": a, "--sheet": b } = F.foldStyle(f, i);
  if (J.foldAt(f, i)) assert.equal(a.split(",").length, b.split(",").length, "a letter can unfold");
  else assert.equal(a, undefined);
}
// The first jar shape is the one everybody has.
const { LatheGeometry } = await import("three"), { profile } = await import("../src/components/three/profile.ts");
const before = new LatheGeometry(profile([[0, -0.84], [0.57, -0.84, 0.09], [0.67, -0.76, 0.09], [0.68, 0.46, 0.16], [0.48, 0.64, 0.09], [0.48, 0.77, 0.02], [0.515, 0.78, 0.025], [0.515, 0.86, 0.035], [0.405, 0.86, 0.03], [0.405, 0.78]]), 112);
assert.deepEqual(M.glassShape(0).attributes.position.array, before.attributes.position.array);
