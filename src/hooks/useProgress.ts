// ─────────────────────────────────────────────────────────────
// useProgress.ts — Comprehensive progress tracking hook
// Manages lessons, XP, streaks, quizzes, daily challenges
//
// WHERE THE NUMBERS LIVE
// ----------------------
// localStorage is the source of truth for everything on this screen. It is
// synchronous, so XP appears the instant it is earned and a seller on a dead
// connection in the street keeps earning normally.
//
// When the database is configured the same figures are ALSO mirrored to the
// server, so they follow the person to a new phone and feed the leaderboard:
//
//   on mount   → pullStats(), then the merge rule in `decideStatsMerge` below.
//                Never a blind overwrite: whichever side has more XP wins, so
//                a new phone cannot wipe a year of progress and offline
//                progress cannot be lost to a stale server row.
//   on change  → pushStats(), debounced, so a quiz does not fire a request per
//                XP point.
//   lessons    → recordLessonComplete()
//   quizzes    → recordQuiz(kind: 'quiz')
//   exercises  → recordQuiz(kind: 'exercise')
//
// Every one of those calls is fire-and-forget and guarded by
// `isDatabaseConfigured`. A rejection is swallowed on purpose: the server is a
// mirror, and a mirror failing must never cost the seller XP or break a screen.
// ─────────────────────────────────────────────────────────────

import {
  useState,
  useCallback,
  useEffect,
  useRef,
  useContext,
  createContext,
  createElement,
  type ReactNode,
} from 'react';
/* Metadata, not lesson bodies. This hook runs on every screen in the app, so
   importing the full lesson corpus here put all 741 KB of it on the critical
   path of the home screen. Nothing below reads a lesson's sections or quiz. */
import { categories, getLessonMetaForCategory, LESSON_META } from '@/data/lessonMeta';
import {
  getTierForLesson,
  getTierCompletion,
  isTierUnlocked,
  isLessonUnlocked,

} from '@/data/lessonTiers';
import { useAuthContext, clearPerUserState } from '@/contexts/AuthContext';
import { isDatabaseConfigured } from '@/backend/mockBackend';
import * as db from '@/backend/db';
import { isStillRunning } from '../utils/streak';
import { deviceOwner } from '../utils/deviceVault';

// ── localStorage keys ──
const LS_LESSON_PROGRESS = 'zl_lesson_progress';
const LS_QUIZ_SCORES = 'zl_quiz_scores';
const LS_STREAK = 'zl_streak';
const LS_XP = 'zl_xp';
const LS_USER_NAME = 'zl_user_name';
const LS_DAILY_CHALLENGE = 'zl_daily_challenge';
const LS_ACTIVITY_LOG = 'zl_activity_log';
const LS_TIER_PROGRESS = 'zl_tier_progress';
/** Highest XP already paid out per quiz, so retakes cannot farm XP. */
const LS_QUIZ_XP_AWARDED = 'zl_quiz_xp_awarded';
/** Exercise results, kept out of quizScores so accuracy stats stay meaningful. */
const LS_EXERCISE_SCORES = 'zl_exercise_scores';
/**
 * Which once-a-day rewards have already paid out — keyed `<kind>:<local-date>`.
 * The daily dose, check-in, end-of-shift reflection and daily challenge each pay
 * once per day; this is what stops a second tap paying twice.
 */
const LS_DAILY_XP_AWARDED = 'zl_daily_xp_awarded';

// ── Types ──
export interface StreakData {
  current: number;
  best: number;
  lastActiveDate: string | null;
}

export interface DailyChallengeData {
  completed: boolean;
  date: string | null;
}

export interface ActivityItem {
  id: string;
  type: 'lesson' | 'quiz' | 'challenge';
  title: string;
  detail?: string;
  xpEarned: number;
  timestamp: string;
}

export interface ProgressState {
  lessonProgress: Record<string, boolean>;
  categoryProgress: Record<string, number>;
  tierProgress: Record<string, boolean>;
  totalXP: number;
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  quizScores: Record<string, number>;
  userName: string;
  dailyChallengeCompleted: boolean;
  dailyChallengeDate: string | null;
}

export interface UseProgressReturn extends ProgressState {
  /**
   * The server has said what this person has, so a zero really is a zero. On a
   * new phone it is false until the first answer, and nobody should be welcomed
   * as a beginner on the strength of an empty phone.
   */
  isKnown: boolean;
  completeLesson: (lessonId: string, xpReward: number) => void;
  getLessonCompletion: (lessonId: string) => boolean;
  getCategoryCompletion: (categoryId: string) => number;
  getTotalCompletion: () => number;
  getTotalXP: () => number;
  getCurrentStreak: () => number;
  getBestStreak: () => number;
  /** @param scorePercent 0-100 correctness. @param xpEarned XP to award. */
  /**
   * Returns the XP ACTUALLY credited, which is not always what the attempt was
   * worth. Retaking a quiz you have already banked pays the difference only —
   * usually zero — and the result screen used to print the attempt's value with
   * "saved to your profile" underneath it while crediting nothing. Retaking is
   * the behaviour the app asks for, so it is the common case, not an edge one.
   */
  recordQuizScore: (quizId: string, scorePercent: number, xpEarned?: number) => number;
  /** Exercises are tracked separately so they do not skew quiz accuracy stats. */
  /** Returns the XP actually credited — see recordQuizScore. */
  recordExerciseScore: (exerciseId: string, scorePercent: number, xpEarned?: number) => number;
  getExerciseScore: (exerciseId: string) => number | null;
  getQuizScore: (quizId: string) => number | undefined;
  setUserName: (name: string) => void;
  getUserName: () => string;
  /**
   * Pay a once-a-day reward into the real XP total. `kind` is the surface
   * ('dose', 'checkin', 'endshift', 'challenge'); returns false if today's
   * reward for that surface was already claimed.
   */
  awardXP: (kind: string, amount: number, title: string, day?: string) => boolean;
  /**
   * XP for something that happens many times a day — a stop, a sale.
   *
   * Deliberately NOT awardXP(): that one is keyed `<kind>:<date>` and pays once
   * per day, which is right for the dose and the check-in and completely wrong
   * for the floor. Street activity used to be written to a SEPARATE key that no
   * screen ever read, so a seller could log a {currency}300 syringe and watch
   * their XP, their level and their leaderboard rank all stay at zero.
   */
  awardRepeatXP: (amount: number, title: string) => void;
  completeDailyChallenge: (xpReward?: number) => void;
  isDailyChallengeCompleted: () => boolean;
  resetProgress: () => void;
  getActivityLog: () => ActivityItem[];
  getLessonsCompletedCount: () => number;
  getQuizzesPassedCount: () => number;
  getAccuracyRate: () => number;
  // Tier progression
  getTierForLesson: (lessonId: string) => number;
  isTierUnlocked: (tierNumber: number) => boolean;
  isLessonUnlocked: (lessonId: string) => boolean;
  getTierCompletion: (tierId: number) => number;
}

// ── Helpers ──
/**
 * Date keys are LOCAL, not UTC.
 *
 * `toISOString().split('T')[0]` was used before, which is a UTC key. Both shops
 * sit at UTC+1/+2, so a seller wrapping up at 01:00 local was still "yesterday"
 * in UTC — their streak silently failed to advance and then reset two days
 * later, despite them being active every single day. A streak is a human-day
 * concept, so it must use the human's day.
 */
function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getToday(): string {
  return dateKey(new Date());
}

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked. Losing a write is survivable; throwing from
    // inside a setState updater is not — it crashes to the ErrorBoundary.
  }
}

// ── Server mirror ───────────────────────────────────────────────────────────

/**
 * How long to wait after the last change before telling the server.
 *
 * A finished quiz can move XP, the streak and the quiz map within the same
 * tick, and a lesson run moves them again seconds later. The debounce collapses
 * a burst into one request; the figures pushed are always read fresh from
 * localStorage at the moment the timer fires, so the last write wins.
 */
const PUSH_DEBOUNCE_MS = 1500;
/** How long to wait before asking the server again after it did not answer. */
const PULL_RETRY_MS = 15_000;

/*
 * Completed lessons that still exist.
 *
 * Retiring a lesson does not — and must not — reach onto a seller's phone and
 * delete the row saying they finished it. So the dead key stays for good, and
 * counting it means somebody who has genuinely done everything reads one more
 * than the corpus contains. Harmless on its own; not harmless where it becomes
 * a percentage.
 */
function countRealLessons(lessons: Record<string, boolean>): number {
  return Object.keys(lessons).filter((id) => lessons[id] && id in LESSON_META).length;
}

/** What this device believes, read straight from localStorage. */
function readDeviceStats(): db.StatsSnapshot {
  const xp = loadJSON<number>(LS_XP, 0);
  const streak = loadJSON<StreakData>(LS_STREAK, { current: 0, best: 0, lastActiveDate: null });
  const lessons = loadJSON<Record<string, boolean>>(LS_LESSON_PROGRESS, {});
  const quizzes = loadJSON<Record<string, number>>(LS_QUIZ_SCORES, {});
  return {
    xp: Number.isFinite(xp) ? xp : 0,
    currentStreak: streak?.current ?? 0,
    bestStreak: streak?.best ?? 0,
    lastActiveDate: streak?.lastActiveDate ?? null,
    lessonsDone: countRealLessons(lessons),
    quizzesPassed: Object.values(quizzes).filter((s) => s >= 70).length,
  };
}

export type StatsMerge = 'adopt' | 'push' | 'none';

/**
 * Which way the figures have to travel when this device and the server
 * disagree. Exported because it is the one rule in this file that must never
 * be got wrong, and it is worth being able to test on its own.
 *
 *   server ahead  → 'adopt'  a new phone, or a reinstall. Take the server's
 *                            figures; starting from zero would be a lie and
 *                            pushing that zero would destroy the real total.
 *   device ahead  → 'push'   progress earned offline, or before the database
 *                            existed. The server catches up.
 *   equal         → 'none'   nothing to say. No write in either direction.
 *
 * `serverXP === null` means the server has no row for this person at all, so
 * there is nothing to adopt: push, but only if there is anything to push.
 */
export function decideStatsMerge(deviceXP: number, serverXP: number | null): StatsMerge {
  if (serverXP === null) return deviceXP > 0 ? 'push' : 'none';
  if (serverXP > deviceXP) return 'adopt';
  if (deviceXP > serverXP) return 'push';
  return 'none';
}

export interface DeviceRecords {
  lessonProgress: Record<string, boolean>;
  quizScores: Record<string, number>;
  exerciseScores: Record<string, number>;
  /** XP already paid, keyed by quiz id — exercises under `ex:<id>`. */
  xpAwarded: Record<string, number>;
}

export interface RecordsReconcile {
  merged: DeviceRecords;
  /** True when the device learned anything — i.e. the merged maps must be saved. */
  changed: boolean;
  /** Lesson completions only this device knows; push them up. */
  pushLessons: string[];
  /** Quiz/exercise rows where this device holds a better score or a bigger paid total. */
  pushResults: db.ServerRecords['results'];
}

/**
 * Two-way union of the completion records, pure so it can be tested on its own.
 *
 * The stats row syncs totals, but totals are not the map: a new phone adopted
 * "1,840 XP" and still showed zero lessons, tiers re-locked, and redoing a
 * lesson paid XP again. Direction of truth: for every lesson, done anywhere is
 * done; for every score and every paid-XP ledger entry, the larger side wins.
 * Nothing here ever forgets — a wipe is handled by sign-out, not by sync.
 */
export function reconcileRecords(device: DeviceRecords, server: db.ServerRecords): RecordsReconcile {
  const merged: DeviceRecords = {
    lessonProgress: { ...device.lessonProgress },
    quizScores: { ...device.quizScores },
    exerciseScores: { ...device.exerciseScores },
    xpAwarded: { ...device.xpAwarded },
  };
  let changed = false;

  const serverLessons = new Set(server.lessons);
  for (const id of server.lessons) {
    if (!merged.lessonProgress[id]) {
      merged.lessonProgress[id] = true;
      changed = true;
    }
  }
  const pushLessons = Object.keys(device.lessonProgress).filter(
    (id) => device.lessonProgress[id] && !serverLessons.has(id)
  );

  const serverById = new Map(server.results.map((r) => [r.quizId, r]));
  for (const r of server.results) {
    const scoreMap = r.kind === 'exercise' ? merged.exerciseScores : merged.quizScores;
    const ledgerKey = r.kind === 'exercise' ? `ex:${r.quizId}` : r.quizId;
    if (r.bestScore > (scoreMap[r.quizId] ?? 0)) {
      scoreMap[r.quizId] = r.bestScore;
      changed = true;
    }
    if (r.xpAwarded > (merged.xpAwarded[ledgerKey] ?? 0)) {
      merged.xpAwarded[ledgerKey] = r.xpAwarded;
      changed = true;
    }
  }

  const pushResults: db.ServerRecords['results'] = [];
  const collect = (map: Record<string, number>, kind: 'quiz' | 'exercise') => {
    for (const [id, best] of Object.entries(map)) {
      const ledgerKey = kind === 'exercise' ? `ex:${id}` : id;
      const paid = device.xpAwarded[ledgerKey] ?? 0;
      const remote = serverById.get(id);
      if (!remote || best > remote.bestScore || paid > remote.xpAwarded) {
        pushResults.push({
          quizId: id,
          kind,
          bestScore: Math.max(best, remote?.bestScore ?? 0),
          xpAwarded: Math.max(paid, remote?.xpAwarded ?? 0),
        });
      }
    }
  };
  collect(device.quizScores, 'quiz');
  collect(device.exerciseScores, 'exercise');

  return { merged, changed, pushLessons, pushResults };
}

// ── Hook ──
/*
 * ── WHY THIS IS A PROVIDER AND NOT JUST A HOOK ──────────────────────────────
 *
 * Ten components call useProgress(). As a plain hook that meant ten INDEPENDENT
 * copies of XP, streak, lesson progress and the activity log, each with its own
 * useState, each writing the same localStorage keys and none of them ever
 * learning about the others' writes. Complete a lesson on one screen and the
 * home screen kept the old total until a reload.
 *
 * That shape is also what produced the worst bug this app has had: LessonView
 * did not use this hook at all. It hand-wrote `zl_lesson_progress`, which set
 * the completed flag without paying the XP — and because completeLesson() only
 * pays when the lesson is NOT already flagged, the quiz that ran afterwards
 * skipped the award too. Every lesson in the app was worth nothing, silently,
 * and no typecheck or guard could see it because it was a valid setItem.
 *
 * One instance, mounted once in App.tsx, is the fix for both. The exported
 * useProgress() keeps its exact signature, so no call site changed.
 */
function useProgressState(): UseProgressReturn {
  /*
   * State is seeded with lazy initialisers rather than loaded in a mount
   * effect. localStorage is synchronous, so there is nothing to wait for, and
   * reading it during the first render means no flash of empty progress — and
   * no setState-in-effect.
   *
   * The initialisers are pure reads. A lapsed streak is NOT written back here;
   * `getCurrentStreak()` derives 0 for an expired streak, and `updateStreak()`
   * rewrites the record on the next real activity.
   */
  const [lessonProgress, setLessonProgress] = useState<Record<string, boolean>>(() =>
    loadJSON<Record<string, boolean>>(LS_LESSON_PROGRESS, {})
  );
  const [quizScores, setQuizScores] = useState<Record<string, number>>(() =>
    loadJSON<Record<string, number>>(LS_QUIZ_SCORES, {})
  );
  const [exerciseScores, setExerciseScores] = useState<Record<string, number>>(() =>
    loadJSON<Record<string, number>>(LS_EXERCISE_SCORES, {})
  );
  const [streak, setStreak] = useState<StreakData>(() =>
    loadJSON<StreakData>(LS_STREAK, { current: 0, best: 0, lastActiveDate: null })
  );
  const [totalXP, setTotalXP] = useState<number>(() => loadJSON<number>(LS_XP, 0));
  const [userName, setUserNameState] = useState<string>(() => loadJSON<string>(LS_USER_NAME, ''));
  const [dailyChallenge, setDailyChallenge] = useState<DailyChallengeData>(() =>
    loadJSON<DailyChallengeData>(LS_DAILY_CHALLENGE, { completed: false, date: null })
  );
  const [activityLog, setActivityLog] = useState<ActivityItem[]>(() =>
    loadJSON<ActivityItem[]>(LS_ACTIVITY_LOG, [])
  );
  const [tierProgress, setTierProgress] = useState<Record<string, boolean>>(() =>
    loadJSON<Record<string, boolean>>(LS_TIER_PROGRESS, {})
  );

  /*
   * The server mirror. `userId` is empty on the roster path and while the
   * session is still resolving, and every call below is guarded on it as well
   * as on `isDatabaseConfigured`, so nothing is attempted until there is a
   * person to attribute it to.
   */
  const { user } = useAuthContext();
  const userId = user?.id ?? '';
  const syncing = isDatabaseConfigured && userId !== '';

  /** The highest XP the server is known to hold. Never push below it. */
  const serverXPRef = useRef(0);
  /**
   * The lesson and quiz counts the server holds.
   *
   * A phone that adopted someone's XP still has an empty lesson map — the stats
   * row carries totals, not which lessons — so pushing this device's count of
   * 0 would erase a real 21. They are a floor, not a starting point. Taking the
   * larger of the two under-reports when a lesson is redone on the new phone,
   * which is the honest direction to be wrong in.
   */
  const serverCountsRef = useRef({ lessonsDone: 0, quizzesPassed: 0 });
  /**
   * True once this instance has actually read the server's row.
   *
   * Nothing is pushed before that. Signing out clears this device's XP (a
   * shared shop tablet must not hand the next seller the last one's progress),
   * so a hook that pushed before pulling could take a freshly-emptied 0 and
   * write it over a real total. Push only once you know what you are replacing.
   */
  const pulledRef = useRef(false);
  /** Bumped when the server's row has to be read (again). */
  const [missed, setMissed] = useState(0);
  /**
   * False until the server has said what this person has. Zero on this phone is
   * not the same as zero: it may just be a new phone.
   */
  const [heardFromServer, setHeardFromServer] = useState(false);
  /** Set by resetProgress, so a local wipe is not mirrored up as a real zero. */
  const justResetRef = useRef(false);

  const pushStatsToServer = useCallback(() => {
    if (!syncing || !pulledRef.current) return;
    const device = readDeviceStats();
    // The only thing that lowers this device's XP is a local reset, and that
    // must never take the earned total off the server with it.
    if (device.xp < serverXPRef.current) return;
    const snapshot: db.StatsSnapshot = {
      ...device,
      lessonsDone: Math.max(device.lessonsDone, serverCountsRef.current.lessonsDone),
      quizzesPassed: Math.max(device.quizzesPassed, serverCountsRef.current.quizzesPassed),
    };
    // Advance the "server holds this" marker only AFTER the write is confirmed.
    // Advancing before the await meant a push that failed offline still read as
    // succeeded, so the retry guard could skip re-sending it.
    void db
      .pushStats(userId, snapshot)
      .then((took) => {
        if (!took) {
          // They earned more on another phone since this one last looked. Read
          // it again before writing anything, and not in a hurry: two phones
          // open at once must not chase each other.
          pulledRef.current = false;
          window.setTimeout(() => setMissed((n) => n + 1), PULL_RETRY_MS);
          return;
        }
        serverXPRef.current = snapshot.xp;
        serverCountsRef.current = {
          lessonsDone: snapshot.lessonsDone,
          quizzesPassed: snapshot.quizzesPassed,
        };
      })
      .catch(() => {
        // Offline. Refs are untouched, so the next change — or the flush on
        // reconnect / backgrounding below — tries the same push again.
      });
  }, [syncing, userId]);

  /**
   * Bring the completion *records* into line, both ways: adopt what the server
   * has so this phone stops showing "XP but no lessons", and send up anything
   * only this device knows. Totals are handled by the merge above; this is the
   * map behind them.
   */
  const reconcileServerRecords = useCallback(async () => {
    if (!syncing) return;
    const server = await db.pullRecords(userId).catch(() => null);
    if (!server) return; // offline — the next screen retries via the mount pull
    // They signed out while it was on its way, and this list is not for whoever
    // has the phone now. It once put one seller's lessons on the next one's account.
    if (deviceOwner() !== userId) return;

    const device: DeviceRecords = {
      lessonProgress: loadJSON<Record<string, boolean>>(LS_LESSON_PROGRESS, {}),
      quizScores: loadJSON<Record<string, number>>(LS_QUIZ_SCORES, {}),
      exerciseScores: loadJSON<Record<string, number>>(LS_EXERCISE_SCORES, {}),
      xpAwarded: loadJSON<Record<string, number>>(LS_QUIZ_XP_AWARDED, {}),
    };
    const { merged, changed, pushLessons, pushResults } = reconcileRecords(device, server);

    if (changed) {
      saveJSON(LS_LESSON_PROGRESS, merged.lessonProgress);
      saveJSON(LS_QUIZ_SCORES, merged.quizScores);
      saveJSON(LS_EXERCISE_SCORES, merged.exerciseScores);
      saveJSON(LS_QUIZ_XP_AWARDED, merged.xpAwarded);
      setLessonProgress(merged.lessonProgress);
      setQuizScores(merged.quizScores);
      setExerciseScores(merged.exerciseScores);
    }

    // Send up whatever was only on this phone. Best-effort; the totals push
    // still guards the leaderboard even if one of these fails.
    for (const lessonId of pushLessons) {
      void db.recordLessonComplete(userId, lessonId).catch(() => {});
    }
    for (const r of pushResults) {
      void db.recordQuiz(userId, r.quizId, r.kind, r.bestScore, r.xpAwarded).catch(() => {});
    }
  }, [syncing, userId]);

  // ── On mount: reconcile with the server, in whichever direction is right ──
  // And again after a miss. It used to run once: an app opened with no signal
  // never sent anything up until it was closed and opened again.
  useEffect(() => {
    if (!syncing || pulledRef.current) return;

    let cancelled = false;
    let retry = 0;
    const again = () => {
      if (document.visibilityState === 'visible') setMissed((n) => n + 1);
    };
    db.pullStats(userId)
      .then((server) => {
        if (cancelled) return;
        pulledRef.current = true;
        setHeardFromServer(true);
        const device = readDeviceStats();
        const decision = decideStatsMerge(device.xp, server ? server.xp : null);
        if (server) {
          serverCountsRef.current = {
            lessonsDone: server.lessonsDone,
            quizzesPassed: server.quizzesPassed,
          };
        }

        if (decision === 'adopt' && server) {
          // A phone that has never seen this account. Adopt rather than start
          // from zero — the seller earned these.
          serverXPRef.current = server.xp;
          saveJSON(LS_XP, server.xp);
          setTotalXP(server.xp);

          const adopted: StreakData = {
            current: server.currentStreak,
            // The best streak is a record, so keep whichever side remembers more.
            best: Math.max(server.bestStreak, device.bestStreak),
            lastActiveDate: server.lastActiveDate,
          };
          saveJSON(LS_STREAK, adopted);
          setStreak(adopted);
        } else {
          serverXPRef.current = server?.xp ?? 0;
          if (decision === 'push') pushStatsToServer();
          // 'none' — the two agree. No request, in either direction.
        }

        // Whatever the totals decided, reconcile the underlying records so the
        // new phone shows the right lessons as done (not "1,840 XP · 0 lessons"),
        // tiers do not re-lock, and a finished lesson cannot be re-earned. This
        // runs in every direction, so an offline-earned lesson also travels up.
        void reconcileServerRecords();
      })
      .catch(() => {
        // No connection, or the row is not readable. `pulledRef` stays false,
        // so this instance stays read-only rather than guessing, and asks again
        // when there is a chance of an answer.
        if (cancelled) return;
        retry = window.setTimeout(again, PULL_RETRY_MS);
        window.addEventListener('online', again);
        document.addEventListener('visibilitychange', again);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(retry);
      window.removeEventListener('online', again);
      document.removeEventListener('visibilitychange', again);
    };
  }, [syncing, userId, missed, pushStatsToServer, reconcileServerRecords]);

  // ── After any change: one debounced push ──
  const settledRef = useRef(false);
  useEffect(() => {
    if (!syncing) return;
    if (!settledRef.current) {
      // The first pass is this instance mounting; the merge above owns that.
      settledRef.current = true;
      return;
    }
    if (justResetRef.current) {
      justResetRef.current = false;
      return;
    }
    const timer = window.setTimeout(pushStatsToServer, PUSH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [totalXP, streak, lessonProgress, quizScores, syncing, pushStatsToServer]);

  // ── Flush on reconnect and when leaving ──
  // The debounced push above waits 1.5s. On the street a seller earns XP and
  // locks the phone or loses signal well inside that window, and the write never
  // fires. Push immediately when the connection returns and when the tab is
  // backgrounded or closed. (pagehide is best-effort — an in-flight fetch can be
  // cut off on unload — but visibilitychange fires while the page is still alive,
  // which is when most "put the phone away" moments happen.)
  useEffect(() => {
    if (!syncing) return;
    const flush = () => pushStatsToServer();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('online', flush);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('online', flush);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [syncing, pushStatsToServer]);

  // ── Streak Logic ──
  const updateStreak = useCallback((): StreakData => {
    const today = getToday();

    setStreak((prev) => {
      let { current, best, lastActiveDate } = prev;

      if (!lastActiveDate) {
        // First activity ever
        current = 1;
        best = Math.max(best, current);
        lastActiveDate = today;
      } else if (lastActiveDate === today) {
        // Already active today — no streak change
        // keep current values
      } else if (isStillRunning(lastActiveDate, today)) {
        // Back again, days off included
        current += 1;
        best = Math.max(best, current);
        lastActiveDate = today;
      } else {
        // Longer than days off: start again
        current = 1;
        best = Math.max(best, current);
        lastActiveDate = today;
      }

      const updated: StreakData = { current, best, lastActiveDate };
      saveJSON(LS_STREAK, updated);
      return updated;
    });

    return loadJSON<StreakData>(LS_STREAK, { current: 0, best: 0, lastActiveDate: null });
  }, []);

  // ── Category Progress ──
  const computeCategoryProgress = useCallback((): Record<string, number> => {
    const result: Record<string, number> = {};
    for (const cat of categories) {
      const lessons = getLessonMetaForCategory(cat.id);
      if (lessons.length === 0) {
        result[cat.id] = 0;
        continue;
      }
      const completed = lessons.filter((l) => lessonProgress[l.id]).length;
      result[cat.id] = Math.round((completed / lessons.length) * 100);
    }
    return result;
  }, [lessonProgress]);

  const categoryProgress = computeCategoryProgress();

  // ── Actions ──
  const completeLesson = useCallback(
    (lessonId: string, xpReward = 10) => {
      // The reward was previously accepted and then ignored in favour of a
      // hardcoded 10, which made the `xpReward` field on all 31 lessons dead
      // data. Honour what the lesson actually says it is worth.
      const award = Number.isFinite(xpReward) && xpReward > 0 ? Math.round(xpReward) : 10;

      // Fire-and-forget, and outside the state updater so a re-render can never
      // fire it twice. The upsert is idempotent, so a repeat costs nothing.
      if (syncing) {
        void db.recordLessonComplete(userId, lessonId).catch(() => {
          // The lesson is already ticked off on this device. That is what counts.
        });
      }

      setLessonProgress((prev) => {
        const alreadyCompleted = prev[lessonId];
        const updated = { ...prev, [lessonId]: true };
        saveJSON(LS_LESSON_PROGRESS, updated);

        if (!alreadyCompleted) {
          setTotalXP((xpPrev) => {
            const newXP = xpPrev + award;
            saveJSON(LS_XP, newXP);
            return newXP;
          });

          // Update streak
          updateStreak();

          // Log activity
          setActivityLog((log) => {
            const newItem: ActivityItem = {
              id: `lesson-${lessonId}-${Date.now()}`,
              type: 'lesson',
              title: 'Lesson Completed',
              detail: lessonId,
              xpEarned: award,
              timestamp: new Date().toISOString(),
            };
            const updatedLog = [newItem, ...log].slice(0, 100);
            saveJSON(LS_ACTIVITY_LOG, updatedLog);
            return updatedLog;
          });
        }

        return updated;
      });
    },
    [updateStreak, syncing, userId]
  );

  const getLessonCompletion = useCallback(
    (lessonId: string): boolean => {
      return !!lessonProgress[lessonId];
    },
    [lessonProgress]
  );

  const getCategoryCompletion = useCallback(
    (categoryId: string): number => {
      return categoryProgress[categoryId] ?? 0;
    },
    [categoryProgress]
  );

  const getTotalCompletion = useCallback((): number => {
    const allLessons = categories.flatMap((cat) => getLessonMetaForCategory(cat.id));
    if (allLessons.length === 0) return 0;
    const completed = allLessons.filter((l) => lessonProgress[l.id]).length;
    return Math.round((completed / allLessons.length) * 100);
  }, [lessonProgress]);

  const getTotalXP = useCallback((): number => totalXP, [totalXP]);

  /**
   * PURE. This is called during render by HomeDashboard and ProfilePage.
   *
   * It used to call setStreak() here with a guard that could never be
   * satisfied (it preserved the stale lastActiveDate) and returned a fresh
   * object identity each time, so React could not bail out: render → setState
   * → render → setState → "Too many re-renders". Any seller returning after a
   * weekend hit the error screen on /home, the post-login landing route.
   *
   * The expiry is now written by the effect below instead.
   */
  const { current: run, lastActiveDate: lastCounted } = streak;
  const getCurrentStreak = useCallback(
    (): number => (isStillRunning(lastCounted, getToday()) ? run : 0),
    [run, lastCounted]
  );

  const getBestStreak = useCallback((): number => streak.best, [streak.best]);

  /**
   * Record a completed quiz.
   *
   * @param scorePercent 0-100, the share of questions answered correctly.
   * @param xpEarned     XP to add to the running total.
   *
   * These are two different numbers and used to be conflated: the XP value was
   * written into the `quizScores` map, which every consumer then read as a
   * percentage. A quiz worth 50 XP therefore displayed as "50% accuracy" and
   * never counted as passed (the threshold is 70), while the "score 100%"
   * achievement could only unlock if a quiz's XP reward happened to equal 100.
   */
  const recordQuizScore = useCallback((quizId: string, scorePercent: number, xpEarned = 0) => {
    const pct = Math.max(0, Math.min(100, Math.round(scorePercent)));
    // Read before the updater runs, so the server gets the same "best attempt"
    // figure the device keeps rather than a lower retry.
    const bestScore = Math.max(loadJSON<Record<string, number>>(LS_QUIZ_SCORES, {})[quizId] ?? 0, pct);

    setQuizScores((prev) => {
      // Keep the learner's best attempt rather than overwriting with a retry.
      const updated = { ...prev, [quizId]: Math.max(prev[quizId] ?? 0, pct) };
      saveJSON(LS_QUIZ_SCORES, updated);
      return updated;
    });

    // Pay out only what this quiz has not already paid. Retaking a quiz you
    // have aced would otherwise award full XP again every time, so XP — and
    // therefore levels and the leaderboard — could be farmed by replaying.
    // Improving on a previous attempt still earns the difference.
    const alreadyAwarded = loadJSON<Record<string, number>>(LS_QUIZ_XP_AWARDED, {});
    const owed = Math.max(0, Math.round(xpEarned) - (alreadyAwarded[quizId] ?? 0));
    if (owed > 0) {
      alreadyAwarded[quizId] = Math.round(xpEarned);
      saveJSON(LS_QUIZ_XP_AWARDED, alreadyAwarded);
      setTotalXP((xpPrev) => {
        const newXP = xpPrev + owed;
        saveJSON(LS_XP, newXP);
        return newXP;
      });
    }
    updateStreak();

    // `alreadyAwarded[quizId]` is now the running total this quiz has paid out,
    // which is what the quiz_results row records.
    if (syncing) {
      void db.recordQuiz(userId, quizId, 'quiz', bestScore, alreadyAwarded[quizId] ?? 0).catch(() => {
        // Recorded on the device either way.
      });
    }

    // Log activity
    setActivityLog((log) => {
      const newItem: ActivityItem = {
        id: `quiz-${quizId}-${Date.now()}`,
        type: 'quiz',
        title: pct === 100 ? 'Quiz Perfect Score!' : 'Quiz Completed',
        detail: owed > 0 ? `${pct}% · +${owed} XP` : `${pct}%`,
        xpEarned: owed,
        timestamp: new Date().toISOString(),
      };
      const updatedLog = [newItem, ...log].slice(0, 100);
      saveJSON(LS_ACTIVITY_LOG, updatedLog);
      return updatedLog;
    });

    /* What was actually credited, so the screen can say the truth. */
    return owed;
  }, [updateStreak, syncing, userId]);

  /**
   * Exercises are recorded separately from quizzes. They used to share the
   * quizScores map, which inflated "quizzes passed" and skewed the accuracy
   * figure on the profile with rows that were not quizzes.
   */
  const recordExerciseScore = useCallback(
    (exerciseId: string, scorePercent: number, xpEarned = 0) => {
      const pct = Math.max(0, Math.min(100, Math.round(scorePercent)));
      const bestScore = Math.max(
        loadJSON<Record<string, number>>(LS_EXERCISE_SCORES, {})[exerciseId] ?? 0,
        pct
      );

      setExerciseScores((prev) => {
        const updated = { ...prev, [exerciseId]: Math.max(prev[exerciseId] ?? 0, pct) };
        saveJSON(LS_EXERCISE_SCORES, updated);
        return updated;
      });

      // Same anti-farming rule as quizzes.
      const key = `ex:${exerciseId}`;
      const alreadyAwarded = loadJSON<Record<string, number>>(LS_QUIZ_XP_AWARDED, {});
      const owed = Math.max(0, Math.round(xpEarned) - (alreadyAwarded[key] ?? 0));
      if (owed > 0) {
        alreadyAwarded[key] = Math.round(xpEarned);
        saveJSON(LS_QUIZ_XP_AWARDED, alreadyAwarded);
        setTotalXP((xpPrev) => {
          const newXP = xpPrev + owed;
          saveJSON(LS_XP, newXP);
          return newXP;
        });
      }
      updateStreak();

      // Same table as quizzes, told apart by `kind` — exercise ids are `ex-…`
      // and quiz ids are `quiz-…`/`lesson-…`, so the two never collide on the
      // (user_id, quiz_id) key.
      if (syncing) {
        void db
          .recordQuiz(userId, exerciseId, 'exercise', bestScore, alreadyAwarded[key] ?? 0)
          .catch(() => {
            // Recorded on the device either way.
          });
      }

      setActivityLog((log) => {
        const newItem: ActivityItem = {
          id: `exercise-${exerciseId}-${Date.now()}`,
          type: 'quiz',
          title: pct === 100 ? 'Exercise Mastered!' : 'Exercise Completed',
          detail: owed > 0 ? `${pct}% · +${owed} XP` : `${pct}%`,
          xpEarned: owed,
          timestamp: new Date().toISOString(),
        };
        const updatedLog = [newItem, ...log].slice(0, 100);
        saveJSON(LS_ACTIVITY_LOG, updatedLog);
        return updatedLog;
      });

      /* What was actually credited — see recordQuizScore. */
      return owed;
    },
    [updateStreak, syncing, userId]
  );

  const getExerciseScore = useCallback(
    (exerciseId: string): number | null => exerciseScores[exerciseId] ?? null,
    [exerciseScores]
  );

  const getQuizScore = useCallback(
    (quizId: string): number | undefined => {
      return quizScores[quizId];
    },
    [quizScores]
  );

  const setUserNameWrapper = useCallback((name: string) => {
    setUserNameState(name);
    saveJSON(LS_USER_NAME, name);
  }, []);

  const getUserName = useCallback((): string => userName, [userName]);

  /**
   * The one entry point for the once-a-day rewards (dose, check-in, end-of-shift
   * reflection, daily challenge). Adds real XP — the kind that counts toward the
   * leaderboard — advances the streak, and writes the activity log, but only the
   * first time a given `kind` is claimed on a given local day. A second tap is a
   * no-op and returns false, so the screens can promise XP honestly without
   * anyone being able to farm it.
   *
   * Before this, these surfaces showed "+15 XP" toasts and paid nothing into the
   * real total; the XP lived only in a separate daily-flow counter that the
   * leaderboard never saw.
   *
   * `day` is for something that belongs to a day of its own: a customer started
   * before midnight and finished after it is still yesterday's, and must not use
   * up today's.
   */
  const awardXP = useCallback(
    (kind: string, amount: number, title: string, day: string = getToday()): boolean => {
      if (amount <= 0) return false;
      const key = `${kind}:${day}`;
      const paid = loadJSON<Record<string, boolean>>(LS_DAILY_XP_AWARDED, {});
      if (paid[key]) return false;
      paid[key] = true;
      saveJSON(LS_DAILY_XP_AWARDED, paid);

      setTotalXP((prev) => {
        const newXP = prev + amount;
        saveJSON(LS_XP, newXP);
        return newXP;
      });
      updateStreak();
      setActivityLog((log) => {
        const newItem: ActivityItem = {
          id: `${kind}-${Date.now()}`,
          type: 'challenge',
          title,
          xpEarned: amount,
          timestamp: new Date().toISOString(),
        };
        const updatedLog = [newItem, ...log].slice(0, 100);
        saveJSON(LS_ACTIVITY_LOG, updatedLog);
        return updatedLog;
      });
      return true;
    },
    [updateStreak]
  );

  const awardRepeatXP = useCallback(
    (amount: number, title: string): void => {
      if (!Number.isFinite(amount) || amount <= 0) return;
      setTotalXP((prev) => {
        const newXP = prev + amount;
        saveJSON(LS_XP, newXP);
        return newXP;
      });
      updateStreak();
      setActivityLog((log) => {
        const newItem: ActivityItem = {
          id: `street-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: 'challenge',
          title,
          xpEarned: amount,
          timestamp: new Date().toISOString(),
        };
        const updatedLog = [newItem, ...log].slice(0, 100);
        saveJSON(LS_ACTIVITY_LOG, updatedLog);
        return updatedLog;
      });
    },
    [updateStreak]
  );

  const completeDailyChallenge = useCallback(
    (xpReward = 20) => {
      const today = getToday();
      setDailyChallenge({ completed: true, date: today });
      saveJSON(LS_DAILY_CHALLENGE, { completed: true, date: today });
      awardXP('challenge', xpReward, 'Daily Challenge Completed');
    },
    [awardXP]
  );

  const isDailyChallengeCompleted = useCallback((): boolean => {
    const today = getToday();
    return dailyChallenge.date === today && dailyChallenge.completed;
  }, [dailyChallenge]);

  const resetProgress = useCallback(() => {
    // Local only. Clearing this phone is not the same as saying the person
    // never earned anything, so the wipe is never pushed — and the merge on the
    // next sign-in will hand their real total back.
    justResetRef.current = true;

    setLessonProgress({});
    setQuizScores({});
    setStreak({ current: 0, best: 0, lastActiveDate: null });
    setTotalXP(0);
    setUserNameState('');
    setDailyChallenge({ completed: false, date: null });
    setActivityLog([]);
    setTierProgress({});

    /* One list, the same one sign-out uses. This used to name eight keys by
       hand and miss zl_quiz_xp_awarded — the ledger of what each quiz has
       already paid. Left behind, every quiz the seller had ever taken then
       paid max(0, earned − earned) = nothing, permanently, with no way to
       connect "quizzes stopped paying me" back to a button pressed in
       Settings. Signing out was the only cure, and nobody would guess it. */
    clearPerUserState();
  }, []);

  const getActivityLog = useCallback((): ActivityItem[] => activityLog, [activityLog]);

  const getLessonsCompletedCount = useCallback((): number => {
    return countRealLessons(lessonProgress);
  }, [lessonProgress]);

  const getQuizzesPassedCount = useCallback((): number => {
    return Object.values(quizScores).filter((s) => s >= 70).length;
  }, [quizScores]);

  const getAccuracyRate = useCallback((): number => {
    const scores = Object.values(quizScores);
    if (scores.length === 0) return 0;
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }, [quizScores]);

  // ── Tier Progression ──
  const getTierForLessonWrapper = useCallback(
    (lessonId: string): number => {
      return getTierForLesson(lessonId);
    },
    []
  );

  const isTierUnlockedWrapper = useCallback(
    (tierNumber: number): boolean => {
      return isTierUnlocked(tierNumber, lessonProgress);
    },
    [lessonProgress]
  );

  const isLessonUnlockedWrapper = useCallback(
    (lessonId: string): boolean => {
      return isLessonUnlocked(lessonId, lessonProgress);
    },
    [lessonProgress]
  );

  const getTierCompletionWrapper = useCallback(
    (tierId: number): number => {
      return getTierCompletion(tierId, lessonProgress);
    },
    [lessonProgress]
  );

  return {
    lessonProgress,
    categoryProgress,
    tierProgress,
    totalXP,
    isKnown: !syncing || heardFromServer,
    currentStreak: streak.current,
    bestStreak: streak.best,
    lastActiveDate: streak.lastActiveDate,
    quizScores,
    userName,
    dailyChallengeCompleted: dailyChallenge.completed,
    dailyChallengeDate: dailyChallenge.date,
    completeLesson,
    getLessonCompletion,
    getCategoryCompletion,
    getTotalCompletion,
    getTotalXP,
    getCurrentStreak,
    getBestStreak,
    recordQuizScore,
    recordExerciseScore,
    getExerciseScore,
    getQuizScore,
    setUserName: setUserNameWrapper,
    getUserName,
    awardXP,
    awardRepeatXP,
    completeDailyChallenge,
    isDailyChallengeCompleted,
    resetProgress,
    getActivityLog,
    getLessonsCompletedCount,
    getQuizzesPassedCount,
    getAccuracyRate,
    // Tier progression
    getTierForLesson: getTierForLessonWrapper,
    isTierUnlocked: isTierUnlockedWrapper,
    isLessonUnlocked: isLessonUnlockedWrapper,
    getTierCompletion: getTierCompletionWrapper,
  };
}

const ProgressContext = createContext<UseProgressReturn | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const value = useProgressState();
  return createElement(ProgressContext.Provider, { value }, children);
}

export function useProgress(): UseProgressReturn {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside <ProgressProvider>');
  return ctx;
}
