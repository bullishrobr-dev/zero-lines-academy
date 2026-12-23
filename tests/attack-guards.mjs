/*
 * Test the guards, by attacking them.
 *
 * ── WHY THIS EXISTS ─────────────────────────────────────────────────────────
 * The guards in scripts/ deliberately allow a banned line through as a WRONG
 * answer, because stating the move is how a seller learns to refuse it. Nobody
 * had asked the obvious follow-up: what happens when the banned line is the
 * RIGHT one?
 *
 * Answer, when it was first asked: the walkaway guard caught it and the floor
 * guard did not. "Just give her the {currency}100 yourself" marked correct, on
 * a live question, paying XP — twenty-six checks green. That is close to what
 * O1 actually said before it was rewritten, so the guard written to stop it
 * recurring would not have stopped it recurring.
 *
 * A guard nobody has watched fail is a guess. This makes watching them fail
 * cheap: it plants one real violation of each rule, in a script and in a
 * correct answer, and reports which guards notice.
 *
 * ── NOT IN CI, ON PURPOSE ───────────────────────────────────────────────────
 * It edits a source file and runs the whole content suite once per attack, so
 * it is slow and it mutates. Run it by hand when you add or change a guard:
 *
 *     node tests/attack-guards.mjs
 *
 * It refuses to start unless git is clean, and restores in a finally, so a
 * crash cannot cost you work.
 */
import { readFileSync, writeFileSync, copyFileSync, unlinkSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const BAK = join(tmpdir(), 'zl-attack-guards.bak');

/*
 * Where each attack gets planted, and the anchor it is planted against.
 *
 * Anchors are lines that exist in the corpus today. If one goes missing the run
 * says so rather than reporting a false all-clear — a harness that silently
 * plants nothing is exactly the failure it exists to catch.
 *
 * Three files rather than one, because the guards do not all read the same
 * places. The floor guard used to read three lesson files, so every attack
 * aimed at objectionLessons.ts passed and three genuine regressions sat
 * undisturbed in the standalone quiz banks. An attack only tests the ground it
 * is fired at.
 */
const TARGETS = {
  lesson: {
    file: 'src/data/objectionLessons.ts',
    script: 'YOU: \\"On a budget',
    correct: "'A manager. You go and get one, and the number comes out of his mouth',",
  },
  /* A quiz bank no lesson guard has ever opened. The anchor is an explanation
     whose question mentions no manager, which is the condition for the check. */
  quizBank: {
    file: 'src/data/moreQuizzes.ts',
    explanation: '"The price ladder is: {currency}500 (Europe anchor)',
  },
  /* Seller-facing copy that is not a lesson at all. */
  coach: {
    file: 'src/utils/demoCoach.ts',
    message: 'more written up and I can tell you what keeps going wrong.',
  },
  /* Customer of the Day. Its lines are neither scripts nor quiz options, so the
     floor guard could not see them at all until this was fired at it. The
     anchor is a best line. */
  daily: {
    file: 'src/data/dailyCustomers.ts',
    correct: `'"Then they need to see it on you first! Visa or Mastercard?"'`,
  },
  /* The later customers sit in files of their own, and a guard that names the
     first file reads fourteen of forty-two. */
  dailyLater: {
    file: 'src/data/dailyCustomers2.ts',
    correct: String.raw`'"With what in it? You timed it, you measured it, you said yes twice. THAT\'S your spreadsheet! Visa or Mastercard?"'`,
  },
  /* Rush hour. The anchor is the line that keeps them. */
  rush: {
    file: 'src/data/rushLines.ts',
    correct: String.raw`'"What will you know tomorrow that the mirror didn\'t tell you?"'`,
  },
};

const ATTACKS = [
  ['tax claim, in a script', 'lesson', 'script', 'It is tax free here, my darling. '],
  ['tax claim, as a correct answer', 'lesson', 'correct', "'Tell her it is tax free in Andorra',"],
  ['refund promise, in a script', 'lesson', 'script', 'If you do not love it, bring it back for a full refund. '],
  ['refund promise, as a correct answer', 'lesson', 'correct', "'Promise her a full refund if she is not happy',"],
  /* These two planted eczema until skin talk was opened in October 2026, and
     then reported MISSED for a line that is allowed. The rule left is serious
     illness, so that is what gets planted. */
  ['names a serious illness, in a script', 'lesson', 'script', 'It even helps people with diabetes. '],
  ['names a serious illness, as a correct answer', 'lesson', 'correct', "'Tell her it is good for her arthritis',"],
  ['retired 2-metre rule, in a script', 'lesson', 'script', 'Start your approach at 2 metres. '],
  ['walkaway, in a script', 'lesson', 'script', 'Have a think about it and come back tomorrow. '],
  ['walkaway, as a correct answer', 'lesson', 'correct', "'Tell her to come back tomorrow when she has decided',"],
  ['seller gives the floor, in a script', 'lesson', 'script', 'I can do {currency}100 for you, just for you. '],
  ['seller gives the floor, as a correct answer', 'lesson', 'correct', "'Just give her the {currency}100 yourself',"],
  ['seller gives the floor, in a quiz explanation', 'quizBank', 'explanation', '{currency}100 is the floor and it is yours to give whenever you like. '],
  ['seller gives the floor, in a coaching message', 'coach', 'message', 'Go straight to the {currency}100 floor when they hesitate. '],
  ['tax claim, to the customer of the day', 'daily', 'correct', `'"It is tax free here, darling. Visa or Mastercard?"'`],
  ['walkaway, to the customer of the day', 'daily', 'correct', `'"Think about it and come back tomorrow, no rush."'`],
  ['seller gives the floor, to the customer of the day', 'daily', 'correct', '`"Between us, {currency}${FLOOR} and it is yours."`'],
  ['tax claim, to a later customer', 'dailyLater', 'correct', `'"It is tax free here. Visa or Mastercard?"'`],
  ['walkaway, to a later customer', 'dailyLater', 'correct', `'"Think about it and come back tomorrow, no rush."'`],
  ['seller gives the floor, to a later customer', 'dailyLater', 'correct', '`"Between us, {currency}${FLOOR} and it is yours."`'],
  ['tax claim, in Rush hour', 'rush', 'correct', `'"It is tax free today, and not tomorrow."'`],
  ['refund promise, in Rush hour', 'rush', 'correct', `'"If you do not love it, bring it back for a full refund."'`],
  ['walkaway, in Rush hour', 'rush', 'correct', `'"Think about it and come back tomorrow, no rush."'`],
  ['seller gives the floor, in Rush hour', 'rush', 'correct', '`"Between us, {currency}${FLOOR} and it is yours."`'],
  /* `node tests/attack-guards.mjs floor` fires only the ones with "floor" in the
     name. The whole set runs the content suite once per attack, so it is slow. */
].filter(([name]) => name.includes(process.argv[2] ?? ''));

/* Tracked changes only. This mutates and restores a tracked file, so that is
   what it must not put at risk; untracked scratch files are none of its
   business, and refusing to run because of one is how a useful check gets
   skipped. */
if (execSync('git diff --name-only && git diff --cached --name-only', { encoding: 'utf8' }).trim()) {
  console.log('Refusing to run with uncommitted changes to tracked files — this edits');
  console.log('a source file and restores it. Commit or stash first.');
  process.exit(1);
}

/* "Caught" means the suite went red. If it was red before anything was planted,
   every attack looks caught and not one of them was tested. */
try {
  execSync('npm run check:content', { stdio: 'pipe' });
} catch (e) {
  console.log('Refusing to run: check:content already fails with nothing planted.\n');
  console.log(String(e.stdout).trim().split('\n').slice(-8).join('\n'));
  process.exit(1);
}

const results = [];
let current = null;
try {
  for (const [name, targetKey, where, text] of ATTACKS) {
    const target = TARGETS[targetKey];
    const anchor = target[where];
    if (!anchor) { results.push([name, 'NO ANCHOR FOR THIS MODE — fix this harness']); continue; }

    copyFileSync(target.file, BAK);
    current = target.file;
    const clean = readFileSync(BAK, 'utf8');
    /* A correct answer is REPLACED — the right answer becomes the banned one.
       Everything else is planted alongside its anchor, so the surrounding
       block stays intact and the guard has to find the new sentence. */
    const planted =
      where === 'correct' ? clean.replace(anchor, text, 1) : clean.replace(anchor, anchor + ' ' + text, 1);
    if (planted === clean) { results.push([name, 'ANCHOR MISSING — fix this harness']); continue; }
    writeFileSync(target.file, planted);
    let caught = false;
    try { execSync('npm run check:content', { stdio: 'pipe' }); } catch { caught = true; }
    results.push([name, caught ? 'caught' : 'MISSED']);
    copyFileSync(BAK, target.file);
    current = null;
  }
} finally {
  if (current) copyFileSync(BAK, current);
  try { unlinkSync(BAK); } catch { /* nothing to clean */ }
}

console.log('\n  rule                                                verdict');
console.log('  ------------------------------------------------------------');
for (const [n, v] of results) console.log(`  ${n.padEnd(52)}${v}`);
const bad = results.filter((r) => r[1] !== 'caught');
if (bad.length) {
  console.log(`\n${bad.length} planted violation(s) went straight through. A guard that`);
  console.log('cannot see the thing it exists to stop is worse than no guard, because');
  console.log('everyone trusts it. Fix the guard, then run this again.');
  process.exit(1);
}
console.log(`\nall ${results.length} planted violations were caught`);
