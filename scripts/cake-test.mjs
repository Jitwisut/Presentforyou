// Cakes already sent must keep their shape, colours and decorations when new choices are added.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import "./ts-imports.mjs";

const cake = await import("../src/lib/cake.ts");
const { BORDERS, CANDLES, COOKIE_SHAPES, FROST_STYLES, LIMITS, SIDES, SPRINKLES, TEMPLATES, TIPS, TOPPERS, TOPPER_BY_ID, TOPPER_GROUPS, candleList, newCake, normalizeCake, scatter } = cake;

// The choices as they were before the 2026-12 set. Never reorder or remove these.
const ORIGINAL = {
  BORDERS: "none shell bead star rope ruffle", CANDLES: "none stick spiral number", COOKIE_SHAPES: "plaque heart star cloud", FROST_STYLES: "smooth naked ombre stripes",
  SIDES: "none swag spiral dots hearts", SPRINKLES: "jimmies nonpareils pearls confetti stars hearts", TEMPLATES: "birthday anniversary graduation mom mini", TIPS: "round star rosette shell leaf bead",
  TOPPERS: "strawberry blueberry cherry raspberry kiwi orange macaron chocolate pearl heartcookie starcookie rose daisy babysbreath mint bow crown butterfly",
};
// A grain's colour is its place in the spray modulo this list, so even an added colour would repaint old cakes.
const GRAINS = {
  jimmies: "#FF8FAB #FFD166 #8AD0B3 #8EC5FF #C3A6FF #FFFFFF", nonpareils: "#FF8FAB #FFD166 #8AD0B3 #8EC5FF #FFFFFF", pearls: "#F2E3B3 #FFFFFF #F8C8D4",
  confetti: "#FF8FAB #FFD166 #8AD0B3 #C3A6FF", stars: "#FFD166 #FFFFFF #FFB3C7", hearts: "#FF6B8B #FFB3C7 #FFFFFF",
};
// Used when a topper was stored without a colour. The rest had no colour choice; /kitchen relies on that.
const FIRST = { macaron: "#FFB3C7", pearl: "#F4E6C0", heartcookie: "#FF8FAB", starcookie: "#FFD166", rose: "#F48FB1", daisy: "#FFFFFF", bow: "#FF8FAB", crown: "#F2C14E", butterfly: "#A8D8FF" };

const old = {
  ...newCake(), tiers: 2, frost: { style: "stripes", color: "#FFFFFF", color2: "#F49AB4" }, drip: "#4A2C21", border: { top: "rope", bottom: "bead", color: "#FFFFFF" }, side: { kind: "swag", color: "#F49AB4" },
  piping: [{ tip: "star", color: "#FFFFFF", tier: 0, face: 1, pts: [0.4, 0.5, 0.6, 0.5] }], sprinkles: [{ kind: "jimmies", tier: 1, pts: scatter(20, 0.6, 3) }],
  toppers: ORIGINAL.TOPPERS.split(" ").map((kind, i) => ({ id: `t${i}`, kind, tier: i % 2, u: 0.03 * i, v: -0.02 * i, rot: i, scale: 1.1 })), candles: { kind: "stick", count: 3, number: "", color: "#8EC5FF", spots: null },
};

test("the original choices keep their order", () => {
  for (const [name, ids] of Object.entries(ORIGINAL)) assert.equal(cake[name].slice(0, ids.split(" ").length).map((x) => x.id).join(" "), ids, name);
});

test("the original colours stay", () => {
  for (const [id, colors] of Object.entries(GRAINS)) assert.equal(SPRINKLES.find((s) => s.id === id).colors.join(" "), colors, id);
  for (const id of ORIGINAL.TOPPERS.split(" ")) assert.equal(TOPPER_BY_ID[id].colors?.[0], FIRST[id], id);
});

test("an old cake comes back exactly, without a scene or a new board", () => {
  const now = normalizeCake(structuredClone(old));
  assert.deepEqual(JSON.parse(JSON.stringify(now)), JSON.parse(JSON.stringify(old)));
  assert.equal(now.scene, undefined);
  assert.equal(now.boardStyle, undefined);
  assert.equal(candleList(now).length, 3);
});

test("choices this version does not know are left out instead of crashing", () => {
  const now = normalizeCake({ ...old, scene: "moonbase", boardStyle: "gold", toppers: [...old.toppers, { id: "x", kind: "spaceship", tier: 0, u: 0, v: 0, rot: 0, scale: 1 }, { id: "y", kind: "constructor", tier: 0, u: 0, v: 0, rot: 0, scale: 1 }] });
  assert.equal(now.scene, undefined);
  assert.equal(now.boardStyle, undefined);
  assert.equal(now.toppers.length, old.toppers.length);
});

test("a full cake stays below the 200 KB payload limit", () => {
  const toppers = Array.from({ length: LIMITS.toppers }, (_, i) => ({ id: `mfz3k2a1${i}`, kind: "watermelon", color: "#FF8FAB", tier: 2, u: -0.123, v: -0.456, rot: 3.123, scale: 1.234 }));
  const piping = [{ tip: "flower", color: "#FFFFFF", tier: 0, face: 0, pts: Array(LIMITS.pipingPoints * 2).fill(-0.123) }];
  const sprinkles = [{ kind: "nonpareils", tier: 0, pts: scatter(LIMITS.sprinkles, 1, 5) }];
  assert.ok(JSON.stringify(normalizeCake({ ...old, toppers, piping, sprinkles })).length < 150_000);
});

test("every choice has a name of its own, a group and a picture", () => {
  for (const list of [BORDERS, CANDLES, COOKIE_SHAPES, FROST_STYLES, SIDES, SPRINKLES, TEMPLATES, TIPS, TOPPERS]) assert.equal(new Set(list.map((x) => x.th)).size, list.length);
  for (const { id, group } of TOPPERS) {
    assert.ok(TOPPER_GROUPS.some((g) => g.id === group), id);
    assert.ok(existsSync(new URL(`../public/toppers/${id}.webp`, import.meta.url)), id);
  }
});
