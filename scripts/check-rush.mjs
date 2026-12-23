/*
 * Guard: Rush hour has to be quick to read, impossible to game, and right.
 *
 * ── WHAT CAN GO WRONG HERE ──────────────────────────────────────────────────
 * Two answers and sixty seconds. A seller who plays it ten times a day will find
 * any pattern in it before they learn a single line, and none of the other
 * guards have ever heard of this file. So:
 *
 *   · one right line and one wrong one, both languages, and a `why`;
 *   · short enough to read with somebody walking up. A line that runs over is a
 *     line nobody finishes before the clock moves;
 *   · the right one is the longer of the two about half the time, in English and
 *     again in Spanish. With only two to pick from, 70% is already a cheat code;
 *   · never the same side four times running, and no side favoured;
 *   · no price is typed, and the bottom number never comes out without a manager,
 *     in the line we teach or in the reason we give for it;
 *   · a line that beat them comes back early, never first, never in a lump;
 *   · and the clock, the penalty, the three walkouts and the pause do what the
 *     screen says they do.
 */
import esbuild from 'esbuild';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SRC } from './paths.mjs';

const load = async (rel) => {
  const out = await esbuild.build({
    entryPoints: [join(SRC, rel)],
    bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent',
  });
  return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
};
const [{ RUSH_LINES }, { PLACES }, { getLessonMeta }, { SYRINGE_LADDER }, R] = await Promise.all([
  load('data/rushLines.ts'),
  load('data/dailyPlaces.ts'),
  load('data/lessonMeta.ts'),
  load('data/pricing.ts'),
  load('utils/rush.ts'),
]);

const bad = [];
const expect = (name, got, want) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${name}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`);
};

// ── The lines ──────────────────────────────────────────────────────────────
/** One a second for the whole minute. Nobody is that fast, so nobody runs dry. */
const ENOUGH = 60;
const LIMIT = { question: 60, text: 80, why: 90 };
/** Spanish takes more letters to say the same thing. */
const ES_EXTRA = 12;
/** What reaches the screen: the shop's symbol, and the longer of the two names. */
const asRead = (s) => s.replace(/\{\s*currency\s*\}/g, '€').replace(/\{\s*locationName\s*\}/g, 'Gibraltar');

const ids = RUSH_LINES.map((l) => l.id);
if (ids.length < ENOUGH) bad.push(`only ${ids.length} lines, and a minute needs ${ENOUGH}`);
for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) bad.push(`two lines share the id ${id}`);

const floorPrice = new RegExp(`\\{\\s*currency\\s*\\}\\s*${SYRINGE_LADDER.floor}\\b`);
const manager = { '': /manager/i, Es: /encargad[oa]/i };
const longer = { '': 0, Es: 0 };
const same = { '': 0, Es: 0 };

for (const l of RUSH_LINES) {
  const place = PLACES[l.place];
  if (!place) bad.push(`${l.id} belongs to "${l.place}", which is not a moment`);
  else if (!getLessonMeta(place.lesson)) bad.push(`${l.id} sends them to lesson "${place.lesson}", which does not exist`);

  const scores = l.moves.map((m) => m.score).sort((a, b) => b - a).join('/');
  if (scores !== '100/0') bad.push(`${l.id} scores ${scores}, not 100/0`);
  const good = l.moves.find((m) => m.score === 100);
  const wrong = l.moves.find((m) => m.score === 0);

  const said = [[l, 'question', 'question'], [l, 'why', 'why'],
    ...l.moves.map((m) => [m, 'text', `the ${m.score}`])];
  for (const [from, key, name] of said) {
    for (const es of ['', 'Es']) {
      const s = from[key + es];
      const at = `${l.id}, ${name}${es && ' in Spanish'}`;
      if (typeof s !== 'string' || !s.trim()) { bad.push(`${at} is empty`); continue; }
      const max = LIMIT[key] + (es ? ES_EXTRA : 0);
      const n = asRead(s).length;
      if (n > max) bad.push(`${at} is ${n} long, over ${max}`);
      /* The wrong line may say it, because that is how a seller learns to refuse
         it. The one we teach, and the reason we give, may not. */
      if ((key === 'why' || from === good) && floorPrice.test(s) && !manager[es].test(s)) {
        bad.push(`${at} gives the floor away with no manager`);
      }
    }
  }

  if (!good || !wrong) continue;
  for (const [es, k] of [['', 'text'], ['Es', 'textEs']]) {
    const by = asRead(good[k] ?? '').length - asRead(wrong[k] ?? '').length;
    if (by > 0) longer[es] += 1;
    if (by === 0) same[es] += 1;
  }
}
for (const [es, name] of [['', 'English'], ['Es', 'Spanish']]) {
  const share = (longer[es] + same[es] / 2) / RUSH_LINES.length;
  if (!(share >= 0.4 && share <= 0.6)) {
    bad.push(`the right line is the longer one ${Math.round(share * 100)}% of the time in ${name}, not 40 to 60`);
  }
}

readFileSync(join(SRC, 'data/rushLines.ts'), 'utf8').split('\n').forEach((line, i) => {
  if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
  if (/\{\s*currency\s*\}\s*\d|[€£$]\s*\d|\d\s*([€£]|euros?\b|pounds?\b|libras?\b)/i.test(line)) {
    bad.push(`data/rushLines.ts:${i + 1} types a price by hand`);
  }
});

// ── The deck ───────────────────────────────────────────────────────────────
/** The same shuffles on every build, so a red one can be looked at twice. */
function dice(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
const EARLY = 8;
const book = (over) => ({ ...R.cleanBook(null), ...over });
const all = [...ids].sort().join();
const once = (s) => { if (!bad.includes(s)) bad.push(s); };

let top = 0;
let dealt = 0;
for (let seed = 1; seed <= 400; seed++) {
  const rand = dice(seed);
  const beaten = R.deal(ids, book({}), rand).slice(0, seed % 5).map((c) => c.id);
  const seen = R.deal(ids, book({}), rand).slice(0, (seed * 7) % (ids.length + 1)).map((c) => c.id);
  const deck = R.deal(ids, book({ beat: beaten.map((id) => ({ id, right: 0 })), seen: [...beaten, ...seen, 'gone-1'] }), rand);
  const order = deck.map((c) => c.id);

  if ([...order].sort().join() !== all) once('a deck repeats a line, or leaves one out');

  const where = beaten.map((id) => order.indexOf(id));
  if (where.includes(0)) once('a game opens on a line that already beat them');
  // Three is the most one game can lose, so those are the ones owed a rematch.
  if (where.slice(0, R.WALKS).some((w) => w >= EARLY)) once(`a line that beat them does not come back in the first ${EARLY}`);
  if (where.some((w) => where.includes(w + 1))) once('two lines that beat them come back one after the other');

  const lost = new Set(beaten);
  const old = new Set(seen);
  const rest = order.filter((id) => !lost.has(id));
  const firstOld = rest.findIndex((id) => old.has(id));
  if (firstOld >= 0 && rest.slice(firstOld).some((id) => !old.has(id))) once('a line they have seen comes up before one they have not');

  deck.forEach((c, i) => {
    dealt += 1;
    if (c.goodFirst) top += 1;
    if (i >= 3 && [1, 2, 3].every((n) => deck[i - n].goodFirst === c.goodFirst)) once('the right line is on the same side four times running');
  });
}
if (Math.abs(top / dealt - 0.5) > 0.03) bad.push(`the right line is on top ${Math.round((100 * top) / dealt)}% of the time`);

/* Everything seen: the game they just played should not be the start of this one. */
const lately = ids.slice(0, 20);
const nextGame = R.deal(ids, book({ seen: ids }), dice(7)).slice(0, 20).map((c) => c.id);
if (ids.length >= ENOUGH && nextGame.some((id) => lately.includes(id))) bad.push('the lines from the last game come straight back');

// ── What the phone remembers ───────────────────────────────────────────────
let b = R.noteAnswer(book({}), 'a', false);
b = R.noteAnswer(b, 'b', false);
expect('the latest one to beat them is first', b.beat.map((r) => r.id), ['b', 'a']);
b = R.noteAnswer(b, 'a', true);
expect('right once is not enough', b.beat.map((r) => r.id), ['b', 'a']);
expect('right twice running and it is gone', R.noteAnswer(b, 'a', true).beat.map((r) => r.id), ['b']);
b = R.noteAnswer(R.noteAnswer(b, 'a', false), 'a', true);
expect('a miss in between starts the count again', b.beat.map((r) => r.id), ['a', 'b']);
expect('seen, latest first, once each', b.seen, ['a', 'b']);
let many = book({});
for (let i = 0; i < 100; i++) many = R.noteAnswer(many, `x${i}`, false);
if (many.beat.length > 30 || many.beat[0].id !== 'x99') bad.push(`the list of lines that beat them grows without end, or drops the newest`);

const won = R.noteGame(book({ best: 9, at: 5, games: 3 }), 12, 77);
expect('a better game is the new best', [won.best, won.at, won.games], [12, 77, 4]);
const tied = R.noteGame(won, 12, 99);
expect('a tie leaves the date alone', [tied.best, tied.at, tied.games], [12, 77, 5]);
for (const junk of [null, 'x', 7, [], { best: 'lots', at: NaN, games: -3, beat: [null, 4, { id: 4 }], seen: 'no' }]) {
  expect(`rubbish in storage (${JSON.stringify(junk)})`, R.cleanBook(junk), { best: 0, at: 0, games: 0, beat: [], seen: [] });
}

// ── A game ─────────────────────────────────────────────────────────────────
const deck = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, goodFirst: true }));
const S = 1000;
const T = 5_000_000; // a clock never starts at nought
let g = R.newGame(deck, T);
expect('a minute on the clock', R.timeLeft(g, T), 60 * S);
g = R.answer(g, true, T + 4 * S);
expect('right: they stay', [g.phase, g.kept, g.missed.length, R.timeLeft(g, T + 9 * S)], ['kept', 1, 0, 56 * S]);
expect('and a second tap on the same one does nothing', R.answer(g, false, T + 4 * S) === g, true);
g = R.carryOn(g, T + 5 * S);
g = R.answer(g, false, T + 6 * S);
expect('wrong: they walk, five seconds gone, clock stopped', [g.phase, g.kept, g.missed, R.timeLeft(g, T + 50 * S)], ['missed', 1, ['b'], 50 * S]);
g = R.carryOn(g, T + 50 * S);
expect('on to the next one', [g.phase, g.at, R.timeLeft(g, T + 52 * S)], ['playing', 2, 48 * S]);
g = R.pause(g, T + 52 * S);
expect('paused for an hour', [g.phase, g.at, R.timeLeft(g, T + 3652 * S)], ['paused', 2, 48 * S]);
expect('nothing can be answered while it is paused', R.answer(g, true, T + 60 * S) === g, true);
g = R.carryOn(g, T + 3652 * S);
expect('and back to the same customer', [g.phase, g.at, R.timeLeft(g, T + 3653 * S)], ['playing', 2, 47 * S]);
expect('not over before the minute is', R.tick(g, T + 3699 * S).phase, 'playing');
expect('over when it is', [R.tick(g, T + 3700 * S).phase, R.tick(g, T + 3700 * S).ending], ['over', 'time']);
const late = R.answer(g, true, T + 3701 * S);
expect('a tap after the minute does not count', [late.phase, late.kept], ['over', 1]);

g = R.newGame(deck, T);
for (let i = 1; i <= R.WALKS; i++) {
  g = R.answer(g, false, T);
  expect(`walkout ${i} is still shown`, g.phase, 'missed');
  g = R.carryOn(g, T);
  expect(`after walkout ${i}`, g.phase, i < 3 ? 'playing' : 'over');
}
expect('three walked and the shop is empty', [g.ending, g.missed], ['walked', ['a', 'b', 'c']]);
expect('and it stays over', [R.carryOn(g, T), R.pause(g, T), R.answer(g, true, T)].every((x) => x === g), true);

g = R.carryOn(R.answer(R.newGame(deck, T), false, T + 57 * S), T + 58 * S);
expect('a walkout with three seconds left ends it', [g.phase, g.ending, g.left], ['over', 'time', 0]);

g = R.newGame(deck, T);
for (let i = 0; i < deck.length; i++) g = R.carryOn(R.answer(g, true, T), T);
expect('through every line there is', [g.phase, g.ending, g.kept], ['over', 'cleared', deck.length]);

expect('the moment that hurt most', R.hurtMost(['stop', 'eye', 'eye']), 'eye');
expect('a tie goes to the first', R.hurtMost(['stop', 'eye']), 'stop');
expect('a clean game hurt nowhere', R.hurtMost([]), undefined);

if (bad.length) {
  console.log(`${bad.length} problem(s) with Rush hour:\n  ${bad.slice(0, 25).join('\n  ')}`);
  process.exit(1);
}
console.log(`PASS  ${ids.length} Rush hour lines, short, fair and priced off the ladder`);
