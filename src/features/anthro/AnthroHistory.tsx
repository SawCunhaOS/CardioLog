import { useStore } from '@/app/store';
import { adequateWeight, bmiOf, classifyBmi, classifyWhtr, whtrOf } from '@/shared/lib/anthro';
import { periodStart } from '@/shared/lib/readings';
import { useI18n } from '@/shared/i18n';
import { Badge } from '@/shared/ui/Badge';
import { IntegrityBadge, useAnnul, type Checks } from '@/features/integrity/integrity';

/** Weight entries of the chosen period with BMI, the SISVAN reference for the age and the change since the previous entry. */
export function AnthroHistory({ periodo, checks, actions = true }: { periodo: string; checks: Checks; actions?: boolean }) {
  const { profile, age, now, readOnly } = useStore();
  const annul = useAnnul();
  const act = actions && !readOnly;
  const { t, f } = useI18n(), A = t.anthro;
  const all = profile.anthro ?? [];
  if (!all.length) return (
    <section aria-labelledby="antTitle">
      <div className="section-head"><h2 id="antTitle">{A.history}</h2><p>{t.history.period(periodo)}</p></div>
      <p className="empty">{A.empty}</p>
    </section>
  );
  const min = periodStart(periodo, now), years = age?.years ?? null;
  const rows = all.filter((a) => !min || a.dt >= min);
  const last = all[all.length - 1], prev = all[all.length - 2], range = adequateWeight(last.heightCm, years);
  const diff = prev ? Math.round((last.weightKg - prev.weightKg) * 10) / 10 : null;
  const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + f.number(Math.abs(n));
  return (
    <section aria-labelledby="antTitle">
      <div className="section-head"><h2 id="antTitle">{A.history}</h2><p>{t.history.period(periodo)}</p></div>
      {diff !== null && <p>{A.diff(signed(diff), f.date(prev.dt))}</p>}
      {range && <p>{A.adequate(f.number(range[0]), f.number(range[1]))}</p>}
      <p className="help">{years !== null && years < 20 ? A.under20 : `${A.scheme[years !== null && years >= 60 ? 'elderly' : 'adult']}. ${A.note}`} {A.source}</p>
      {!rows.length ? <p className="empty">{A.empty}</p> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>{A.cols.dt}</th><th>{A.cols.weight}</th><th>{A.cols.bmi}</th><th>{A.cols.cls}</th><th>{A.cols.waist}</th>{act && <th><span className="visually-hidden">{t.records.cols.actions}</span></th>}</tr></thead>
            <tbody>
              {[...rows].reverse().slice(0, 200).map((a) => {
                const bmi = bmiOf(a.weightKg, a.heightCm), c = classifyBmi(bmi, years), w = a.waistCm ? whtrOf(a.waistCm, a.heightCm) : null;
                return (
                  <tr key={a.id}>
                    <td>{f.date(a.dt)} <IntegrityBadge checks={checks} category="anthro" id={a.id} hash={a.hash} /></td>
                    <td className="mono">{f.number(a.weightKg)} kg</td>
                    <td className="mono">{f.number(bmi)}</td>
                    <td>{c && <Badge sev={c.sev}>{A.cls[c.key]}</Badge>}</td>
                    <td>{w !== null && <><span className="mono">{f.number(w)}</span> <Badge sev={classifyWhtr(w).sev}>{A.whtrCls[classifyWhtr(w).key]}</Badge></>}</td>
                    {act && <td className="td-actions"><button className="btn btn--text" type="button" onClick={() => annul('anthro', a.id)}>{t.integrity.annul}</button></td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
