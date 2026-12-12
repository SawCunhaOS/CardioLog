import { useStore } from '@/app/store';
import { nextDose } from '@/shared/lib/meds';
import { useI18n } from '@/shared/i18n';
import { Icon } from '@/shared/ui/Icon';
import { medLabel } from './lib/schedule';

/** The next medicine due and how long until it (refreshed with the app's clock), plus today's doses still unlogged. */
export function NextDose() {
  const { profile, now, readOnly } = useStore();
  const { t, f } = useI18n(), N = t.today.nextDose;
  const n = readOnly ? null : nextDose(profile.meds ?? [], profile.medLogs ?? [], now);
  if (!n) return null;
  const when = !n.med ? '' : n.days === 0 ? N.at(f.time(n.time)) : n.days === 1 ? N.tomorrow(f.time(n.time)) : N.onDay(f.date(n.date), f.time(n.time));
  const go = () => {
    const sec = document.getElementById('today-remedios');
    sec?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    sec?.closest('section')?.querySelector<HTMLButtonElement>('.doses button')?.focus({ preventScroll: true });
  };
  return (
    <section className="next-dose" aria-labelledby="nextDoseTitle">
      <span className="next-dose__icon"><Icon name="pill" size={26} /></span>
      <div className="next-dose__body">
        <h2 id="nextDoseTitle" className="next-dose__title">{N.title}</h2>
        {n.med && (
          <p className="next-dose__med"><strong>{medLabel(n.med)}</strong> <span className="muted">{when}</span></p>
        )}
        {n.missed > 0 && <p className="next-dose__missed"><button className="btn btn--text" type="button" onClick={go}>{N.missed(n.missed)}</button></p>}
      </div>
      {n.med && <p className="next-dose__time" aria-live="polite"><span className="mono">{n.minutes <= 0 ? N.now : N.inTime(n.minutes)}</span></p>}
    </section>
  );
}
