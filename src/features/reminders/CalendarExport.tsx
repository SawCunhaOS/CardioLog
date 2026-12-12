import { useState } from 'react';
import { useStore } from '@/app/store';
import { TURNO_KEYS, localISO } from '@/shared/lib/clinical';
import { mrpaReport } from '@/shared/lib/mrpa';
import { useI18n } from '@/shared/i18n';
import { download } from '@/features/exports/lib/files';
import { icsText, type IcsEvent } from './lib/ics';

/**
 * Measuring and medicine times as a calendar file, so the phone rings with the app closed.
 * During an MRPA only morning and evening go in, for the days left. Medicine names stay out unless asked.
 */
export function CalendarExport() {
  const { profile, state, now } = useStore();
  const { t } = useI18n(), C = t.calendar;
  const [names, setNames] = useState(false);
  const [done, setDone] = useState(false);

  function build() {
    const start = localISO(now).slice(0, 10), id = profile.id, checklist = t.measure.guide.join('\n');
    const rep = profile.mrpa ? mrpaReport(profile.records, profile.mrpa, now) : null;
    const mrpa = rep && !rep.finished ? rep : null;
    const from = mrpa ? Math.max(mrpa.today - 1, 0) : 0, left = mrpa ? mrpa.plan.days - from : 0;
    const events: IcsEvent[] = TURNO_KEYS.filter((k) => !mrpa || k !== 'tarde').map((k) => ({
      uid: `${id}-${k}@cuidadotododia`, time: state.reminders[k], start: mrpa ? mrpa.days[from].date : start, count: mrpa ? left : undefined,
      title: mrpa ? C.mrpa(t.turnos[k]) : C.measure(t.turnos[k]), description: checklist,
    }));
    for (const m of profile.meds ?? []) for (const time of m.times) {
      events.push({ uid: `${id}-${m.id}-${time.replace(':', '')}@cuidadotododia`, time, start,
        title: names ? C.med(m.dose ? `${m.name}, ${m.dose}` : m.name) : C.medGeneric, description: C.medBody });
    }
    download(`cuidado-todo-dia-agenda-${start}.ics`, new Blob([icsText(events)], { type: 'text/calendar;charset=utf-8' }));
    setDone(true);
  }

  return (
    <section className="stack stack--ruled" aria-labelledby="calTitle">
      <h3 id="calTitle">{C.title}</h3>
      <p className="small">{C.body}</p>
      <p className="small muted">{C.privacy}</p>
      {!!profile.meds?.length && (
        <label className="check"><input type="checkbox" checked={names} onChange={(e) => setNames(e.target.checked)} /> {C.showNames}</label>
      )}
      <div><button className="btn" type="button" onClick={build}>{C.download}</button></div>
      <p className="help" aria-live="polite">{done ? C.done : ''}</p>
    </section>
  );
}
