import { useState, type SubmitEvent } from 'react';
import { ARMS, FEELINGS, MEDS, POSITIONS, localISO } from '@/shared/lib/clinical';
import { field } from '@/shared/lib/form';
import { useI18n } from '@/shared/i18n';
import { DateField, TimeField } from '@/shared/ui/DateField';
import { cleanRecord, uid, type Reading } from '@/shared/lib/readings';

interface Props { editing: Reading | null; message: string; onSave: (r: Reading) => void; onCancel: () => void }

const FIELD_IDS: Record<string, string> = { sys: 'fSys', dia: 'fDia', bpm: 'fBpm', date: 'fDate', time: 'fTime' };

/** Uncontrolled form: the page remounts it (via key) to reset or to load a reading for editing. */
export function ReadingForm({ editing: e, message, onSave, onCancel }: Props) {
  const { t } = useI18n();
  const [error, setError] = useState('');
  const [invalid, setInvalid] = useState<string[]>([]);
  // optional details (medication, feelings, notes) fold away on phones; the count says how many are filled
  const countExtras = (med: string, feelings: number, note: string) => (med && med !== 'na' ? 1 : 0) + feelings + (note.trim() ? 1 : 0);
  const [extras, setExtras] = useState(() => (e ? countExtras(e.med, e.feelings.length, e.note) : 0));
  const [more, setMore] = useState(extras > 0);

  function submit(ev: SubmitEvent<HTMLFormElement>) {
    ev.preventDefault();
    const fm = ev.currentTarget, fd = new FormData(fm);
    const input = (n: string) => fm.elements.namedItem(n) as HTMLInputElement;
    const sysRaw = field(fd, 'sys'), diaRaw = field(fd, 'dia'), bpmRaw = field(fd, 'bpm'), date = field(fd, 'date'), time = field(fd, 'time');
    const sys = Number(sysRaw), dia = Number(diaRaw);
    const errs: [string, string][] = [];
    if (!sysRaw || !input('sys').checkValidity()) errs.push(['sys', t.form.errSys]);
    if (!diaRaw || !input('dia').checkValidity()) errs.push(['dia', t.form.errDia]);
    if (!errs.length && dia >= sys) errs.push(['dia', t.form.errOrder]);
    if (!input('bpm').checkValidity()) errs.push(['bpm', t.form.errBpm]);
    if (!date) errs.push(['date', t.form.errDt]);
    else if (!time) errs.push(['time', t.form.errDt]);
    setInvalid(errs.map(([n]) => n));
    if (errs.length) { setError(errs[0][1]); document.getElementById(FIELD_IDS[errs[0][0]])?.focus(); return; }
    setError('');
    onSave(cleanRecord({
      id: e?.id || uid(), dt: `${date}T${time}`, sys, dia, bpm: bpmRaw ? Number(bpmRaw) : null,
      arm: field(fd, 'arm'), pos: field(fd, 'pos'), med: field(fd, 'med'),
      feelings: fd.getAll('feel').filter((f) => typeof f === 'string'), note: field(fd, 'note').trim(),
    }));
  }

  const inv = (n: string) => (invalid.includes(n) ? true : undefined);
  const dt0 = e?.dt ?? localISO(new Date());
  const keys = (name: string, opts: readonly string[], labels: Record<string, string>, checked: string) => (
    <div className="keys">
      {opts.map((v) => (
        <span key={v} className="key">
          <input type="radio" name={name} id={`${name}-${v}`} value={v} defaultChecked={v === checked} />
          <label htmlFor={`${name}-${v}`}>{labels[v]}</label>
        </span>
      ))}
    </div>
  );

  return (
    <form className="tray" onSubmit={submit} noValidate aria-labelledby="formTitle"
      onChange={(ev) => { const fd = new FormData(ev.currentTarget); setExtras(countExtras(field(fd, 'med'), fd.getAll('feel').length, field(fd, 'note'))); }}>
      <h2 id="formTitle">{e ? t.form.editTitle : t.form.title}</h2>
      <div className="form-grid">
        <div className="field reading">
          <label htmlFor="fSys">{t.form.sys}</label>
          <input type="number" id="fSys" name="sys" inputMode="numeric" min={50} max={300} required defaultValue={e?.sys} aria-invalid={inv('sys')} />
        </div>
        <div className="field reading">
          <label htmlFor="fDia">{t.form.dia}</label>
          <input type="number" id="fDia" name="dia" inputMode="numeric" min={30} max={200} required defaultValue={e?.dia} aria-invalid={inv('dia')} />
        </div>
        <div className="field reading">
          <label htmlFor="fBpm">{t.form.bpm}</label>
          <input type="number" id="fBpm" name="bpm" inputMode="numeric" min={25} max={250} defaultValue={e?.bpm ?? ''} aria-invalid={inv('bpm')} />
        </div>
        <div className="field span-2">
          <label htmlFor="fDate">{t.form.date}</label>
          <DateField id="fDate" name="date" required defaultValue={dt0.slice(0, 10)} invalid={inv('date')} />
        </div>
        <div className="field">
          <label htmlFor="fTime">{t.form.time}</label>
          <TimeField id="fTime" name="time" required defaultValue={dt0.slice(11, 16)} invalid={inv('time')} />
        </div>
        <fieldset className="span-3"><legend>{t.form.arm}</legend>{keys('arm', ARMS, t.arm, e?.arm || 'left')}</fieldset>
        <fieldset className="span-3"><legend>{t.form.position}</legend>{keys('pos', POSITIONS, t.position, e?.pos || 'sitting')}</fieldset>
        <button className="btn form-more__toggle" type="button" aria-expanded={more} aria-controls="formMore" onClick={() => setMore((m) => !m)}>
          {t.form.more(extras)}
        </button>
        <div className="form-more" id="formMore" data-open={more}>
        <fieldset className="span-3"><legend>{t.form.medication}</legend>{keys('med', MEDS, t.med, e?.med || 'na')}</fieldset>
        <fieldset className="span-3">
          <legend>{t.form.feeling}</legend>
          <div className="keys keys--chips">
            {FEELINGS.map((f) => (
              <span key={f} className="key">
                <input type="checkbox" name="feel" id={`feel-${f}`} value={f} defaultChecked={e?.feelings.includes(f)} />
                <label htmlFor={`feel-${f}`}>{t.feelings[f]}</label>
              </span>
            ))}
          </div>
        </fieldset>
        <div className="field span-3">
          <label htmlFor="fNote">{t.form.notes}</label>
          <textarea id="fNote" name="note" maxLength={500} placeholder={t.form.notesPlaceholder} defaultValue={e?.note} />
        </div>
        </div>
      </div>
      <div className="form-actions">
        <button className="btn btn--primary" type="submit">{e ? t.form.saveEdit : t.form.save}</button>
        {e && <button className="btn btn--text" type="button" onClick={onCancel}>{t.form.cancelEdit}</button>}
      </div>
      <p className={error ? 'help help--error' : 'help'} aria-live="polite">{error || message}</p>
    </form>
  );
}
