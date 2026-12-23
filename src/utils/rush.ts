// ─────────────────────────────────────────────────────────────────────────────
// rush.ts — the rules of Rush hour. No React, no storage.
//
// Sixty seconds, one customer after another, two lines each. Say the right one
// and they stay. Say the other one and they walk, and it costs you five seconds.
// Three walk and the shop is empty. The score is how many stayed.
//
// ── THE CLOCK ───────────────────────────────────────────────────────────────
// Never counted in ticks. It is what was left the last time it stopped, plus the
// moment it started again, so a phone that stutters does not hand out time or
// steal it. It only runs while there is a line to answer: not while they read
// why they lost one, and not while the phone is in a pocket.
//
// ── WHO COMES IN ────────────────────────────────────────────────────────────
// A line that beat this seller is worth more than a new one, so it comes back
// early. Not first, because the first one is there to get the thumb moving, and
// not in a lump, because three in a row that you already lost once is a
// telling-off and not a game.
// ─────────────────────────────────────────────────────────────────────────────

export const GAME_MS = 60_000;
/** What a walkout takes off the clock. */
export const MISS_MS = 5_000;
/** This many walk and it is over. */
export const WALKS = 3;
/** Keep this many and the day's XP is paid. */
export const XP_FROM = 5;
export const RUSH_XP = 10;

/** Right this many times running and a line has stopped beating you. */
const SHAKEN_OFF = 2;
/** More than this and every game would be nothing but old wounds. */
const MAX_RIVALS = 20;
/** Far above the number of lines there are. It is only here to stop a runaway. */
const MAX_SEEN = 400;

// ── What a phone remembers ──────────────────────────────────────────────────

/** A line that beat this seller, and how many times running they have got it since. */
export interface Rival {
  id: string;
  right: number;
}

export interface RushBook {
  best: number;
  /** When the best was set, as a timestamp. 0 = never. */
  at: number;
  games: number;
  /** Most recent first. */
  beat: Rival[];
  /** Most recent first. */
  seen: string[];
}

const count = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;

/** Whatever was in storage, turned into a book. Anything that makes no sense is dropped. */
export function cleanBook(raw: unknown): RushBook {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const beat: Rival[] = [];
  for (const v of Array.isArray(r.beat) ? r.beat : []) {
    const id = (v as Rival | null)?.id;
    if (typeof id !== 'string' || beat.some((b) => b.id === id)) continue;
    beat.push({ id, right: Math.min(count((v as Rival).right), SHAKEN_OFF - 1) });
  }
  const seen = (Array.isArray(r.seen) ? r.seen : []).filter((v): v is string => typeof v === 'string');
  return {
    best: count(r.best),
    at: count(r.at),
    games: count(r.games),
    beat: beat.slice(0, MAX_RIVALS),
    seen: [...new Set(seen)].slice(0, MAX_SEEN),
  };
}

/** One line answered. */
export function noteAnswer(book: RushBook, id: string, right: boolean): RushBook {
  const seen = [id, ...book.seen.filter((s) => s !== id)].slice(0, MAX_SEEN);
  if (!right) {
    const others = book.beat.filter((b) => b.id !== id);
    return { ...book, seen, beat: [{ id, right: 0 }, ...others].slice(0, MAX_RIVALS) };
  }
  const beat = book.beat
    .map((b) => (b.id === id ? { id, right: b.right + 1 } : b))
    .filter((b) => b.right < SHAKEN_OFF);
  return { ...book, seen, beat };
}

/** One game finished. A tie does not move the date: the first time is the one that counts. */
export function noteGame(book: RushBook, kept: number, now: number): RushBook {
  const better = kept > book.best;
  return {
    ...book,
    games: book.games + 1,
    best: better ? kept : book.best,
    at: better ? now : book.at,
  };
}

// ── The deck ────────────────────────────────────────────────────────────────

export interface Card {
  id: string;
  /** Whether the right line is the top one. */
  goodFirst: boolean;
}

type Rand = () => number;

function shuffle<T>(list: readonly T[], rand: Rand): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Never the same side more than three times running, or a thumb learns it. */
function withSides(ids: readonly string[], rand: Rand): Card[] {
  let last = false;
  let run = 0;
  return ids.map((id) => {
    let goodFirst = rand() < 0.5;
    if (run === 3 && goodFirst === last) goodFirst = !last;
    run = goodFirst === last ? run + 1 : 1;
    last = goodFirst;
    return { id, goodFirst };
  });
}

/**
 * Every line there is, in the order this seller gets them: new ones first, then
 * the ones they saw longest ago, with the ones that beat them dropped in from
 * the second or third place on, two or three apart.
 */
export function deal(ids: readonly string[], book: RushBook, rand: Rand = Math.random): Card[] {
  const exists = new Set(ids);
  const back = book.beat.map((b) => b.id).filter((id) => exists.has(id));
  const beaten = new Set(back);
  const seen = book.seen.filter((id) => exists.has(id) && !beaten.has(id));
  const known = new Set([...back, ...seen]);
  /* The older half before the newer half, shuffled inside each. Without it,
     once everything has been seen a quarter of every game is the game before. */
  const half = Math.floor(seen.length / 2);
  const order = [
    ...shuffle(ids.filter((id) => !known.has(id)), rand),
    ...shuffle(seen.slice(half), rand),
    ...shuffle(seen.slice(0, half), rand),
  ];
  const oneOr = (n: number) => n + Math.floor(rand() * 2);
  let at = oneOr(1);
  back.forEach((id, i) => {
    order.splice(at, 0, id);
    at += oneOr(2);
    // A game loses three at most, and all three belong in the next one's first eight.
    if (i + 1 < WALKS) at = Math.min(at, 7);
  });
  return withSides(order, rand);
}

// ── A game ──────────────────────────────────────────────────────────────────

/** `kept` is the blink of green between a right answer and the next customer. */
export type Phase = 'playing' | 'kept' | 'missed' | 'paused' | 'over';
export type Ending = 'time' | 'walked' | 'cleared';

export interface RushGame {
  deck: readonly Card[];
  at: number;
  kept: number;
  /** The ids that walked, in order. */
  missed: readonly string[];
  /** On the clock when it last stopped. */
  left: number;
  /** When it started running again, or null while it is stopped. */
  since: number | null;
  phase: Phase;
  ending?: Ending;
}

export function newGame(deck: readonly Card[], now: number): RushGame {
  return { deck, at: 0, kept: 0, missed: [], left: GAME_MS, since: now, phase: 'playing' };
}

export function timeLeft(g: RushGame, now: number): number {
  const spent = g.since === null ? 0 : Math.max(0, now - g.since);
  return Math.max(0, g.left - spent);
}

const over = (g: RushGame, ending: Ending): RushGame => ({ ...g, phase: 'over', ending, since: null });

/** Say one of the two lines. A tap that lands after the minute is up does not count. */
export function answer(g: RushGame, right: boolean, now: number): RushGame {
  if (g.phase !== 'playing') return g;
  const left = timeLeft(g, now);
  if (left <= 0) return over({ ...g, left }, 'time');
  if (right) return { ...g, kept: g.kept + 1, left, since: null, phase: 'kept' };
  return {
    ...g,
    missed: [...g.missed, g.deck[g.at].id],
    left: Math.max(0, left - MISS_MS),
    since: null,
    phase: 'missed',
  };
}

/** On to the next customer, or back to this one after a pause. */
export function carryOn(g: RushGame, now: number): RushGame {
  if (g.phase === 'paused') return { ...g, phase: 'playing', since: now };
  if (g.phase !== 'kept' && g.phase !== 'missed') return g;
  if (g.missed.length >= WALKS) return over(g, 'walked');
  if (g.left <= 0) return over(g, 'time');
  if (g.at + 1 >= g.deck.length) return over(g, 'cleared');
  return { ...g, at: g.at + 1, phase: 'playing', since: now };
}

/** Somebody real walked up. Whatever was already answered stays answered. */
export function pause(g: RushGame, now: number): RushGame {
  if (g.phase === 'paused' || g.phase === 'over') return g;
  const next = g.phase === 'playing' ? tick(g, now) : carryOn(g, now);
  if (next.phase !== 'playing') return next;
  return { ...next, left: timeLeft(next, now), since: null, phase: 'paused' };
}

/** Is the minute up? */
export function tick(g: RushGame, now: number): RushGame {
  return g.phase === 'playing' && timeLeft(g, now) <= 0 ? over({ ...g, left: 0 }, 'time') : g;
}

/** Of the moments they lost, the one they lost most. The first of them on a tie. */
export function hurtMost<T>(places: readonly T[]): T | undefined {
  const times = (p: T) => places.filter((q) => q === p).length;
  return places.reduce<T | undefined>(
    (worst, p) => (worst === undefined || times(p) > times(worst) ? p : worst),
    undefined
  );
}
