import { useState } from 'react';
import { useStore } from '@/app/store';
import { classifyBPM, classifyPA, turnoOf } from '@/shared/lib/clinical';
import { useI18n } from '@/shared/i18n';
import { detailLabels } from '@/shared/i18n/labels';
import { dash, seriesText, type Reading } from '@/shared/lib/readings';
import { Badge } from '@/shared/ui/Badge';
import { IntegrityBadge, useAnnul, type Checks } from '@/features/integrity/integrity';

interface Props { rows: Reading[]; onClearFilters: () => void; checks: Checks; actions?: boolean }

/** Ten years are ~11,000 rows; the page shows the newest in pages of this size. */
const PAGE = 200;

/** Filtered readings, newest first; editing opens the form on the Today page (?editar=id). */
export function ReadingsTable({ rows, onClearFilters, checks, actions = true }: Props) {
  const { profile, scheme, readOnly } = useStore();
  const annul = useAnnul();
  const act = actions && !readOnly;
  const { t, f } = useI18n();
  const total = profile.records.length, c = t.records.cols;
  const [limit, setLimit] = useState(PAGE);
  const shown = rows.slice(-limit).reverse();
  return (
    <section aria-labelledby="regTitle">
      <div className="section-head">
        <h2 id="regTitle">{t.records.title}</h2>
        {total > 0 && <p>{t.records.count(rows.length, total)}</p>}
      </div>
      {!total ? (
        <p className="empty"><strong>{t.records.empty}</strong>{act && t.records.emptyHint}</p>
      ) : !rows.length ? (
        <p className="empty"><strong>{t.records.filtered}</strong><button className="btn btn--text" type="button" onClick={onClearFilters}>{t.history.filters.clear}</button></p>
      ) : (
        <div className="table-wrap">
          <table id="records">
            <thead>
              <tr>
                <th>{c.dt}</th><th>{c.pa}</th><th>{c.cls}</th><th>{c.bpm}</th><th>{c.details}</th><th>{c.notes}</th>
                {act && <th><span className="visually-hidden">{c.actions}</span></th>}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const pa = classifyPA(scheme, r.sys, r.dia), bp = classifyBPM(scheme, r.bpm), d = detailLabels(t, r);
                const details = [d.arm && t.armDetail(d.arm), d.pos, r.med && r.med !== 'na' ? d.med : ''].filter(Boolean).join(', ');
                return (
                  <tr key={r.id}>
                    <td className="mono">{f.dateTime(r.dt)}<br /><span className="muted small">{t.turnos[turnoOf(r.dt)]}</span> <IntegrityBadge checks={checks} category="bp" id={r.id} hash={r.hash} /></td>
                    <td className="mono" data-l={c.pa}>{r.sys}/{r.dia}{r.series && <><br /><span className="muted small">{t.records.avgOf(r.series.length, seriesText(r))}</span></>}</td>
                    <td data-l={c.cls}><Badge sev={pa.sev}>{t.classes[pa.key]}</Badge></td>
                    <td data-l={c.bpm}><span className="mono">{dash(r.bpm)}</span>{bp && <> <Badge sev={bp.sev}>{t.bpmClass[bp.key]}</Badge></>}{r.irregular && <><br /><span className="small">{t.irregular.short}</span></>}</td>
                    <td className="small" data-l={t.records.detailsShort}>{details}</td>
                    <td className="cell-note" data-l={t.records.notesShort}>{[d.feelings, r.note].filter(Boolean).join('. ') || '–'}</td>
                    {act && (
                      <td className="td-actions-cell">
                        <div className="td-actions">
                          <button className="btn btn--text" type="button" onClick={() => annul('bp', r.id)}>{t.integrity.annul}</button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length > shown.length && (
            <p className="help">
              {t.records.showing(shown.length, rows.length)}{' '}
              <button className="btn btn--text" type="button" onClick={() => setLimit((l) => l + PAGE)}>{t.records.showMore(Math.min(PAGE, rows.length - shown.length))}</button>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
