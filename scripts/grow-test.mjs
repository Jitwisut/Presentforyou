// Plants already growing keep their look: every list still starts with the same choices, an old payload comes out unchanged
// with zeros for the newer ones, and what the editor holds matches what the server gives back.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import "./ts-imports.mjs";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.test";
const G = await import("../src/lib/grow.ts"), B = await import("../src/components/grow/botany.ts"), M = await import("../src/components/grow/models.ts");

const digest = (x) => createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 16);
assert.deepEqual(G.species.slice(0, 4).map((s) => [s.name, s.bloom, s.mode]), [["ซากุระ", "#ffb7cf", "round"], ["ทานตะวัน", "#ffc93c", "flower"], ["ส้ม", "#ff9a3c", "round"], ["บอนไซ", "#fff1f4", "flat"]]);
assert.deepEqual(G.pots.slice(0, 4).map((p) => p.color), ["#d98a5f", "#f3e3c3", "#f4a6c0", "#9ccfe8"]);
assert.deepEqual(G.decorNames, ["เห็ดน้อย", "ผีเสื้อ", "ไฟประดับ", "นกน้อย", "ป้ายหัวใจ", "หิ่งห้อย"], "one a day for six days: a seventh would never unlock");
assert.equal(G.decorSets[0].items, G.decorNames);
for (const s of G.decorSets) assert.equal(s.items.length, G.decorNames.length, s.name);

// order of the lists as they first went out: anything added later goes after these
const lists = { species: G.species.map((s) => s.name), pots: G.pots.map((p) => p.name), potShapes: G.potShapes, potArts: G.potArts, soils: G.soils, hangs: G.hangs, sets: G.decorSets.map((s) => s.name) };
const first = { species: 16, pots: 12, potShapes: 10, potArts: 10, soils: 6, hangs: 11, sets: 4 };
assert.equal(digest(Object.entries(first).map(([k, n]) => lists[k].slice(0, n))), "6a5b6eb357225099");
for (const [k, l] of Object.entries(lists)) assert.equal(new Set(l).size, l.length, "no two alike in " + k);

const old = { species: 2, pot: 3, scene: 4, name: "ต้น", from: "ก", to: "ข", message: "ค", photo: "https://db.test/storage/v1/object/public/gift-media/x.jpg" };
const zeros = { potShape: 0, potArt: 0, soil: 0, hang: 0, set: 0, left: 0, right: 0, base: 0 };
assert.deepEqual(G.normalizeGrow(old), { ...old, ...zeros });
assert.deepEqual(Object.keys(G.normalizeGrow(old)), Object.keys(G.newGrow()), "same order, or a saved plant looks unsaved");
assert.equal(JSON.stringify(G.normalizeGrow(G.newGrow())), JSON.stringify(G.newGrow()));
for (const { look } of G.growSets) { const doc = { ...G.newGrow(), ...G.dress(look) }; assert.equal(JSON.stringify(G.normalizeGrow(doc)), JSON.stringify(doc)); }
for (const bad of [99, -1, 1.5, "2", null, {}]) assert.deepEqual(G.normalizeGrow(Object.fromEntries(Object.keys(zeros).map((k) => [k, bad]))), G.newGrow());

// Every choice builds, stays in the picture and has no broken numbers.
const box = (g) => { g.computeBoundingBox(); const { min, max } = g.boundingBox; assert.ok([...min.toArray(), ...max.toArray()].every(Number.isFinite)); return { min, max }; };
G.species.forEach((s, i) => {
  for (const hang of i ? [0, 1 + (i % 10)] : G.hangs.keys()) {
    const { crown, blooms } = B.canopy(i, hang), a = box(crown), b = box(blooms);
    assert.ok(Math.max(a.max.x, b.max.x, -a.min.x, -b.min.x) < 0.95 && Math.max(a.max.y, b.max.y) < (s.mode === "tuft" ? 1.5 : 0.75), `${s.name} ${a.max.x} ${b.max.x} ${a.max.y} ${b.max.y}`);
    assert.ok(blooms.attributes.bud, "flowers can close");
    assert.ok(crown.index.count + blooms.index.count < 270_000, `${s.name} ${(crown.index.count + blooms.index.count) / 3}`);
  }
  box(M.falling(i, s.bloom));
});
G.potShapes.forEach((name, i) => G.potArts.forEach((_, art) => { const b = box(M.pot(i, "#fbf8f4", art, false).build()); assert.ok(b.min.y > -1.06 && b.max.x < 0.9 && b.max.z < 0.8, `${name} ${art} ${b.min.y} ${b.max.x} ${b.max.z}`); }));
G.soils.forEach((_, i) => box(M.bed(i).build()));
G.decorSets.forEach((_, i) => { for (const part of [M.besidePot(i), M.flyer(i).body, M.ringLights(i).clay, M.onRim(i), M.sign(i)]) box(part.build()); assert.equal(M.MOTES.length, G.decorSets.length); });
// The first pot is the one everybody has.
const { profile } = await import("../src/components/three/profile.ts");
assert.deepEqual(profile(M.POTS[0]), profile([[0, -1], [0.38, -1, 0.045], [0.51, -0.52, 0.015], [0.565, -0.52, 0.025], [0.58, -0.39, 0.035], [0.49, -0.39, 0.025], [0.48, -0.48]]));
