import { useState, type SubmitEvent } from 'react';
import { useStore } from '@/app/store';
import { field } from '@/shared/lib/form';
import { useI18n } from '@/shared/i18n';
import { cleanMeds, uid } from '@/shared/lib/readings';
import { TimeField } from '@/shared/ui/DateField';

const SLOTS = [0, 1, 2, 3];

/** The active profile's medicines, typed from the prescription; saved at once. Editing is remove and add again. */
export function MedsPanel() {
  const { profile, patchProfile } = useStore();
  const { t, f } = useI18n();
  const meds = profile.meds ?? [];
  const [error, setError] = useState('');
  const [formKey, setFormKey] = useState(0);
  const save = (next: unknown[]) => patchProfile(profile.id, { meds: cleanMeds(next) });

  function add(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget), name = field(fd, 'medName').trim();
    if (!name) { setError(t.meds.errName); document.getElementById('medName')?.focus(); return; }
    setError('');
    save([...meds, { id: uid(), name, dose: field(fd, 'medDose'), times: SLOTS.map((i) => field(fd, `medTime${i}`)) }]);
    setFormKey((k) => k + 1);
  }

  return (
    <section className="stack stack--ruled" aria-labelledby="medsTitle">
      <h3 id="medsTitle">{t.meds.title(profile.name)}</h3>
      <p className="small">{t.meds.warning}</p>
      {meds.length ? (
        <ul className="meds">
          {meds.map((m) => (
            <li key={m.id}>
              <span><strong>{m.name}</strong>{m.dose && ` · ${m.dose}`}<br /><span className="small muted mono">{m.times.map(f.time).join(', ') || '–'}</span></span>
              <button className="btn btn--text" type="button" onClick={() => save(meds.filter((x) => x.id !== m.id))}>{t.meds.del}</button>
            </li>
          ))}
        </ul>
      ) : <p className="small muted">{t.meds.empty}</p>}
      <form className="stack" key={formKey} onSubmit={add} noValidate>
        <div className="form-grid">
          <div className="field span-2">
            <label htmlFor="medName">{t.meds.name}</label>
            <input type="text" id="medName" name="medName" maxLength={60} placeholder={t.meds.namePlaceholder} aria-invalid={error ? true : undefined} />
          </div>
          <div className="field">
            <label htmlFor="medDose">{t.meds.dose}</label>
            <input type="text" id="medDose" name="medDose" maxLength={30} placeholder={t.meds.dosePlaceholder} />
          </div>
        </div>
        <fieldset>
          <legend className="small">{t.meds.times}</legend>
          <div className="form-grid meds__times">
            {SLOTS.map((i) => (
              <div className="field" key={i}>
                <label className="visually-hidden" htmlFor={`medTime${i}`}>{t.meds.time(i + 1)}</label>
                <TimeField id={`medTime${i}`} name={`medTime${i}`} />
              </div>
            ))}
          </div>
        </fieldset>
        <p className={error ? 'help help--error' : 'help'} aria-live="polite">{error}</p>
        <div><button className="btn" type="submit">{t.meds.add}</button></div>
      </form>
    </section>
  );
}
