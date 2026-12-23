// node --experimental-strip-types --test scripts/doll-catalog-test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import "./ts-imports.mjs";

const D = await import("../src/lib/doll.ts");
const { ANIMALS, FREE_ANIMALS, newDoll, normalizeDoll, normalizeFriend, randomDoll, withAnimal } = D;
const { DOLL_PLANS } = await import("../src/lib/dollPlans.ts");

test("30 distinct dolls have a preview and exactly 15 are free", () => {
  const files = readdirSync(new URL("../public/dolls/", import.meta.url));
  assert.equal(new Set(ANIMALS.map(a => a.id)).size, 30);
  assert.equal(FREE_ANIMALS.length, 15);
  assert.deepEqual(files.sort(), ANIMALS.map(a => a.id + ".webp").sort());
  const sql = readFileSync(new URL("../supabase/migrations/20261212020000_crochet_plans.sql", import.meta.url), "utf8");
  for (const animal of ANIMALS) {
    assert.equal(sql.includes("'" + animal.id + "'"), !animal.feature);
    const doc = withAnimal(newDoll(), animal.id);
    assert.deepEqual(normalizeDoll(doc), doc);
    const mini = normalizeFriend({ kind: "doll", animal: animal.id });
    assert.equal(mini.animal, animal.feature ? "bear" : animal.id);
  }
  for (const [plan, value] of Object.entries(DOLL_PLANS))
    assert.ok(sql.includes("('" + plan + "'," + value.price + ")"));
});

test("drafts keep both names and poses, old gifts and free random picks stay free", () => {
  const pair = { ...newDoll(), name: "มะลิ", pose: "hug", partner: "otter", partnerName: "โกโก้" };
  assert.deepEqual(normalizeDoll(pair), pair);
  assert.equal(normalizeDoll({ animal: "cat" }).partner, null);
  assert.equal(normalizeDoll({ pose: "invalid" }).pose, "sit");
  for (let i = 0; i < 100; i++) {
    const doc = randomDoll();
    assert.ok(FREE_ANIMALS.some(a => a.id === doc.animal));
  }
});

test("every wardrobe item has a picture, a name and one tab", () => {
  const files = new Set(readdirSync(new URL("../public/wardrobe/", import.meta.url)));
  const slots = { top: D.TOPS, neck: D.NECKS, head: D.HEADS, glasses: D.GLASSES, hold: D.HOLDS, back: D.BACKS, shoes: D.SHOES, base: D.BASES, eye: D.EYES, mouth: D.MOUTHS, mark: D.MARKS };
  let count = 0;
  for (const [slot, items] of Object.entries(slots)) {
    assert.equal(new Set(items.map(i => i.id)).size, items.length, slot);
    assert.equal(new Set(items.map(i => i.th)).size, items.length, slot);
    for (const { id } of items.filter(i => i.id !== "none")) {
      assert.ok(files.has(slot + "-" + id + ".webp"), slot + "-" + id);
      count++;
    }
  }
  assert.equal(files.size, count);
  for (const [items, groups] of [[D.TOPS, D.TOP_GROUPS], [D.HEADS, D.HEAD_GROUPS], [D.HOLDS, D.HOLD_GROUPS]])
    assert.deepEqual(Object.values(groups).flatMap(g => g.ids).sort(), items.map(i => i.id).filter(id => id !== "none").sort());
});

test("saved dolls come back unchanged and unknown extras are dropped", () => {
  for (const t of D.TEMPLATES) assert.deepEqual(normalizeDoll(JSON.parse(JSON.stringify(t.make()))), t.make(), t.id);
  for (let i = 0; i < 300; i++) {
    const doc = JSON.parse(JSON.stringify(randomDoll(true)));
    assert.deepEqual(JSON.parse(JSON.stringify(normalizeDoll(doc))), doc);
    assert.ok(JSON.stringify(doc).length < 4000);
  }
  // a gift made before patterns, shoes, seats, cheek marks and scenes existed gains none of them
  const old = normalizeDoll({ animal: "frog", top: { kind: "tee", color: "#ffffff", color2: "#000000", stripes: true } });
  assert.deepEqual(["shoes", "base", "mark", "scene"].filter(k => old[k] !== undefined), []);
  assert.equal(old.top.pattern, undefined);
  const odd = normalizeDoll({ shoes: { kind: "x" }, base: { kind: "none", color: "red" }, mark: "<b>", scene: "moon", top: { kind: "tee", pattern: 3 } });
  assert.deepEqual([odd.shoes, odd.base, odd.mark, odd.scene, odd.top.pattern], [undefined, undefined, undefined, undefined, undefined]);
});
