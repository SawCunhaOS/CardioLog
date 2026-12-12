import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { TYPE_ICON, TYPE_KEY, type RecordType } from '@/features/history/types';
import { useI18n } from '@/shared/i18n';
import { Icon } from '@/shared/ui/Icon';

/** One kind of entry on the Today page: icon, title, a way into its own history, then its content. */
export function TodaySection({ type, children }: { type: RecordType; children: ReactNode }) {
  const { t } = useI18n();
  const id = `today-${type}`;
  return (
    <section className="kind" data-kind={type} aria-labelledby={id}>
      <div className="kind__head">
        <span className="kind__icon"><Icon name={TYPE_ICON[type]} size={22} /></span>
        <h2 id={id}>{t.today.sections[TYPE_KEY[type]]}</h2>
        <Link className="kind__more" to={{ pathname: '/historico', search: `?tipo=${type}` }}>
          {t.today.seeHistory}<Icon name="arrow" size={16} />
        </Link>
      </div>
      {children}
    </section>
  );
}
