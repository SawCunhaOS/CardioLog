import { useState, type SubmitEvent } from 'react';
import { useStore } from '@/app/store';
import { localISO } from '@/shared/lib/clinical';
import { field } from '@/shared/lib/form';
import { classifyGlucose, cleanGlucose, GLUCOSE_TAGS, MOMENTS, targetGroup } from '@/shared/lib/glucose';
import { uid } from '@/shared/lib/readings';
import { useI18n } from '@/shared/i18n';
import { DateField, TimeField } from '@/shared/ui/DateField';

interface Props { onDone: (message: string, hypo: boolean) => void; onCancel: () => void }

/** One fingerstick reading with the moment it was taken, which decides how it is read. */
export function GlucoseForm({ onDone, onCancel }: Props) {
  const { profile, age, patchProfile } = useStore();
  const { t } = useI18n(), G = t.glucose;
  const [error, setError] = useState<{ id: string; msg: string } | null>(null);
  const now = localISO(new Date());

  function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget), date = field(fd, 'date'), time = field(fd, 'time');
    const g = cleanGlucose({
      id: uid(), dt: `${date}T${time}`, value: Number(field(fd, 'value')), moment: field(fd, 'moment'),
      tags: fd.getAll('gtag'), note: field(fd, 'note').trim(),
    });
    const err = !g && !/^\d+$/.test(field(fd, 'value').trim()) ? { id: 'gValue', msg: G.errValue }
      : !g && (!date || !time) ? { id: !date ? 'gDate' : 'gTime', msg: t.form.errDt }
      : !g ? { id: 'gValue', msg: G.errValue } : null;
    if (err || !g) { setError(err); document.getElementById(err?.id ?? 'gValue')?.focus(); return; }
    setError(null);
    patchProfile(profile.id, { glucose: [...(profile.glucose ?? []), g].sort((a, b) => a.dt.localeCompare(b.dt)) });
    const c = classifyGlucose(g.value, g.moment, profile.diabetesMode, targetGroup(age?.years ?? null, profile.elderlyCare));
    onDone([G.saved(g.value), G.cls[c.key]].filter(Boolean).join(' '), c.key === 'hypo1' || c.key === 'hypo2');
  }

  return (
    <form onSubmit={submit} noValidate>
      <h2 id="formTitle" tabIndex={-1}>{G.title}</h2>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="gValue">{G.value}</label>
          <input id="gValue" name="value" type="text" inputMode="numeric" autoComplete="off" required aria-invalid={error?.id === 'gValue' || undefined} />
        </div>
        <fieldset className="span-3">
          <legend>{G.moment}</legend>
          <div className="keys">
            {MOMENTS.map((m) => (
              <span className="key" key={m}>
                <input type="radio" name="moment" id={`gm-${m}`} value={m} defaultChecked={m === 'fasting'} />
                <label htmlFor={`gm-${m}`}>{G.moments[m]}</label>
              </span>
            ))}
          </div>
        </fieldset>
        <div className="field span-2">
          <label htmlFor="gDate">{t.form.date}</label>
          <DateField id="gDate" name="date" required defaultValue={now.slice(0, 10)} invalid={error?.id === 'gDate' || undefined} />
        </div>
        <div className="field">
          <label htmlFor="gTime">{t.form.time}</label>
          <TimeField id="gTime" name="time" required defaultValue={now.slice(11, 16)} invalid={error?.id === 'gTime' || undefined} />
        </div>
        <fieldset className="span-3">
          <legend>{G.tags}</legend>
          <div className="keys keys--chips">
            {GLUCOSE_TAGS.map((g) => (
              <span className="key" key={g}>
                <input type="checkbox" name="gtag" id={`gt-${g}`} value={g} />
                <label htmlFor={`gt-${g}`}>{G.tagLabels[g]}</label>
              </span>
            ))}
          </div>
        </fieldset>
        <div className="field span-3">
          <label htmlFor="gNote">{t.form.notes}</label>
          <textarea id="gNote" name="note" maxLength={200} />
        </div>
      </div>
      <p className="help">{profile.diabetesMode === 'treatment' ? G.source : `${G.monitoringNote} ${G.capillaryNote}`}</p>
      <div className="form-actions">
        <button className="btn btn--primary" type="submit">{G.save}</button>
        <button className="btn btn--text" type="button" onClick={onCancel}>{G.cancel}</button>
      </div>
      <p className={error ? 'help help--error' : 'help'} aria-live="polite">{error?.msg}</p>
    </form>
  );
}
