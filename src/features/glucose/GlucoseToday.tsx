import { useStore } from '@/app/store';
import { Compartment, Label } from '@/features/today/Compartment';
import { TURNO_KEYS, localISO, turnDay, turnoOf } from '@/shared/lib/clinical';
import { classifyGlucose, targetGroup } from '@/shared/lib/glucose';
import { useI18n } from '@/shared/i18n';
import { Badge } from '@/shared/ui/Badge';

/** Today's glucose in the same organiser as blood pressure: per shift, the latest reading with its reference. */
export function GlucoseToday() {
  const { profile, age, now, justSaved } = useStore();
  const { t, f } = useI18n(), G = t.glucose;
  const day = turnDay(localISO(now)), group = targetGroup(age?.years ?? null, profile.elderlyCare);
  const today = (profile.glucose ?? []).filter((g) => turnDay(g.dt) === day);
  return (
    <div className="organiser" aria-live="polite">
      {TURNO_KEYS.map((k) => {
        const inTurn = today.filter((g) => turnoOf(g.dt) === k), last = inTurn.at(-1);
        const c = last && classifyGlucose(last.value, last.moment, profile.diabetesMode, group);
        return (
          <Compartment key={k} tone={k} title={t.turnos[k]} sub={inTurn.length ? t.today.turnCount(inTurn.length) : t.turnoRange[k]} stub={last && G.momentsShort[last.moment]}>
            {last ? (
              <Label caption={t.today.measured} value={last.value} unit="mg/dL" extra={c && c.sev !== null && <Badge sev={c.sev}>{G.cls[c.key]}</Badge>}
                stamp={t.today.done(f.time(last.dt.slice(11, 16)))} fresh={last.id === justSaved} />
            ) : <Label caption={t.today.noRecord} />}
          </Compartment>
        );
      })}
    </div>
  );
}
