// Books already sent keep their look: every id they can name is still here with the same colours, their payloads come out
// of the normaliser unchanged, and nothing optional is written down unless the sender picked it.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import "./ts-imports.mjs";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.test"; // photos only count from our own storage
const A = await import("../src/lib/ask.ts"), { STAGE_ART } = await import("../src/components/ask/stages.ts"), { CUTOUTS } = await import("../src/components/ask/cutouts.ts");
const { doodle } = await import("../src/lib/doodles.ts");

const starts = (list, first) => assert.deepEqual(list.slice(0, first.length).map((x) => x.id ?? x), first);
starts(A.COVERS, ["strawberry", "cherry", "lilac", "mint", "sky", "butter", "peach", "cream"]);
starts(A.PATTERNS, ["plain", "dots", "hearts", "stripes", "gingham", "stars"]);
starts(A.FONTS, ["mali", "itim", "sriracha"]);
const oldProps = "heart hearts flower tulip daisy star moon sun cloud rainbow balloon gift cake cupcake ring letter bear cat bunny house tree xmas snow sparkle music rice boba coffee gradcap crown butterfly camera".split(" ");
starts(A.PROPS, oldProps);
const digest = (x) => createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 16);
assert.equal(digest(A.COVERS.slice(0, 8).map((c) => [c.color, c.accent, c.ink])), "ee00fe08f0274654");
for (const c of A.COVERS.slice(0, 8)) assert.equal(A.tintOf(c), c.id === "cream" ? "#FF9EB5" : c.color, "lines keep their colour on " + c.id);

// A book from before any of this: same shape, same key order, nothing added.
const page = (kind, more) => ({ id: "p1", kind, title: "หัวเรื่อง", body: "ข้อความ", photos: [], props: [], quiz: null, since: null, ...more });
const old = {
  v: 1, template: "partner", cover: { title: "เรื่องของเรา", color: "cream", pattern: "gingham" }, paper: "#FFFBF4", font: "itim", background: "#FDE8EF",
  pages: [page("words", { props: ["heart", "bear", "camera"] }), page("photo", { photos: ["https://db.test/storage/v1/object/public/gift-media/a.jpg"], props: ["ring", "cake"] }), page("count", { since: "2020-02-14" }),
    page("quiz", { quiz: { choices: ["ก", "ข"], answer: 1, right: "ใช่", wrong: "ผิด" } })],
  question: { text: "เป็นแฟนกันนะ?", yes: "ตกลง", no: "ไม่", pleas: ["แน่ใจเหรอ?"], props: ["heart", "flower"] }, done: { title: "เย้!", body: "" },
  ticket: { on: true, title: "เดท", date: "2026-02-14", time: "18:00", at: "2026-02-14T11:00:00.000Z", place: "", note: "" }, card: { to: "ก", from: "ข" }, media: { voice: null, music: null }, clip: false,
};
const { dateOptions, ...back } = A.normalizeAsk(old);
assert.equal(dateOptions, undefined);
assert.deepEqual(back, old);
assert.equal(JSON.stringify(back.cover), JSON.stringify(old.cover));

// Every new choice survives a save; nonsense is dropped instead of breaking the book.
for (const t of A.TEMPLATES) { const d = t.make(); assert.deepEqual({ ...A.normalizeAsk(JSON.parse(JSON.stringify(d))) }, { ...d, dateOptions: undefined }, t.id); }
const full = { ...old, scene: "night", frame: "lace", print: "paws", drift: "sky", rain: "gold", cover: { ...old.cover, skin: "foil", label: "none", tie: "washi", charms: ["frog", "frog"] }, question: { ...old.question, stage: "sea" }, pages: [page("words", { stage: "space", props: ["fox", "frog", "duck", "rose", "boat"] })] };
assert.deepEqual({ ...A.normalizeAsk(full) }, { ...full, dateOptions: undefined });
const bad = A.normalizeAsk({ ...full, scene: "mars", frame: 4, print: "dots", drift: "x", rain: null, cover: { ...old.cover, skin: "gold", label: [], tie: {}, charms: ["nope"] }, pages: [page("words", { stage: "moon", props: ["heart", "dragon"] })] });
for (const k of ["scene", "frame", "print", "drift", "rain"]) assert.ok(!(k in bad), k);
assert.deepEqual(Object.keys(bad.cover), ["title", "color", "pattern"]);
assert.ok(!("stage" in bad.pages[0]));
assert.deepEqual(bad.pages[0].props, ["heart"]);
const heavy = JSON.stringify({ ...full, pages: Array.from({ length: 8 }, () => page("words", { title: "ก".repeat(40), body: "ก".repeat(160), stage: "meadow", props: ["elephant", "sunflower", "strawberry", "butterfly", "arrowheart"] })) });
assert.ok(Buffer.byteLength(heavy) < 30_000, "a full book is far below the 200 kB the database allows");

for (const [name, list] of Object.entries({ cover: A.COVERS, pattern: A.PATTERNS, skin: A.SKINS, label: A.LABELS, tie: A.TIES, frame: A.PAGE_FRAMES, stage: A.STAGES, drift: A.DRIFTS, rain: A.RAINS, prop: A.PROPS, template: A.TEMPLATES }))
  assert.equal(new Set(list.map((x) => x.id)).size, list.length, name + " ids are unique");
assert.deepEqual([...new Set(Object.values(A.SHELF_PROPS).flat())].sort(), A.PROPS.map((p) => p.id).sort(), "every pop-up can be picked");
assert.deepEqual(Object.keys(CUTOUTS).sort(), A.PROPS.map((p) => p.id).sort(), "every pop-up is drawn");
assert.deepEqual(Object.keys(STAGE_ART).sort(), A.STAGES.map((s) => s.id).filter((id) => id !== "none").sort(), "every scenery is drawn");
for (const s of Object.values(STAGE_ART)) for (const [id] of s.bits) assert.ok(doodle(id), id);
console.log("ask: ok");
