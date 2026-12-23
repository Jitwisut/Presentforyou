// Cards already sent keep their look: old designs, patterns and stickers keep their numbers and colours, payloads from before
// the new choices come out of the normaliser unchanged, and nothing optional is written down unless the sender picked it.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import "./ts-imports.mjs";
const C = await import("../src/lib/card.ts"), { cardOutline } = await import("../src/lib/cardCut.ts"), { FACE_ASPECT } = C;

const digest = (x) => createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 16);
assert.equal(digest(C.TEMPLATES.slice(0, 14)), "2fc5a76ee7ee5fe3", "the first 14 designs are what old cards fall back to");
assert.equal(digest([C.PATTERNS.slice(0, 7), C.SHAPES, C.EMOJIS.slice(0, 36), C.OCCASIONS.slice(0, 10)]), "e5660f5b1c3b2f16");
assert.deepEqual([6, 7, 22, 23].map(C.tileOf), [undefined, "checker", "moons", undefined]);

const again = (d) => { const once = C.normalizeCard(d); assert.equal(JSON.stringify(C.normalizeCard(JSON.parse(JSON.stringify(once)))), JSON.stringify(once)); return once; };
const NEW = ["cut", "tie", "scene", "background", "pop", "tint", "skin", "art", "frame", "ink\":\"", "rim"];
for (let i = 0; i < C.TEMPLATES.length; i++) {
  const doc = C.newCard(i), saved = again(doc), text = JSON.stringify(saved);
  assert.deepEqual(saved, doc, `design ${i} saves exactly what it shows`);
  if (i < 14) for (const key of NEW) assert(!text.includes(`"${key}`), `${key} appeared in old design ${i}`);
  assert(C.OCCASIONS.some((o) => o.id === C.TEMPLATES[i].occasion));
}
for (const o of C.OCCASIONS) assert(C.templatesOf(o.id).length, `${o.id} has a design`);

// changing the design swaps the sample words, never the sender's own
assert.deepEqual(C.applyTemplate(C.normalizeCard(C.newCard(14)), 19), C.newCard(19));
const mine = C.newCard(14); mine.faces.right.layers[0].text = "เขียนเอง";
assert.equal(C.applyTemplate(C.applyTemplate(mine, 19), 2).faces.right.layers[0].text, "เขียนเอง");

// every choice survives a round trip; nonsense does not
const full = C.newCard(0);
Object.assign(full, { cut: "scallop", tie: "seal", scene: "night", background: "#FDE8EF", pop: { stage: "sea", items: ["bear", "cat", "heart", "sun", "moon"] } });
Object.assign(full.faces.cover, { pattern: 22, tint: "#E9B65A", skin: "linen", art: "snow", frame: "double" });
full.faces.left.layers = [{ t: "text", x: 1, y: 2, turn: 3, size: 9, w: 50, text: "ก", font: "mali", color: "#FFFFFF", ink: "gold" }, { t: "sticker", x: 1, y: 2, turn: 3, size: 9, kind: "p:bear", color: "#FFFFFF" },
  { t: "sticker", x: 1, y: 2, turn: 3, size: 9, kind: "d:bow", color: "#FFFFFF" }, { t: "photo", x: 1, y: 2, turn: 3, size: 50, src: "data:image/jpeg;base64,AA", cut: "heart", rim: "gold" }];
assert.deepEqual(again(full), full);
const bad = structuredClone(full);
Object.assign(bad, { cut: "constructor", tie: "x", scene: "toString", background: "red", pop: { stage: "none", items: ["nope", "__proto__", 4] } });
Object.assign(bad.faces.cover, { pattern: 99, tint: "url(x)", skin: 1, art: "none", frame: "clean" });
bad.faces.left.layers = [{ t: "sticker", kind: "p:constructor" }, { t: "sticker", kind: "d:toString" }, { t: "sticker", kind: "z:bear" }, { ...full.faces.left.layers[0], ink: "valueOf" }, { ...full.faces.left.layers[3], cut: "slantL", rim: "x" }];
const clean = again(bad);
for (const key of ["cut", "tie", "scene", "background", "pop"]) assert(!(key in clean), key);
for (const key of ["tint", "skin", "art", "frame"]) assert(!(key in clean.faces.cover), key);
assert.equal(clean.faces.cover.pattern, 0);
assert.deepEqual(clean.faces.left.layers.map((l) => [l.t, l.ink, l.cut, l.rim]), [["text", undefined, undefined, undefined], ["photo", undefined, undefined, undefined]]);
for (const raw of [null, undefined, {}, { faces: 3 }, { faces: { cover: 7 } }]) assert.deepEqual(C.normalizeCard(C.normalizeCard(raw)), C.newCard(0));

// the fullest card the editor allows still fits the 200 000 byte column check
const layers = Array.from({ length: C.LAYER_LIMIT }, () => ({ ...full.faces.left.layers[0], text: "ก".repeat(400), x: 33.3, y: 44.4, size: 11.1, ink: "outline" }));
const ink = Array.from({ length: 40 }, () => ({ c: "#3B2F4A", w: 30, p: Array.from({ length: 80 }, () => 1234) }));
for (const f of Object.values(full.faces)) Object.assign(f, { layers, ink });
assert(Buffer.byteLength(JSON.stringify(again(full))) < 190_000, "size " + Buffer.byteLength(JSON.stringify(full)));

// paper outlines: closed on the fold, inside the page, and never crossing the middle of the page
for (const cut of [undefined, ...Object.keys(C.CUTS)]) for (const mirror of [false, true]) {
  const pts = cardOutline(cut, mirror), fold = mirror ? 1 : 0;
  assert.equal(pts[0][0], fold); assert.equal(pts.at(-1)[0], fold);
  for (const [x, y] of pts) { assert(x > -1e-6 && x < 1 + 1e-6 && y > -1e-6 && y < FACE_ASPECT + 1e-6, `${cut} stays on the page`); assert(Math.abs(x - (1 - fold)) < 0.11 || y < 0.21 || y > FACE_ASPECT - 0.11, `${cut} leaves room for words`); }
}
console.log("card data ok");
