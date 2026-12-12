import { useState } from 'react';
import { useStore } from '@/app/store';
import { localISO } from '@/shared/lib/clinical';
import { SKIP_REASONS, cleanMedLogs, dosesOn, logId, type Med, type MedLog, type SkipReason } from '@/shared/lib/meds';
import { uid } from '@/shared/lib/readings';
import { useI18n } from '@/shared/i18n';
import { medLabel } from './lib/schedule';

/** The day's doses in time order, each marked taken or skipped; "when needed" medicines log an extra dose. */
export function TodayDoses() {
  const { profile, now, readOnly, patchProfile, annul } = useStore();
  const { t, f } = useI18n(), D = t.doses;
  const [skipping, setSkipping] = useState<string | null>(null);
  const meds = (profile.meds ?? []).filter((m) => m.active);
  if (readOnly || !meds.length) return null;

  const date = localISO(now).slice(0, 10), logs = profile.medLogs ?? [];
  const byId = new Map(logs.map((l) => [l.id, l]));
  const due = meds.flatMap((m) => dosesOn(m, date).map((time) => ({ m, time }))).sort((a, b) => a.time.localeCompare(b.time));
  const sos = meds.filter((m) => m.freq === 'sos');
  const extras = logs.filter((l) => l.status === 'extra' && l.date === date);
  const save = (next: MedLog[]) => patchProfile(profile.id, { medLogs: cleanMedLogs(next) });
  const log = (m: Med, time: string, status: MedLog['status'], reason?: SkipReason) => {
    const at = localISO(new Date());
    save([...logs.filter((l) => l.id !== logId(m.id, date, time) || status === 'extra'),
      { id: status === 'extra' ? uid() : logId(m.id, date, time), medId: m.id, medName: m.name, date, time: status === 'extra' ? '' : time, status, at, ...(reason ? { reason } : {}) }]);
    setSkipping(null);
  };
  const undo = (id: string) => annul('medLog', id, t.integrity.undone);

  return (
    <article className="refcard doses" aria-labelledby="dosesTitle">
      <h3 id="dosesTitle">{D.title}</h3>
      {!due.length && !sos.length && <p className="small muted">{D.none}</p>}
      <ul className="meds">
        {due.map(({ m, time }) => {
          const id = logId(m.id, date, time), l = byId.get(id);
          return (
            <li key={id}>
              <span><span className="mono">{f.time(time)}</span> <strong>{medLabel(m)}</strong>
                {l && <><br /><span className="small muted">{l.status === 'taken' ? D.takenAt(f.time(l.at.slice(11, 16))) : `${D.skippedLabel}${l.reason ? ` · ${D.reasons[l.reason]}` : ''}`}</span></>}
              </span>
              <span className="td-actions">
                {l ? <button className="btn btn--text" type="button" onClick={() => undo(id)}>{D.undo}</button>
                  : skipping === id ? (
                    <form className="doses__skip" onSubmit={(e) => { e.preventDefault(); log(m, time, 'skipped', (new FormData(e.currentTarget).get('reason') || undefined) as SkipReason | undefined); }}>
                      <label className="visually-hidden" htmlFor={`reason-${id}`}>{D.reason}</label>
                      <select id={`reason-${id}`} name="reason" defaultValue="">
                        <option value="">{D.reason}</option>
                        {SKIP_REASONS.map((r) => <option key={r} value={r}>{D.reasons[r]}</option>)}
                      </select>
                      <button className="btn" type="submit">{D.confirmSkip}</button>
                    </form>
                  ) : (
                    <>
                      <button className="btn" type="button" onClick={() => log(m, time, 'taken')}>{D.taken}</button>
                      <button className="btn btn--text" type="button" onClick={() => setSkipping(id)}>{D.skipped}</button>
                    </>
                  )}
              </span>
            </li>
          );
        })}
        {sos.map((m) => (
          <li key={m.id}>
            <span><strong>{medLabel(m)}</strong> <span className="small muted">· {D.sos}</span>
              {extras.filter((l) => l.medId === m.id).map((l) => (
                <span key={l.id} className="small muted"><br />{D.extraAt(f.time(l.at.slice(11, 16)))} <button className="btn btn--text" type="button" onClick={() => undo(l.id)}>{D.undo}</button></span>
              ))}
            </span>
            <span className="td-actions"><button className="btn" type="button" onClick={() => log(m, '', 'extra')}>{D.extra}</button></span>
          </li>
        ))}
      </ul>
      <p className="help">{D.warning}</p>
    </article>
  );
}
