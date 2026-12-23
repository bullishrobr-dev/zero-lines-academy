/*
 * Guard: Customer of the Day has to be a fair game, and it has to pay out right.
 *
 * ── WHAT CAN GO WRONG HERE ──────────────────────────────────────────────────
 * Nobody notices a broken customer until the morning they turn up, and then all
 * of both shops notice at once. So every one of them is checked on every build,
 * not just today's:
 *
 *   · the roster and the scripts are separate files, and an id in one and not
 *     the other, or in the wrong batch, is a blank screen on one particular
 *     Tuesday;
 *   · three lines worth exactly 100, 50 and 0, or the price stops meaning
 *     anything;
 *   · the best line is not findable by its length or by where it sits. Sellers
 *     are quick. If the long one is always right they are reading, not selling;
 *   · every string has its Spanish twin, because the other parity check reads
 *     lessons.ts and has never heard of this file;
 *   · no price is typed. One rung moves, every customer moves with it;
 *   · the bottom number never comes out of the seller's mouth alone, unless the
 *     line is the one marked wrong;
 *   · and the ladder: a clean game pays the best price, each soft line costs
 *     exactly one rung, two bad lines and they are gone.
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
const [{ DAILY_ROSTER }, { BATCHES, beatsFor }, G, { SYRINGE_LADDER, descentSteps, parallelOptions }] = await Promise.all([
  load('data/dailyRoster.ts'),
  load('data/dailyBatches.ts'),
  load('utils/dailyCustomer.ts'),
  load('data/pricing.ts'),
]);

const DAILY_BEATS = Object.assign({}, ...(await Promise.all(BATCHES.map((b) => b()))));

const bad = [];
const twin = (o, keys, where) => {
  for (const k of keys) {
    if (o[k] && !o[`${k}Es`]) bad.push(`${where}.${k} has no Spanish`);
    if (o[k] !== undefined && !String(o[k]).trim()) bad.push(`${where}.${k} is empty`);
  }
};

// ── Everybody on the poster has a script, and the other way round ──────────
const ids = DAILY_ROSTER.map((c) => c.id);
if (new Set(ids).size !== ids.length) bad.push('two customers share an id');
for (const id of ids) if (!DAILY_BEATS[id]) bad.push(`${id} is on the roster with no script`);
// The game works out which file to download from where they stand in the roster,
// so somebody put in the wrong file is there and still never found.
for (const id of ids) {
  const found = await beatsFor(id).catch(() => undefined);
  if (DAILY_BEATS[id] && found !== DAILY_BEATS[id]) bad.push(`${id} is in the wrong batch file for their place in the roster`);
}
for (const id of Object.keys(DAILY_BEATS)) if (!ids.includes(id)) bad.push(`${id} has a script and never turns up`);

// ── Each one ───────────────────────────────────────────────────────────────
let total = 0;
let bestIsLongest = { en: 0, es: 0 };
for (const c of DAILY_ROSTER) {
  twin(c, ['from', 'story'], c.id);
  const beats = DAILY_BEATS[c.id] ?? [];
  if (beats.length !== G.BEATS) bad.push(`${c.id} has ${beats.length} beats, not ${G.BEATS}`);
  if (beats[0]?.place !== 'stop') bad.push(`${c.id} does not start in the street`);
  if (c.optionBAt !== undefined && beats[c.optionBAt]?.place !== 'options') {
    bad.push(`${c.id} offers Option B at beat ${c.optionBAt}, which is not the two options`);
  }
  beats.forEach((b, i) => {
    const at = `${c.id}[${i}]`;
    twin(b, ['scene', 'question'], at);
    const scores = b.moves.map((m) => m.score).sort((x, y) => y - x).join('/');
    if (scores !== '100/50/0') bad.push(`${at} scores ${scores}, not 100/50/0`);
    b.moves.forEach((m) => twin(m, ['text', 'reply', 'feedback'], `${at} (${m.score})`));
    const best = b.moves.find((m) => m.score === 100);
    if (!best) return;
    total += 1;
    for (const [lang, k] of [['en', 'text'], ['es', 'textEs']]) {
      if (b.moves.every((m) => m === best || (m[k] ?? '').length < (best[k] ?? '').length)) bestIsLongest[lang] += 1;
    }
  });
}
/* One in three is what chance gives you. The first draft of these fourteen
   came out at 77%: the good line had all the detail and the bad ones were
   stubs, so "pick the long one" beat knowing how to sell. */
for (const lang of ['en', 'es']) {
  const share = bestIsLongest[lang] / total;
  if (share > 0.4) bad.push(`the best line is the longest one ${Math.round(share * 100)}% of the time (${lang})`);
}

// ── Not findable by position either ────────────────────────────────────────
const slots = [0, 0, 0];
let runs = 0;
for (let day = 1; day <= 60; day++) {
  const beats = DAILY_BEATS[G.customerForDay(day).id] ?? [];
  const where = beats.map((b, i) => G.moveOrder(day, i).findIndex((m) => b.moves[m].score === 100));
  where.forEach((w) => { slots[w] += 1; });
  if (new Set(where).size === 1) runs += 1;
}
const played = slots.reduce((a, b) => a + b, 0);
slots.forEach((n, i) => {
  if (n / played < 0.2 || n / played > 0.47) bad.push(`the best line is in slot ${i + 1} ${Math.round((100 * n) / played)}% of the time`);
});
if (runs > 6) bad.push(`${runs} days in 60 have the best line in the same slot all the way down`);

// ── No typed prices ────────────────────────────────────────────────────────
const files = ['data/dailyRoster.ts', ...BATCHES.map((_, i) => `data/dailyCustomers${i ? i + 1 : ''}.ts`)];
for (const f of files) {
  readFileSync(join(SRC, f), 'utf8').split('\n').forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
    if (/\{currency\}\s*\d|[€£$]\s*\d|\d\s*[€£]/.test(line)) bad.push(`${f}:${i + 1} types a price by hand`);
  });
}

// ── The bottom number comes with a manager ─────────────────────────────────
/* check-floor-needs-a-manager reads lessons and quizzes, and has never heard of
   a "move". Planting "between us, it's yours for the floor" as the BEST line in
   here went straight through all of them. The wrong line may say it, because
   that is how a seller learns to refuse it; what we then tell them may not. */
const floorPrice = new RegExp(`\\{currency\\}${SYRINGE_LADDER.floor}\\b`);
const manager = { '': /manager/i, Es: /encargad[oa]/i };
for (const [id, beats] of Object.entries(DAILY_BEATS)) {
  beats.forEach((b, i) => b.moves.forEach((m) => {
    for (const [es, who] of Object.entries(manager)) {
      for (const k of m.score === 0 ? ['feedback'] : ['text', 'feedback']) {
        const said = m[k + es] ?? '';
        if (floorPrice.test(said) && !who.test(said)) bad.push(`${id}[${i}] (${m.score}).${k + es} gives the floor away with no manager`);
      }
    }
  }));
}

// ── The money ──────────────────────────────────────────────────────────────
const down = descentSteps(SYRINGE_LADDER).map((r) => r.price);
const two = parallelOptions(SYRINGE_LADDER)[0].price;
const expect = (name, got, want) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${name}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`);
};
const clean = [100, 100, 100, 100, 100];
for (const c of DAILY_ROSTER) {
  const rung = SYRINGE_LADDER.steps.find((s) => s.id === c.best).price;
  const top = c.optionBAt !== undefined ? two : rung;
  expect(`${c.id}, clean game`, G.pricePaid(c, clean), top);
  const oneSoft = c.optionBAt !== undefined ? rung : down[Math.min(down.indexOf(rung) + 1, down.length - 1)];
  expect(`${c.id}, one soft line`, G.pricePaid(c, [100, 50, 100, 100, 100]), oneSoft);
  const threeSoft = G.pricePaid(c, [50, 50, 50, 100, 100]);
  if (threeSoft === null || threeSoft < SYRINGE_LADDER.floor) bad.push(`${c.id} sold under the floor: ${threeSoft}`);
  expect(`${c.id}, two bad lines`, G.pricePaid(c, [100, 0, 0]), null);
  expect(`${c.id}, reveal lands on the price`, G.revealSteps(c, oneSoft).at(-1), oneSoft);
  expect(`${c.id}, reveal lands on a clean game`, G.revealSteps(c, top).at(-1), top);
}
expect('two bad lines end it early', G.isOver([0, 0]), true);
expect('one bad line does not', G.isOver([0, 100, 100, 100]), false);
expect('squares', G.squares([100, 50, 0, 0]), '🟩🟨🟥🟥⬜');
expect('walking still pays something', G.xpFor(DAILY_ROSTER[0], null) > 0, true);
expect('same person all day', G.customerForDay(G.dayNumber(new Date(2027, 0, 5, 0, 1))).id,
  G.customerForDay(G.dayNumber(new Date(2027, 0, 5, 23, 59))).id);
/* The clocks go forward on the last Sunday in March. A day counted in hours
   repeats a customer that week; a day counted on the calendar does not. */
expect('a new person the day the clocks change',
  G.dayNumber(new Date(2027, 2, 29, 0, 30)) - G.dayNumber(new Date(2027, 2, 28, 0, 30)), 1);
// ── "Beat me" links ────────────────────────────────────────────────────────
/* Only text in a link, and anybody can type one. What comes back out has to be a
   name, and a price this customer could really have paid, today. */
const one = DAILY_ROSTER[0];
const link = (by, paid, day = 1) => G.challengeQuery(day, by, paid);
const top1 = G.bestPrice(one);
expect('a link comes back as it went', G.readChallenge('?' + link('Ana María Ruiz', top1), 1, one), { by: 'Ana', paid: top1 });
expect('a walk comes back as a walk', G.readChallenge(link('Zoë', null), 1, one), { by: 'Zoë', paid: null });
expect('yesterday\'s link is not a challenge', G.readChallenge(link('Ana', top1), 2, one), null);
expect('a made-up price is not a challenge', G.readChallenge('d=1&by=Ana&vs=9999', 1, one), null);
expect('no name is not a challenge', G.readChallenge(link('', top1), 1, one), null);
expect('a name cannot carry anything else', G.readChallenge(`d=1&vs=${top1}&by=${encodeURIComponent('<b>http://x.y')}`, 1, one)?.by, 'bhttpxy');
expect('no link is not a challenge', G.readChallenge('', 1, one), null);
expect('the week starts on Monday', G.weekOf(new Date(2027, 0, 3))[0], '2026-12-28');

if (bad.length) {
  console.log(`${bad.length} problem(s) with Customer of the Day:\n  ${bad.slice(0, 25).join('\n  ')}`);
  process.exit(1);
}
console.log(`PASS  ${ids.length} daily customers, ${total} moments, every price off the ladder`);
