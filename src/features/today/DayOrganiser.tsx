import { useStore } from '@/app/store';
import { TURNO_KEYS, localISO, turnDay, turnoOf } from '@/shared/lib/clinical';
import { useI18n } from '@/shared/i18n';
import { Compartment, Label } from './Compartment';

/** The signature: the day as a pill organiser, one compartment per shift, each with a stamped label. */
export function DayOrganiser() {
  const { profile, state: { reminders }, now, justSaved } = useStore();
  const { t, f } = useI18n();
  const nowISO = localISO(now), day = turnDay(nowISO), current = TURNO_KEYS.indexOf(turnoOf(nowISO));
  return (
    <div className="organiser" aria-live="polite">
      {TURNO_KEYS.map((k, i) => {
        const done = profile.records.filter((r) => turnDay(r.dt) === day && turnoOf(r.dt) === k).sort((a, b) => b.dt.localeCompare(a.dt))[0];
        const at = reminders[k];
        const late = i < current || (i === current && nowISO.slice(11, 16) >= at);
        return (
          <Compartment key={k} tone={k} title={t.turnos[k]} sub={t.today.reminder(f.time(at))} stub={t.turnoRange[k]}>
            {done ? (
              <Label caption={t.today.measured} value={`${done.sys}/${done.dia}`} extra={done.bpm && <span>{done.bpm} BPM</span>}
                stamp={t.today.done(f.time(done.dt.slice(11, 16)))} fresh={done.id === justSaved} />
            ) : (
              <Label caption={late ? t.today.none : t.today.next} value="–/–" stamp={late ? t.today.pending : t.today.scheduled(f.time(at))} grey />
            )}
          </Compartment>
        );
      })}
    </div>
  );
}
