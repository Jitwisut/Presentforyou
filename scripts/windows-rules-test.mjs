// The rules of ห้องสองฝั่ง (all three stages), without a browser: node scripts/windows-rules-test.mjs
import assert from "node:assert/strict";
import * as w from "../src/lib/windows.ts";

const all = [0, 1, 2, 3, 4, 5, 6, 7];
const wire = (s) => w.normalizeWindows(JSON.parse(JSON.stringify(s)));
const slot = (round) => (round === 3 ? 1 : 0);
const skyOf = (s, seat, round) => s.skies[seat][slot(round)];

// ---------------------------------------------------------------- the skies
let skies = 0;
for (let n = 0; n < 400; n++) {
  const room = `room${n}`;
  const names = [];
  for (const game of [1, 2, 3, 4, 7]) {
    for (const round of [1, 2, 3]) {
      const p = w.puzzleFor(room, game, round), count = round === 3 ? 8 : w.SOLO;
      assert.deepEqual(w.puzzleFor(room, game, round), p, "both phones get the same sky");
      assert.equal(p.stars.length, count);
      assert.equal(new Set(p.stars.map((s) => s.kind)).size, count, "a kind appears once");
      assert.ok(p.stars.every((s) => all.includes(s.kind)));
      for (const s of p.stars) assert.ok(s.at.every((v) => v >= w.EDGE - 1e-9 && v <= 1 - w.EDGE + 1e-9), `star outside the edge ${s.at}`);
      // a fingertip must never be ambiguous between two stars, or hide the moon
      p.stars.forEach((s, i) => {
        p.stars.slice(i + 1).forEach((t) => assert.ok(w.distance(s.at, t.at) > w.NEAR, `stars too close in ${room}:${game}:${round}`));
        assert.ok(w.distance(s.at, p.moon) > w.NEAR, "a star on the moon");
      });
      for (const spot of [p.moon, ...p.clouds]) assert.ok(spot.every((v) => v >= 0 && v <= 1));
      assert.equal(p.by.length, count);
      const mine = [0, 1].map((seat) => p.by.filter((b) => b === seat).length);
      assert.deepEqual(mine, round === 1 ? [0, w.SOLO] : round === 2 ? [w.SOLO, 0] : [w.DUO, w.DUO]);
      assert.ok(p.lines.length >= count - 1);
      for (const line of p.lines) assert.ok(line.length === 2 && line[0] !== line[1] && line.every((i) => Number.isInteger(i) && i >= 0 && i < count), `line ${line}`);
      assert.equal(new Set(p.lines.flat()).size, count, "every star is part of the figure");
      names.push(p.name);
      skies++;
    }
  }
  const of = (game) => names.slice([1, 2, 3, 4, 7].indexOf(game) * 3, [1, 2, 3, 4, 7].indexOf(game) * 3 + 3);
  for (const game of [1, 2, 3, 4, 7]) assert.notEqual(of(game)[0], of(game)[1], "rounds 1 and 2 show different figures");
  for (const [a, b] of [[1, 2], [2, 3], [3, 4]]) {
    assert.ok(!of(b).slice(0, 2).some((name) => of(a).slice(0, 2).includes(name)), `${room}: playing again repeats a small figure`);
    assert.notEqual(of(a)[2], of(b)[2], "playing again repeats the big figure");
  }
}

// ---------------------------------------------------------------- hand made states
const room = "hand";
const both = w.setReady(w.setReady(w.newWindows(), 0, "กรุงเทพ"), 1, "โตเกียว");
assert.equal(w.roundOf(w.newWindows()), 0);
assert.equal(w.roundOf(w.setReady(w.newWindows(), 1, "")), 0);
assert.equal(w.roundOf(both), 1);
assert.equal(w.setReady(both, 0, "ที่อื่น"), both, "a city is written once");

/** hangs `need` stars of the box for this seat, exactly where they are wanted */
function hangAll(r, s, seat, round) {
  const p = w.puzzleFor(r, s.game, round);
  p.stars.forEach((star, i) => { if (p.by[i] === seat) s = w.hangStar(r, s, seat, round, star.kind, star.at); });
  return s;
}
const solve = (r, s, seat, round) => w.finishSky(r, hangAll(r, s, seat, round), seat, round);

// limits, round 1
const p1 = w.puzzleFor(room, 1, 1), wrongKinds = all.filter((k) => !p1.stars.some((s) => s.kind === k));
assert.equal(w.viewFor(room, both, 1, 1).box.length, 8, "alone, the box holds every kind");
assert.equal(w.hangStar(room, both, 0, 1, 0, [0.5, 0.5]), both, "the teller cannot hang");
assert.equal(w.takeStar(room, both, 0, 1, 0), both);
assert.equal(w.finishSky(room, both, 0, 1), both);
for (const round of [2, 3]) for (const seat of [0, 1]) {
  assert.equal(w.hangStar(room, both, seat, round, 0, [0.5, 0.5]), both, "not that round yet");
  assert.equal(w.finishSky(room, both, seat, round), both);
}
assert.equal(w.hangStar(room, w.newWindows(), 1, 1, 0, [0.5, 0.5]).skies[1][0].v, 0, "not in the lobby");
for (const kind of [-1, 8, 99, 1.5, NaN]) assert.equal(w.hangStar(room, both, 1, 1, kind, [0.5, 0.5]), both, `kind ${kind}`);
for (const kind of [-1, 8, 99, 1.5, NaN, 0]) assert.equal(w.takeStar(room, both, 1, 1, kind), both, `take ${kind}`);
for (const at of [[NaN, 0.5], [0.5, Infinity], [-Infinity, 0.5]]) assert.equal(w.hangStar(room, both, 1, 1, 0, at), both, `at ${at}`);
let s = w.hangStar(room, both, 1, 1, 0, [-3, 7]);
assert.deepEqual(skyOf(s, 1, 1).spots[0], [0.07, 0.93], "outside the sky is pulled to the edge");
assert.equal(skyOf(s, 1, 1).v, 1);
assert.equal(w.hangStar(room, s, 1, 1, 0, [-9, 9]), s, "the same place again changes nothing");
assert.equal(w.finishSky(room, s, 1, 1), s, "one star is not enough");
for (const k of [1, 2, 3, 4]) s = w.hangStar(room, s, 1, 1, k, [0.1 * k + 0.2, 0.5]);
assert.equal(w.viewFor(room, s, 1, 1).hung, 5);
assert.equal(w.hangStar(room, s, 1, 1, 5, [0.5, 0.5]), s, "a sixth star does not go up");
assert.notEqual(w.hangStar(room, s, 1, 1, 4, [0.5, 0.2]), s, "a hung star still moves when the sky is full");
s = w.takeStar(room, s, 1, 1, 4);
assert.equal(skyOf(s, 1, 1).spots[4], null);
assert.equal(w.viewFor(room, s, 1, 1).hung, 4);
assert.equal(w.finishSky(room, s, 1, 1), s);
s = w.hangStar(room, s, 1, 1, 5, [0.5, 0.5]);
assert.equal(skyOf(s, 0, 1).v, 0, "nobody writes the other one's sky");
const done = w.finishSky(room, s, 1, 1);
assert.equal(w.roundOf(done), 2);
for (const after of [w.hangStar(room, done, 1, 1, 0, [0.5, 0.5]), w.takeStar(room, done, 1, 1, 0), w.finishSky(room, done, 1, 1), w.hangStar(room, done, 1, 2, 0, [0.5, 0.5])])
  assert.equal(after, done, "a finished round stays as it is");

// screenFor: every round, every value of passed, all three places to start
{
  const PASSED = Array.from({ length: w.LAST_STEP + 1 }, (_, i) => i);
  assert.equal(w.LAST_STEP, 17);
  assert.equal(w.OVER, 10);
  const show = (round, passed, from) => {
    const { screen, step } = w.screenFor(round, passed, from);
    return `${screen.at}${screen.round ?? ""}:${step}`;
  };
  /** the screens tapped through, in order; the walk leads straight to the hug */
  const tapped = [null, "briefing1", "reveal1", "briefing2", "reveal2", "briefing3", "reveal3", "sky", "briefing4", "reveal4", "briefing5", "reveal5", "briefing6", "reveal6", "album", "briefing7", "reveal7", "briefing8"];
  /** per round: the first screen still worth showing to somebody who has passed nothing, and the last one before playing */
  const late = { 4: [6, 8], 5: [9, 10], 6: [11, 12], 7: [13, 15], 8: [16, 17], 9: [18, 17] };
  const span = { 1: { 1: [1, 1], 2: [2, 3], 3: [4, 5], ...late }, 2: { ...late, 4: [8, 8] }, 3: { 7: [15, 15], 8: [16, 17], 9: [18, 17] } };
  for (const from of [1, 2, 3]) {
    for (const passed of PASSED) {
      assert.equal(show(0, passed, from), "lobby:0");
      assert.equal(show(w.OVER, passed, from), "ending:17");
    }
    for (const [key, [first, to]] of Object.entries(span[from])) {
      const round = Number(key);
      for (const passed of PASSED) {
        const step = Math.max(passed + 1, first);
        assert.equal(show(round, passed, from), step > to ? `play${round}:${to}` : `${tapped[step]}:${step}`, `screenFor(${round}, ${passed}, ${from})`);
      }
      // tapping through always moves forward and ends at the game, also when storage is refused and `passed` starts at 0
      let at = 0;
      for (let hops = 0; w.screenFor(round, at, from).screen.at !== "play"; hops++) {
        const { step } = w.screenFor(round, at, from);
        assert.ok(step > at && hops < 5, `screenFor(${round}, ${at}, ${from}) does not move on`);
        at = step;
      }
    }
  }
  assert.equal(show(1, 0), show(1, 0, 1), "stage 1 is where a game starts unless told otherwise");
}

// scoring at and just beyond NEAR, strays, missing
{
  const p = w.puzzleFor(room, 1, 1);
  // towards the middle, so nothing is clamped
  const off = (at, d) => [at[0] + (at[0] < 0.5 ? d : -d), at[1]];
  let t = both;
  const [a, b, c, d] = p.stars;
  t = w.hangStar(room, t, 1, 1, a.kind, off(a.at, w.NEAR - 0.001));
  t = w.hangStar(room, t, 1, 1, b.kind, off(b.at, w.NEAR + 0.002));
  t = w.hangStar(room, t, 1, 1, c.kind, c.at);
  t = w.hangStar(room, t, 1, 1, wrongKinds[0], d.at);
  t = w.hangStar(room, t, 1, 1, wrongKinds[1], [0.5, 0.5]);
  t = w.finishSky(room, t, 1, 1);
  assert.equal(w.roundOf(t), 2);
  const r = w.resultFor(room, t, 1);
  assert.deepEqual(r.right, [true, false, true, false, false]);
  assert.equal(r.score, 2);
  assert.equal(r.put[3], null, "another kind in the right place is not that star");
  assert.equal(r.put[4], null);
  assert.deepEqual(r.strays.map((x) => x.kind).sort(), wrongKinds.slice(0, 2).sort());
  assert.deepEqual(r.puzzle, p);
  const clean = w.resultFor(room, solve(room, both, 1, 1), 1);
  assert.deepEqual([clean.score, clean.strays.length], [5, 0]);
  const two = solve(room, solve(room, both, 1, 1), 0, 2);
  assert.equal(w.resultFor(room, two, 2).score, 5);
  assert.equal(w.roundOf(two), 3);

  // round 3, both at once
  const p3 = w.puzzleFor(room, 1, 3);
  for (const seat of [0, 1]) {
    const view = w.viewFor(room, two, seat, 3);
    assert.deepEqual(view.box, p3.stars.filter((_, i) => p3.by[i] === seat).map((x) => x.kind).sort((x, y) => x - y));
    assert.deepEqual(view.tell, p3.stars.filter((_, i) => p3.by[i] !== seat));
    assert.deepEqual([view.need, view.other.need], [w.DUO, w.DUO]);
    const notMine = view.tell[0].kind;
    assert.equal(w.hangStar(room, two, seat, 3, notMine, [0.5, 0.5]), two, "round 3: only your own kinds");
  }
  const first = solve(room, two, 0, 3);
  assert.equal(w.roundOf(first), 3, "one finished is not over");
  assert.equal(w.hangStar(room, first, 0, 3, w.viewFor(room, two, 0, 3).box[0], [0.5, 0.5]), first);
  assert.equal(w.viewFor(room, first, 1, 3).other.done, true);
  const over = solve(room, first, 1, 3);
  assert.equal(w.roundOf(over), 4);
  assert.deepEqual([w.resultFor(room, over, 3).score, w.resultFor(room, over, 3).strays.length], [8, 0]);
  assert.equal(solve(room, over, 0, 3), over);
  const again = w.newWindows(2);
  assert.equal(w.mergeWindows(over, again), again, "playing again replaces the old game");
  assert.equal(w.mergeWindows(again, over), again, "and a late message from it changes nothing");
}

// ---------------------------------------------------------------- what one phone may show
{
  const marks = [0.111, 0.222, 0.333, 0.444, 0.555, 0.666, 0.777, 0.888];
  for (let n = 0; n < 100; n++) {
    const r = `view${n}`;
    for (const round of [1, 2, 3]) {
      let t = both;
      if (round > 1) t = solve(r, t, 1, 1);
      if (round > 2) t = solve(r, t, 0, 2);
      const p = w.puzzleFor(r, 1, round);
      for (const seat of [0, 1]) {
        const view = w.viewFor(r, t, seat, round), json = JSON.stringify(view);
        const wanted = p.stars.filter((_, i) => p.by[i] === seat);
        for (const star of wanted) assert.ok(!json.includes(JSON.stringify(star.at)), `${r} round ${round}: the hanger can see where ${star.kind} belongs`);
        if (round < 3 && wanted.length) assert.deepEqual(view.tell, [], "a hanger is told nothing");
        assert.deepEqual(view.tell, p.stars.filter((_, i) => p.by[i] !== seat));
        if (!wanted.length) assert.deepEqual(view.box, []);
      }
      // the other one hangs at places that cannot be mistaken for anything else
      for (const seat of [0, 1]) {
        const other = 1 - seat, box = w.viewFor(r, t, other, round).box, need = w.viewFor(r, t, other, round).need;
        if (!box.length) continue;
        let u = t;
        for (let i = 0; i < need; i++) u = w.hangStar(r, u, other, round, box[i], [marks[i], marks[7 - i]]);
        const view = w.viewFor(r, u, seat, round);
        assert.equal(view.other.hung, need);
        assert.deepEqual(Object.keys(view.other).sort(), ["done", "hung", "need"], "a number, never where");
        const json = JSON.stringify({ ...view, tell: [] });
        for (const m of marks) assert.ok(!json.includes(String(m)), "the other one's positions are on this phone's view");
      }
    }
  }
}

// ---------------------------------------------------------------- stage 2: what is dealt
const POSTS = [4, 5, 6];
/** [round, seat] of the four letters of a game */
const LETTERS = [[4, 0], [5, 1], [6, 0], [6, 1]];
const keys = w.FACTS.map((f) => f.key);
let dealt = 0;
{
  assert.equal(keys.length, 9);
  for (const f of w.FACTS) {
    assert.equal(new Set(f.words).size, w.CHOICES);
    for (const line of f.lines) assert.equal(line.split("___").length, 2, `one blank in ${line}`);
  }
  // how often the right word sits at each place, and how often a photo gives away the other letter of round 6
  const place = [0, 0, 0, 0], value = [0, 0, 0, 0];
  let same = 0, pairs = 0;
  for (let n = 0; n < 500; n++) {
    const room = `post${n}`;
    for (const game of [1, 2, 9]) {
      const facts = [], sentences = [], byes = [];
      for (const [i, [round, seat]] of LETTERS.entries()) {
        const post = w.postFor(room, game, round, seat);
        assert.deepEqual(w.postFor(room, game, round, seat), post, "both phones get the same letter");
        assert.equal(post.blanks.length, i < 2 ? w.LONG : w.SHORT);
        assert.equal(new Set(post.blanks.map((b) => b.fact)).size, post.blanks.length, "a fact twice in one letter");
        assert.deepEqual(Object.keys(post.photo).sort(), [...keys, "brownScarf", "held", "sleeper"].sort());
        assert.ok(Object.values(post.photo).every((v) => Number.isInteger(v) && v >= 0 && v < w.CHOICES));
        assert.notEqual(post.photo.sleeper, post.photo.thief);
        assert.notEqual(post.photo.brownScarf, post.photo.scarf);
        assert.notEqual(post.photo.held, post.photo.left);
        for (const blank of post.blanks) {
          assert.deepEqual(Object.keys(blank).sort(), ["after", "before", "fact", "options"], "a blank holds no answer");
          assert.deepEqual([...blank.options].sort(), [0, 1, 2, 3], "all four words are on offer");
          assert.ok(w.FACTS[blank.fact].lines.includes(`${blank.before}___${blank.after}`));
          place[blank.options.indexOf(post.photo[keys[blank.fact]])]++;
          value[post.photo[keys[blank.fact]]]++;
          facts.push(blank.fact);
          sentences.push(`${blank.before}___${blank.after}`);
        }
        byes.push(post.bye);
        dealt++;
      }
      assert.equal(sentences.length, 18);
      assert.equal(new Set(sentences).size, 18, `${room}:${game}: a sentence twice in one game`);
      assert.deepEqual([...facts].sort(), [...keys.keys(), ...keys.keys()].sort(), "every fact is asked twice");
      assert.equal(new Set(byes).size, 4);
      for (const [seat, other] of [[0, 1], [1, 0]]) {
        const mine = w.postFor(room, game, 6, seat), seen = w.postFor(room, game, 6, other).photo;
        for (const { fact } of mine.blanks) { pairs++; if (seen[keys[fact]] === mine.photo[keys[fact]]) same++; }
      }
    }
  }
  for (const counts of [place, value]) {
    const total = counts.reduce((a, b) => a + b);
    for (const c of counts) assert.ok(c / total > 0.22 && c / total < 0.28, `the answer can be guessed: ${counts}`);
  }
  assert.ok(same / pairs > 0.22 && same / pairs < 0.28, `the photo in hand tells about your own letter: ${same / pairs}`);
}

// ---------------------------------------------------------------- stage 2: by hand
const from2 = (game = 1) => w.setReady(w.setReady(w.newWindows(game, 2), 0, "กรุงเทพ"), 1, "โตเกียว");
/** `choose(right, blank)` picks the word for each blank */
function fillAll(r, s, seat, round, choose = (right) => right) {
  const { photo, blanks } = w.postFor(r, s.game, round, seat);
  blanks.forEach((b, i) => { s = w.fillWord(s, seat, round, i, choose(photo[keys[b.fact]], b)); });
  return s;
}
const post = (r, s, seat, round, choose) => w.sendLetter(fillAll(r, s, seat, round, choose), seat, round);
{
  const start = from2();
  assert.equal(w.roundOf(start), 4);
  assert.equal(w.roundOf(w.newWindows(1, 2)), 0);
  assert.equal(w.hangStar(room, start, 1, 1, 0, [0.5, 0.5]), start, "no stars after skipping them");
  assert.equal(w.fillWord(both, 0, 4, 0, 1), both, "no letters during the stars");
  assert.equal(w.fillWord(w.newWindows(1, 2), 0, 4, 0, 1).letters[0][0].v, 0, "not in the lobby");
  assert.equal(w.fillWord(start, 1, 4, 0, 1), start, "the one with the photo cannot write");
  assert.equal(w.sendLetter(start, 1, 4), start);
  for (const round of [5, 6]) for (const seat of [0, 1]) {
    assert.equal(w.fillWord(start, seat, round, 0, 1), start, "not that round yet");
    assert.equal(w.sendLetter(start, seat, round), start);
  }
  for (const blank of [-1, w.LONG, 99, 1.5, NaN]) assert.equal(w.fillWord(start, 0, 4, blank, 1), start, `blank ${blank}`);
  for (const word of [-1, w.CHOICES, 1.5, NaN, null, undefined, "1"]) assert.equal(w.fillWord(start, 0, 4, 0, word), start, `word ${word}`);
  let s = w.fillWord(start, 0, 4, 0, 1);
  assert.deepEqual([s.letters[0][0].v, s.letters[0][0].words], [1, [1, null, null, null, null]]);
  assert.equal(w.fillWord(s, 0, 4, 0, 1), s, "the same word again changes nothing");
  s = w.fillWord(s, 0, 4, 0, 2);
  assert.equal(s.letters[0][0].words[0], 2, "a word can be changed");
  for (const i of [1, 2, 3]) s = w.fillWord(s, 0, 4, i, 0);
  assert.equal(w.sendLetter(s, 0, 4), s, "one blank is still empty");
  s = w.fillWord(s, 0, 4, 4, 3);
  assert.deepEqual([w.postView(room, s, 0, 4).filled, w.postView(room, s, 1, 4).other.filled, w.postView(room, s, 1, 4).filled], [5, 5, 0]);
  const sent = w.sendLetter(s, 0, 4);
  assert.equal(w.roundOf(sent), 5);
  for (const after of [w.fillWord(sent, 0, 4, 0, 0), w.sendLetter(sent, 0, 4), w.fillWord(sent, 0, 5, 0, 0)]) assert.equal(after, sent, "a sent letter stays");

  const six = post(room, sent, 1, 5);
  assert.equal(w.roundOf(six), 6);
  const one = post(room, six, 0, 6);
  assert.equal(w.roundOf(one), 6, "one letter is not the end");
  assert.equal(w.fillWord(one, 0, 6, 0, 0), one);
  assert.equal(w.postView(room, one, 1, 6).other.done, true);
  const over = post(room, one, 1, 6);
  assert.equal(w.roundOf(over), 7);
  assert.equal(post(room, over, 0, 6), over);
  assert.equal(w.postResults(room, over, 4).length, 1);
  assert.equal(w.postResults(room, over, 5)[0].by, 1);
  assert.deepEqual(w.postResults(room, over, 6).map((r) => r.by), [0, 1]);
  const again = w.newWindows(2, 2);
  assert.equal(w.mergeWindows(over, again), again);
  assert.equal(w.mergeWindows(again, over), again);
  assert.equal(w.roundOf(from2(2)), 4, "another game starts with stage 2 again");

  // both stages in a row
  let all = solve(room, solve(room, both, 1, 1), 0, 2);
  all = solve(room, solve(room, all, 0, 3), 1, 3);
  assert.equal(w.roundOf(all), 4);
  all = post(room, post(room, all, 0, 4), 1, 5);
  all = post(room, post(room, all, 0, 6), 1, 6);
  assert.equal(w.roundOf(all), 7);
  const scores = POSTS.flatMap((round) => w.postResults(room, all, round)).map((r) => [r.score, r.lines.length]);
  assert.deepEqual(scores, [[5, 5], [5, 5], [4, 4], [4, 4]]);
  for (const round of POSTS) for (const r of w.postResults(room, all, round)) assert.deepEqual(r.told, r.photo, "a right letter draws the very same photo");
}

// where to start travels with the state
{
  const opener = w.newWindows(1, 2), guest = w.newWindows();
  const heard = w.mergeWindows(guest, wire(opener));
  assert.equal(heard.from, 2);
  assert.notEqual(heard, guest);
  assert.equal(w.mergeWindows(opener, wire(guest)), opener, "the guest's 1 is not news");
  assert.equal(w.mergeWindows(heard, wire(opener)), heard);
  const early = w.setReady(guest, 1, "x");
  const merged = w.mergeWindows(w.setReady(opener, 0, "y"), wire(early));
  assert.deepEqual([merged.from, w.roundOf(merged)], [2, 4]);
  assert.deepEqual(w.mergeWindows(early, wire(w.setReady(opener, 0, "y"))), merged);
}

// the reveal: wrong words change the photo, and the misleading things step aside
{
  const hit = { sleeper: 0, brownScarf: 0, held: 0 };
  for (let n = 0; n < 600; n++) {
    const r = `tell${n}`;
    let s = from2();
    const picks = {};
    for (const [round, seat] of LETTERS) {
      const { photo } = w.postFor(r, 1, round, seat);
      const lure = { thief: photo.sleeper, scarf: photo.brownScarf, left: photo.held };
      // the misleading one when there is one, which is the case that has to be tidied
      picks[round * 10 + seat] = [];
      s = post(r, s, seat, round, (right, blank) => {
        const word = lure[keys[blank.fact]] ?? Math.floor(Math.random() * w.CHOICES);
        picks[round * 10 + seat].push(word);
        return word;
      });
    }
    assert.equal(w.roundOf(s), 7);
    for (const round of POSTS) for (const result of w.postResults(r, s, round)) {
      const { blanks, photo } = w.postFor(r, 1, round, result.by), mine = picks[round * 10 + result.by];
      const asked = new Set(blanks.map((b) => keys[b.fact]));
      blanks.forEach((b, i) => {
        const key = keys[b.fact];
        assert.equal(result.told[key], mine[i]);
        assert.deepEqual(result.lines[i], { before: b.before, after: b.after, got: w.wordOf(b.fact, mine[i]), asked: w.wordOf(b.fact, photo[key]), right: mine[i] === photo[key] });
      });
      for (const key of keys) if (!asked.has(key)) assert.equal(result.told[key], photo[key], `${key} changed although nobody wrote it`);
      assert.equal(result.score, result.lines.filter((l) => l.right).length);
      for (const [lure, fact] of [["sleeper", "thief"], ["brownScarf", "scarf"], ["held", "left"]]) {
        assert.notEqual(result.told[lure], result.told[fact], `${r}: ${lure} is the same as ${fact} in the told photo`);
        if (result.told[fact] === photo[lure]) hit[lure]++;
        else assert.equal(result.told[lure], photo[lure], "nothing moves without need");
      }
      assert.deepEqual(result.photo, photo);
    }
  }
  assert.ok(Object.values(hit).every((n) => n > 50), "the collisions were tried");
}

// ---------------------------------------------------------------- what one phone may show in stage 2
for (let n = 0; n < 150; n++) {
  const r = `hide${n}`;
  let s = from2();
  for (const round of POSTS) {
    for (const seat of [0, 1]) {
      const other = 1 - seat, writes = round === 6 || seat === round - 4, looks = round === 6 || other === round - 4;
      const view = w.postView(r, s, seat, round), json = JSON.stringify(view);
      assert.equal(view.photo !== null, looks);
      assert.equal(view.letter !== null, writes);
      if (looks) assert.deepEqual(view.photo, w.postFor(r, 1, round, other).photo);
      else assert.ok(!json.includes("sleeper") && !json.includes('"weather"'), "the writer's view holds a photo");
      if (writes) {
        assert.deepEqual(view.letter, { hello: w.helloTo(s.cities[other]), blanks: w.postFor(r, 1, round, seat).blanks, bye: w.postFor(r, 1, round, seat).bye });
        assert.equal(view.need, round === 6 ? w.SHORT : w.LONG);
      } else {
        assert.deepEqual([view.words, view.filled, view.need, view.done], [[], 0, 0, false]);
        assert.ok(!json.includes('"blanks"') && !json.includes('"options"'), "the looker's view holds the letter");
      }
      // whatever the other one has written shows up as a number only
      if (looks) {
        const filled = w.fillWord(w.fillWord(s, other, round, 0, 3), other, round, 1, 2), after = w.postView(r, filled, seat, round);
        assert.deepEqual(after.other, { need: round === 6 ? w.SHORT : w.LONG, filled: 2, done: false });
        assert.deepEqual({ ...after, other: null }, { ...view, other: null });
      }
    }
    for (const seat of round === 6 ? [] : [round - 4]) s = post(r, s, seat, round);
  }
}

// ---------------------------------------------------------------- stage 3: the planks
const from3 = (game = 1) => w.setReady(w.setReady(w.newWindows(game, 3), 0, "กรุงเทพ"), 1, "โตเกียว");
const atPlanks = (game = 1) => w.arrive(w.arrive(from3(game), 0, 7, 1000), 1, 7, 2000);
/** the face each seat has to press now, as the OTHER phone shows it */
const wanted = (r, s, now) => [w.planksView(r, s, 1, now).tell, w.planksView(r, s, 0, now).tell];
/** all six pairs; `how(pair)` may spoil one */
function plank(r, s, how = () => ({})) {
  let t = 10_000;
  for (let i = 0; i < w.PLANKS; i++, t += 5000) {
    const asked = wanted(r, s, t), { gap = 100, wrong = -1 } = how(i);
    for (const seat of [0, 1]) s = w.pressFace(s, seat, (asked[seat] + (wrong === seat ? 1 : 0)) % 6, t + seat * gap);
  }
  return s;
}
{
  const s = from3();
  assert.equal(w.roundOf(s), 7);
  assert.equal(w.planksView(room, s, 0, 5000).now, "waiting");
  assert.equal(w.planksView(room, s, 0, 5000).tell, null, "no face before both are there");
  assert.equal(w.pressFace(s, 0, 1, 5000), s);
  const one = w.arrive(s, 0, 7, 1000);
  assert.equal(w.arrive(one, 0, 7, 9000), one, "arriving counts once, a reload changes nothing");
  assert.equal(w.pressFace(one, 0, 1, 5000), one, "alone nothing can be pressed");
  assert.equal(w.arrive(one, 1, 8, 9000), one, "not the walk yet");
  assert.equal(w.arrive(both, 0, 7, 1000), both);
  const on = atPlanks();
  for (const face of [-1, 6, 1.5, NaN, null, undefined]) assert.equal(w.pressFace(on, 0, face, 5000), on, `face ${face}`);
  const asked = wanted(room, on, 5000);
  const pressed = w.pressFace(on, 0, asked[0], 5000);
  assert.equal(w.pressFace(pressed, 0, (asked[0] + 1) % 6, 5001), pressed, "a press stands");
  assert.equal(w.planksView(room, pressed, 0, 5000).now, "pressed");
  const other = (now) => w.planksView(room, pressed, 1, now);
  assert.deepEqual(other(5000), w.planksView(room, on, 1, 5000), "the other one's press does not show at all at first");
  assert.equal(other(7500).late, false);
  assert.equal(other(7501).late, true);
  assert.equal(other(7501).mine, null);
  const pair = w.pressFace(pressed, 1, asked[1], 5800);
  assert.deepEqual(w.planksOf(room, pair), [{ asked, got: asked, right: [true, true], gap: 800, straight: true }]);
  assert.equal(w.planksOf(room, w.pressFace(pressed, 1, asked[1], 5801))[0].straight, false);
  assert.equal(w.planksOf(room, w.pressFace(pressed, 1, asked[1], 4199))[0].straight, false, "too early is too far apart too");
  // the pair is done at 5800: a double tap, or a press meant for the last pair, does nothing until the rest is over
  assert.equal(w.planksView(room, pair, 0, 6999).now, "rest");
  assert.equal(w.planksView(room, pair, 0, 6999).tell, null);
  for (const seat of [0, 1]) assert.equal(w.pressFace(pair, seat, 0, 6999), pair);
  assert.equal(w.planksView(room, pair, 0, 7000).now, "press");
  assert.notEqual(w.pressFace(pair, 0, 0, 7000), pair);

  const six = plank(room, on, (i) => (i === 1 ? { gap: 801 } : i === 3 ? { wrong: 0 } : i === 4 ? { wrong: 1 } : {}));
  assert.deepEqual(w.planksOf(room, six).map((x) => x.straight), [true, false, true, false, false, true], "a crooked pair stays crooked");
  assert.equal(w.roundOf(six), 8);
  assert.equal(w.planksView(room, six, 0, 1e6).tell, null);
  assert.equal(w.pressFace(six, 0, 0, 1e6), six);
  assert.equal(w.totals(room, six).planks.score, 3);
}
// faces: never the same for both, never the same twice in a row, each as likely, and the own one is nowhere in the view
{
  const count = [0, 0, 0, 0, 0, 0], places = new Set();
  for (let n = 0; n < 300; n++) {
    const r = `face${n}`;
    let s = atPlanks(), before = [-1, -1], t = 10_000;
    for (let i = 0; i < w.PLANKS; i++, t += 5000) {
      const views = [0, 1].map((seat) => w.planksView(r, s, seat, t)), asked = [views[1].tell, views[0].tell];
      assert.notEqual(asked[0], asked[1]);
      for (const seat of [0, 1]) {
        assert.notEqual(asked[seat], before[seat]);
        count[asked[seat]]++;
        assert.deepEqual([...views[seat].buttons].sort(), [0, 1, 2, 3, 4, 5]);
        assert.deepEqual(Object.keys(views[seat]).sort(), ["buttons", "laid", "late", "mine", "now", "pair", "tell"]);
        places.add(`${seat}:${views[seat].buttons.indexOf(0)}`);
      }
      before = asked;
      for (const seat of [0, 1]) s = w.pressFace(s, seat, asked[seat], t);
    }
    assert.ok(w.planksOf(r, s).every((x) => x.straight));
  }
  const total = count.reduce((x, y) => x + y);
  for (const c of count) assert.ok(c / total > 0.14 && c / total < 0.2, `some faces come up more often: ${count}`);
  assert.equal(places.size, 12);
}

// ---------------------------------------------------------------- stage 3: the walk
const atWalk = (r, t = 1e6) => w.arrive(w.arrive(plank(r, atPlanks()), 0, 8, t - 500), 1, 8, t);
/** when waves reach `seat`, as the other phone shows them */
function wavesFor(r, s, seat, until = 60_000) {
  const start = w.walkStart(s), found = new Map();
  for (let t = start; t < start + until; t += 100) for (const wave of w.walkView(r, s, 1 - seat, t).waves) {
    assert.ok(wave.left <= w.WARN && wave.left > -w.WASH);
    found.set(wave.id, t + wave.left);
  }
  return found;
}
const across = (s, seat) => ({ ...s, bridge: s.bridge.map((b, i) => (seat === undefined || i === seat ? { ...b, at: 1, home: true } : b)) });
{
  const s = atWalk(room), start = w.walkStart(s);
  assert.equal(start, 1e6 + w.LEAD);
  const half = w.arrive(plank(room, atPlanks()), 0, 8, 1e6);
  assert.equal(w.walkStart(half), null);
  assert.equal(w.walkView(room, half, 0, 2e6).wait, null);
  assert.deepEqual(w.walkView(room, half, 0, 2e6).waves, []);
  assert.equal(w.stepOn(half, 0, 2e6), half);
  assert.equal(w.walkView(room, s, 0, start - 1000).wait, 1000);
  assert.equal(w.stepOn(s, 0, start - 1), s);
  const going = w.stepOn(s, 1, start);
  assert.equal(w.stepOn(going, 1, start + 500), going, "walking already");
  assert.equal(w.tendWalk(room, going, 1, true, start + 500), going, "nothing happened, nothing to send");
  assert.equal(w.tendWalk(room, s, 1, true, start + 1e6), s, "standing still is safe for ever");
  assert.equal(w.tendWalk(room, going, 0, false, start + 500), going);

  const [[first, arrives], [second, next]] = [...wavesFor(room, s, 1)];
  assert.deepEqual([first, second], [0, 1]);
  const tend = (from, holding, t) => w.tendWalk(room, from, 1, holding, t).bridge[1];
  assert.equal(tend(going, false, arrives).hits, 0, "letting go when the other phone says it hits is safe");
  assert.equal(tend(going, true, arrives + 149).hits, 0);
  const hit = w.tendWalk(room, going, 1, true, arrives + 150), b = hit.bridge[1];
  assert.deepEqual([b.hits, b.wave, b.since, b.home], [1, first, 0, false]);
  assert.ok(Math.abs(b.at - Math.max(0, (arrives + 150 - start) / w.CROSS - w.KNOCK)) < 0.002);
  assert.equal(tend(going, false, arrives + 5000).hits, 1, "a slow frame or a late release cannot slip past");
  assert.equal(tend(w.stepOn(hit, 1, arrives + 200), true, arrives + 700).hits, 1, "the same wave never hits twice");
  assert.equal(tend(w.stepOn(hit, 1, arrives + 200), true, next + 150).hits, 2);
  assert.equal(tend(w.stepOn(s, 1, arrives + 600), true, arrives + 700).hits, 0, "setting off when the wave is all but gone is safe");
  assert.equal(tend(w.stepOn(s, 1, arrives + 300), true, arrives + 700).hits, 1, "setting off into a wave is not");
  assert.equal(tend(w.stepOn(s, 1, next - 100), true, next + 150).at, 0, "nobody is thrown behind home");

  // a page closed mid-step never said it let go: coming back neither counts the time as walking nor meets a wave
  const back = w.letGo(wire(going), 1);
  assert.deepEqual([back.bridge[1].since, back.bridge[1].at, back.bridge[1].hits, back.bridge[1].home], [0, 0, 0, false]);
  assert.equal(w.tendWalk(room, back, 1, false, start + 30_000), back);
  assert.equal(back.bridge[1].v, going.bridge[1].v + 1, "letting go is news for the other phone");
  assert.equal(w.letGo(back, 1), back);
  assert.equal(w.letGo(going, 0), going, "only your own");

  // letting go just short of the middle is not being there
  const nearly = { ...s, bridge: [{ ...s.bridge[0], at: 0.999 }, s.bridge[1]] };
  const short = w.tendWalk(room, w.stepOn(nearly, 0, start), 0, false, start + 12).bridge[0];
  assert.deepEqual([short.at, short.home, short.since], [0.999, false, 0]);
  const made = w.tendWalk(room, w.stepOn(nearly, 0, start), 0, true, start + 100).bridge[0];
  assert.deepEqual([made.at, made.home, made.since], [1, true, 0]);
}
// waves: none missing, room to walk between them, and a pair that warns in time is never hit, even with clocks apart
{
  let least = Infinity, blind = 0, careful = 0;
  for (let n = 0; n < 40; n++) {
    const r = `wave${n}`, s = atWalk(r);
    for (const seat of [0, 1]) {
      const list = [...wavesFor(r, s, seat)];
      assert.ok(list.length >= 10 && list.every(([id], i) => id === i), `a wave is missing in ${r}`);
      for (let i = 1; i < list.length; i++) least = Math.min(least, list[i][1] - list[i - 1][1] - w.WASH);
    }
    // the clocks of the two phones are up to 130 ms apart (plus a frame: the rules forgive 150); each stops and goes on what the other phone shows
    const skew = (n % 2 ? 1 : -1) * ((n * 7) % 131);
    for (const warns of [true, false]) {
      let g = s;
      const start = w.walkStart(g);
      for (let t = start + 150; w.roundOf(g) === 8 && t < start + 200_000; t += 16) for (const seat of [0, 1]) {
        const now = t + seat * skew;
        const go = !warns || !w.walkView(r, g, 1 - seat, t + (1 - seat) * skew).waves.some((x) => x.left <= 0);
        if (go) g = w.stepOn(g, seat, now);
        g = w.tendWalk(r, g, seat, go, now);
        const b = g.bridge[seat];
        assert.ok(b.at >= 0 && b.at <= 1 && (b.home ? b.at === 1 && !b.since : b.at < 1));
      }
      assert.equal(w.roundOf(g), 9, `${r}: the walk never ends`);
      const hits = g.bridge[0].hits + g.bridge[1].hits;
      if (warns) careful += hits; else blind += hits;
    }
  }
  assert.ok(least > 2000, `only ${least} ms between two waves`);
  assert.equal(careful, 0, "a pair that warns in time was hit");
  assert.ok(blind / 40 > 4, "never stopping costs nothing");
}
// home: no more walking, but still a pair of eyes for the other one
{
  const s = across(atWalk(room), 0), start = w.walkStart(s);
  assert.equal(w.stepOn(s, 0, start + 1), s);
  assert.ok(wavesFor(room, s, 1).size > 5);
  assert.deepEqual(w.walkView(room, s, 1, start + 4000).waves, [], "no waves to warn a walker who is home");
}

// ---------------------------------------------------------------- stage 3: the hug, and what it all came to
/** these seats keep holding from `from` to `to`, as their phones would */
function keep(s, seats, from, to) {
  for (let t = from; t <= to; t += 250) for (const seat of seats) s = w.tendHug(s, seat, true, t);
  return s;
}
{
  const walking = atWalk(room);
  assert.equal(w.startHug(walking, 0, 5), walking, "no hug from afar");
  const s = across(walking);
  assert.equal(w.roundOf(s), 9);
  const a = w.startHug(s, 0, 1000);
  assert.equal(w.startHug(a, 0, 1500), a);
  assert.equal(w.tendHug(a, 0, true, 1999), a, "nothing to send yet");
  assert.equal(w.tendHug(a, 0, true, 2000).bridge[0].beat, 2000);
  assert.equal(w.hugLevel(a, 1500), 0, "one alone does nothing");
  // a minute of waiting with the button held still counts
  const patient = keep(a, [0], 1000, 61_000);
  assert.equal(patient.bridge[0].hold, 1000);
  const two = w.startHug(patient, 1, 61_000);
  assert.equal(w.hugLevel(two, 61_000), 0);
  assert.equal(w.hugLevel(two, 61_000 + w.HUG / 2), 0.5);
  const nearly = keep(two, [0, 1], 61_000, 61_000 + w.HUG - 250);
  assert.equal(w.roundOf(nearly), 9);
  const gone = w.tendHug(nearly, 1, false, 63_300);
  assert.equal(w.hugLevel(gone, 63_300), 0, "letting go early starts it over");
  assert.equal(w.hugLevel(w.startHug(gone, 1, 63_400), 63_400), 0);
  const over = keep(two, [1, 0], 61_000, 61_000 + w.HUG);
  assert.equal(w.roundOf(over), w.OVER);
  assert.equal(w.hugLevel(over, 0), 1);
  assert.equal(w.roundOf(w.mergeWindows(two, wire(over))), w.OVER, "one phone that saw the hug is enough");
  for (const act of [w.startHug(over, 0, 9e9), w.tendHug(over, 0, false, 9e9), w.stepOn(over, 0, 9e9), w.tendWalk(room, over, 0, false, 9e9), w.pressFace(over, 0, 0, 9e9), w.arrive(over, 0, 7, 1)])
    assert.equal(act, over, "the game is over");
  // a finished game opened again lets go of old holds, and stays finished
  for (const seat of [0, 1]) assert.equal(w.roundOf(w.letGo(over, seat)), w.OVER);

  // the other phone dropped out while holding and could never say it let go: a hug needs two who are there
  const dead = w.startHug(wire(a), 1, 61_000);
  assert.equal(w.hugLevel(dead, 63_500), 0);
  assert.equal(w.roundOf(keep(dead, [1], 61_000, 70_000)), 9, "hugged by oneself");
  // a last renewal 4 s old no longer counts
  const edge = w.startHug(a, 1, 4000);
  assert.ok(w.hugLevel(edge, 4999) > 0);
  assert.equal(w.hugLevel(edge, 5000), 0);
  // coming back after a reload lets go of the old hold
  const fresh = w.letGo(wire(a), 0);
  assert.deepEqual([fresh.bridge[0].hold, fresh.bridge[0].v], [0, a.bridge[0].v + 1]);
  assert.equal(w.letGo(fresh, 0), fresh);

  assert.deepEqual(w.totals(room, over), { stars: null, words: null, planks: { score: 6, of: 6 }, hits: 0 });
  assert.equal(w.newWindows(2, 3).bridge[0].v, 0);
  assert.equal(w.roundOf(from3(2)), 7, "another game starts with the bridge again");

  // the three stages in a row, and the numbers at the end
  let all = solve(room, solve(room, both, 1, 1), 0, 2);
  all = solve(room, solve(room, all, 0, 3), 1, 3);
  all = post(room, post(room, post(room, post(room, all, 0, 4), 1, 5), 0, 6), 1, 6);
  assert.equal(w.roundOf(all), 7);
  all = plank(room, w.arrive(w.arrive(all, 0, 7, 1000), 1, 7, 2000));
  assert.equal(w.roundOf(all), 8);
  assert.deepEqual(w.totals(room, all), { stars: { score: 18, of: 18 }, words: { score: 18, of: 18 }, planks: { score: 6, of: 6 }, hits: 0 });
  const skipped = plank(room, w.arrive(w.arrive(post(room, post(room, post(room, post(room, from2(), 0, 4), 1, 5), 0, 6), 1, 6), 0, 7, 1), 1, 7, 2));
  assert.deepEqual([w.totals(room, skipped).stars, w.totals(room, skipped).words], [null, { score: 18, of: 18 }]);
}
// where to start, merged in any order
{
  const states = [w.newWindows(), w.newWindows(1, 2), w.newWindows(1, 3)];
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]])
    assert.equal(w.mergeWindows(w.mergeWindows(states[i], wire(states[j])), wire(states[k])).from, 3, `from ${i}${j}${k}`);
  assert.equal(w.mergeWindows(states[2], wire(states[0])), states[2]);
}

// ---------------------------------------------------------------- junk from the network or storage
{
  const full = solve(room, both, 1, 1);
  assert.deepEqual(wire(full), full);
  const edit = (change) => { const c = structuredClone(full); change(c); return c; };
  const bad = [null, undefined, 3, "x", true, [], {}, () => {},
    edit((c) => (c.game = 0)), edit((c) => (c.game = 1.5)), edit((c) => (c.game = "1")), edit((c) => (c.game = NaN)), edit((c) => (c.game = 10000)),
    edit((c) => (c.ready = null)), edit((c) => (c.cities = "bkk")), edit((c) => (c.skies = {})), edit((c) => (c.skies = [])),
    edit((c) => (c.skies = [null, null])), edit((c) => (c.skies[1] = [c.skies[1][0]])), edit((c) => (c.skies[0][0] = null)), edit((c) => (c.skies[0][0] = 7)),
    edit((c) => (c.skies[0][0].v = -1)), edit((c) => (c.skies[0][0].v = 0.5)), edit((c) => (c.skies[0][0].v = 1e7)), edit((c) => (c.skies[0][0].v = "1")),
    edit((c) => (c.skies[0][0].spots = c.skies[0][0].spots.slice(1))), edit((c) => c.skies[0][0].spots.push(null)), edit((c) => (c.skies[0][0].spots = "abcdefgh")),
    ...[[NaN, 0.5], [0.5, -0.1], [1.01, 0.5], [0.5], [0.5, 0.5, 0.5], ["0.5", 0.5], {}, 0, false, undefined, [0.5, Infinity], [0.5, null]]
      .map((spot) => edit((c) => (c.skies[0][0].spots[2] = spot))),
  ];
  for (const [i, value] of bad.entries()) assert.equal(w.normalizeWindows(value), null, `junk #${i} was accepted: ${JSON.stringify(value)}`);

  const dirty = edit((c) => {
    c.extra = "x";
    c.cities = ["  เชียง   ใหม่  \n" + "ก".repeat(100), { toString: () => "boom" }];
    c.ready = [1, "true"];
    c.skies[0][0].done = "yes";
    c.skies[0][0].secret = 1;
  });
  const cleaned = w.normalizeWindows(dirty);
  assert.ok(cleaned.cities[0].startsWith("เชียง ใหม่ ก") && cleaned.cities[0].length <= w.CITY_MAX);
  assert.equal(cleaned.cities[1], "");
  assert.deepEqual(cleaned.ready, [false, false]);
  assert.equal(cleaned.skies[0][0].done, false);
  assert.ok(!("extra" in cleaned) && !("secret" in cleaned.skies[0][0]));
  assert.deepEqual(wire(cleaned), cleaned, "its own output passes unchanged");
  cleaned.skies[1][0].spots[w.puzzleFor(room, 1, 1).stars[0].kind][0] = 0;
  assert.notEqual(dirty.skies[1][0].spots[w.puzzleFor(room, 1, 1).stars[0].kind][0], 0, "the output is a copy");
  const polluted = w.normalizeWindows(JSON.parse(`{"__proto__":{"polluted":1},"game":1,"ready":[true,true],"cities":["__proto__","constructor"],"skies":${JSON.stringify(full.skies)}}`));
  assert.ok(polluted && !("polluted" in polluted) && ({}).polluted === undefined);

  // city names, long ones too: what one phone keeps is what the other one gets
  const posted = post(room, from2(), 0, 4);
  assert.deepEqual(wire(posted), posted);
  const spoil = (change) => { const c = structuredClone(posted); change(c); return c; };
  const junk = [
    spoil((c) => (c.letters = null)), spoil((c) => (c.letters = {})), spoil((c) => (c.letters = [])), spoil((c) => (c.letters = [null, null])),
    spoil((c) => (c.letters[1] = [c.letters[1][0]])), spoil((c) => (c.letters[0][0] = null)), spoil((c) => c.letters[0][0].words.push(0)),
    spoil((c) => c.letters[0][1].words.push(0)), spoil((c) => (c.letters[0][0].words = "abcde")),
    spoil((c) => (c.letters[0][0].v = -1)), spoil((c) => (c.letters[0][0].v = 1.5)), spoil((c) => (c.letters[0][0].v = 1e7)),
    ...[-1, 4, 1.5, "1", {}, false, NaN].map((word) => spoil((c) => (c.letters[0][0].words[2] = word))),
  ];
  for (const [i, value] of junk.entries()) assert.equal(w.normalizeWindows(value), null, `letter junk #${i} was accepted`);
  const odd = w.normalizeWindows(spoil((c) => { c.from = "2"; c.letters[0][0].done = 1; c.letters[0][0].extra = 1; }));
  assert.deepEqual([odd.from, odd.letters[0][0].done, "extra" in odd.letters[0][0]], [1, false, false]);
  const copy = w.normalizeWindows(posted);
  copy.letters[0][0].words[0] = null;
  assert.notEqual(posted.letters[0][0].words[0], null, "the letters are copied");

  // the bridge
  const built = w.startHug(across(atWalk(room)), 0, 5000);
  assert.deepEqual(wire(built), built);
  const dent = (change) => { const c = structuredClone(built); change(c.bridge[0], c); return c; };
  const bad3 = [
    dent((b, c) => (c.bridge = null)), dent((b, c) => (c.bridge = {})), dent((b, c) => (c.bridge = [])), dent((b, c) => (c.bridge = [b])), dent((b, c) => (c.bridge[1] = null)),
    dent((b) => (b.v = -1)), dent((b) => (b.v = 1.5)), dent((b) => (b.on = [1])), dent((b) => (b.on = [-1, 0])), dent((b) => (b.on = ["1", 0])),
    dent((b) => (b.picks = [])), dent((b) => b.picks.push(null)), dent((b) => (b.picks[0] = { face: 6, at: 5 })), dent((b) => (b.picks[0] = { face: "1", at: 5 })),
    dent((b) => (b.picks[0] = { face: 1, at: 0 })), dent((b) => (b.picks[0] = { face: 1 })), dent((b) => (b.picks[0] = 0)),
    dent((b) => (b.at = 1.01)), dent((b) => (b.at = NaN)), dent((b) => (b.since = -1)), dent((b) => (b.since = Infinity)), dent((b) => (b.hits = -1)),
    dent((b) => (b.wave = -2)), dent((b) => (b.wave = 0.5)), dent((b) => (b.hold = "5")), dent((b) => (b.beat = -1)), dent((b) => delete b.beat),
  ];
  for (const [i, value] of bad3.entries()) assert.equal(w.normalizeWindows(value), null, `bridge junk #${i} was accepted`);
  const strange = w.normalizeWindows(dent((b, c) => { b.home = 1; b.hugged = "yes"; b.extra = 1; c.from = "3"; }));
  assert.deepEqual([strange.from, strange.bridge[0].home, strange.bridge[0].hugged, "extra" in strange.bridge[0]], [1, false, false, false]);
  const own = w.normalizeWindows(built);
  own.bridge[0].picks[0].face = 9;
  own.bridge[0].on[0] = 9;
  assert.ok(built.bridge[0].picks[0].face !== 9 && built.bridge[0].on[0] !== 9, "the bridge is copied");

  // rooms saved before stage 3, at any point of the game
  for (const saved of [w.newWindows(), w.newWindows(2, 2), full, posted]) {
    const before = structuredClone(saved);
    delete before.bridge;
    assert.deepEqual(wire(before), saved);
    assert.equal(w.mergeWindows(saved, wire(before)), saved);
  }

  // a room saved, or a phone still running, from before stage 2
  const old = structuredClone(full);
  delete old.letters;
  delete old.bridge;
  delete old.from;
  assert.deepEqual(wire(old), full);
  assert.equal(w.mergeWindows(full, wire(old)), full);

  const names = ["", "   ", "กรุงเทพมหานครอมรรัตนโกสินทร์", "a".repeat(19) + " bbb", "a".repeat(19) + "😀", "Llanfairpwllgwyngyll Gogerychwyrndrobwll", "  โอ  ซา กา  ", "x\n\ty"];
  for (const name of names) {
    const once = w.cleanCity(name);
    assert.ok([...once].length <= w.CITY_MAX, `too long: ${JSON.stringify(once)}`);
    assert.equal(w.cleanCity(once), once, `cleanCity changes its own output for ${JSON.stringify(name)}`);
    assert.ok(once.isWellFormed(), `half a character is left of ${JSON.stringify(name)}`);
    const sent = w.setReady(w.newWindows(), 0, name);
    assert.deepEqual(wire(sent), sent, `the two phones disagree about ${JSON.stringify(name)}`);
  }
}

// ---------------------------------------------------------------- whole games over a bad network
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const RUNS = 60;
let messages = 0;
const seen = [];
for (const from of [1, 2, 3]) for (let run = 0; run < RUNS; run++) {
  const r = `net${from}-${run}`, old = [];
  // only the opener knows where the game starts
  const phones = [w.newWindows(1, from), w.newWindows()];
  const receive = (seat, message) => {
    const got = wire(message);
    assert.ok(got, "a real state is always accepted");
    const before = phones[seat], next = w.mergeWindows(before, got);
    assert.ok(w.roundOf(next) >= w.roundOf(before), "a message took the game backwards");
    assert.equal(w.mergeWindows(next, got), next, "the same message again is not news");
    phones[seat] = next;
    messages++;
  };
  // the clocks of the two phones are a little apart; `hands` is who is holding a button down
  const skew = [0, Math.random() * 160 - 80], hands = [false, false];
  let clock = 1e12;
  for (let step = 0; step < 40000 && phones.some((p) => w.roundOf(p) !== w.OVER); step++) {
    const seat = Math.random() < 0.5 ? 0 : 1, before = phones[seat];
    let next = before;
    const now = w.roundOf(before);
    if (now === 0 && Math.random() < 0.3) next = w.setReady(next, seat, pick(["", "ภูเก็ต", "Seoul", "นครศรีธรรมราช"]));
    clock += Math.random() * 300;
    const t = clock + skew[seat];
    // any action, in any round, by anybody
    const round = now === w.OVER || now === 0 || Math.random() < 0.2 ? pick([1, 2, 3, 4, 5, 6, 7, 8, 9]) : now;
    const dice = Math.random(), settled = next;
    if (round < 4) {
      const p = w.puzzleFor(r, 1, round), i = Math.floor(Math.random() * p.stars.length);
      if (dice < 0.45) next = w.hangStar(r, next, seat, round, p.stars[i].kind, Math.random() < 0.7 ? p.stars[i].at : [Math.random() * 2 - 0.5, Math.random()]);
      else if (dice < 0.55) next = w.hangStar(r, next, seat, round, pick([...all, -1, 8]), [Math.random(), Math.random()]);
      else if (dice < 0.65) next = w.takeStar(r, next, seat, round, pick(all));
      else if (dice < 0.9) next = w.finishSky(r, next, seat, round);
    } else if (round === 7) {
      if (dice < 0.2) next = w.arrive(next, seat, 7, t);
      // mostly the face the other phone is showing
      else next = w.pressFace(next, seat, Math.random() < 0.6 ? (w.planksView(r, phones[1 - seat], 1 - seat, t).tell ?? 0) : pick([0, 1, 2, 3, 4, 5, 6, -1]), t);
    } else if (round === 8) {
      if (dice < 0.1) next = w.arrive(next, seat, 8, t);
      else {
        if (Math.random() < 0.15) hands[seat] = !hands[seat];
        // a reload now and then: nothing is held afterwards
        if (Math.random() < 0.01 && w.roundOf(next) === 8) { hands[seat] = false; next = w.letGo(wire(next), seat); }
        else if (hands[seat]) next = w.stepOn(next, seat, t);
        next = w.tendWalk(r, next, seat, hands[seat], t);
      }
    } else if (round === 9) {
      if (dice < 0.3) next = w.startHug(next, seat, t);
      else next = w.tendHug(next, seat, dice < 0.93, t);
    } else if (dice < 0.75) next = w.fillWord(next, seat, round, pick([0, 1, 2, 3, 4, 0, 1, 2, 3, 4, -1, 5]), pick([0, 1, 2, 3, 0, 1, 2, 3, -1, 4]));
    else if (dice < 0.95) next = w.sendLetter(next, seat, round);
    if (next !== settled && JSON.stringify(next) !== JSON.stringify(settled)) {
      assert.equal(round, w.roundOf(settled), `an action of round ${round} worked in round ${w.roundOf(settled)}`);
      for (const part of ["skies", "letters", "bridge"]) assert.deepEqual(next[part][1 - seat], before[part][1 - seat], "wrote into the other one's side");
      const was = before.bridge[seat], is = next.bridge[seat];
      assert.ok(is.hits >= was.hits && (!was.home || is.home) && is.at >= 0 && is.at <= 1);
      was.on.forEach((v, i) => assert.ok(!v || is.on[i] === v, "arriving was rewritten"));
      was.picks.forEach((v, i) => assert.ok(!v || (is.picks[i].face === v.face && is.picks[i].at === v.at), "a press was rewritten"));
      if (round < 4) {
        const view = w.viewFor(r, next, seat, round);
        assert.ok(view.hung <= view.need && (!view.done || view.hung === view.need), "more stars than asked for, or finished without them");
      } else if (round < 7) for (const l of next.letters[seat]) assert.ok(!l.done || l.words.every((x) => x !== null), "sent with a blank");
    }
    phones[seat] = next;
    old.push(next);
    // lost (nothing happens), late and out of order (an old one), repeated, or right away
    if (Math.random() < 0.35) receive(1 - seat, next);
    if (Math.random() < 0.2) receive(1 - seat, pick(old));
    if (Math.random() < 0.05) receive(seat, pick(old));
  }
  // the regular message that always follows
  receive(0, phones[1]);
  receive(1, phones[0]);
  assert.deepEqual(phones[0], phones[1], `${r}: the phones differ`);
  assert.equal(w.roundOf(phones[0]), w.OVER, `${r}: the game never ended`);
  assert.equal(phones[0].from, from);
  if (from > 1) assert.ok(phones[0].skies.flat().every((sky) => sky.v === 0));
  if (from > 2) assert.ok(phones[0].letters.flat().every((l) => l.v === 0));
  assert.deepEqual(w.totals(r, phones[0]), w.totals(r, phones[1]));
  if (from === 1) for (const n of [1, 2, 3]) assert.deepEqual(w.resultFor(r, phones[0], n), w.resultFor(r, phones[1], n));
  if (from < 3) for (const n of POSTS) assert.deepEqual(w.postResults(r, phones[0], n), w.postResults(r, phones[1], n));
  assert.equal(w.planksOf(r, phones[0]).length, w.PLANKS);
  if (run < 12) seen.push(...old.filter((_, i) => i % 11 === 0));
}

// the laws of merging, over states of every stage, other games, and same version with different content
{
  const clash = seen.slice(0, 40).map((x) => {
    const c = structuredClone(x);
    c.skies[0][0].spots[0] = [Math.random(), Math.random()];
    c.letters[1][0].words[0] = pick([null, 0, 3]);
    c.from = pick([1, 2, 3]);
    c.bridge[0].hits = pick([0, 1, 2]);
    c.cities[0] = pick(["", "a", "b"]);
    return c;
  });
  const later = [w.newWindows(2), w.setReady(w.newWindows(2), 1, "z"), w.newWindows(3, 2), w.newWindows(1, 2), w.newWindows(1, 3)];
  const pool = [...seen, ...clash, ...later, w.newWindows()];
  for (let n = 0; n < 8000; n++) {
    const a = pick(pool), b = pick(pool), c = pick(pool);
    const ab = w.mergeWindows(a, b);
    assert.deepEqual(ab, w.mergeWindows(b, a), "commutative");
    assert.deepEqual(w.mergeWindows(ab, c), w.mergeWindows(a, w.mergeWindows(b, c)), "associative");
    assert.equal(w.mergeWindows(a, a), a, "idempotent");
    assert.equal(w.mergeWindows(a, structuredClone(a)), a, "a copy is not news");
    assert.equal(w.mergeWindows(ab, a), ab, "absorbs what it already has");
    assert.equal(w.mergeWindows(ab, b), ab);
  }
}

console.log(`windows rules ok (${skies} skies, ${dealt} letters, ${RUNS * 3} bad-network games of all stages, ${messages} messages)`);
