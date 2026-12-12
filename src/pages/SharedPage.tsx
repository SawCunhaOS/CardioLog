import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import { useStore } from '@/app/store';
import { shareJSON } from '@/features/exports/lib/share';
import { HistoryPage } from '@/pages/HistoryPage';
import { sha256 } from '@/shared/lib/integrity';
import { useI18n } from '@/shared/i18n';

/** Read-only view opened from a share link; nothing here is saved to this browser. */
export function SharedPage() {
  const { readOnly } = useStore();
  const { t } = useI18n();
  // the package code lets the person and whoever opens the link check they see the same thing
  const [bundle, setBundle] = useState('');
  useEffect(() => { const json = shareJSON(location.hash); if (json) void sha256(json).then((h) => setBundle(h.slice(0, 8))); }, []);
  if (!readOnly) return <Navigate to="/historico" replace />;
  return (
    <>
      <div className="notice notice--ro">
        <p><strong>{t.readOnly.title}</strong> {t.readOnly.body}{bundle && <> <span className="mono">{t.exports.bundle(bundle)}</span></>}</p>
        <a className="btn" href="./">{t.readOnly.open}</a>
      </div>
      <HistoryPage />
    </>
  );
}
