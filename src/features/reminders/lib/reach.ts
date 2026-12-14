/**
 * How far an in-app reminder reaches on this device. Without a server there is no Web Push, and the browser API that
 * scheduled a local notification for later (Notification Triggers) was dropped; Periodic Background Sync lets the
 * browser pick when to run (hours apart at best), so it cannot hit 08:00. A reminder therefore needs the page running:
 * - `tab`: the site in a browser tab; it rings while that tab is open (a phone also pauses tabs in the background).
 * - `app`: the installed app; it rings while the app is open; closed, nothing runs.
 * - `installFirst`: an iPhone or iPad in Safari, which only notifies from the app added to the Home Screen (iOS 16.4+).
 * - `unsupported`: no notifications in this browser.
 * With the app closed, only the calendar file (.ics, alarm at each time) rings, installed or not.
 */
export type Reach = 'tab' | 'app' | 'installFirst' | 'unsupported';

export function reminderReach(env: { notifications: boolean; installed: boolean; ios: boolean }): Reach {
  if (env.ios && !env.installed) return 'installFirst';
  if (!env.notifications) return 'unsupported';
  return env.installed ? 'app' : 'tab';
}
