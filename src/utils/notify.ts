// ─────────────────────────────────────────────────────────────────────────────
// notify.ts — a notification from the app itself.
//
// Through the service worker, always. `new Notification()` works on a computer
// and is refused on Android, so the on-shift prompts spent months showing up only
// inside the app on the phones they were written for. The worker also handles the
// tap (public/sw.js): to `route`, or wherever they were if it has none.
// ─────────────────────────────────────────────────────────────────────────────

/** `tag` replaces the last one of its kind instead of stacking them up. */
export async function notify(title: string, body: string, tag: string, route?: string): Promise<void> {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const options: NotificationOptions & { renotify: boolean } = {
      body,
      tag,
      // Or Android swaps it for the last one without a sound.
      renotify: true,
      icon: './icon-192.png',
      badge: './badge-96.png',
      data: { open: route && `#${route}` },
    };
    await reg?.showNotification(title, options);
  } catch {
    /* no permission or no support: whatever is on the screen already said it */
  }
}
