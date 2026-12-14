import { useStore } from '@/app/store';
import { Compartment, Label } from '@/features/today/Compartment';
import { adequateWeight, bmiOf, classifyBmi, classifyWhtr, whtrOf } from '@/shared/lib/anthro';
import { useI18n } from '@/shared/i18n';
import { Badge } from '@/shared/ui/Badge';

/** Weight, BMI and waist/height as three compartments, from the last weighing (SISVAN for the age). */
export function WeightToday() {
  const { profile, age, justSaved } = useStore();
  const { t, f } = useI18n(), C = t.today.cards, A = t.anthro;
  const all = profile.anthro ?? [], last = all.at(-1), prev = all.at(-2);
  if (!last) return <p className="kind__empty">{t.today.weightNone}</p>;
  const years = age?.years ?? null, bmi = bmiOf(last.weightKg, last.heightCm), c = classifyBmi(bmi, years), range = adequateWeight(last.heightCm, years);
  const w = last.waistCm ? whtrOf(last.waistCm, last.heightCm) : null;
  const diff = prev ? Math.round((last.weightKg - prev.weightKg) * 10) / 10 : null;
  const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + f.number(Math.abs(n));
  return (
    <div className="organiser">
      <Compartment tone="mint" title={C.weight} sub={C.weightSub} stub={range && `${C.adequate}: ${f.number(range[0])}–${f.number(range[1])} kg`}>
        <Label caption={`${last.heightCm} cm`} value={f.number(last.weightKg)} unit="kg"
          extra={diff !== null && <span>{C.since(signed(diff), f.date(prev!.dt))}</span>} stamp={C.at(f.date(last.dt))} fresh={last.id === justSaved} />
      </Compartment>
      <Compartment tone="sky" title={C.bmi} sub={C.bmiSub} stub={A.source}>
        <Label caption="kg/m²" value={f.number(bmi)} extra={c ? <Badge sev={c.sev}>{A.cls[c.key]}</Badge> : <span className="small">{A.under20}</span>} />
      </Compartment>
      <Compartment tone="lilac" title={C.whtr} sub={C.whtrSub} stub={last.waistCm ? `${A.cols.waist}: ${last.waistCm} cm` : undefined}>
        {w !== null ? <Label caption={A.cols.waist} value={f.number(w)} extra={<Badge sev={classifyWhtr(w).sev}>{A.whtrCls[classifyWhtr(w).key]}</Badge>} />
          : <Label caption={C.noWaist} />}
      </Compartment>
    </div>
  );
}
