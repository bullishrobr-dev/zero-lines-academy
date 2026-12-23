// ─────────────────────────────────────────────────────────────────────────────
// useRush.ts — owns `zl_rush`, and nothing else writes it.
//
// Every answer is written down as it happens, so walking away in the middle of a
// game costs that game and nothing else: the lines that beat them still come
// back next time. Each write starts from what is in storage and not from what
// this screen last saw, so a second tab open on the counter does not wipe it.
//
// It stays with the seller. Nothing in here is sent to the shop's figures and
// there is no board: the only score to beat is their own.
//
// It never imports the lines themselves, so a card on the home screen can ask
// for `best` without downloading all of them.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useState } from 'react';
import { cleanBook, deal, noteAnswer, noteGame, type Card, type RushBook } from '../utils/rush';

const LS_KEY = 'zl_rush';

function load(): RushBook {
  try {
    return cleanBook(JSON.parse(localStorage.getItem(LS_KEY) || 'null'));
  } catch {
    return cleanBook(null);
  }
}

function save(book: RushBook): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(book));
  } catch {
    // Full phone. The game still finishes, it just is not remembered.
  }
}

export interface RushResult {
  kept: number;
  /** The best before this game. */
  was: number;
  /** Their very first one, so there was nothing to beat. */
  isFirst: boolean;
}

export function useRush() {
  const [book, setBook] = useState<RushBook>(load);

  const change = useCallback((fn: (b: RushBook) => RushBook) => {
    const next = fn(load());
    save(next);
    setBook(next);
  }, []);

  /** A fresh deck out of these line ids, in the order this seller should get them. */
  const newDeck = useCallback((ids: readonly string[]): Card[] => deal(ids, load()), []);

  const record = useCallback(
    (id: string, right: boolean) => change((b) => noteAnswer(b, id, right)),
    [change]
  );

  const finish = useCallback(
    (kept: number): RushResult => {
      const before = load();
      change((b) => noteGame(b, kept, Date.now()));
      return { kept, was: before.best, isFirst: before.games === 0 };
    },
    [change]
  );

  return {
    best: book.best,
    /** Timestamp of the best, or 0. */
    bestAt: book.at,
    games: book.games,
    /** How many lines are waiting for a rematch. */
    rivals: book.beat.length,
    newDeck,
    record,
    finish,
  };
}
