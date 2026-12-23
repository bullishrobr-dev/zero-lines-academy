// ─────────────────────────────────────────────────────────────────────────────
// fuller.ts — two copies of the same key, and what to keep.
//
// A seller's progress meets another copy of itself in three places: coming out
// of the vault on this phone, coming down from the backup, and going up to it.
// "The phone's copy wins" was the rule in all three, and it is wrong whenever
// the phone is the emptier one. A new phone writes a streak of 0 the moment the
// app opens, and that 0 replaced a streak of 41 in the backup.
//
// So: the fuller one wins, and where two copies can simply be added together,
// they are. `mine` comes back untouched when the other has nothing to add, so
// comparing the strings tells you whether anything changed.
// ─────────────────────────────────────────────────────────────────────────────

type Rec = Record<string, unknown>;

const num = (v: unknown) => (typeof v === 'number' ? v : 0);
const text = (v: unknown) => (typeof v === 'string' ? v : '');
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Holds one figure or one run: the later one is kept, then the bigger one. */
const RANK: Record<string, (v: Rec) => [string, number]> = {
  zl_xp: (v) => ['', num(v)],
  zl_flashcard_state: (v) => ['', num(v.totalReviews)],
  zl_rush: (v) => ['', num(v.best)],
  zl_streak: (v) => [text(v.lastActiveDate), num(v.current)],
  zl_daily_streak: (v) => [text(v.lastCountedDate ?? v.lastFullFlowDate), num(v.currentStreak)],
  zl_daily_challenge: (v) => [text(v.date), v.completed ? 1 : 0],
};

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
  zl_street_tracker: (v) => String(v.id ?? JSON.stringify(v)),
  zl_street_xp: (v) => `${v.timestamp}|${v.activity}`,
};

function isNothing(v: unknown): boolean {
  if (Array.isArray(v)) return v.length === 0;
  if (isRec(v)) return Object.keys(v).length === 0;
  return v === null || v === 0 || v === '';
}

function addUp(mine: Rec, other: Rec): Rec | null {
  let gained = false;
  const out: Rec = { ...other };
  for (const [k, v] of Object.entries(mine)) out[k] = v;
  for (const [k, v] of Object.entries(other)) {
    if (!(k in mine)) gained = true;
    else if (typeof v === 'number' && v > num(mine[k])) {
      out[k] = v;
      gained = true;
    }
  }
  return gained ? out : null;
}

/** The check-in diary: today as this phone has it, and every day either one knows. */
function addDays(mine: Rec, other: Rec): Rec | null {
  const days = (v: Rec) => [v.today, ...(Array.isArray(v.history) ? v.history : [])].filter(isRec);
  const didSomething = (d: Rec) => d.checkIn || d.doseCompletedId || d.reflection;
  const have = new Set(days(mine).filter(didSomething).map((d) => d.date));
  const news = days(other).filter((d) => didSomething(d) && !have.has(d.date));
  if (!news.length) return null;

  const today = isRec(mine.today) ? mine.today : null;
  const sameDay = today && news.find((d) => d.date === today.date);
  const rest = [...days(mine).filter((d) => d !== today), ...news.filter((d) => d !== sameDay)];
  rest.sort((a, b) => text(b.date).localeCompare(text(a.date)));
  return { ...mine, today: sameDay ?? today ?? rest.shift(), history: rest.slice(0, 90) };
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
    return JSON.stringify([...news, ...a].sort((x, y) => num(x.timestamp) - num(y.timestamp)));
  }

  if (isRec(a) && isRec(b)) {
    const both = key === 'zl_daily_flow' ? addDays(a, b) : ADDS_UP.has(key) ? addUp(a, b) : null;
    if (both) return JSON.stringify(both);
  }
  return mine;
}
