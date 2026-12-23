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
    const size = [...this.m.entries()].reduce((n, [a, b]) => n + a.length + b.length, 0);
    if (size + k.length + String(v).length > this.quota) throw new Error('QuotaExceededError');
    this.m.set(k, String(v));
  }
  removeItem(k) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
globalThis.localStorage = new FakeStorage();
const phone = () => globalThis.localStorage;

const out = await esbuild.build({
  entryPoints: [join(SRC, 'utils/deviceVault.ts')],
  bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent',
});
const V = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));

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
V.fillMissing({ zl_xp: '10', zl_daily_streak: '{"current":4}' });
if (phone().getItem('zl_xp') !== '2000') bad('fillMissing overwrote a value the phone already held');
if (phone().getItem('zl_daily_streak') !== '{"current":4}') bad('fillMissing did not fill a missing key');

// 6. A full phone keeps the progress live rather than delete it.
fresh();
V.claimDeviceFor('ana'); write(ana);
phone().quota = [...phone().m.entries()].reduce((n, [a, b]) => n + a.length + b.length, 0) + 10;
V.releaseDeviceFrom('ana');
expectLive(ana, 'sign-out on a full phone');

// 7. The backup leaves the journal on the phone — it belongs to the seller.
for (const k of ['zl_street_tracker', 'zl_street_xp', 'zl_comeback_done', 'zl_comeback_reps']) {
  if (V.BACKUP_KEYS.includes(k)) bad(`${k} is in BACKUP_KEYS — the journal never leaves the phone`);
}
for (const k of ['zl_flashcard_state', 'zl_daily_flow', 'zl_daily_streak', 'zl_xp', 'zl_lesson_progress']) {
  if (!V.BACKUP_KEYS.includes(k)) bad(`${k} is not backed up`);
}

// 8. Days off do not end a streak. Everybody here works a rota.
const st = await esbuild.build({
  entryPoints: [join(SRC, 'utils/streak.ts')],
  bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent',
});
const { isStillRunning } = await import('data:text/javascript;base64,' + Buffer.from(st.outputFiles[0].text).toString('base64'));
for (const [last, today, want, why] of [
  ['2027-01-04', '2027-01-04', true, 'the same day'],
  ['2027-01-04', '2027-01-05', true, 'the next day'],
  ['2027-01-04', '2027-01-07', true, 'back after two days off'],
  ['2027-01-04', '2027-01-08', false, 'gone for three'],
  ['2026-12-30', '2027-01-02', true, 'two days off over New Year'],
  ['2027-03-26', '2027-03-29', true, 'two days off across the clocks changing'],
  ['2027-01-09', '2027-01-04', true, 'a phone whose clock was ahead'],
  [null, '2027-01-04', false, 'never started'],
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
  'zl_tracker_visits', 'zl_coaching_notes', 'zl_boot_retry', 'zl_session_user', 'zl_signing_out',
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
      // The vault itself, and the seller's own "Reset everything".
      if (rel !== 'utils/deviceVault.ts' && rel !== 'hooks/useProgress.ts') {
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
