import { useStore } from '@/app/store';
import { TURNO_KEYS, localISO, turnDay, turnoOf } from '@/shared/lib/clinical';
import { useI18n } from '@/shared/i18n';

/** One-column layouts put the reading flow below the day; this jumps to it and opens it. */
function goToForm() {
  document.getElementById('measure')?.scrollIntoView({ block: 'start' });
  const start = document.getElementById('measureStart');
  if (start) start.click(); else document.getElementById('fSys')?.focus({ preventScroll: true });
}

/** The signature: the day as a pill organiser, one compartment per shift, each with a stamped label. */
export function DayOrganiser() {
  const { profile, state: { reminders }, now, justSaved } = useStore();
  const { t, f } = useI18n();
  const nowISO = localISO(now), day = turnDay(nowISO), current = TURNO_KEYS.indexOf(turnoOf(nowISO));
  return (
    <section aria-labelledby="todayTitle">
      <div className="section-head">
        <h2 id="todayTitle">{t.today.title}</h2>
        <p>{f.longDay(now)}</p>
      </div>
      <div className="organiser" aria-live="polite">
        {TURNO_KEYS.map((k, i) => {
          const done = profile.records.filter((r) => turnDay(r.dt) === day && turnoOf(r.dt) === k).sort((a, b) => b.dt.localeCompare(a.dt))[0];
          const at = reminders[k];
          const late = i < current || (i === current && nowISO.slice(11, 16) >= at);
          return (
            <div className="compartment" data-turno={k} key={k}>
              <h3>{t.turnos[k]}</h3>
              <span className="compartment__when">{t.today.reminder(f.time(at))}</span>
              {done ? (
                <div className="label-card">
                  <span className="muted">{t.today.measured}</span>
                  <span className="label-card__reading">{done.sys}/{done.dia}</span>
                  {done.bpm && <span>{done.bpm} BPM</span>}
                  <span className={'stamp' + (done.id === justSaved ? ' stamp--new' : '')}>{t.today.done(f.time(done.dt.slice(11, 16)))}</span>
                </div>
              ) : (
                <div className="label-card">
                  <span className="muted">{late ? t.today.none : t.today.next}</span>
                  <span className="label-card__reading">–/–</span>
                  <span className="stamp stamp--grey">{late ? t.today.pending : t.today.scheduled(f.time(at))}</span>
                </div>
              )}
              <span className="compartment__stub">{t.turnoRange[k]}</span>
            </div>
          );
        })}
      </div>
      <button className="btn btn--primary organiser__go" type="button" onClick={goToForm}>{t.form.go}</button>
    </section>
  );
}
