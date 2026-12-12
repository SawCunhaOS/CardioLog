import { useStore } from '@/app/store';
import { MedsPanel } from '@/features/meds/MedsPanel';
import { useI18n } from '@/shared/i18n';

/** Medicines as their own page: the list from the prescription and the form to add or edit one. */
export function MedsPage() {
  const { profile } = useStore();
  const { t } = useI18n(), M = t.meds;
  return (
    <section aria-labelledby="pageTitle">
      <div className="section-head">
        <h1 id="pageTitle">{M.page}</h1>
        <p>{M.title(profile.name)}</p>
      </div>
      <p className="notice">{M.warning}</p>
      <MedsPanel />
    </section>
  );
}
