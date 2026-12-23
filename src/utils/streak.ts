// ─────────────────────────────────────────────────────────────────────────────
// streak.ts — when a run of days is still a run.
//
// A streak used to end after one day without opening the app. Sellers work a
// rota: everybody has days off, so everybody's streak ended every week, and the
// flame on the home screen was at zero for people who had not missed a shift.
//
// So up to two days off in a row are forgiven. They do not count towards the
// number, they just do not end it.
// ─────────────────────────────────────────────────────────────────────────────

export const DAYS_OFF_ALLOWED = 2;

/** Whole days from one YYYY-MM-DD key to another. Immune to the clocks changing. */
function daysBetween(from: string, to: string): number {
  const utc = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

/** How many days are in the run that reaches `today`. Days off are not counted. */
export function runOf(days: Iterable<string>, today: string): number {
  let count = 0;
  let next = today;
  for (const day of [...new Set(days)].sort().reverse()) {
    if (!isStillRunning(day, next)) break;
    count++;
    next = day;
  }
  return count;
}

/** Is a run last counted on `last` still going on `today`? */
export function isStillRunning(last: string | null | undefined, today: string): boolean {
  if (!last) return false;
  // `<=` with no lower bound: a phone whose clock was ahead has a `last` in the
  // future, and that is not a reason to take somebody's streak away.
  return daysBetween(last, today) <= DAYS_OFF_ALLOWED + 1;
}
