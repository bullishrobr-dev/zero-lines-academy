// ─────────────────────────────────────────────────────────────────────────────
// dailyCustomer.ts — the rules of Customer of the Day. No React, no storage.
//
// ── WHO TURNS UP ────────────────────────────────────────────────────────────
// Worked out from the date alone, so both shops get the same person on the same
// day with no server involved, and it works with no signal.
//
// ── WHAT A BAD LINE COSTS ───────────────────────────────────────────────────
// A tempting-but-soft line costs one step. A line that loses them costs two.
// Steps come off the price the way they do in the chair: gift off, voucher, full
// market and the manager. Four steps and the chair is empty, which is the same
// as saying two lines that lose them, and that is about right: on the street it
// is usually one.
// ─────────────────────────────────────────────────────────────────────────────

import { DAILY_ROSTER, type DailyCustomer } from '../data/dailyRoster';
import { SYRINGE_LADDER, descentSteps, parallelOptions } from '../data/pricing';

export type Score = 100 | 50 | 0;

export const BEATS = 5;
const WALK_AT = 4;
const COST: Record<Score, number> = { 100: 0, 50: 1, 0: 2 };

/** Customer number 1 stood in front of the shop on this day. */
const FIRST_DAY = Date.UTC(2026, 11, 23);
const DAY_MS = 86_400_000;

/** Local date key. Deliberately not UTC, like every other daily thing here. */
export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 1 on the first day, 2 on the next. Never below 1, whatever the phone's clock says. */
export function dayNumber(d: Date): number {
  const today = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(1, Math.round((today - FIRST_DAY) / DAY_MS) + 1);
}

export function customerForDay(day: number): DailyCustomer {
  return DAILY_ROSTER[(day - 1) % DAILY_ROSTER.length];
}

const ORDERS: [number, number, number][] = [
  [0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0],
];

/**
 * The order the three moves are shown in: same for everybody on the same day,
 * different at every beat, and different again each time you practise.
 */
export function moveOrder(day: number, beat: number, round = 0): [number, number, number] {
  let h = (day * 73_856_093) ^ ((beat + 1) * 19_349_663) ^ (round * 83_492_791);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return ORDERS[(h >>> 0) % ORDERS.length];
}

function steps(scores: readonly Score[]): number {
  return scores.reduce<number>((n, s) => n + COST[s], 0);
}

export function hasWalked(scores: readonly Score[]): boolean {
  return steps(scores) >= WALK_AT;
}

export function isOver(scores: readonly Score[]): boolean {
  return scores.length >= BEATS || hasWalked(scores);
}

/** What they pay after 0, 1, 2 and 3 steps lost. */
function payTable(c: DailyCustomer): number[] {
  const down = descentSteps(SYRINGE_LADDER);
  const from = down.findIndex((r) => r.id === c.best);
  const prices = down.slice(from).map((r) => r.price);
  // Two for the price of the second offer. It heads this table because it is
  // what a clean game is worth on this customer, not because anybody descends
  // from it: lose one step and they simply take the one syringe at Offer 1.
  if (c.optionBAt !== undefined) prices.unshift(parallelOptions(SYRINGE_LADDER)[0].price);
  return prices;
}

/** The most anybody could have got out of them. */
export function bestPrice(c: DailyCustomer): number {
  return payTable(c)[0];
}

/** What they paid, or null if they walked. */
export function pricePaid(c: DailyCustomer, scores: readonly Score[]): number | null {
  if (hasWalked(scores)) return null;
  const table = payTable(c);
  return table[Math.min(steps(scores), table.length - 1)];
}

/** The numbers the reveal falls through, top to bottom, ending on what they paid. */
export function revealSteps(c: DailyCustomer, paid: number | null): number[] {
  const { europeAnchor, base } = SYRINGE_LADDER;
  const down = descentSteps(SYRINGE_LADDER).map((r) => r.price);
  if (paid === null) return [europeAnchor, base, ...down];
  if (c.optionBAt !== undefined && paid === bestPrice(c)) return [...new Set([europeAnchor, base, paid])];
  return [europeAnchor, base, ...down.filter((p) => p >= paid)];
}

/** Turning up pays. Selling pays more, and selling well pays most. */
export function xpFor(c: DailyCustomer, paid: number | null): number {
  if (paid === null) return 5;
  return 10 + Math.round((20 * paid) / bestPrice(c));
}

/* ─── Beat me ─── */

/** What somebody else got out of the same customer, on the same day. */
export interface Challenge {
  by: string;
  /** null = the customer walked out on them. */
  paid: number | null;
}

/** First name only, and only things that belong in a name. */
export function firstName(name: string): string {
  return (name.trim().split(/\s+/)[0] ?? '').replace(/[^\p{L}\p{M}'’-]/gu, '').slice(0, 16);
}

/**
 * Four letters that are the same every time for the same person, so your own link
 * is not a challenge and one from somebody with your name is. It says nothing
 * about who they are.
 */
export function challengeTag(userId: string): string {
  let h = 2166136261;
  for (const ch of userId) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36).padStart(4, '0').slice(-4);
}

/** What goes on the end of the link. */
export function challengeQuery(day: number, by: string, paid: number | null, userId = ''): string {
  const q = new URLSearchParams({ d: String(day), vs: String(paid ?? 0) });
  const name = firstName(by);
  if (name) q.set('by', name);
  if (userId) q.set('t', challengeTag(userId));
  return q.toString();
}

/** Did this person send this link themselves? */
export function isOwnChallenge(search: string, userId: string): boolean {
  return new URLSearchParams(search).get('t') === challengeTag(userId);
}

/**
 * Reads it back. Null unless it is about today's customer, has a name on it, and
 * is a price this customer can actually pay: it is only text in a link, and
 * anybody can type one.
 */
export function readChallenge(search: string, day: number, c: DailyCustomer): Challenge | null {
  const q = new URLSearchParams(search);
  if (q.get('d') !== String(day)) return null;
  const by = firstName(q.get('by') ?? '');
  if (!by || !q.has('vs')) return null;
  const paid = Number(q.get('vs'));
  if (paid === 0) return { by, paid: null };
  return payTable(c).includes(paid) ? { by, paid } : null;
}

const SQUARE: Record<Score, string> = { 100: '🟩', 50: '🟨', 0: '🟥' };

/** The row of squares for the group chat. White is a moment that never came. */
export function squares(scores: readonly Score[]): string {
  return Array.from({ length: BEATS }, (_, i) => (i < scores.length ? SQUARE[scores[i]] : '⬜')).join('');
}

/** The first moment that cost the most, or -1 for a clean game. */
export function costliestBeat(scores: readonly Score[]): number {
  const worst = Math.min(...scores);
  return worst === 100 ? -1 : scores.findIndex((s) => s === worst);
}

/** Monday to Sunday of the week `d` is in, as date keys. */
export function weekOf(d: Date): string[] {
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) =>
    dateKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i))
  );
}
