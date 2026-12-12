// node --experimental-strip-types --test scripts/doll-catalog-test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { ANIMALS, FREE_ANIMALS, newDoll, normalizeDoll, normalizeFriend, randomDoll, withAnimal } from "../src/lib/doll.ts";
import { DOLL_PLANS } from "../src/lib/dollPlans.ts";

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
