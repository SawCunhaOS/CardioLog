import { dosesOn } from '@/shared/lib/meds';
import { useEffect, useRef } from 'react';
import { notify } from './lib/notify';
import { useStore } from '@/app/store';
import { localISO, turnDay, turnoOf } from '@/shared/lib/clinical';
import { useI18n } from '@/shared/i18n';

/**
 * Notifies once per shift, after its reminder time, if that shift has no reading yet; and once per medicine dose,
 * within 30 minutes of its time (opening the app at night does not replay the day's doses). Runs while the app is open.
 */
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
      void notify('Cuidado Todo Dia', { body: t.reminders.notification(t.turnos[k], f.time(at)), icon: './icon.svg' });
    }
    const hhmm = nowISO.slice(11, 16), mins = (x: string) => +x.slice(0, 2) * 60 + +x.slice(3, 5);
    for (const m of profile.meds ?? []) {
      for (const time of dosesOn(m, nowISO.slice(0, 10))) {
        const key = nowISO.slice(0, 10) + m.id + time, late = mins(hhmm) - mins(time);
        if (late >= 0 && late <= 30 && !notified.current.has(key)) {
          notified.current.add(key);
          void notify('Cuidado Todo Dia', { body: t.meds.notification(m.name, [m.strength, m.dose].filter(Boolean).join(', ')), icon: './icon.svg', tag: key });
        }
      }
    }
  }, [now, readOnly, profile.records, profile.meds, state.reminders, t, f]);
}
