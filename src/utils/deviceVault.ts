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

import { fuller } from './fuller';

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
  /* The daily reminder: whether they want it on this phone, and when. */
  'zl_reminder',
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
  // Each phone is asked for itself: a new one has not said yes to anything.
  'zl_reminder',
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

/* A vault written on a full phone. JSON inside JSON doubles every quote, which can
   make the copy a quarter bigger than what it is a copy of. Laid end to end it is
   the same size. JSON never holds a raw NUL, so it is safe to split on. */
const TIGHT = '\u0000';

function readVault(userId: string): Snapshot {
  try {
    const raw = store()?.getItem(VAULT_PREFIX + userId);
    if (raw?.startsWith(TIGHT)) {
      const parts = raw.slice(1).split(TIGHT);
      const out: Snapshot = {};
      for (let i = 0; i + 1 < parts.length; i += 2) out[parts[i]] = parts[i + 1];
      return out;
    }
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? (parsed as Snapshot) : {};
  } catch {
    return {};
  }
}

/** Throws when the phone has no room for it either way. */
function writeVault(userId: string, snapshot: Snapshot): void {
  const s = store();
  if (!s) throw new Error('no storage');
  try {
    s.setItem(VAULT_PREFIX + userId, JSON.stringify(snapshot));
  } catch (noRoom) {
    const parts = Object.entries(snapshot).flat();
    if (parts.some((part) => part.includes(TIGHT))) throw noRoom;
    s.setItem(VAULT_PREFIX + userId, TIGHT + parts.join(TIGHT));
  }
}

/**
 * Moving progress in or out of a vault needs room for two copies of it, and a full
 * phone has room for one. So `change` may take the first copy away before it writes
 * the second. If it throws, everything goes back exactly as it was, which fitted.
 * Nothing else in the app can run in between.
 */
function orPutBack(userId: string, change: () => void): boolean {
  const s = store();
  if (!s) return false;
  const keys = [VAULT_PREFIX + userId, ...PER_USER_KEYS];
  const before = keys.map((k) => [k, s.getItem(k)] as const);
  try {
    change();
    return true;
  } catch {
    for (const k of keys) s.removeItem(k);
    for (const [k, v] of before) if (v !== null) s.setItem(k, v);
    return false;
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
 * while signed out. Signing out does NOT use this; it uses stashFor().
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
 * The seller's own "Delete my journal". It is the one thing with no copy
 * anywhere, so it is the one thing they can really delete. This button used to
 * promise to wipe everything for good, and the account put it all back.
 */
export function deleteJournal(userId: string): void {
  const s = store();
  if (!s) return;
  const journal = ['zl_street_tracker', 'zl_street_xp', 'zl_comeback_done', 'zl_comeback_reps'];
  const vault = readVault(userId);
  try {
    for (const key of journal) {
      s.removeItem(key);
      delete vault[key];
    }
    if (s.getItem(VAULT_PREFIX + userId)) writeVault(userId, vault);
  } catch {
    /* blocked storage: there was no journal to delete */
  }
}

/**
 * Move the live keys into `userId`'s vault on this phone.
 *
 * The vault write happens FIRST and the live keys are only removed if it
 * succeeded. A phone with no room for both swaps them instead. Only one that is
 * full to the last hundred characters keeps the live keys: the next seller would
 * see them, which is a smaller harm than a delete.
 */
export function stashFor(userId: string): boolean {
  const s = store();
  if (!s) return false;
  const live = collect();
  if (Object.keys(live).length === 0) return true;
  const merged = readVault(userId);
  for (const [k, v] of Object.entries(live)) merged[k] = k in merged ? fuller(k, v, merged[k]) : v;
  try {
    writeVault(userId, merged);
  } catch {
    return orPutBack(userId, () => {
      clearPerUserState();
      writeVault(userId, merged);
    });
  }
  clearPerUserState();
  return true;
}

/**
 * Bring `snapshot` into the live keys. Whatever is missing is filled in, and
 * where the phone already holds something the fuller of the two is kept, so an
 * empty default never hides real progress. False when the phone had no room for
 * all of it.
 */
export function mergeIn(snapshot: Snapshot, keys: readonly string[] = PER_USER_KEYS): boolean {
  const s = store();
  if (!s) return false;
  let all = true;
  for (const k of keys) {
    const theirs = snapshot[k];
    if (typeof theirs !== 'string') continue;
    try {
      const live = s.getItem(k);
      const keep = live === null ? theirs : fuller(k, live, theirs);
      if (keep !== live) s.setItem(k, keep);
    } catch {
      all = false; /* quota: what did fit stays */
    }
  }
  return all;
}

/**
 * Leave something for `userId` to find the next time the app opens. For a backup
 * that arrives while they are already using it: the screens hold their own copy
 * and would write straight over it.
 */
export function leaveInVault(userId: string, snapshot: Snapshot): void {
  if (Object.keys(snapshot).length === 0) return;
  const vault = readVault(userId);
  for (const [k, v] of Object.entries(snapshot)) vault[k] = k in vault ? fuller(k, v, vault[k]) : v;
  try {
    writeVault(userId, vault);
  } catch {
    /* no room: it is still in the backup */
  }
}

/** Put `userId`'s vault back into the live keys, then drop the vault copy. */
export function restoreFor(userId: string): void {
  const vault = readVault(userId);
  if (Object.keys(vault).length === 0) return;
  const drop = () => {
    try {
      store()?.removeItem(VAULT_PREFIX + userId);
    } catch {
      /* harmless — it is restored, the copy just lingers */
    }
  };
  // Only drop the vault once all of it is live again. With no room for both, it is
  // swapped, and if even that does not fit the vault stays where it was.
  if (mergeIn(vault)) return drop();
  orPutBack(userId, () => {
    drop();
    if (!mergeIn(vault)) throw new Error('no room');
  });
}

/** Whose the live keys are. '' = nobody's, signed out cleanly. */
export function deviceOwner(): string | null {
  try {
    return store()?.getItem(LS_LAST_USER) ?? null;
  } catch {
    return null;
  }
}

/**
 * What is live is another seller's. It happens when the phone was too full to put
 * theirs away: whoever is on the screen now must not send it up as their own.
 */
export function isSomebodyElses(userId: string): boolean {
  const owner = deviceOwner();
  return Boolean(owner) && owner !== userId;
}

function setOwner(userId: string): void {
  try {
    store()?.setItem(LS_LAST_USER, userId);
  } catch {
    /* non-fatal */
  }
}

/**
 * For somebody the phone had already let in, before anything is on the screen.
 *
 * What is live is THEIRS, whatever the label says. Up to build 64 a sign-in that
 * broke half way let people in without changing the label, so a phone can hold
 * weeks of Bruno's work under Anna's name. Treating that as a new sign-in handed
 * his journal to her. Nothing is moved or cleared here, only added to.
 */
export function keepDeviceFor(userId: string): void {
  restoreFor(userId);
  setOwner(userId);
}

/**
 * Called on every successful sign-in. Makes the live keys belong to `userId`
 * without deleting anybody's progress.
 */
export function claimDeviceFor(userId: string): void {
  const last = deviceOwner();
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

  keepDeviceFor(userId);
}

/**
 * Called on sign-out. Puts the progress away under its owner, and only under its
 * owner: an old tab still showing the last seller must not take the next one's.
 */
export function releaseDeviceFrom(userId: string): void {
  const last = deviceOwner();
  if (last && last !== userId) return;
  if (stashFor(userId)) setOwner('');
}
