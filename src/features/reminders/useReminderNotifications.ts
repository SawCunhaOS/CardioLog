import { useEffect, useRef } from 'react';
import { notify } from './lib/notify';
import { dueReminders } from './lib/due';
import { useStore } from '@/app/store';
import { localISO } from '@/shared/lib/clinical';
import { useI18n } from '@/shared/i18n';

/**
 * Shows what dueReminders finds, once each, for every profile on the device. Runs only while the app is open:
 * a website cannot wake itself up later without a server (see lib/reach.ts); the calendar file covers that.
 */
export function useReminderNotifications() {
  const { now, readOnly, state } = useStore();
  const { t, f } = useI18n();
  const notified = useRef(new Set<string>());
  useEffect(() => {
    if (readOnly || !('Notification' in window) || Notification.permission !== 'granted') return;
    const due = dueReminders(state.profiles, state.reminders, localISO(now), {
      app: 'Cuidado Todo Dia',
      shift: (k, at) => t.reminders.notification(t.turnos[k], f.time(at)),
      med: (m) => t.meds.notification(m.name, [m.strength, m.dose].filter(Boolean).join(', ')),
    });
    for (const d of due) {
      if (notified.current.has(d.key)) continue;
      notified.current.add(d.key);
      void notify(d.title, { body: d.body, icon: './icon.svg', tag: d.key, data: { profile: d.profileId } });
    }
  }, [now, readOnly, state.profiles, state.reminders, t, f]);
}
