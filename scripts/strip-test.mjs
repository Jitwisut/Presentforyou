// Photo strips already sent keep their look: everything they can name is still here, in the same order, with the same boxes.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import "./ts-imports.mjs";
const S = await import("../src/lib/strip.ts"), { STICKERS, STICKER_PACKS } = await import("../src/lib/stickers.ts");
const { doodle } = await import("../src/lib/doodles.ts"), { outline } = await import("../src/lib/stripArt.ts");

const starts = (list, first) => assert.deepEqual(list.slice(0, first.length).map((x) => x.id ?? x), first);
starts(S.BOOTHS, ["candy", "retro", "garden", "cloud", "arcade", "instant", "cafe", "cat", "rocket", "castle"]);
starts(S.LAYOUTS, ["strip4", "strip3", "grid4", "polaroids", "film", "ticket", "heart", "postcard", "solo", "duo", "cover", "grid6", "arches", "cinema", "diary", "orbit"]);
starts(S.FILTERS, ["none", "mono", "warm", "faded", "rosy", "cool", "vintage", "dreamy"]);
starts(S.PATTERNS, ["none", "dots", "grid", "stripes", "gingham", "hearts", "confetti", "stars"]);
starts(S.EDGES, ["plain", "rounded", "scallop", "zigzag", "torn", "stamp"]);
starts(S.STAMP_SHAPES, ["s:heart", "s:star", "s:flower", "s:sparkle", "s:smile", "s:paw"]);
starts(S.STAMP_WORDS, ["รักนะ", "คิดถึง", "ขอบคุณ", "HBD!", "เก่งมาก", "สู้ๆ นะ", "BFF", "xoxo"]);
const firstStickers = ["heart", "star", "bunny", "bear", "cherry", "sparkle", "cake", "balloon", "gift", "crown", "speech", "camera", "tulip", "daisy", "leaf", "butterfly", "mushroom", "rainbow"];
starts(Object.keys(STICKERS), firstStickers);
const digest = (x) => createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 16);
assert.equal(digest(S.LAYOUTS.slice(0, 16).map(({ W, H, slots, caption, film }) => [W, H, slots, caption, film])), "ec936740f34dd024");
assert.equal(digest(firstStickers.map((k) => STICKERS[k].svg)), "65f466e2ea0d441c");

for (const [name, list] of Object.entries({ booth: S.BOOTHS, layout: S.LAYOUTS, filter: S.FILTERS, pattern: S.PATTERNS, edge: S.EDGES, frame: S.FRAMES, trim: S.TRIMS, light: S.LIGHTS }))
  assert.equal(new Set(list.map((x) => x.id)).size, list.length, name + " ids are unique");
assert.deepEqual(Object.values(S.BOOTH_GROUPS).flatMap((g) => g.ids).sort(), S.BOOTHS.map((b) => b.id).sort(), "every booth can be picked");
for (const s of Object.values(STICKERS)) assert.ok(STICKER_PACKS.some((p) => p.id === s.pack), s.th + " is in a pack");
for (const key of S.STAMP_SHAPES.slice(6)) assert.ok(doodle(key.slice(2)), key);

// New layouts: photos stay on the paper and off the maker's mark at the bottom.
for (const L of S.LAYOUTS.slice(16)) for (const s of L.slots) {
  const a = ((s.rot ?? 0) * Math.PI) / 180, points = !s.shape || ["rect", "round"].includes(s.shape) ? [[0, 0], [s.w, 0], [s.w, s.h], [0, s.h]] : outline(s.shape, s.w, s.h);
  for (const [px, py] of points) {
    const x = px - s.w / 2, y = py - s.h / 2, X = s.x + s.w / 2 + x * Math.cos(a) - y * Math.sin(a), Y = s.y + s.h / 2 + x * Math.sin(a) + y * Math.cos(a);
    assert.ok(X > -1 && X < L.W + 1 && Y > -1 && Y < L.H - 50, `${L.id}: ${X.toFixed()},${Y.toFixed()} of ${L.W}x${L.H}`);
  }
}

// Another booth changes the look, never what the sender made; a smaller layout keeps the first photos.
const doc = { ...S.newStrip("candy"), frame: { id: "gold", color: "#FFFFFF" }, trim: "sea", light: "bokeh", scene: "night", items: [{ id: "a", kind: "sticker", key: "heart", x: 0.5, y: 0.5, rot: 0, scale: 1 }] };
doc.slots = doc.slots.map((s, i) => ({ ...s, photo: "p" + i }));
const other = S.applyBooth(doc, "aqua");
for (const key of ["frame", "trim", "light", "scene", "items", "slots", "layout"]) assert.deepEqual(other[key], doc[key], key);
assert.deepEqual(S.applyLayout(doc, "strip2").slots.map((s) => s.photo), ["p0", "p1"]);
assert.equal(S.applyLayout(doc, "grid9").slots.length, 9);
for (const key of ["frame", "trim", "light", "scene"]) assert.ok(!(key in S.newStrip("candy")), key + " is only stored when chosen");
console.log("strip ok");
