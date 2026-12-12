import { useStore } from '@/app/store';
import { IntegrityBadge, useAnnul, type Checks } from '@/features/integrity/integrity';
import { periodStart } from '@/shared/lib/readings';
import { useI18n } from '@/shared/i18n';
import { Badge } from '@/shared/ui/Badge';
import { medLabel, medSchedule, periodAdherence } from './lib/schedule';

/** Medicines of the profile, adherence for the period and every logged dose, newest first. */
export function MedsHistory({ periodo, checks, actions = true }: { periodo: string; checks: Checks; actions?: boolean }) {
  const { profile, now, readOnly } = useStore();
  const annul = useAnnul();
  const i18n = useI18n(), { t, f } = i18n, H = t.history, D = t.doses;
  const meds = profile.meds ?? [];
  const min = periodStart(periodo, now)?.slice(0, 10) ?? '';
  const logs = (profile.medLogs ?? []).filter((l) => l.date >= min).reverse();
  const a = periodAdherence(profile, periodo, now);
  const act = actions && !readOnly;
  return (
    <section aria-labelledby="medsHistTitle">
      <div className="section-head"><h2 id="medsHistTitle">{t.report.medsSection}</h2><p>{H.period(periodo)}</p></div>
      {!meds.length ? <p className="empty">{t.report.noMeds}</p> : (
        <ul className="meds meds--list">
          {meds.map((m) => <li key={m.id}><span><strong>{medLabel(m)}</strong><br /><span className="small muted">{medSchedule(m, i18n)}</span></span></li>)}
        </ul>
      )}
      {a && <><p>{D.adherence(a.pct, a.taken, a.expected)}</p><p className="help">{D.adherenceNote}</p></>}
      <h3 className="subhead">{H.medLogs}</h3>
      {!logs.length ? <p className="empty">{H.medLogsEmpty}</p> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>{H.medCols.dt}</th><th>{H.medCols.time}</th><th>{H.medCols.med}</th><th>{H.medCols.status}</th>{act && <th><span className="visually-hidden">{t.records.cols.actions}</span></th>}</tr></thead>
            <tbody>
              {logs.slice(0, 300).map((l) => (
                <tr key={l.id}>
                  <td>{f.date(l.date)} <IntegrityBadge checks={checks} category="medLog" id={l.id} hash={l.hash} /></td>
                  <td className="mono">{l.time ? f.time(l.time) : f.time(l.at.slice(11, 16))}</td>
                  <td>{l.medName}</td>
                  <td><Badge sev={l.status === 'skipped' ? 2 : 0}>{H.medStatus[l.status]}</Badge>{l.reason && <span className="small muted"> · {D.reasons[l.reason]}</span>}</td>
                  {act && <td className="td-actions"><button className="btn btn--text" type="button" onClick={() => annul('medLog', l.id)}>{t.integrity.annul}</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
