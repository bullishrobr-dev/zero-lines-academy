// ─────────────────────────────────────────────────────────────────────────────
// deviceVault.ts — a seller's progress is put away, never thrown away.
//
// ── WHAT USED TO HAPPEN ──────────────────────────────────────────────────────
// Signing out, or a different account signing in on the same phone, ran
// `clearPerUserState()` — a straight delete of every key below. That was a
// shared-tablet measure (the next seller must not inherit the last one's XP),
// and it was also how upgrades cost people their progress: any release that
// changed what an account id looked like (the move from the committed roster
// to the database did exactly that) made the app believe a *different* person
// had signed in, and it deleted the real one's progress before it had ever
// reached the server. The XP, lessons and quizzes come back from the database
// now. The flashcards, the daily check-ins, the shift streak and the activity
// log only ever lived on the phone, so for those a delete was final.
//
// ── WHAT HAPPENS NOW ─────────────────────────────────────────────────────────
// The keys are moved into a per-person vault on the device (`zl_vault:<id>`)
// and moved back when that person signs in again. The next seller on a shared
// tablet still starts clean, because nothing of the last one's is left in the
// live keys. Nothing is ever deleted unless it was written while nobody was
// signed in — which is empty default state, not anybody's progress.
//
// On top of that, the learning state is mirrored to the database (see
// useCloudBackup in hooks/useCloudBackup.ts), so a new phone, a reinstall or
// the phone clearing its own storage hands it back on the next sign-in.
//
// THE RULE FOR EVERY FUTURE CHANGE: if you add a `zl_*` key that holds
// something a seller earned or wrote, add it to PER_USER_KEYS. If you rename
// one, keep reading the old name. Never ship a release that deletes one.
// `scripts/check-progress-survives.mjs` fails the build if sign-out, switching
// account, or a missing key would lose anything.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Learner state that belongs to whoever is signed in. Every `zl_*` key any hook
 * writes on the signed-in person's behalf must appear here.
 */
export const PER_USER_KEYS = [
  'zl_lesson_progress',
  'zl_quiz_scores',
  'zl_streak',
  'zl_xp',
  'zl_user_name',
  'zl_daily_challenge',
  'zl_activity_log',
  'zl_tier_progress',
  'zl_daily_flow',
  'zl_daily_streak',
  'zl_flashcard_state',
  'zl_street_tracker',
  'zl_street_xp',
  'zl_streak_defense',
  'zl_continue_learning',
  'zl_location',
  /*
   * zl_quiz_xp_awarded is the ledger of how much XP each quiz has already paid
   * out. Left behind on a shared shop tablet, the next seller aces the same
   * quiz and is paid `max(0, 60 - 60)` — nothing. zl_exercise_scores does the
   * same for exercises.
   */
  'zl_quiz_xp_awarded',
  'zl_exercise_scores',
  'zl_shoutouts',
  'zl_daily_xp_awarded',
  /*
   * The journal's comeback card: which card the seller closed, and how many
   * lines they have said out loud today.
   */
  'zl_comeback_done',
  'zl_comeback_reps',
  /*
   * Customer of the Day: the lines they picked and what each customer paid.
   * Backed up, so a new phone still knows today has been played.
   */
  'zl_daily_customer',
  /* Rush hour: their own best, and the lines that beat them. */
  'zl_rush',
] as const;

/**
 * What is mirrored to the database as a backup.
 *
 * Everything per-user EXCEPT the journal. Why a demo went wrong is written by
 * the seller for the seller — the owner was asked and said "only the seller" —
 * so it never leaves the phone, not even as a backup a database admin could
 * read. The counts a manager needs already reach the server on their own.
 * The shop is left out because it comes from the account, not the phone.
 */
const NEVER_BACKED_UP = new Set<string>([
  'zl_street_tracker',
  'zl_street_xp',
  'zl_comeback_done',
  'zl_comeback_reps',
  'zl_location',
]);
export const BACKUP_KEYS: readonly string[] = PER_USER_KEYS.filter((k) => !NEVER_BACKED_UP.has(k));

/** Who the live keys on this phone belong to. '' = signed out cleanly. */
export const LS_LAST_USER = 'zl_last_user_id';
const VAULT_PREFIX = 'zl_vault:';

/** Raw localStorage strings, keyed by localStorage key. */
export type Snapshot = Record<string, string>;

function store(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function readVault(userId: string): Snapshot {
  try {
    const raw = store()?.getItem(VAULT_PREFIX + userId);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? (parsed as Snapshot) : {};
  } catch {
    return {};
  }
}

/** The live per-user keys present on this phone right now. */
export function collect(keys: readonly string[] = PER_USER_KEYS): Snapshot {
  const s = store();
  const out: Snapshot = {};
  if (!s) return out;
  for (const k of keys) {
    try {
      const v = s.getItem(k);
      if (v !== null) out[k] = v;
    } catch {
      /* unreadable key — skip it, never fail the whole snapshot */
    }
  }
  return out;
}

/**
 * Hard delete of the live keys. Only for state that belongs to nobody — written
 * while signed out — and for the seller's own deliberate "Reset everything".
 * Signing out does NOT use this; it uses stashFor().
 */
export function clearPerUserState(): void {
  const s = store();
  if (!s) return;
  for (const key of PER_USER_KEYS) {
    try {
      s.removeItem(key);
    } catch {
      // non-fatal
    }
  }
}

/**
 * Move the live keys into `userId`'s vault on this phone.
 *
 * The vault write happens FIRST and the live keys are only removed if it
 * succeeded. A full phone that cannot take the vault keeps the live keys —
 * the next seller would see them, which is a smaller harm than a delete.
 */
export function stashFor(userId: string): boolean {
  const s = store();
  if (!s) return false;
  const live = collect();
  if (Object.keys(live).length === 0) return true;
  const merged = { ...readVault(userId), ...live };
  try {
    s.setItem(VAULT_PREFIX + userId, JSON.stringify(merged));
  } catch {
    return false; // could not put it away safely, so do not take it out
  }
  clearPerUserState();
  return true;
}

/**
 * Fill any key this phone is missing from `snapshot`. Never overwrites a value
 * the phone already holds — the phone's own copy is the most recent one.
 * Returns how many keys were restored.
 */
export function fillMissing(snapshot: Snapshot, keys: readonly string[] = PER_USER_KEYS): number {
  const s = store();
  if (!s) return 0;
  let n = 0;
  for (const k of keys) {
    const v = snapshot[k];
    if (typeof v !== 'string') continue;
    try {
      if (s.getItem(k) === null) {
        s.setItem(k, v);
        n++;
      }
    } catch {
      /* quota — what did restore stays restored */
    }
  }
  return n;
}

/** Put `userId`'s vault back into the live keys, then drop the vault copy. */
export function restoreFor(userId: string): number {
  const s = store();
  if (!s) return 0;
  const vault = readVault(userId);
  if (Object.keys(vault).length === 0) return 0;
  const n = fillMissing(vault);
  // Only drop the vault once every key it held is live again. A partial
  // restore (quota) keeps the vault so nothing is ever lost in between.
  const allBack = Object.keys(vault).every((k) => s.getItem(k) !== null);
  if (allBack) {
    try {
      s.removeItem(VAULT_PREFIX + userId);
    } catch {
      /* harmless — it is restored, the copy just lingers */
    }
  }
  return n;
}

/**
 * Called on every successful sign-in. Makes the live keys belong to `userId`
 * without deleting anybody's progress.
 */
export function claimDeviceFor(userId: string): void {
  const s = store();
  if (!s) return;
  let last: string | null;
  try {
    last = s.getItem(LS_LAST_USER);
  } catch {
    return;
  }

  if (last === userId || last === null) {
    // Same person — or a phone from before the owner was recorded, whose
    // progress is almost certainly this person's own (shared shop tablets came
    // after the owner was recorded). Either way, keep what is live and top it
    // up from their vault.
  } else if (last === '') {
    // Signed out cleanly: their progress is already in their vault, so the
    // live keys only hold empty defaults written by the sign-in screen.
    clearPerUserState();
  } else {
    // Someone else's progress. Put it away under its owner — never delete it.
    if (!stashFor(last)) return;
  }

  restoreFor(userId);
  try {
    s.setItem(LS_LAST_USER, userId);
  } catch {
    /* non-fatal */
  }
}

/** Called on sign-out. Puts the progress away under its owner. */
export function releaseDeviceFrom(userId: string): void {
  if (!stashFor(userId)) return;
  try {
    store()?.setItem(LS_LAST_USER, '');
  } catch {
    /* non-fatal */
  }
}
