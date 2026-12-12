import { useStore } from '@/app/store';
import { classifyGlucose, shareInRange, targetGroup } from '@/shared/lib/glucose';
import { periodStart } from '@/shared/lib/readings';
import { useI18n } from '@/shared/i18n';
import { Badge } from '@/shared/ui/Badge';
import { IntegrityBadge, useAnnul, type Checks } from '@/features/integrity/integrity';

/** Glucose readings of the chosen period, newest first, with the reference that applies to this profile. */
export function GlucoseHistory({ periodo, checks, actions = true }: { periodo: string; checks: Checks; actions?: boolean }) {
  const { profile, age, now, readOnly } = useStore();
  const annul = useAnnul();
  const act = actions && !readOnly;
  const { t, f } = useI18n(), G = t.glucose;
  const all = profile.glucose ?? [];
  const min = periodStart(periodo, now);
  const rows = all.filter((g) => !min || g.dt >= min);
  const group = targetGroup(age?.years ?? null, profile.elderlyCare), pct = shareInRange(rows);
  return (
    <section aria-labelledby="gluTitle">
      <div className="section-head"><h2 id="gluTitle">{G.history}</h2><p>{t.history.period(periodo)}</p></div>
      {!rows.length ? <p className="empty">{G.empty}</p> : (
        <>
          {pct !== null && <p>{G.inRange(pct, rows.length)}</p>}
          <p className="help">{profile.diabetesMode === 'treatment' ? G.source : `${G.monitoringNote} ${G.capillaryNote}`}</p>
          <div className="table-wrap">
            <table>
              <thead><tr><th>{G.cols.dt}</th><th>{G.cols.value}</th><th>{G.cols.moment}</th><th>{G.cols.cls}</th><th>{G.cols.notes}</th>{act && <th><span className="visually-hidden">{t.records.cols.actions}</span></th>}</tr></thead>
              <tbody>
                {[...rows].reverse().slice(0, 200).map((g) => {
                  const c = classifyGlucose(g.value, g.moment, profile.diabetesMode, group);
                  return (
                    <tr key={g.id}>
                      <td>{f.dateTime(g.dt)} <IntegrityBadge checks={checks} category="glucose" id={g.id} hash={g.hash} /></td>
                      <td className="mono">{g.value} mg/dL</td>
                      <td>{G.momentsShort[g.moment]}</td>
                      <td>{c.sev !== null && <Badge sev={c.sev}>{G.cls[c.key]}</Badge>}{c.range && <><br /><small className="muted">{G.target(c.range[0], c.range[1])}</small></>}</td>
                      <td className="cell-note">{[...g.tags.map((x) => G.tagLabels[x]), g.note].filter(Boolean).join(' · ')}</td>
                      {act && <td className="td-actions"><button className="btn btn--text" type="button" onClick={() => annul('glucose', g.id)}>{t.integrity.annul}</button></td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
