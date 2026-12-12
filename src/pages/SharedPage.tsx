import { Navigate } from 'react-router';
import { useStore } from '@/app/store';
import { HistoryPage } from '@/pages/HistoryPage';
import { useI18n } from '@/shared/i18n';

/** Read-only view opened from a share link; nothing here is saved to this browser. */
export function SharedPage() {
  const { readOnly } = useStore();
  const { t } = useI18n();
  if (!readOnly) return <Navigate to="/historico" replace />;
  return (
    <>
      <div className="notice notice--ro">
        <p><strong>{t.readOnly.title}</strong> {t.readOnly.body}</p>
        <a className="btn" href="./">{t.readOnly.open}</a>
      </div>
      <HistoryPage />
    </>
  );
}
