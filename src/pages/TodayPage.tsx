import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useStore } from '@/app/store';
import { AnthroForm } from '@/features/anthro/AnthroForm';
import { WeightToday } from '@/features/anthro/WeightToday';
import { GlucoseForm } from '@/features/glucose/GlucoseForm';
import { GlucoseToday } from '@/features/glucose/GlucoseToday';
import { InstallBanner } from '@/features/install/InstallBanner';
import { NextDose } from '@/features/meds/NextDose';
import { TodayDoses } from '@/features/meds/TodayDoses';
import { MrpaCard } from '@/features/mrpa/MrpaCard';
import { BirthBanner } from '@/features/profiles/BirthBanner';
import { MeasureFlow } from '@/features/readings/MeasureFlow';
import { DayOrganiser } from '@/features/today/DayOrganiser';
import { ReferenceCard } from '@/features/today/ReferenceCard';
import { TodaySection } from '@/features/today/TodaySection';
import { useI18n } from '@/shared/i18n';
import { Icon, type IconName } from '@/shared/ui/Icon';

type Kind = 'bp' | 'glucose' | 'weight';
const KINDS: { k: Kind | 'dose'; icon: IconName }[] = [{ k: 'bp', icon: 'heart' }, { k: 'glucose', icon: 'drop' }, { k: 'weight', icon: 'scale' }, { k: 'dose', icon: 'pill' }];

/**
 * Daily use: the next medicine and the time left, "Log" with a form per kind of entry, then one section per kind
 * (blood pressure and glucose by shift, weight and BMI, today's doses), each with a link to its own history.
 */
export function TodayPage() {
  const { profile, now, saveReading } = useStore();
  const navigate = useNavigate();
  const { t, f } = useI18n(), T = t.today;
  const [open, setOpen] = useState<Kind | null>(null);
  const [msg, setMsg] = useState<{ text: string; alert: boolean } | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  // the panel's form takes focus as it opens; the button that opened it gets it back on close
  useEffect(() => { if (open) panel.current?.querySelector<HTMLElement>('h2[tabindex], h2')?.focus(); }, [open]);
  const close = (text = '', alert = false) => {
    const was = open;
    setOpen(null); setMsg(text ? { text, alert } : null);
    if (was) requestAnimationFrame(() => document.getElementById(`reg-${was}`)?.focus());
  };
  const pick = (k: Kind | 'dose') => {
    setMsg(null);
    if (k !== 'dose') { setOpen(open === k ? null : k); return; }
    setOpen(null);
    if (!profile.meds?.some((m) => m.active)) { void navigate('/medicamentos'); return; }
    const sec = document.getElementById('today-remedios');
    sec?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    sec?.closest('section')?.querySelector<HTMLButtonElement>('.doses button')?.focus({ preventScroll: true });
  };

  return (
    <>
      <div className="section-head today-head">
        <h1>{T.title}</h1>
        <p>{f.longDay(now)}</p>
      </div>
      <NextDose />
      <InstallBanner />
      <BirthBanner />

      <section className="register" aria-labelledby="registerTitle">
        <h2 id="registerTitle" className="register__title">{T.register}<span className="small muted"> · {T.registerHint}</span></h2>
        <div className="register__kinds">
          {KINDS.map(({ k, icon }) => (
            <button key={k} id={`reg-${k}`} className="register__kind" type="button" onClick={() => pick(k)}
              aria-expanded={k === 'dose' ? undefined : open === k} aria-controls={k === 'dose' ? undefined : 'registerPanel'}>
              <Icon name={icon} size={28} /><span>{T.kinds[k]}</span>
            </button>
          ))}
        </div>
        {open && (
          <div className="tray register__panel" id="registerPanel" ref={panel}>
            {open === 'bp' && <MeasureFlow onSave={(r) => close(saveReading(r))} onCancel={() => close()} />}
            {open === 'glucose' && <GlucoseForm onDone={(m, hypo) => close(m, hypo)} onCancel={() => close()} />}
            {open === 'weight' && <AnthroForm onDone={(m) => close(m)} onCancel={() => close()} />}
          </div>
        )}
        {msg?.alert && <p className="notice notice--alert" role="alert">{t.glucose.hypoAlert}</p>}
        <p className="help" aria-live="polite">{msg?.text}</p>
      </section>

      <TodaySection type="pressao">
        <DayOrganiser />
        <details className="kind__fold">
          <summary>{T.refMore}</summary>
          <div className="kind__extras">
            <ReferenceCard />
            <MrpaCard />
          </div>
        </details>
      </TodaySection>
      <TodaySection type="glicemia"><GlucoseToday /></TodaySection>
      <TodaySection type="peso"><WeightToday /></TodaySection>
      <TodaySection type="remedios">
        {profile.meds?.some((m) => m.active) ? <TodayDoses /> : (
          <p className="kind__empty">{T.medsNone}<br />
            <Link className="btn btn--text" to="/medicamentos"><Icon name="plus" size={16} />{T.medsAdd}</Link>
          </p>
        )}
      </TodaySection>
    </>
  );
}
