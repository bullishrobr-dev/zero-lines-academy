/*
 * Guard: an upgrade, a sign-out or a shared tablet must never cost a seller
 * their progress.
 *
 * ── WHY THIS EXISTS ─────────────────────────────────────────────────────────
 * A worker told the owner that every time the app was upgraded, everybody's
 * progress went. The database had kept the XP and the lessons; what went was
 * everything that only lived on the phone — flashcards, check-ins, the shift
 * streak — because sign-out, and any release that made the app think a
 * different account had signed in, DELETED it. The owner's ask was plain:
 * "make sure from now on, every time we upgrade the app or add features, it
 * doesn't destroy the progress of everybody."
 *
 * So this drives src/utils/deviceVault.ts through the real sequences on a fake
 * phone, and then reads the source for the ways a future change could undo it:
 * a new key nobody added to the list, a delete outside the vault, a
 * localStorage.clear().
 */
import esbuild from 'esbuild';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SRC } from './paths.mjs';

// ── A phone ────────────────────────────────────────────────────────────────
class FakeStorage {
  constructor() { this.m = new Map(); this.quota = Infinity; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) {
    const size = [...this.m.entries()].reduce((n, [a, b]) => n + (a === k ? 0 : a.length + b.length), 0);
    if (size + k.length + String(v).length > this.quota) throw new Error('QuotaExceededError');
    this.m.set(k, String(v));
  }
  removeItem(k) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
globalThis.localStorage = new FakeStorage();
const phone = () => globalThis.localStorage;

async function bundled(file) {
  const out = await esbuild.build({
    entryPoints: [join(SRC, file)],
    bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent',
  });
  return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
}
const V = await bundled('utils/deviceVault.ts');

let fail = 0;
const bad = (m) => { console.log('  ' + m); fail++; };
const fresh = () => { globalThis.localStorage = new FakeStorage(); };

/** A believable amount of progress for one person. */
function progressOf(name) {
  return {
    zl_xp: '1840',
    zl_lesson_progress: JSON.stringify({ 'stop-1': true, 'stop-2': true, [`${name}-only`]: true }),
    zl_flashcard_state: JSON.stringify({ owner: name, totalReviews: 212 }),
    zl_daily_flow: JSON.stringify({ owner: name, history: [1, 2, 3] }),
    zl_daily_streak: JSON.stringify({ owner: name, current: 9 }),
    zl_street_tracker: JSON.stringify([{ owner: name, note: 'filled the silence' }]),
  };
}
const write = (snap) => Object.entries(snap).forEach(([k, v]) => phone().setItem(k, v));
function expectLive(snap, label) {
  for (const [k, v] of Object.entries(snap)) {
    if (phone().getItem(k) !== v) bad(`${label}: ${k} is ${JSON.stringify(phone().getItem(k))}, expected it back`);
  }
}
function expectNoneOf(snap, label) {
  for (const k of Object.keys(snap)) {
    const v = phone().getItem(k);
    if (v !== null && v === snap[k]) bad(`${label}: ${k} still shows the previous seller's value`);
  }
}

// 1. Sign out, sign back in: everything comes back.
fresh();
V.claimDeviceFor('ana');
const ana = progressOf('ana');
write(ana);
V.releaseDeviceFrom('ana');
expectNoneOf(ana, 'after sign-out');
phone().setItem('zl_daily_flow', '{"empty":"written by the sign-in screen"}'); // signed-out noise
V.claimDeviceFor('ana');
expectLive(ana, 'sign out → sign in');

// 2. Shared tablet: the next seller starts clean, and both get theirs back.
fresh();
V.claimDeviceFor('ana'); write(ana); V.releaseDeviceFrom('ana');
V.claimDeviceFor('ben');
expectNoneOf(ana, 'ben signs in after ana');
const ben = progressOf('ben'); write(ben);
V.releaseDeviceFrom('ben');
V.claimDeviceFor('ana');
expectLive(ana, 'ana returns after ben');
V.releaseDeviceFrom('ana');
V.claimDeviceFor('ben');
expectLive(ben, 'ben returns after ana');

// 3. Nobody signed out — someone else just signed in. Still nothing lost.
fresh();
V.claimDeviceFor('ana'); write(ana);
V.claimDeviceFor('ben');
expectNoneOf(ana, 'ben signs in over ana without a sign-out');
V.claimDeviceFor('ana');
expectLive(ana, 'ana after ben took the tablet without a sign-out');

// 4. A phone from before the owner was recorded — what an upgrade looks like.
fresh();
write(ana);
V.claimDeviceFor('ana');
expectLive(ana, 'first sign-in on a phone with no recorded owner');

// 5. Restoring never overwrites what the phone already holds.
fresh();
phone().setItem('zl_xp', '2000');
V.mergeIn({ zl_xp: '10', zl_daily_streak: '{"currentStreak":4}' });
if (phone().getItem('zl_xp') !== '2000') bad('mergeIn overwrote a bigger value the phone already held');
if (phone().getItem('zl_daily_streak') !== '{"currentStreak":4}') bad('mergeIn did not fill a missing key');

// 6. A full phone keeps the progress live rather than delete it.
fresh();
V.claimDeviceFor('ana'); write(ana);
phone().quota = [...phone().m.entries()].reduce((n, [a, b]) => n + a.length + b.length, 0) + 10;
V.releaseDeviceFrom('ana');
expectLive(ana, 'sign-out on a full phone');

// 6a. A phone with room for one copy and not for two. The next seller still starts
//     clean, and nobody loses a thing on the way in or on the way out. It used to
//     leave ana's journal on ben's screen until there was room again.
const used = () => [...phone().m.entries()].reduce((n, [a, b]) => n + a.length + b.length, 0);
for (const spare of [60, 150, 400]) {
  fresh();
  const long = { ...ana, zl_street_tracker: JSON.stringify(Array.from({ length: 200 }, (_, i) => ({ id: `ana-${i}`, note: 'she said "no" \\ twice' }))) };
  V.claimDeviceFor('ana'); write(long);
  phone().quota = used() + spare;
  V.releaseDeviceFrom('ana');
  expectNoneOf(long, `ana signs out with ${spare} characters of room`);
  V.claimDeviceFor('ben');
  phone().setItem('zl_xp', '40');
  V.releaseDeviceFrom('ben');
  V.claimDeviceFor('ana');
  expectLive(long, `ana comes back with ${spare} characters of room`);
  V.releaseDeviceFrom('ana');
  V.claimDeviceFor('ben');
  expectLive({ zl_xp: '40' }, `ben comes back with ${spare} characters of room`);
}

// 6b. The label on the phone names somebody else, because an old version let this
//     seller in without changing it. What is live is still theirs. Moving it
//     handed one seller's journal to another the first time they updated.
for (const label of ['ana', '', null]) {
  fresh();
  if (label !== null) phone().setItem('zl_last_user_id', label);
  write(ben);
  V.keepDeviceFor('ben');
  expectLive(ben, `ben already in, phone labelled ${JSON.stringify(label)}`);
  V.releaseDeviceFrom('ben');
  V.claimDeviceFor('ana');
  expectNoneOf(ben, `ana signs in after ben, phone was labelled ${JSON.stringify(label)}`);
}

// 6c. An old tab signing out must not put the next seller's work under its own name.
fresh();
V.claimDeviceFor('ben'); write(ben);
V.releaseDeviceFrom('ana');
expectLive(ben, 'an old tab signs ana out while ben is in');

// 6e. "Delete my journal" takes the journal, off the phone and out of the vault,
//     and nothing else a seller earned.
fresh();
V.claimDeviceFor('ben'); write(ben);
V.leaveInVault('ben', { zl_street_tracker: '[{"id":"older"}]', zl_xp: ben.zl_xp });
V.deleteJournal('ben');
V.keepDeviceFor('ben');
for (const [k, v] of Object.entries(ben)) {
  const isJournal = /^zl_(street|comeback)/.test(k);
  const now = phone().getItem(k);
  if (isJournal ? now !== null : now !== v) bad(`"Delete my journal": ${k} is ${now}, was ${v}`);
}
if (phone().getItem('zl_street_tracker') !== null) bad('"Delete my journal" left a copy in the vault');

// 6d. Two copies of one key. The emptier one never wins, whichever way it goes.
const F = await bundled('utils/fuller.ts');
const J = JSON.stringify;
const day = (date, mood) => ({ date, checkIn: mood ? { mood } : null, doseCompletedId: null, reflection: null, xpEarned: 0 });
for (const [key, a, b, want] of [
  ['zl_daily_streak', { currentStreak: 0, lastCountedDate: null }, { currentStreak: 41, lastCountedDate: '2026-01-04' }, 'b'],
  // A break is a break: a month later, the new run stands.
  ['zl_daily_streak', { currentStreak: 1, lastCountedDate: '2026-02-01' }, { currentStreak: 41, lastCountedDate: '2026-01-04' }, 'a'],
  // The first check-in on a second phone is day 42, not the end of the 41.
  ['zl_daily_streak', { currentStreak: 1, lastCountedDate: '2026-01-05' }, { currentStreak: 41, lastCountedDate: '2026-01-04' }, { currentStreak: 42, lastCountedDate: '2026-01-05' }],
  ['zl_daily_streak', { currentStreak: 41, lastCountedDate: '2026-01-04' }, { currentStreak: 1, lastCountedDate: '2026-01-05' }, { currentStreak: 42, lastCountedDate: '2026-01-05' }],
  ['zl_streak', { current: 1, best: 1, lastActiveDate: '2026-01-05' }, { current: 12, best: 30, lastActiveDate: '2026-01-04' }, { current: 13, best: 30, lastActiveDate: '2026-01-05' }],
  ['zl_flashcard_state', { totalReviews: 1 }, { totalReviews: 812 }, 'b'],
  ['zl_street_tracker', [], [{ id: '1' }], 'b'],
  ['zl_street_tracker', [{ id: '2', timestamp: 2 }], [{ id: '1', timestamp: 1 }], [{ id: '1', timestamp: 1 }, { id: '2', timestamp: 2 }]],
  ['zl_quiz_scores', { q1: 60, q2: 90 }, { q1: 80 }, { q1: 80, q2: 90 }],
  ['zl_daily_customer', { '2026-01-05': 1 }, { '2026-01-04': 1 }, { '2026-01-04': 1, '2026-01-05': 1 }],
  // One go a day: a half-played copy does not replace the finished one.
  ['zl_daily_customer', { '2026-01-05': { scores: [0] } }, { '2026-01-05': { scores: [100, 100, 100, 100, 100], paid: 210 } }, 'b'],
  // This morning, from the other phone, is today and not yesterday's history.
  ['zl_daily_flow', { today: day('2026-01-04', 3), history: [] }, { today: day('2026-01-05', 2), history: [] },
    { today: day('2026-01-05', 2), history: [day('2026-01-04', 3)] }],
  ['zl_daily_flow', { today: day('2026-01-05', 0), history: [] }, { today: day('2026-01-04', 3), history: [day('2026-01-03', 2)] },
    { today: day('2026-01-05', 0), history: [day('2026-01-04', 3), day('2026-01-03', 2)] }],
]) {
  const got = F.fuller(key, J(a), J(b));
  const wanted = want === 'a' ? J(a) : want === 'b' ? J(b) : J(want);
  if (got !== wanted) bad(`two copies of ${key}: kept ${got}, wanted ${wanted}`);
  if (F.fuller(key, got, J(b)) !== got) bad(`two copies of ${key}: putting them together twice changes it again`);
}

// 6f. Something odd in storage must never throw: this runs before the first screen,
//     and a throw there is a white page every time they open the app.
const ODD = ['', 'null', '0', '-1', 'true', '"x"', '[]', '{}', '[null]', '[1]', '[{}]', '{"a":null}', '{"today":null}',
  '{"today":{"date":5,"checkIn":{}},"history":[null,3]}', '{"lastCountedDate":5,"currentStreak":"9"}', '{"2026-01-05":{"scores":null}}', '{not json'];
for (const key of V.PER_USER_KEYS) for (const a of ODD) for (const b of ODD) {
  try {
    const got = F.fuller(key, a, b);
    if (typeof got !== 'string') bad(`${key}: ${a} and ${b} gave ${got}`);
  } catch (e) {
    bad(`${key}: ${a} and ${b} threw ${e.message}`);
  }
}

// 7. The backup leaves the journal on the phone — it belongs to the seller.
for (const k of ['zl_street_tracker', 'zl_street_xp', 'zl_comeback_done', 'zl_comeback_reps']) {
  if (V.BACKUP_KEYS.includes(k)) bad(`${k} is in BACKUP_KEYS — the journal never leaves the phone`);
}
for (const k of ['zl_flashcard_state', 'zl_daily_flow', 'zl_daily_streak', 'zl_xp', 'zl_lesson_progress']) {
  if (!V.BACKUP_KEYS.includes(k)) bad(`${k} is not backed up`);
}

// 8. Days off do not end a streak. Everybody here works a rota.
const { isStillRunning } = await bundled('utils/streak.ts');
for (const [last, today, want, why] of [
  ['2026-01-04', '2026-01-04', true, 'the same day'],
  ['2026-01-04', '2026-01-05', true, 'the next day'],
  ['2026-01-04', '2026-01-07', true, 'back after two days off'],
  ['2026-01-04', '2026-01-08', false, 'gone for three'],
  ['2026-12-30', '2026-01-02', true, 'two days off over New Year'],
  ['2027-03-26', '2027-03-29', true, 'two days off across the clocks changing'],
  ['2026-01-09', '2026-01-04', true, 'a phone whose clock was ahead'],
  [null, '2026-01-04', false, 'never started'],
]) {
  if (isStillRunning(last, today) !== want) bad(`streak, ${why}: ${last} to ${today} should be ${want}`);
}

// ── Reading the source for the ways a future change could undo this ─────────
function walk(dir) {
  const r = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) r.push(...walk(p));
    else if (/\.(ts|tsx)$/.test(p)) r.push(p);
  }
  return r;
}

/* Settings on this phone, not anybody's progress. A key that is not here and
   not in PER_USER_KEYS fails the build, so a new feature has to decide. */
const DEVICE_KEYS = new Set([
  'zl_theme', 'zl_language', 'zl_install_dismissed', 'zl_user', 'zl_last_user_id',
  'zl_nudges_enabled', 'zl_nudges_last_at', 'zl_nudges_seen', 'zl_profile_seen',
  'zl_tracker_visits', 'zl_coaching_notes', 'zl_boot_retry', 'zl_session_user',
  // legacy names, read once and removed by their owners
  'zl_backend_progress', 'zl_backend_quiz_results', 'zl_leaderboard',
  'zl_flashcard_progress', 'zl_flashcard_reviews',
]);
const perUser = new Set(V.PER_USER_KEYS);

for (const file of walk(SRC)) {
  const rel = file.slice(SRC.length + 1).split('\\').join('/');
  const text = readFileSync(file, 'utf8');
  const code = text.split('\n').map((l) => (/^\s*(\/\/|\*|\/\*)/.test(l) ? '' : l));

  for (const m of text.matchAll(/['"`](zl_[a-z_]+)['"`]/g)) {
    const k = m[1];
    if (!perUser.has(k) && !DEVICE_KEYS.has(k)) {
      bad(`${rel}: '${k}' is neither in PER_USER_KEYS (utils/deviceVault.ts) nor a known device setting — ` +
        `if it holds anything a seller earned, add it to PER_USER_KEYS so it survives sign-out and is backed up`);
    }
  }

  code.forEach((line, i) => {
    if (/localStorage\.clear\(\)/.test(line)) {
      bad(`${rel}:${i + 1}  localStorage.clear() wipes every seller's progress on this phone`);
    }
    if (rel !== 'utils/deviceVault.ts' && /localStorage\.removeItem\(/.test(line)) {
      for (const k of perUser) {
        if (line.includes(`'${k}'`) || line.includes(`"${k}"`)) {
          bad(`${rel}:${i + 1}  deletes ${k} directly — progress is moved into the vault, never deleted`);
        }
      }
    }
    if (/clearPerUserState\(\)/.test(line) && !/function clearPerUserState/.test(line)) {
      if (rel !== 'utils/deviceVault.ts') {
        bad(`${rel}:${i + 1}  calls clearPerUserState() — sign-out uses releaseDeviceFrom(), which keeps it`);
      }
    }
  });
}

if (fail) {
  console.log(`\nFAIL — ${fail} way(s) a seller could lose progress. See src/utils/deviceVault.ts.`);
  process.exit(1);
}
console.log('PASS  sign-out, a shared tablet and an upgrade all keep every seller\'s progress');
