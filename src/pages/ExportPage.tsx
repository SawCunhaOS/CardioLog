import { Link } from 'react-router';
import { ExportPanel } from '@/features/exports/ExportPanel';
import { useFilteredRows, useFilters } from '@/features/history/useFilters';
import { useI18n } from '@/shared/i18n';

/** Reports, spreadsheet, share link and backup, all from the filtered set chosen in History. */
export function ExportPage() {
  const { t } = useI18n();
  const { filters, search } = useFilters();
  const rows = useFilteredRows(filters);
  const period = t.history.period(filters.periodo);
  return (
    <section aria-labelledby="pageTitle">
      <div className="section-head">
        <h1 id="pageTitle">{t.exports.title}</h1>
        <p>
          {t.exports.summary(period, rows.length)}{' '}
          <Link to={{ pathname: '/historico', search }}>{t.exports.adjust}</Link>
        </p>
      </div>
      <ExportPanel rows={rows} period={period} periodo={filters.periodo} />
    </section>
  );
}
