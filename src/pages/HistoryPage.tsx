import { useStore } from '@/app/store';
import { ExportPanel } from '@/features/exports/ExportPanel';
import { HistoryCharts } from '@/features/history/HistoryCharts';
import { HistoryFilters } from '@/features/history/HistoryFilters';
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
import { periodAdherence } from '@/features/meds/lib/schedule';

/** Analysis: filters, averages, charts, per-shift and per-feeling tables, and every reading. */
export function HistoryPage() {
  const { readOnly, age } = useStore();
  const { t } = useI18n();
  const { filters, setFilters } = useFilters();
  const rows = useFilteredRows(filters);
  const previous = usePreviousRows(filters);
  const checks = useIntegrity();
  return (
    <>
      <section aria-labelledby="pageTitle">
        <div className="section-head">
          <h1 id="pageTitle">{t.history.title}</h1>
          <p>{t.history.period(filters.periodo)} <button className="btn btn--text no-print" type="button" onClick={() => window.print()}>{t.history.print}</button></p>
        </div>
        <HistoryFilters filters={filters} onChange={setFilters} />
        <StatsRow rows={rows} previous={previous} periodo={filters.periodo} />
        {(!age || age.years >= 18) && <p className="help">{t.ref.homeNote}</p>}
        <IrregularNote rows={rows} />
        {/* the shared report has no charts (spec §7.2): numbers and tables only */}
        {!readOnly && <HistoryCharts rows={rows} />}
        <SummaryTables rows={rows} />
      </section>
      <ReadingsTable rows={rows} onClearFilters={() => setFilters(DEFAULT_FILTERS)} checks={checks} />
      <AdherenceNote periodo={filters.periodo} />
      <GlucoseHistory periodo={filters.periodo} checks={checks} />
      <AnthroHistory periodo={filters.periodo} checks={checks} />
      <IntegritySection checks={checks} />
      <p className="print-only small">{t.report.footer}</p>
      {readOnly && (
        <section aria-labelledby="expTitle">
          <div className="section-head"><h2 id="expTitle">{t.exports.title}</h2></div>
          <ExportPanel rows={rows} period={t.history.period(filters.periodo)} periodo={filters.periodo} />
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

/** Adherence for the period, when the profile has medicines with fixed times; the first day counted is the first log. */
function AdherenceNote({ periodo }: { periodo: string }) {
  const { profile, now } = useStore();
  const { t } = useI18n();
  const a = periodAdherence(profile, periodo, now);
  return !a ? null : (
    <section aria-labelledby="adhTitle">
      <div className="section-head"><h2 id="adhTitle">{t.doses.adherenceTitle}</h2></div>
      <p>{t.doses.adherence(a.pct, a.taken, a.expected)}</p>
      <p className="help">{t.doses.adherenceNote}</p>
    </section>
  );
}
