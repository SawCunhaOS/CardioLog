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
import { adherence } from '@/shared/lib/meds';
import { localISO } from '@/shared/lib/clinical';
import { periodStart } from '@/shared/lib/readings';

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
          <p>{t.history.period(filters.periodo)}</p>
        </div>
        <HistoryFilters filters={filters} onChange={setFilters} />
        <StatsRow rows={rows} previous={previous} periodo={filters.periodo} />
        {(!age || age.years >= 18) && <p className="help">{t.ref.homeNote}</p>}
        <IrregularNote rows={rows} />
        <HistoryCharts rows={rows} />
        <SummaryTables rows={rows} />
      </section>
      <ReadingsTable rows={rows} onClearFilters={() => setFilters(DEFAULT_FILTERS)} checks={checks} />
      <AdherenceNote periodo={filters.periodo} />
      <GlucoseHistory periodo={filters.periodo} checks={checks} />
      <AnthroHistory periodo={filters.periodo} checks={checks} />
      <IntegritySection checks={checks} />
      {readOnly && (
        <section aria-labelledby="expTitle">
          <div className="section-head"><h2 id="expTitle">{t.exports.title}</h2></div>
          <ExportPanel rows={rows} period={t.history.period(filters.periodo)} />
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
  const logs = profile.medLogs ?? [];
  if (!profile.meds?.length || !logs.length) return null;
  const today = localISO(now).slice(0, 10), first = logs[0].date, min = periodStart(periodo, now)?.slice(0, 10);
  const a = adherence(profile.meds, logs, min && min > first ? min : first, today, localISO(now).slice(11, 16));
  return a.pct === null ? null : (
    <section aria-labelledby="adhTitle">
      <div className="section-head"><h2 id="adhTitle">{t.doses.adherenceTitle}</h2></div>
      <p>{t.doses.adherence(a.pct, a.taken, a.expected)}</p>
      <p className="help">{t.doses.adherenceNote}</p>
    </section>
  );
}
