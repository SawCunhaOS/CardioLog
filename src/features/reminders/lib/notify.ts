/**
 * Shows a notification. Android Chrome (and the installed app) refuses `new Notification()` with "Illegal
 * constructor": there it must go through the service worker. Desktop without a service worker (dev) uses the
 * constructor. Best effort: a refused notification never breaks the page.
 */
export async function notify(title: string, options: NotificationOptions): Promise<void> {
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (reg) await reg.showNotification(title, options);
    else new Notification(title, options);
  } catch { /* notifications are optional */ }
}
