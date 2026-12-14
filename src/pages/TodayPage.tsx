import { useState } from 'react';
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
import { Dialog } from '@/shared/ui/Dialog';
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
  // something typed or picked in the open form: leaving asks first, so a stray tap never loses a reading
  const [dirty, setDirty] = useState(false);
  // the form opens in a dialog that takes focus; the button that opened it gets it back on close
  const close = (text = '', alert = false) => {
    const was = open;
    setOpen(null); setDirty(false); setMsg(text ? { text, alert } : null);
    if (was) requestAnimationFrame(() => document.getElementById(`reg-${was}`)?.focus());
  };
  const leave = () => { if (!dirty || window.confirm(T.discard)) close(); };
  const pick = (k: Kind | 'dose') => {
    setMsg(null);
    if (k !== 'dose') { setOpen(k); return; }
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
        <div className="register__head">
          <h2 id="registerTitle" className="register__title">{T.register}</h2>
          <p className="small muted">{T.registerHint}</p>
        </div>
        <div className="register__kinds">
          {KINDS.map(({ k, icon }) => (
            <button key={k} id={`reg-${k}`} className="register__kind" type="button" onClick={() => pick(k)}
              aria-haspopup={k === 'dose' ? undefined : 'dialog'}>
              <Icon name={icon} size={28} /><span>{T.kinds[k]}</span>
            </button>
          ))}
        </div>
        <Dialog open={!!open} onClose={() => { if (open) close(); }} labelledBy="formTitle" className="entry-dialog"
          onCancel={(e) => { if (dirty && !window.confirm(T.discard)) e.preventDefault(); }}>
          <div onInput={() => setDirty(true)}>
            <button className="btn btn--quiet entry-dialog__close" type="button" aria-label={T.close} onClick={leave}><Icon name="close" /></button>
            {open === 'bp' && <MeasureFlow onSave={(r) => close(saveReading(r))} onCancel={leave} />}
            {open === 'glucose' && <GlucoseForm onDone={(m, hypo) => close(m, hypo)} onCancel={leave} />}
            {open === 'weight' && <AnthroForm onDone={(m) => close(m)} onCancel={leave} />}
          </div>
        </Dialog>
        {msg?.alert && <p className="notice notice--alert" role="alert">{t.glucose.hypoAlert}</p>}
        <div aria-live="polite">
          {msg && (
            <p className="saved">
              <Icon name="check" size={24} /><span>{msg.text}</span>
              <button className="btn btn--quiet saved__close" type="button" aria-label={T.close} onClick={() => setMsg(null)}><Icon name="close" size={18} /></button>
            </p>
          )}
        </div>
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
