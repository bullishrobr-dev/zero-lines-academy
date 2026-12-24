// ─────────────────────────────────────────────────────────────────────────────
// useCloudBackup.ts — the phone-only progress, mirrored to the database.
//
// XP, lessons and quiz results already have their own tables. Everything else a
// seller builds up — flashcard history, daily check-ins, the shift streak, the
// activity log — used to exist only in this phone's storage, so a new phone, a
// reinstall, or iOS clearing a web app's storage took it for good.
//
// This copies those keys (BACKUP_KEYS in utils/deviceVault.ts — never the
// journal) to one row per person, and `restoreFromCloud` hands them back on the
// next sign-in. The rules match the stats mirror in useProgress:
//
//   · Read before you write. Nothing is pushed until the server's copy has been
//     read, and the push is that copy plus whatever this phone holds — a key
//     this phone does not have is kept, never dropped. A backup only grows.
//   · Where both hold a key, the fuller copy wins (utils/fuller.ts), in both
//     directions. A new phone's zeros must not replace a year of flashcards.
//   · Every failure is swallowed. The backup is a safety net, and a safety net
//     that breaks a screen when the signal drops is worse than none.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isDatabaseConfigured } from '@/backend/mockBackend';
import * as db from '@/backend/db';
import { BACKUP_KEYS, collect, deviceOwner, leaveInVault, mergeIn, type Snapshot } from '@/utils/deviceVault';
import { fuller } from '@/utils/fuller';

/** How often a signed-in phone checks whether there is anything new to back up. */
const BACKUP_EVERY_MS = 2 * 60 * 1000;
/** Signing in must never hang on a slow backup read. */
const RESTORE_TIMEOUT_MS = 4000;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

/**
 * Merge this phone's keys into the server's copy and write it, if anything
 * changed. Resolves true when the server now holds this phone's state.
 *
 * It works the other way too. A sign-in on bad signal does not wait for the
 * backup, so this may be the first time the phone hears of it: whatever the
 * server has more of is left for the next time the app opens.
 */
export async function backUpNow(
  userId: string,
  local: Snapshot = collect(BACKUP_KEYS),
  as?: SupabaseClient
): Promise<boolean> {
  if (!isDatabaseConfigured || !userId) return false;
  try {
    const server = await db.pullDeviceBackup(userId, as);
    if (server === null) return false; // could not read it, so do not overwrite it
    const merged: Snapshot = { ...server };
    const missing: Snapshot = {};
    for (const k of BACKUP_KEYS) {
      if (k in server && k in local) merged[k] = fuller(k, local[k], server[k]);
      else if (k in local) merged[k] = local[k];
      if (k in merged && merged[k] !== local[k]) missing[k] = merged[k];
    }
    leaveInVault(userId, missing);
    if (JSON.stringify(merged) === JSON.stringify(server)) return true;
    await db.pushDeviceBackup(userId, merged, as);
    return true;
  } catch {
    return false;
  }
}

/** On sign-in: bring in whatever the server's copy has more of than this phone. */
export async function restoreFromCloud(userId: string): Promise<void> {
  if (!isDatabaseConfigured || !userId) return;
  try {
    const server = await withTimeout(db.pullDeviceBackup(userId), RESTORE_TIMEOUT_MS);
    // The phone may have changed hands while it was on its way.
    if (server && (deviceOwner() ?? userId) === userId) mergeIn(server, BACKUP_KEYS);
  } catch {
    /* backUpNow asks again in a few seconds */
  }
}

/** Mounted once in App.tsx. Backs up periodically and whenever the app is put away. */
export function useCloudBackup(userId: string | null): void {
  useEffect(() => {
    if (!isDatabaseConfigured || !userId) return;

    let lastSent = '';
    let inFlight = false;
    const run = () => {
      if (inFlight) return;
      const local = collect(BACKUP_KEYS);
      const json = JSON.stringify(local);
      if (json === lastSent) return;
      inFlight = true;
      void backUpNow(userId, local).then((ok) => {
        inFlight = false;
        if (ok) lastSent = json;
      });
    };

    // A first pass shortly after opening, so a phone that has never been backed
    // up is covered on the first day, not after the first two minutes of use.
    const first = window.setTimeout(run, 5000);
    const every = window.setInterval(run, BACKUP_EVERY_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') run();
    };
    window.addEventListener('online', run);
    window.addEventListener('pagehide', run);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
      window.removeEventListener('online', run);
      window.removeEventListener('pagehide', run);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [userId]);
}
