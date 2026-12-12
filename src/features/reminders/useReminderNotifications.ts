import { useEffect, useRef } from 'react';
import { useStore } from '@/app/store';
import { localISO, turnDay, turnoOf } from '@/shared/lib/clinical';
import { useI18n } from '@/shared/i18n';

/** Notifies once per shift, after its reminder time, if that shift has no reading yet. Runs while the app is open. */
export function useReminderNotifications() {
  const { now, readOnly, profile, state } = useStore();
  const { t, f } = useI18n();
  const notified = useRef(new Set<string>());
  useEffect(() => {
    if (readOnly || !('Notification' in window) || Notification.permission !== 'granted') return;
    const nowISO = localISO(now), day = turnDay(nowISO), k = turnoOf(nowISO), at = state.reminders[k];
    const done = profile.records.some((r) => turnDay(r.dt) === day && turnoOf(r.dt) === k);
    if (!done && nowISO.slice(11, 16) >= at && !notified.current.has(day + k)) {
      notified.current.add(day + k);
      new Notification('Cuidado Todo Dia', { body: t.reminders.notification(t.turnos[k], f.time(at)), icon: './icon.svg' });
    }
  }, [now, readOnly, profile.records, state.reminders, t, f]);
}
