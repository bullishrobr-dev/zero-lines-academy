// ─────────────────────────────────────────────────────────────────────────────
// reminder.ts — the daily reminder, on this phone. Owns `zl_reminder`.
//
// The seller asks for it here, the server remembers the phone and the hour
// (supabase/reminders.sql), a small job knocks once a day, and the service worker
// writes the message. The knock is empty, so what it says is left on the phone by
// leaveWords() every time the app opens, in their language.
//
// ── A SHARED PHONE ──────────────────────────────────────────────────────────
// The phone has ONE address for all of this, whoever is signed in. So the wish is
// theirs and goes into their vault with everything else, and the address follows
// it: nobody signed in, or somebody who did not ask, and the phone lets go of it.
// keepReminder() is the only thing that decides, and it runs whenever the app is
// opened or changes hands.
// ─────────────────────────────────────────────────────────────────────────────

import * as db from '../backend/db';
import { isDatabaseConfigured } from '../backend/supabaseClient';
import { deviceOwner } from './deviceVault';

const LS_KEY = 'zl_reminder';
const WORDS = 'zero-lines-reminder'; // the same name as in public/sw.js
/** Longer than the server keeps trying somebody who never opens the app. */
const DAYS_AHEAD = 45;

export const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21] as const;
const FIRST_HOUR = 10;

interface Wish {
  on: boolean;
  hour: number;
  /** The last thing the server was told: day, hour and address. */
  told?: string;
  /** The day they said no, so it is not asked again tomorrow. */
  no?: number;
}

export function readWish(): Wish {
  try {
    const w = JSON.parse(localStorage.getItem(LS_KEY) || 'null') as Partial<Wish> | null;
    return {
      on: w?.on === true,
      hour: HOURS.some((h) => h === w?.hour) ? w!.hour! : FIRST_HOUR,
      ...(typeof w?.told === 'string' ? { told: w.told } : {}),
      ...(typeof w?.no === 'number' ? { no: w.no } : {}),
    };
  } catch {
    return { on: false, hour: FIRST_HOUR };
  }
}

export function writeWish(change: Partial<Wish>): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({ ...readWish(), ...change }));
  } catch {
    /* full phone: it is asked again next time */
  }
}

export function canPush(): boolean {
  return isDatabaseConfigured && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

/** An iPhone or iPad only allows it once the app is on the Home Screen. */
export function needsHomeScreen(): boolean {
  const apple = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    // An iPad says it is a Mac. No Mac has a touch screen.
    (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return isDatabaseConfigured && apple && !('PushManager' in window);
}

let key: Promise<string | null> | null = null;
/** Null means "not now", and it is asked again next time. */
export function serverKey(): Promise<string | null> {
  key ??= db.pushKey().catch(() => null).then((k) => {
    if (!k) key = null;
    return k;
  });
  return key;
}

const bytes = (b64url: string) =>
  Uint8Array.from(atob(b64url.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** The first public/sw.js that knows what to do with a push. */
const FIRST_WORKER = 22;

/**
 * An update runs with the old worker until the app has been closed properly, and
 * the old one would let a reminder arrive and show nothing, which on an iPhone
 * costs them the permission. So the new one has to be in charge first.
 */
async function workerKnowsHow(reg: ServiceWorkerRegistration): Promise<void> {
  const end = Date.now() + 15_000;
  // A worker clears away the caches of the ones before it when it takes over.
  while ((await caches.keys()).some((n) => Number(/^zero-lines-v(\d+)$/.exec(n)?.[1]) < FIRST_WORKER)) {
    if (Date.now() > end) throw new Error('the old worker is still in charge');
    reg.waiting?.postMessage('SKIP_WAITING');
    await new Promise((r) => setTimeout(r, 250));
  }
}

async function address(k: string): Promise<PushSubscription> {
  const reg = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, no) => setTimeout(() => no(new Error('no service worker')), 8000)),
  ]);
  const want = bytes(k);
  let sub = await reg.pushManager.getSubscription();
  const has = sub?.options.applicationServerKey;
  // Made for another key, so our knock would be turned away at the door.
  if (sub && has && String(new Uint8Array(has)) !== String(want)) {
    await sub.unsubscribe();
    sub = null;
  }
  if (sub) return sub;
  await workerKnowsHow(reg);
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want });
}

async function letGo(): Promise<string | null> {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  await sub?.unsubscribe();
  return sub?.endpoint ?? null;
}

/** Signing out: the address the server has to forget, before the wish is put away. */
export function handBackAddress(): string | null {
  const { told } = readWish();
  if (!told) return null;
  writeWish({ told: '' });
  return told.split(' ')[2] || null;
}

export async function wordsFor(when: Date, isEs: boolean) {
  const { customerForDay, dayNumber } = await import('./dailyCustomer');
  const c = customerForDay(dayNumber(when));
  return {
    title: isEs ? `${c.name} te está esperando` : `${c.name} is waiting for you`,
    body: isEs ? `${c.fromEs}. ${c.storyEs}` : `${c.from}. ${c.story}`,
  };
}

async function leaveWords(isEs: boolean): Promise<void> {
  const { dateKey } = await import('./dailyCustomer');
  const days: Record<string, { title: string; body: string }> = {};
  const now = new Date();
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    days[dateKey(d)] = await wordsFor(d, isEs);
  }
  const cache = await caches.open(WORDS);
  await cache.put('./reminder.json', new Response(JSON.stringify({ lang: isEs ? 'es' : 'en', days })));
}

/* One at a time. Signing out and the next seller signing in are a second apart,
   and "let go" landing after "subscribe" would leave them with nothing. */
let last: Promise<unknown> = Promise.resolve();
function inTurn<T>(fn: () => Promise<T>): Promise<T> {
  const mine = last.then(fn, fn);
  last = mine.catch(() => {});
  return mine;
}

async function settle(userId: string | null, isEs: boolean): Promise<boolean> {
  // It waited its turn, and whoever it was for may have signed out since.
  if (userId && deviceOwner() !== userId) return false;
  const wish = readWish();
  if (!userId || !wish.on) {
    await letGo();
    return false;
  }
  if (Notification.permission !== 'granted') return false;
  const k = await serverKey();
  if (!k) return false;
  const { endpoint } = await address(k);
  await leaveWords(isEs);
  const { dateKey } = await import('./dailyCustomer');
  const told = `${dateKey(new Date())} ${wish.hour} ${endpoint}`;
  if (wish.told === told) return true;
  if (!(await db.saveReminder(userId, endpoint, wish.hour))) return false;
  // The phone may have changed hands while that was on its way.
  if (deviceOwner() === userId) writeWish({ told });
  return true;
}

/** Whoever is signed in now, or nobody. Never throws. */
export function keepReminder(userId: string | null, isEs: boolean): Promise<boolean> {
  if (!canPush()) return Promise.resolve(false);
  return inTurn(() => settle(userId, isEs)).catch(() => false);
}

/** Straight from a tap, or the phone will not ask them. */
export async function askForReminder(userId: string, isEs: boolean): Promise<'on' | 'blocked' | 'no' | 'failed'> {
  const answer = await Notification.requestPermission();
  if (answer !== 'granted') return answer === 'denied' ? 'blocked' : 'no';
  if (deviceOwner() !== userId) return 'failed';
  writeWish({ on: true });
  if (await keepReminder(userId, isEs)) return 'on';
  /* That can take a while on a bad signal, long enough for the next seller to have
     the phone. What they asked for is not ours to take back. */
  if (deviceOwner() === userId) {
    writeWish({ on: false });
    void keepReminder(userId, isEs);
  }
  return 'failed';
}

export async function stopReminder(userId: string, today: number): Promise<void> {
  writeWish({ on: false, no: today, told: '' });
  try {
    const was = await inTurn(letGo);
    if (was) await db.dropReminder(userId, was);
  } catch {
    /* no signal. The address is dead either way, and the server finds out. */
  }
}
