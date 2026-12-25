// ─────────────────────────────────────────────────────────────────────────────
// db.ts — the live database implementation.
//
// Used automatically whenever supabaseClient.ts has a URL and key. Until then
// the app falls back to the committed roster, so nothing breaks while the
// database is being set up.
//
// Everything here mirrors the function signatures in mockBackend.ts, which
// dispatches to whichever implementation is available.
// ─────────────────────────────────────────────────────────────────────────────

import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabase, SUPABASE_URL, supabaseAs, usernameToEmail, type ProfileRow } from './supabaseClient';
import type { User, UserRole, UserLocation } from './types';

function toUser(p: ProfileRow, managerUsername?: string): User {
  return {
    id: p.id,
    username: p.username,
    name: p.name,
    role: p.role,
    location: p.location,
    managerUsername,
    mustChangePassword: p.must_change_password ?? false,
    createdAt: p.created_at ?? '',
  };
}

// ── Auth ────────────────────────────────────────────────────────────────────

/**
 * `onAccepted` runs the moment the password is right, with whose it is. Their
 * session is on the phone from then on, so the progress has to be theirs too, not
 * once the rest of the sign-in has arrived.
 */
export async function login(username: string, password: string, onAccepted?: (userId: string) => void) {
  const sb = getSupabase();
  if (!sb) return { success: false as const, error: 'Database not configured' };

  const { data: accepted, error } = await sb.auth.signInWithPassword({
    email: usernameToEmail(username),
    password,
  });

  if (error) {
    // A wrong password and an unreachable server are completely different
    // problems, and telling a seller "incorrect password" when their signal
    // dropped sends them hunting for the wrong thing.
    const code = error.code ?? '';
    const wrongDetails =
      code === 'invalid_credentials' ||
      code === 'invalid_login_credentials' ||
      /invalid login credentials/i.test(error.message);

    if (wrongDetails) {
      // One message for both causes — telling someone which half they got
      // right is free help to whoever is guessing.
      return { success: false as const, error: 'Incorrect username or password' };
    }
    if (error.status === 0 || /fetch|network/i.test(error.message)) {
      return { success: false as const, error: 'Cannot reach the server. Check your signal and try again.' };
    }
    return { success: false as const, error: error.message };
  }

  if (accepted.user) onAccepted?.(accepted.user.id);
  const found = await checkSession();
  if (found.state === 'in') return { success: true as const, user: found.user };

  // The password was right and the rest did not arrive. Leave no session behind:
  // the next opening would let whoever is holding the tablet in on it.
  logout();
  return {
    success: false as const,
    error:
      found.state === 'unknown'
        ? 'Cannot reach the server. Check your signal and try again.'
        : 'Signed in, but no profile found',
  };
}

/* Who is signed in on this phone, so the app can open before the server answers
   and stay open when it cannot. A copy for the screen, not a permission: what a
   person may read or change is decided by the database, every time. */
export const LS_SESSION_USER = 'zl_session_user';

export function rememberedUser(): User | null {
  try {
    const u = JSON.parse(localStorage.getItem(LS_SESSION_USER) || 'null') as Partial<User> | null;
    return u && typeof u.id === 'string' && typeof u.name === 'string' && typeof u.role === 'string'
      ? (u as User)
      : null;
  } catch {
    return null;
  }
}

export function rememberUser(user: User | null): void {
  try {
    if (user) localStorage.setItem(LS_SESSION_USER, JSON.stringify(user));
    else localStorage.removeItem(LS_SESSION_USER);
  } catch {
    /* storage blocked: they get the sign-in screen next time, as before */
  }
}

/** Where supabase-js keeps the session. Its own default name, spelled out. */
const SESSION_KEY = SUPABASE_URL ? `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token` : '';

/**
 * Whoever this phone last let in, before the server has been asked. Versions up
 * to build 64 did not write the person down, so it falls back on the session.
 */
export function lastOneIn(): string | null {
  const known = rememberedUser();
  if (known) return known.id;
  try {
    const held = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null') as { user?: { id?: string } } | null;
    return held?.user?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Ends the session on THIS phone, now, signal or no signal.
 *
 * By hand, and not with the library's signOut(). That one asks the server first
 * and then clears whatever session it finds, which goes wrong three ways on a
 * shop tablet: with no signal nobody was signed out, closing the tablet straight
 * away left the last seller signed in, and an answer that came back late cleared
 * the NEXT seller's session. Once the session is out of storage the library has
 * nothing to work with, and it throws away a refresh that was already on its way.
 *
 * `lastWrites` is what still has to be saved as the person who is leaving. It
 * gets their own way in, so it can take as long as it likes: whoever signs in
 * meanwhile is not touched. Then the server is told, for this phone only. The
 * library's default ends every session they have, their own phone included.
 */
export function logout(lastWrites?: (as: SupabaseClient) => Promise<unknown>): void {
  rememberUser(null);
  let token: string | undefined;
  try {
    const held = localStorage.getItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    token = (JSON.parse(held || 'null') as { access_token?: string } | null)?.access_token;
  } catch {
    // Storage is blocked, so the library is holding the session in memory and
    // only the library can let go of it.
    void getSupabase()?.auth.signOut({ scope: 'local' }).catch(() => {});
  }
  if (!token) return;

  const theirs = token;
  void (async () => {
    try {
      await lastWrites?.(supabaseAs(theirs));
    } catch {
      /* their progress is in their vault on this phone */
    }
    await getSupabase()?.auth.admin.signOut(theirs, 'local');
  })().catch(() => {
    /* no signal: the server's copy runs out by itself, and this phone has none */
  });
}

/**
 * Who the server says is signed in, and, separately, "could not ask".
 *
 * Those two used to be the same answer. A phone with no signal was told nobody
 * was signed in, and a seller who opened the app in the back of the shop was
 * thrown to a password screen that could not work either.
 */
export type SessionCheck = { state: 'in'; user: User } | { state: 'out' } | { state: 'unknown' };

export async function checkSession(): Promise<SessionCheck> {
  const sb = getSupabase();
  if (!sb) return { state: 'out' };

  try {
    const { data, error } = await sb.auth.getSession();
    if (error) {
      const couldNotAsk = !error.status || error.status >= 500 || error.status === 429;
      return { state: couldNotAsk ? 'unknown' : 'out' };
    }
    if (!data.session) return { state: 'out' };

    const { data: row, error: rowError } = await sb
      .from('profiles')
      .select('*')
      .eq('id', data.session.user.id)
      .maybeSingle();
    if (rowError) return { state: 'unknown' };
    // They have a session and no profile: the account was deleted.
    if (!row) return { state: 'out' };

    const profile = row as ProfileRow;
    return { state: 'in', user: toUser(profile, await managerUsernameFor(profile.manager_id)) };
  } catch {
    return { state: 'unknown' };
  }
}

/**
 * The client, once it is certain it speaks for `userId`.
 *
 * With weak signal the session can fail to renew while the next request gets
 * through, and then the database answers a stranger: "no rows", not an error.
 * Read as "this seller has nothing yet", that wrote this phone's figures over
 * whatever they had earned on another one.
 */
async function speakingFor(userId: string): Promise<SupabaseClient | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb.auth.getSession();
  if (error) throw error;
  if (data.session?.user.id !== userId) throw new Error('no session for this person');
  return sb;
}

async function managerUsernameFor(managerId: string | null): Promise<string | undefined> {
  if (!managerId) return undefined;
  const sb = getSupabase();
  const { data } = await sb!.from('profiles').select('username').eq('id', managerId).maybeSingle();
  return (data as { username: string } | null)?.username;
}

// ── Roster ──────────────────────────────────────────────────────────────────

export async function getUsers(): Promise<User[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb.from('profiles').select('*').order('name');
  if (error || !data) return [];

  const rows = data as ProfileRow[];
  const byId = new Map(rows.map((r) => [r.id, r.username]));
  return rows.map((r) => toUser(r, r.manager_id ? byId.get(r.manager_id) : undefined));
}

/**
 * A manager's team: the sellers who report to them, plus any seller at their
 * own shop who has not been assigned to a manager yet. Same rule as the roster
 * fallback in mockBackend, so a manager sees the same faces either way.
 *
 * An admin gets everybody. The owner belongs to neither shop and nobody reports
 * to them, so the rule above matched no one, and the person who most needs this
 * screen was the one person it was always empty for.
 */
async function resolveTeamProfiles(managerId: string): Promise<ProfileRow[]> {
  const sb = getSupabase();
  if (!sb) return [];

  const { data: mgr, error: whoError } = await sb
    .from('profiles')
    .select('role,location')
    .eq('id', managerId)
    .maybeSingle();
  if (whoError) throw whoError;
  const me = mgr as { role: string; location: string | null } | null;

  const { data, error } = await sb
    .from('profiles')
    .select('*')
    .eq('role', 'employee')
    .order('name');
  // Not an empty team: a request that never arrived. The screen says so.
  if (error) throw error;

  if (me?.role === 'admin') return data as ProfileRow[];
  return (data as ProfileRow[]).filter(
    (p) => p.manager_id === managerId || (p.manager_id === null && !!me && p.location === me.location)
  );
}

export async function getMyTeam(managerId: string): Promise<User[]> {
  const rows = await resolveTeamProfiles(managerId);
  return rows.map((r) => toUser(r));
}

// ── Team progress — what the manager dashboard reads ─────────────────────────

/**
 * A seller's street funnel over a recent window — what the manager coaches on.
 *
 * A "stop" is a person brought INSIDE the shop, so conversion is sales ÷ stops:
 * of the people you got in front of you, how many bought. Pavement approaches
 * are no longer counted at all.
 */
export interface StreetFunnel {
  stops: number;
  sales: number;
  revenue: number;
  /** sales ÷ stops, as a percentage. The number that says who to help. */
  conversion: number;
  /*
   * Syringes specifically, because the owner's measure of a shift is not a
   * count of sales: "the syringe is the star… selling the syringe is the win."
   * Six scrubs at the floor price and three syringes are the same 'sales'
   * number and nearly double the money, and the screen could not tell them
   * apart — `product_id` was written on every sale from day one and read by
   * nothing.
   */
  syringes: number;
}

export interface TeamMemberProgress {
  user: User;
  progress: number;
  streak: number;
  avgScore: number;
  lastActive: string;
  completedLessons: number;
  totalLessons: number;
  hasData: boolean;
  /** Last 7 days on the street. Zeroed when nothing was logged. */
  street: StreetFunnel;
}

/**
 * Every team member's figures, read from `stats` (globally readable, and what
 * each seller pushes) and `quiz_results` (their average score, where policy
 * allows). `hasData` is false for someone who has not started, so the screen
 * can say "nothing yet" rather than draw a real-looking zero.
 */
export async function getTeamProgress(
  managerId: string,
  totalLessons: number
): Promise<TeamMemberProgress[]> {
  const sb = getSupabase();
  if (!sb) return [];

  const team = await resolveTeamProfiles(managerId);
  if (team.length === 0) return [];
  const ids = team.map((p) => p.id);

  // Without these everybody looks like they never started, and the manager would
  // be chasing people who play every day. Better to say it did not load.
  const { data: statsRows, error: statsError } = await sb
    .from('stats')
    .select('*')
    .in('user_id', ids);
  if (statsError) throw statsError;
  const statsById = new Map(
    ((statsRows as StatsSnapshotRow[] | null) ?? []).map((s) => [s.user_id, s])
  );

  // Average quiz score, for the direct reports whose results this manager may
  // read. Missing rows simply leave avgScore at 0.
  const { data: quizRows } = await sb
    .from('quiz_results')
    .select('user_id,best_score')
    .in('user_id', ids);
  const quizByUser = new Map<string, number[]>();
  for (const q of (quizRows as { user_id: string; best_score: number }[] | null) ?? []) {
    const list = quizByUser.get(q.user_id) ?? [];
    list.push(q.best_score);
    quizByUser.set(q.user_id, list);
  }

  // Street funnel over the last 7 days. `staff read sales` is scoped to the
  // manager's own team, so this returns only what they are allowed to coach on.
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: saleRows, error: salesError } = await sb
    .from('sales')
    .select('user_id,kind,amount,product_id,occurred_at')
    .in('user_id', ids)
    .gte('occurred_at', sevenDaysAgo);
  if (salesError) throw salesError;
  const streetByUser = new Map<string, StreetFunnel>();
  for (const row of (saleRows as
    | { user_id: string; kind: string; amount: number | null; product_id: string | null }[]
    | null) ?? []) {
    const f = streetByUser.get(row.user_id) ?? {
      stops: 0,
      sales: 0,
      revenue: 0,
      conversion: 0,
      syringes: 0,
    };
    // 'bring' is a legacy kind from when the funnel had three steps; those rows
    // are ignored rather than folded in, so a mixed old day cannot double-count.
    if (row.kind === 'stop') f.stops += 1;
    else if (row.kind === 'sale') {
      f.sales += 1;
      f.revenue += row.amount ?? 0;
      if (row.product_id === 'syringe') f.syringes += 1;
    }
    streetByUser.set(row.user_id, f);
  }

  return team.map((p) => {
    const s = statsById.get(p.id);
    const scores = quizByUser.get(p.id) ?? [];
    const completedLessons = s?.lessons_done ?? 0;
    const street = streetByUser.get(p.id) ?? { stops: 0, sales: 0, revenue: 0, conversion: 0, syringes: 0 };
    street.conversion = street.stops > 0 ? Math.round((street.sales / street.stops) * 100) : 0;
    const hasData =
      (!!s && (s.xp > 0 || s.lessons_done > 0 || !!s.last_active_date)) ||
      street.stops > 0 ||
      street.sales > 0;
    return {
      user: toUser(p),
      progress: totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0,
      streak: s?.current_streak ?? 0,
      avgScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
      lastActive: s?.last_active_date ?? '',
      completedLessons,
      totalLessons,
      hasData,
      street,
    };
  });
}

/** Log one street action. Fire-and-forget from the tracker; RLS ties it to the
 *  seller, and the manager's team read picks it up. */
export async function recordSale(
  userId: string,
  kind: 'stop' | 'sale',
  productId?: string,
  amount?: number
): Promise<void> {
  await getSupabase()
    ?.from('sales')
    .insert({
      user_id: userId,
      kind,
      product_id: productId ?? null,
      amount: amount ?? null,
    });
}

interface StatsSnapshotRow {
  user_id: string;
  xp: number;
  current_streak: number;
  best_streak: number;
  last_active_date: string | null;
  lessons_done: number;
  quizzes_passed: number;
}

// ── Creating a person ───────────────────────────────────────────────────────

export interface CreateUserInput {
  username: string;
  name: string;
  password: string;
  role: UserRole;
  location: UserLocation;
  managerId?: string | null;
}

export async function usernameExists(username: string): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { data } = await sb
    .from('profiles')
    .select('id')
    .eq('username', username.trim().toLowerCase())
    .maybeSingle();
  return !!data;
}

/**
 * Create a login and its profile — in one call, from inside the app.
 *
 * This goes through `admin_create_user` in the database rather than the normal
 * sign-up endpoint, for two reasons:
 *
 *  1. Sellers have no email address. The app invents one on a domain that does
 *     not exist, so sign-up would have the auth server try — and fail — to post
 *     a confirmation mail to it, and the account would never be usable.
 *  2. Sign-up returns a session. Creating someone would quietly sign the admin
 *     in as the person they just created.
 *
 * The function runs with elevated rights, so it checks the caller itself: only
 * an admin or a manager may call it, and a manager may only add sellers to
 * their own shop and their own team.
 */
export async function createUser(input: CreateUserInput) {
  const sb = getSupabase();
  if (!sb) return { success: false as const, error: 'Database not configured' };

  const { data, error } = await sb.rpc('admin_create_user', {
    p_username: input.username.trim().toLowerCase(),
    p_name: input.name.trim(),
    p_password: input.password,
    p_role: input.role,
    p_location: input.location,
    p_manager_id: input.managerId ?? null,
  });

  if (error) return { success: false as const, error: friendly(error.message) };
  return { success: true as const, userId: String(data) };
}

/**
 * Give someone a new password — for when a seller forgets theirs.
 *
 * The database also re-arms `must_change_password`, so the person is asked to
 * pick their own the next time they sign in. A password that has been read out
 * over the phone is not a password.
 */
export async function setPassword(userId: string, password: string) {
  const sb = getSupabase();
  if (!sb) return { success: false as const, error: 'Database not configured' };
  const { error } = await sb.rpc('admin_set_password', {
    p_user_id: userId,
    p_password: password,
  });
  if (error) return { success: false as const, error: friendly(error.message) };
  return { success: true as const };
}

/**
 * The signed-in person choosing their own password.
 *
 * Setting the password and clearing the "you are on a borrowed password" flag
 * are one operation in the database, deliberately. When they were two, the flag
 * was an ordinary column on a row you are allowed to edit — so anyone could
 * clear it with a single request and skip the screen entirely, without ever
 * changing their password.
 */
export async function changeOwnPassword(password: string) {
  const sb = getSupabase();
  if (!sb) return { success: false as const, error: 'Database not configured' };

  const { error } = await sb.rpc('set_own_password', { p_password: password });
  if (error) {
    if (/fetch|network/i.test(error.message)) {
      return { success: false as const, error: 'Cannot reach the server. Check your signal and try again.' };
    }
    return { success: false as const, error: friendly(error.message) };
  }
  return { success: true as const };
}

/**
 * Remove someone completely — the login as well as the profile, so the username
 * can be used again. Progress and stats go with it through the cascades.
 */
export async function deleteUser(userId: string) {
  const sb = getSupabase();
  if (!sb) return { success: false as const, error: 'Database not configured' };
  const { error } = await sb.rpc('admin_delete_user', { p_user_id: userId });
  if (error) return { success: false as const, error: friendly(error.message) };
  return { success: true as const };
}

/**
 * Database errors arrive with Postgres framing around them. The messages raised
 * by our own functions are already written for a person, so strip the wrapper
 * and leave anything unrecognised alone.
 */
function friendly(message: string): string {
  return message.replace(/^ERROR:\s*/i, '').replace(/\s*CONTEXT:[\s\S]*$/, '').trim() || 'Something went wrong';
}

export async function updateUser(
  userId: string,
  changes: Partial<Pick<ProfileRow, 'name' | 'role' | 'location' | 'manager_id'>>
): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { error } = await sb.from('profiles').update(changes).eq('id', userId);
  return !error;
}

// ── Stats — what the leaderboard reads ──────────────────────────────────────

export interface StatsSnapshot {
  xp: number;
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  lessonsDone: number;
  quizzesPassed: number;
}

/**
 * Push this device's figures up so they survive a new phone and rank live.
 *
 * Never over a bigger number. The database compares, in the same step as the
 * write, so two phones that are both open cannot take XP off each other. False
 * means it already holds more than this phone does.
 */
export async function pushStats(userId: string, s: StatsSnapshot): Promise<boolean> {
  const sb = await speakingFor(userId);
  if (!sb) return false;
  const row = {
    user_id: userId,
    xp: s.xp,
    current_streak: s.currentStreak,
    best_streak: s.bestStreak,
    last_active_date: s.lastActiveDate,
    lessons_done: s.lessonsDone,
    quizzes_passed: s.quizzesPassed,
    updated_at: new Date().toISOString(),
  };
  const moved = await sb.from('stats').update(row).eq('user_id', userId).lte('xp', s.xp).select('xp');
  if (moved.error) throw moved.error;
  if (moved.data.length) return true;

  // Nothing moved: there is no row yet, or it is ahead of this phone.
  const made = await sb.from('stats').upsert(row, { onConflict: 'user_id', ignoreDuplicates: true }).select('xp');
  if (made.error) throw made.error;
  return made.data.length > 0;
}

/** Null means the server has no row for them. "Could not ask" throws. */
export async function pullStats(userId: string): Promise<StatsSnapshot | null> {
  const sb = await speakingFor(userId);
  if (!sb) return null;
  const { data, error } = await sb.from('stats').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const r = data as {
    xp: number;
    current_streak: number;
    best_streak: number;
    last_active_date: string | null;
    lessons_done: number;
    quizzes_passed: number;
  };
  return {
    xp: r.xp,
    currentStreak: r.current_streak,
    bestStreak: r.best_streak,
    lastActiveDate: r.last_active_date,
    lessonsDone: r.lessons_done,
    quizzesPassed: r.quizzes_passed,
  };
}

export interface ServerRecords {
  /** Lesson ids with a completion row. */
  lessons: string[];
  /** One row per quiz or exercise: best score and total XP already paid. */
  results: { quizId: string; kind: 'quiz' | 'exercise'; bestScore: number; xpAwarded: number }[];
}

/**
 * Everything the server remembers this person finishing. The stats row only
 * carries totals; these are the rows behind them, and they are what lets a new
 * phone show the right lessons as done instead of "1,840 XP · 0 lessons".
 * Null means the read failed (offline) — which is different from empty.
 */
export async function pullRecords(userId: string): Promise<ServerRecords | null> {
  const sb = await speakingFor(userId);
  if (!sb) return null;

  const [prog, quiz] = await Promise.all([
    sb.from('progress').select('lesson_id').eq('user_id', userId),
    sb.from('quiz_results').select('quiz_id,kind,best_score,xp_awarded').eq('user_id', userId),
  ]);
  if (prog.error || quiz.error) return null;

  return {
    lessons: ((prog.data as { lesson_id: string }[] | null) ?? []).map((r) => r.lesson_id),
    results: (
      (quiz.data as
        | { quiz_id: string; kind: 'quiz' | 'exercise'; best_score: number; xp_awarded: number }[]
        | null) ?? []
    ).map((r) => ({
      quizId: r.quiz_id,
      kind: r.kind === 'exercise' ? 'exercise' : 'quiz',
      bestScore: r.best_score,
      xpAwarded: r.xp_awarded,
    })),
  };
}

export async function recordLessonComplete(userId: string, lessonId: string): Promise<void> {
  await getSupabase()
    ?.from('progress')
    .upsert({ user_id: userId, lesson_id: lessonId }, { onConflict: 'user_id,lesson_id' });
}

export async function recordQuiz(
  userId: string,
  quizId: string,
  kind: 'quiz' | 'exercise',
  bestScore: number,
  xpAwarded: number
): Promise<void> {
  await getSupabase()
    ?.from('quiz_results')
    .upsert(
      {
        user_id: userId,
        quiz_id: quizId,
        kind,
        best_score: bestScore,
        xp_awarded: xpAwarded,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,quiz_id' }
    );
}

// ── Leaderboard ─────────────────────────────────────────────────────────────

export interface LiveLeaderboardEntry {
  id: string;
  username: string;
  name: string;
  location: UserLocation;
  xp: number;
  currentStreak: number;
  lessonsDone: number;
}

export async function getLeaderboard(): Promise<LiveLeaderboardEntry[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb.from('leaderboard').select('*');
  if (error || !data) return [];
  return (data as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    username: String(r.username),
    name: String(r.name),
    location: r.location as UserLocation,
    xp: Number(r.xp ?? 0),
    currentStreak: Number(r.current_streak ?? 0),
    lessonsDone: Number(r.lessons_done ?? 0),
  }));
}

// ── Device backup ───────────────────────────────────────────────────────────
//
// The learning state that has no table of its own — flashcards, daily
// check-ins, the shift streak, the activity log — as one JSON row per person.
// See src/utils/deviceVault.ts for what is in it and, as importantly, what is
// not (the journal never leaves the phone).

/** Null means the read failed (offline) — different from "no backup yet" ({}). */
export async function pullDeviceBackup(userId: string, as?: SupabaseClient): Promise<Record<string, string> | null> {
  const sb = as ?? (await speakingFor(userId));
  if (!sb) return null;
  const { data, error } = await sb
    .from('device_backups')
    .select('data')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) return null;
  const raw = (data as { data: unknown } | null)?.data;
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string') out[k] = v;
  }
  return out;
}

export async function pushDeviceBackup(
  userId: string,
  data: Record<string, string>,
  as?: SupabaseClient
): Promise<void> {
  const sb = as ?? getSupabase();
  if (!sb) return;
  const { error } = await sb
    .from('device_backups')
    .upsert({ user_id: userId, data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw error;
}

// ── The daily reminder (supabase/reminders.sql) ─────────────────────────────

/** The key phones subscribe with. Null when it is not set up yet, or no signal. */
export async function pushKey(): Promise<string | null> {
  const { data, error } = (await getSupabase()?.rpc('push_key')) ?? { data: null, error: null };
  return !error && typeof data === 'string' ? data : null;
}

/** Also what tells the server they are here today, so today needs no reminder. */
export async function saveReminder(userId: string, endpoint: string, hour: number): Promise<boolean> {
  const sb = await speakingFor(userId);
  if (!sb) return false;
  const { error } = await sb.rpc('save_reminder', { p_endpoint: endpoint, p_hour: hour });
  return !error;
}

export async function dropReminder(userId: string, endpoint: string, as?: SupabaseClient): Promise<void> {
  await (as ?? (await speakingFor(userId)))?.rpc('drop_reminder', { p_endpoint: endpoint });
}
