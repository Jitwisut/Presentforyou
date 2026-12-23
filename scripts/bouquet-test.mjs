// Gifts already sent must keep their flowers, colours and places when new kinds and decorations are added.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import "./ts-imports.mjs";

const { FLOWERS, FLOWER_BY_KIND, PICK_LIMIT, SIZE_LIMIT, autoArrange, flowerCount, isPick, makeStem, normalizeBouquet, pickSlot } = await import("../src/lib/bouquet.ts");
const { skyStops, sceneOf } = await import("../src/lib/skies.ts");

// Kinds and first colours as they were before the 2026-12 set. Never reorder or remove these.
const ORIGINAL = {
  rose: "#F48FB1", tulip: "#FF9AB0", peony: "#FFB7C9", daisy: "#FFFFFF", sunflower: "#FFC93C", carnation: "#FF9EB5", lisianthus: "#B9A3F0", cosmos: "#FF8FB8", lily: "#FFFFFF", hydrangea: "#A9C5FF", lavender: "#A98BE8", babysbreath: "#FFFFFF", eucalyptus: "#9CC9B4", fern: "#7DBE8B",
};

const old = {
  v: 1, wrap: { style: "cone", paper: "#FFE3EA", pattern: "dots", ribbon: "#F48FB1", size: "m" }, background: "#FFF6F0",
  stems: Object.entries(ORIGINAL).map(([kind, color], i) => ({ id: `s${i}`, kind, color, theta: i * 0.7, r: 0.4, lift: 0.01 * i, scale: 1.1 })),
  card: { to: "A", from: "B", text: "C" }, floating: "", media: { photos: [], voice: null },
};

test("an old gift keeps every stem exactly", () => {
  const now = normalizeBouquet(structuredClone(old));
  assert.deepEqual(now.stems, old.stems);
  assert.deepEqual(now.wrap, old.wrap);
  assert.equal(now.background, old.background);
  assert.equal(now.scene, undefined);
  assert.deepEqual(skyStops(sceneOf(now), now.background), []);
});

test("the original colours stay first", () => {
  for (const [kind, color] of Object.entries(ORIGINAL)) assert.equal(FLOWER_BY_KIND[kind].colors[0], color, kind);
});

test("decorations never take a flower's place", () => {
  const stems = [makeStem("rose", "#FFFFFF"), makeStem("heart", "#FFFFFF"), makeStem("tulip", "#FFFFFF")];
  const mixed = autoArrange(stems, "cone"), plain = autoArrange(stems.filter((s) => !isPick(s)), "cone");
  assert.deepEqual(mixed.filter((s) => !isPick(s)), plain);
  assert.equal(flowerCount(mixed), 2);
});

test("a full bouquet stays far below the 200 KB payload limit", () => {
  const stems = [...Array(SIZE_LIMIT.l)].map(() => makeStem("rose", "#FFFFFF")).concat([...Array(PICK_LIMIT)].map((_, i) => pickSlot(makeStem("bear", "#FFFFFF"), i, "round")));
  assert.ok(JSON.stringify(normalizeBouquet({ ...old, stems })).length < 20_000);
});

test("broken values fall back instead of crashing", () => {
  const now = normalizeBouquet({ v: 1, scene: "moonbase", wrap: { style: "x", pattern: "y", bow: "z", inner: "red" }, stems: [{ kind: "nope" }, { kind: "rose", color: "red" }] });
  assert.equal(now.scene, undefined);
  assert.equal(now.wrap.bow, undefined);
  assert.equal(now.wrap.inner, undefined);
  assert.equal(now.stems.length, 1);
});

test("every choice has a picture", () => {
  for (const { kind } of FLOWERS) assert.ok(existsSync(new URL(`../public/flowers/${kind}.webp`, import.meta.url)), kind);
});
