// ─────────────────────────────────────────────────────────────────────────────
// useDailyCustomer.ts — owns `zl_daily_customer`, and nothing else writes it.
//
// Every tap is saved as it happens. That does two jobs: you cannot close the app
// to take a line back, and when a real customer walks up in the middle of it you
// can drop the phone in your pocket and pick up where you were.
//
// The result stays with the seller. The XP counts towards their total like
// anything else, but what a customer paid is not sent to the shop's figures: a
// practice number somebody else is watching stops being practice.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useMemo, useState } from 'react';
import type { DailyCustomer } from '../data/dailyRoster';
import {
  customerForDay, dateKey, dayNumber, isOver, pricePaid, weekOf, type Challenge, type Score,
} from '../utils/dailyCustomer';

const LS_KEY = 'zl_daily_customer';
/** Long enough for this week against last week, short enough to never matter. */
const KEEP_DAYS = 60;

interface DayRecord {
  /** Who it was. */
  id: string;
  scores: Score[];
  /** Set once it is over: the price, or null if they walked. */
  paid?: number | null;
  /** Somebody sent them a link: who, and what they got. */
  vs?: Challenge;
}
type Book = Record<string, DayRecord>;

function load(): Book {
  try {
    const parsed = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Book) : {};
  } catch {
    return {};
  }
}

function save(book: Book): void {
  const keep = Object.keys(book).sort().slice(-KEEP_DAYS);
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(Object.fromEntries(keep.map((k) => [k, book[k]]))));
  } catch {
    // Full phone. The game still finishes, it just is not remembered.
  }
}

export interface WeekDay {
  key: string;
  isToday: boolean;
  /** undefined = did not play, null = they walked. */
  paid: number | null | undefined;
}

export function useDailyCustomer() {
  // Fixed when the screen opens. Somebody playing across midnight finishes the
  // customer they started.
  const [now] = useState(() => new Date());
  const [book, setBook] = useState<Book>(load);

  const today = dateKey(now);
  const day = dayNumber(now);
  const customer: DailyCustomer = customerForDay(day);

  // A record for somebody else means the roster changed under it. Start again.
  const record = book[today]?.id === customer.id ? book[today] : undefined;
  const scores = useMemo(() => record?.scores ?? [], [record]);

  /** Say one of the three lines. Returns the scores so far, including this one. */
  const play = useCallback(
    (score: Score): Score[] => {
      const next = [...scores, score];
      const entry: DayRecord = { ...record, id: customer.id, scores: next };
      if (isOver(next)) entry.paid = pricePaid(customer, next);
      const updated = { ...load(), [today]: entry };
      save(updated);
      setBook(updated);
      return next;
    },
    [customer, record, scores, today]
  );

  /** Kept with the day, so it is still there if they stop half way and come back. */
  const takeOn = useCallback(
    (vs: Challenge) => {
      setBook((was) => {
        const had = was[today]?.id === customer.id ? was[today] : { id: customer.id, scores: [] };
        if (had.vs?.by === vs.by && had.vs.paid === vs.paid) return was;
        const updated = { ...load(), [today]: { ...had, vs } };
        save(updated);
        return updated;
      });
    },
    [customer, today]
  );

  const week = useMemo<WeekDay[]>(
    () => weekOf(now).map((key) => ({ key, isToday: key === today, paid: book[key]?.paid })),
    [book, now, today]
  );
  const lastWeekTotal = useMemo(() => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
    return weekOf(d).reduce((n, key) => n + (book[key]?.paid ?? 0), 0);
  }, [book, now]);

  return {
    day,
    /** The date this customer belongs to, whatever the clock says by the end. */
    today,
    customer,
    scores,
    isDone: isOver(scores),
    paid: isOver(scores) ? pricePaid(customer, scores) : null,
    play,
    challenge: record?.vs ?? null,
    takeOn,
    week,
    weekTotal: week.reduce((n, d) => n + (d.paid ?? 0), 0),
    lastWeekTotal,
  };
}
