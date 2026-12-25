// ─────────────────────────────────────────────────────────────────────────────
// useReminder.ts — the daily reminder, as a screen sees it. The work is done in
// utils/reminder.ts.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from 'react';
import { useAuthContext } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { dayNumber } from '../utils/dailyCustomer';
import {
  askForReminder, canPush, keepReminder, needsHomeScreen, readWish, serverKey, stopReminder, writeWish,
} from '../utils/reminder';

/**
 * hidden       this phone cannot, or the server is not set up for it
 * home-screen  an iPhone with the app still in Safari
 * blocked      they said no to notifications, and only the phone's settings undo that
 */
export type ReminderState = 'hidden' | 'home-screen' | 'blocked' | 'off' | 'on';

/** How long "not now" lasts. */
const ASK_AGAIN_DAYS = 14;

export function useReminder() {
  const { user } = useAuthContext();
  const { language } = useLanguage();
  const isEs = language === 'es';
  const [wish, setWish] = useState(readWish);
  const [ready, setReady] = useState(wish.on);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!canPush() && !needsHomeScreen()) return;
    let here = true;
    void serverKey().then((k) => here && k && setReady(true));
    return () => {
      here = false;
    };
  }, []);

  const state: ReminderState =
    !ready || !user ? 'hidden'
      : needsHomeScreen() ? 'home-screen'
        : !canPush() ? 'hidden'
          : Notification.permission === 'denied' ? 'blocked'
            : wish.on && Notification.permission === 'granted' ? 'on' : 'off';

  const today = dayNumber(new Date());
  const id = user?.id ?? '';

  const turnOn = useCallback(async () => {
    setBusy(true);
    setFailed(false);
    const said = await askForReminder(id, isEs).catch(() => 'failed' as const);
    setFailed(said === 'failed');
    setWish(readWish());
    setBusy(false);
  }, [id, isEs]);

  const turnOff = useCallback(() => {
    void stopReminder(id, today);
    setWish(readWish());
  }, [id, today]);

  const setHour = useCallback((hour: number) => {
    writeWish({ hour });
    setWish(readWish());
    void keepReminder(id, isEs);
  }, [id, isEs]);

  const notNow = useCallback(() => {
    writeWish({ no: today });
    setWish(readWish());
  }, [today]);

  return {
    state,
    hour: wish.hour,
    busy,
    failed,
    mayAsk: wish.no === undefined || today - wish.no >= ASK_AGAIN_DAYS,
    turnOn,
    turnOff,
    setHour,
    notNow,
  };
}
