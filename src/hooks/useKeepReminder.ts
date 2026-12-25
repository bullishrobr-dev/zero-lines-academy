// ─────────────────────────────────────────────────────────────────────────────
// useKeepReminder.ts — keeps the daily reminder with whoever has the phone.
//
// On its own because every screen loads it, and useReminder.ts brings all the
// customers with it.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { canPush, keepReminder } from '../utils/reminder';

/** Mounted once, in App.tsx. */
export function useKeepReminder(userId: string | null, isLoading: boolean): void {
  const { language } = useLanguage();
  const isEs = language === 'es';

  useEffect(() => {
    if (isLoading || !canPush()) return;
    const keep = () => {
      if (document.visibilityState === 'visible') void keepReminder(userId, isEs);
    };
    keep();
    window.addEventListener('online', keep);
    document.addEventListener('visibilitychange', keep);
    return () => {
      window.removeEventListener('online', keep);
      document.removeEventListener('visibilitychange', keep);
    };
  }, [userId, isLoading, isEs]);

  // A notification was tapped while the app was already open (see sw.js).
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const go = (e: MessageEvent) => {
      const open = (e.data as { open?: unknown } | null)?.open;
      if (typeof open === 'string' && open.startsWith('#/')) window.location.hash = open;
    };
    navigator.serviceWorker.addEventListener('message', go);
    return () => navigator.serviceWorker.removeEventListener('message', go);
  }, []);
}
