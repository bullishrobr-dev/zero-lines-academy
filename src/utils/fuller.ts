// ─────────────────────────────────────────────────────────────────────────────
// fuller.ts — two copies of the same key, and what to keep.
//
// A seller's progress meets another copy of itself in three places: coming out
// of the vault on this phone, coming down from the backup, and going up to it.
// "The phone's copy wins" was the rule in all three, and it is wrong whenever
// the phone is the emptier one. A new phone writes a streak of 0 the moment the
// app opens, and that 0 replaced a streak of 41 in the backup.
//
// So: the fuller one wins, and where two copies can be put together, they are.
// `mine` comes back untouched when the other has nothing to add, so comparing the
// strings tells you whether anything changed.
// ─────────────────────────────────────────────────────────────────────────────

import { isStillRunning } from './streak';

type Rec = Record<string, unknown>;

const num = (v: unknown) => (typeof v === 'number' ? v : 0);
const text = (v: unknown) => (typeof v === 'string' ? v : '');
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Holds one figure: the later one is kept, then the bigger one. */
const RANK: Record<string, (v: Rec) => [string, number]> = {
  zl_xp: (v) => ['', num(v)],
  zl_flashcard_state: (v) => ['', num(v.totalReviews)],
  zl_rush: (v) => ['', num(v.best)],
  zl_daily_challenge: (v) => [text(v.date), v.completed ? 1 : 0],
};

/**
 * One run, seen from two phones. A check-in on a phone that had not heard of the
 * other one starts at 1, and that 1 is the next day of the 41, not the end of it.
 */
const RUNS: Record<string, { count: string; last: string; oldLast?: string }> = {
  zl_streak: { count: 'current', last: 'lastActiveDate' },
  zl_daily_streak: { count: 'currentStreak', last: 'lastCountedDate', oldLast: 'lastFullFlowDate' },
};

function joinRuns(key: string, a: Rec, b: Rec): Rec {
  const { count, last, oldLast } = RUNS[key];
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  // A phone whose clock was ahead once must not own the streak until that day comes.
  const lastDay = (v: Rec) => {
    const day = text(v[last] ?? (oldLast ? v[oldLast] : null));
    return day > today ? today : day;
  };
  const [older, later] = lastDay(a) <= lastDay(b) ? [a, b] : [b, a];
  const [from, to] = [lastDay(older), lastDay(later)];

  let run = num(later[count]);
  if (isStillRunning(from, to)) run = Math.max(run, num(older[count]) + (to > from ? 1 : 0));
  const out: Rec = { ...later, [count]: run, [last]: to || null };
  if ('best' in a || 'best' in b) out.best = Math.max(num(a.best), num(b.best), run);
  return out;
}

/** Holds one entry per lesson, quiz or day: put together, best score each. */
const ADDS_UP = new Set([
  'zl_lesson_progress',
  'zl_quiz_scores',
  'zl_exercise_scores',
  'zl_quiz_xp_awarded',
  'zl_daily_xp_awarded',
  'zl_tier_progress',
  'zl_daily_customer',
]);

/** Holds a list, and this is what tells two entries apart. */
const LISTS: Record<string, (v: Rec) => string> = {
  zl_street_tracker: (v) => String(v?.id ?? JSON.stringify(v)),
  zl_street_xp: (v) => `${v?.timestamp}|${v?.activity}`,
};

function isNothing(v: unknown): boolean {
  if (Array.isArray(v)) return v.length === 0;
  if (isRec(v)) return Object.keys(v).length === 0;
  return v === null || v === 0 || v === '';
}

/** Customer of the Day: how many of the five lines have been said. One go each. */
const said = (v: unknown) => (isRec(v) && Array.isArray(v.scores) ? v.scores.length : 0);

function addUp(mine: Rec, other: Rec): Rec | null {
  let gained = false;
  const out: Rec = { ...other };
  for (const [k, v] of Object.entries(mine)) out[k] = v;
  for (const [k, v] of Object.entries(other)) {
    if (!(k in mine)) gained = true;
    else if ((typeof v === 'number' && v > num(mine[k])) || said(v) > said(mine[k])) {
      out[k] = v;
      gained = true;
    }
  }
  return gained ? out : null;
}

/** The check-in diary: every day either one knows, and the latest of them is today. */
function addDays(mine: Rec, other: Rec): Rec | null {
  const days = (v: Rec) => [v.today, ...(Array.isArray(v.history) ? v.history : [])].filter(isRec);
  const didSomething = (d: Rec) => d.checkIn || d.doseCompletedId || d.reflection;
  const have = new Set(days(mine).filter(didSomething).map((d) => d.date));
  const news = days(other).filter((d) => didSomething(d) && !have.has(d.date));
  if (!news.length) return null;

  // A blank page is only worth keeping when it is the latest: it is today, not started.
  const filled = new Set(news.map((d) => d.date));
  const all = [...days(mine).filter((d) => !filled.has(d.date)), ...news];
  all.sort((a, b) => text(b.date).localeCompare(text(a.date)));
  const [today, ...rest] = all;
  return { ...mine, today, history: rest.filter(didSomething).slice(0, 90) };
}

/** Both are the raw strings from storage. */
export function fuller(key: string, mine: string, other: string): string {
  if (mine === other) return mine;
  let a: unknown;
  let b: unknown;
  try {
    b = JSON.parse(other);
  } catch {
    return mine;
  }
  try {
    a = JSON.parse(mine);
  } catch {
    return other;
  }
  if (isNothing(b)) return mine;
  if (isNothing(a)) return other;

  if (RUNS[key] && isRec(a) && isRec(b)) {
    const mineNow = a;
    const both = joinRuns(key, a, b);
    return Object.keys(both).every((k) => both[k] === mineNow[k]) ? mine : JSON.stringify(both);
  }

  const rank = RANK[key];
  if (rank) {
    const [whenA, muchA] = rank(a as Rec);
    const [whenB, muchB] = rank(b as Rec);
    return whenB > whenA || (whenB === whenA && muchB > muchA) ? other : mine;
  }

  const idOf = LISTS[key];
  if (idOf && Array.isArray(a) && Array.isArray(b)) {
    const have = new Set(a.map(idOf));
    const news = b.filter((v) => !have.has(idOf(v)));
    if (!news.length) return mine;
    return JSON.stringify([...news, ...a].sort((x, y) => num(x?.timestamp) - num(y?.timestamp)));
  }

  if (isRec(a) && isRec(b)) {
    const both = key === 'zl_daily_flow' ? addDays(a, b) : ADDS_UP.has(key) ? addUp(a, b) : null;
    if (both) return JSON.stringify(both);
  }
  return mine;
}
