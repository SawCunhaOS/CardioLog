import { useStore } from '@/app/store';
import { ExportPanel } from '@/features/exports/ExportPanel';
import { HistoryCharts } from '@/features/history/HistoryCharts';
import { HistoryFilters, PeriodSelect } from '@/features/history/HistoryFilters';
import { RECORD_TYPES, TYPE_ICON, TYPE_KEY, asType, type RecordType } from '@/features/history/types';
import { MedsHistory } from '@/features/meds/MedsHistory';
import { Icon } from '@/shared/ui/Icon';
import { Link, useSearchParams } from 'react-router';
import { StatsRow } from '@/features/history/StatsRow';
import { SummaryTables } from '@/features/history/SummaryTables';
import type { Reading } from '@/shared/lib/readings';
import { useFilteredRows, useFilters, usePreviousRows } from '@/features/history/useFilters';
import { ReadingsTable } from '@/features/readings/ReadingsTable';
import { IntegritySection, useIntegrity } from '@/features/integrity/integrity';
import { GlucoseHistory } from '@/features/glucose/GlucoseHistory';
import { AnthroHistory } from '@/features/anthro/AnthroHistory';
import { DEFAULT_FILTERS } from '@/shared/lib/readings';
import { useI18n } from '@/shared/i18n';

/** Analysis, one kind of entry at a time (?tipo=...): blood pressure keeps its filters, charts and tables. */
export function HistoryPage() {
  const { readOnly, age } = useStore();
  const { t } = useI18n(), H = t.history;
  const [params] = useSearchParams();
  const type = asType(params.get('tipo'));
  const { filters, setFilters } = useFilters();
  const rows = useFilteredRows(filters);
  const previous = usePreviousRows(filters);
  const checks = useIntegrity();
  const typeSearch = (k: RecordType) => { const q = new URLSearchParams(params); if (k === 'pressao') q.delete('tipo'); else q.set('tipo', k); const s = q.toString(); return s ? '?' + s : ''; };
  const period = <PeriodSelect value={filters.periodo} onChange={(periodo) => setFilters({ ...filters, periodo })} />;
  return (
    <>
      <section aria-labelledby="pageTitle">
        <div className="section-head">
          <h1 id="pageTitle">{H.title}</h1>
          <p>{H.period(filters.periodo)} <button className="btn btn--text no-print" type="button" onClick={() => window.print()}><Icon name="print" size={16} />{H.print}</button></p>
        </div>
        <nav className="types no-print" aria-label={H.typesLabel}>
          {RECORD_TYPES.map((k) => (
            <Link key={k} to={{ search: typeSearch(k) }} aria-current={k === type ? 'page' : undefined} replace>
              <Icon name={TYPE_ICON[k]} /><span>{H.types[TYPE_KEY[k]]}</span>
            </Link>
          ))}
        </nav>
        {type === 'pressao' ? (
          <>
            <HistoryFilters filters={filters} onChange={setFilters} />
            <StatsRow rows={rows} previous={previous} periodo={filters.periodo} />
            {(!age || age.years >= 18) && <p className="help">{t.ref.homeNote}</p>}
            <IrregularNote rows={rows} />
            {/* the shared report has no charts (spec §7.2): numbers and tables only */}
            {!readOnly && <HistoryCharts rows={rows} />}
            <SummaryTables rows={rows} />
          </>
        ) : <div className="filters filters--period no-print">{period}</div>}
      </section>
      {type === 'pressao' && <ReadingsTable rows={rows} onClearFilters={() => setFilters(DEFAULT_FILTERS)} checks={checks} />}
      {type === 'glicemia' && <GlucoseHistory periodo={filters.periodo} checks={checks} />}
      {type === 'peso' && <AnthroHistory periodo={filters.periodo} checks={checks} />}
      {type === 'remedios' && <MedsHistory periodo={filters.periodo} checks={checks} />}
      <IntegritySection checks={checks} />
      <p className="print-only small">{t.report.footer}</p>
      {readOnly && (
        <section aria-labelledby="expTitle">
          <div className="section-head"><h2 id="expTitle">{t.exports.title}</h2></div>
          <ExportPanel rows={rows} period={H.period(filters.periodo)} periodo={filters.periodo} />
        </section>
      )}
    </>
  );
}

/** How many readings came with the monitor's irregular-heartbeat alert, with the fixed note; nothing when none. */
function IrregularNote({ rows }: { rows: Reading[] }) {
  const { t } = useI18n();
  const n = rows.filter((r) => r.irregular).length;
  return n ? <p className="help">{t.irregular.count(n)} {t.irregular.note}</p> : null;
}
