// The ready-made Valentine designs, when a new card changes season, and the 14 February shortcut.
import assert from "node:assert/strict";
import "./ts-imports.mjs";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.test";
const [C, A, B, S, Start] = await Promise.all(["card", "ask", "bouquet", "season", "start"].map((f) => import(`../src/lib/${f}.ts`)));
const copy = (x) => JSON.parse(JSON.stringify(x));

for (const [design, normalize, plain] of [[C.valentineCard, C.normalizeCard, C.newCard(18)], [A.valentineAsk, A.normalizeAsk, A.newAsk()], [B.valentineBouquet, B.normalizeBouquet, B.emptyBouquet()]]) {
  const made = design.make();
  assert.deepEqual(copy(normalize(copy(made))), copy(made), "saves exactly what it shows");
  assert(design.is(normalize(copy(made))) && !design.is(plain));
  assert(design.untouched(plain) && design.untouched(normalize(copy(plain))), "a draft nobody touched may be replaced");
}
// anything of the sender's own counts as touched
const card = C.newCard(18); card.to = "มายด์"; assert(!C.valentineCard.untouched(card));
const book = A.newAsk(); book.pages[0].title = "เขียนเอง"; assert(!A.valentineAsk.untouched(book));
const wrapped = B.emptyBouquet(); wrapped.card.text = "เขียนเอง"; assert(!B.valentineBouquet.untouched(wrapped));
const kept = B.withValentine({ ...wrapped, media: { photos: ["p"], voice: "v", music: null } });
assert.deepEqual([kept.card.text, kept.media.voice, kept.media.photos], ["เขียนเอง", "v", ["p"]]);

// only what the editor itself offers
const { wrap, background, stems } = B.valentineBouquet.make();
assert(B.PAPER_COLORS.includes(wrap.paper) && B.RIBBON_COLORS.includes(wrap.ribbon) && B.BG_COLORS.includes(background));
for (const s of stems) assert(B.FLOWER_BY_KIND[s.kind].colors.includes(s.color), s.kind + s.color);
assert.equal(B.flowerCount(stems), B.SIZE_LIMIT[wrap.size]);

for (const [when, what] of [["2026-12-25T03:00:00Z", "christmas"], ["2026-12-26T03:00:00Z", "newyear"], ["2027-01-03T16:59:00Z", "newyear"], ["2027-01-03T17:00:00Z", "valentine"], ["2027-02-14T16:59:00Z", "valentine"], ["2027-02-14T17:00:00Z", "birthday"]]) {
  assert.equal(S.cardOccasion(new Date(when)), what, when);
  assert.equal(C.TEMPLATES[C.openerOf(what)]?.occasion, what);
}
assert.equal(S.valentineMorning(new Date(2027, 0, 1)), "2027-02-14T09:00");
assert.equal(S.valentineMorning(new Date(2027, 1, 14, 8, 59)), "2027-02-14T09:00");
for (const late of [new Date(2027, 1, 14, 9), new Date(2027, 2, 1), new Date(2026, 11, 31)]) assert.equal(S.valentineMorning(late), null);

for (const v of [undefined, "", "xmas", ["valentine"], "__proto__"]) assert.equal(Start.readStart(v), null);
assert.deepEqual(["card", "jar"].map((t) => Start.startHref(t, "valentine")), ["/card?start=valentine", "/jar"]);
assert.equal(Start.startHref("card", null), "/card");
console.log("PASS Valentine designs, seasons and shortcut");
