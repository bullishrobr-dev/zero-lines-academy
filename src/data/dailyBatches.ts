// ─────────────────────────────────────────────────────────────────────────────
// dailyBatches.ts — finds the script for one customer without downloading the
// other forty-one. Fourteen customers in two languages is about 125 KB, and a
// seller only ever meets one of them today.
//
// The service worker downloads every batch in the background anyway, so this
// costs nothing with no signal.
// ─────────────────────────────────────────────────────────────────────────────

import { DAILY_ROSTER } from './dailyRoster';
import type { DailyBeats } from './dailyScript';

type Batch = Record<string, DailyBeats>;

export const PER_BATCH = 14;

/** In roster order: customers 1 to 14, 15 to 28, and so on. */
export const BATCHES: (() => Promise<Batch>)[] = [
  () => import('./dailyCustomers').then((m) => m.BATCH_1),
  () => import('./dailyCustomers2').then((m) => m.BATCH_2),
  () => import('./dailyCustomers3').then((m) => m.BATCH_3),
];

const loading = new Map<string, Promise<DailyBeats>>();

/**
 * The five moments of one customer. The same promise every time for the same id,
 * because React's `use()` needs that. A failed download is forgotten, so trying
 * again really does try again, but not until React has read the failure: forgotten
 * at once, every render started another download, over a thousand in five seconds.
 */
export function beatsFor(id: string): Promise<DailyBeats> {
  const held = loading.get(id);
  if (held) return held;
  const batch = BATCHES[Math.floor(DAILY_ROSTER.findIndex((c) => c.id === id) / PER_BATCH)];
  const beats = batch().then((b) => b[id]);
  beats.catch(() => setTimeout(() => loading.delete(id), 1000));
  loading.set(id, beats);
  return beats;
}
