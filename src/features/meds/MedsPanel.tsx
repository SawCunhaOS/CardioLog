import { useEffect, useState, type SubmitEvent } from 'react';
import { useStore } from '@/app/store';
import { field } from '@/shared/lib/form';
import { useI18n } from '@/shared/i18n';
import { MED_FORMS, MED_INSTRUCTIONS, MED_PURPOSES, cleanMeds, type Med } from '@/shared/lib/meds';
import { uid } from '@/shared/lib/readings';
import { DateField, TimeField } from '@/shared/ui/DateField';
import { medLabel, medSchedule } from './lib/schedule';
import { Icon } from '@/shared/ui/Icon';

const SLOTS = [0, 1, 2, 3];
const DAYS = [1, 2, 3, 4, 5, 6, 0];

/** The active profile's medicines, typed from the prescription: a list, and a form that opens to add or edit one. */
export function MedsPanel() {
  const { profile, patchProfile } = useStore();
  const i18n = useI18n(), { t, f } = i18n, M = t.meds;
  const meds = profile.meds ?? [];
  const [error, setError] = useState<{ id: string; msg: string } | null>(null);
  const [editing, setEditing] = useState<Med | null>(null);
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [freq, setFreq] = useState<Med['freq']>('daily');
  const save = (next: unknown[]) => patchProfile(profile.id, { meds: cleanMeds(next) });
  const reset = (m: Med | null, show = false) => { setEditing(m); setOpen(show); setFreq(m?.freq ?? 'daily'); setError(null); setFormKey((k) => k + 1); };
  // the form takes focus as it opens, at its first field
  useEffect(() => { if (open) document.getElementById('medName')?.focus(); }, [open, formKey]);

  function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget), name = field(fd, 'medName').trim();
    const times = SLOTS.map((i) => field(fd, `medTime${i}`)).filter(Boolean), days = fd.getAll('medDay').map(Number);
    const err = !name ? { id: 'medName', msg: M.errName }
      : freq !== 'sos' && !times.length ? { id: 'medTime0', msg: M.errTimes }
      : freq === 'weekdays' && !days.length ? { id: 'medDay-1', msg: M.errDays } : null;
    if (err) { setError(err); document.getElementById(err.id)?.focus(); return; }
    const med = {
      id: editing?.id ?? uid(), name, strength: field(fd, 'medStrength'), dose: field(fd, 'medDose'), form: field(fd, 'medForm'),
      freq, times, days, start: field(fd, 'medStart'), end: field(fd, 'medEnd'),
      instructions: fd.getAll('medInstr'), purpose: field(fd, 'medPurpose'), active: fd.get('medActive') === 'on',
    };
    save(editing ? meds.map((m) => (m.id === editing.id ? med : m)) : [...meds, med]);
    reset(null);
  }

  const e = editing;
  return (
    <div className="meds-page">
      {meds.length ? (
        <ul className="meds meds--manage">
          {meds.map((m) => (
            <li key={m.id} data-paused={!m.active || undefined}>
              <span className="kind__icon"><Icon name="pill" size={20} /></span>
              <span><strong>{medLabel(m)}</strong><br /><span className="small muted">{medSchedule(m, i18n)}</span></span>
              <span className="td-actions">
                <button className="btn btn--text" type="button" onClick={() => reset(m, true)}>{M.edit}</button>
                <button className="btn btn--text" type="button" onClick={() => confirm(M.confirmDel(medLabel(m))) && save(meds.filter((x) => x.id !== m.id))}>{M.del}</button>
              </span>
            </li>
          ))}
        </ul>
      ) : <p className="empty">{M.empty}</p>}
      {!open && <button className="btn btn--primary meds-page__add" type="button" onClick={() => reset(null, true)}><Icon name="plus" />{M.addNew}</button>}
      <datalist id="medNames">{[...new Set(meds.map((m) => m.name))].map((n) => <option key={n} value={n} />)}</datalist>
      {open && (
      <form className="stack tray meds-form" key={formKey} onSubmit={submit} noValidate aria-labelledby="medFormTitle">
        <h2 id="medFormTitle">{e ? M.editTitle(e.name) : M.addNew}</h2>
        <fieldset className="meds-form__group">
        <legend>{M.groupWhat}</legend>
        <div className="form-grid">
          <div className="field span-2">
            <label htmlFor="medName">{M.name}</label>
            <input type="text" id="medName" name="medName" list="medNames" maxLength={60} placeholder={M.namePlaceholder} defaultValue={e?.name} aria-invalid={error?.id === 'medName' || undefined} />
          </div>
          <div className="field">
            <label htmlFor="medStrength">{M.strength}</label>
            <input type="text" id="medStrength" name="medStrength" maxLength={30} placeholder={M.strengthPlaceholder} defaultValue={e?.strength} />
          </div>
          <div className="field">
            <label htmlFor="medForm">{M.form}</label>
            <select id="medForm" name="medForm" defaultValue={e?.form ?? ''}>
              {(['', ...MED_FORMS] as const).map((k) => <option key={k} value={k}>{M.forms[k]}</option>)}
            </select>
          </div>
          <div className="field span-2">
            <label htmlFor="medDose">{M.dose}</label>
            <input type="text" id="medDose" name="medDose" maxLength={30} placeholder={M.dosePlaceholder} defaultValue={e?.dose} />
          </div>
        </div>
        </fieldset>
        <fieldset className="meds-form__group">
        <legend>{M.groupWhen}</legend>
        <fieldset>
          <legend className="small">{M.freq}</legend>
          <div className="keys">
            {(['daily', 'weekdays', 'sos'] as const).map((k) => (
              <span className="key" key={k}>
                <input type="radio" name="medFreq" id={`medFreq-${k}`} checked={freq === k} onChange={() => setFreq(k)} />
                <label htmlFor={`medFreq-${k}`}>{M.freqs[k]}</label>
              </span>
            ))}
          </div>
        </fieldset>
        {freq === 'weekdays' && (
          <fieldset>
            <legend className="small">{M.days}</legend>
            <div className="keys keys--chips">
              {DAYS.map((d) => (
                <span className="key" key={d}>
                  <input type="checkbox" name="medDay" id={`medDay-${d}`} value={d} defaultChecked={e?.days.includes(d)} />
                  <label htmlFor={`medDay-${d}`}>{f.weekday(d)}</label>
                </span>
              ))}
            </div>
          </fieldset>
        )}
        {freq !== 'sos' && (
          <fieldset>
            <legend className="small">{M.times}</legend>
            <div className="form-grid meds__times">
              {SLOTS.map((i) => (
                <div className="field" key={i}>
                  <label className="visually-hidden" htmlFor={`medTime${i}`}>{M.time(i + 1)}</label>
                  <TimeField id={`medTime${i}`} name={`medTime${i}`} defaultValue={e?.times[i]} invalid={(i === 0 && error?.id === 'medTime0') || undefined} />
                </div>
              ))}
            </div>
          </fieldset>
        )}
        <div className="form-grid">
          <div className="field span-2"><label htmlFor="medStart">{M.start}</label><DateField id="medStart" name="medStart" defaultValue={e?.start} /></div>
          <div className="field span-2"><label htmlFor="medEnd">{M.end}</label><DateField id="medEnd" name="medEnd" defaultValue={e?.end} /></div>
        </div>
        </fieldset>
        <fieldset className="meds-form__group">
        <legend>{M.groupHow}</legend>
        <fieldset>
          <legend className="small">{M.instructions}</legend>
          <div className="keys keys--chips">
            {MED_INSTRUCTIONS.map((k) => (
              <span className="key" key={k}>
                <input type="checkbox" name="medInstr" id={`medInstr-${k}`} value={k} defaultChecked={e?.instructions.includes(k)} />
                <label htmlFor={`medInstr-${k}`}>{M.instr[k]}</label>
              </span>
            ))}
          </div>
        </fieldset>
        <div className="form-grid">
          <div className="field span-2">
            <label htmlFor="medPurpose">{M.purpose}</label>
            <select id="medPurpose" name="medPurpose" defaultValue={e?.purpose ?? ''}>
              {(['', ...MED_PURPOSES] as const).map((k) => <option key={k} value={k}>{M.purposes[k]}</option>)}
            </select>
          </div>
          <label className="check span-2"><input type="checkbox" name="medActive" defaultChecked={e ? e.active : true} /> {M.active}</label>
        </div>
        </fieldset>
        <p className={error ? 'help help--error' : 'help'} aria-live="polite">{error?.msg}</p>
        <div className="form-actions">
          <button className="btn btn--primary" type="submit">{e ? M.saveEdit : M.add}</button>
          <button className="btn btn--text" type="button" onClick={() => reset(null)}>{e ? M.cancelEdit : t.measure.cancel}</button>
        </div>
      </form>
      )}
    </div>
  );
}
