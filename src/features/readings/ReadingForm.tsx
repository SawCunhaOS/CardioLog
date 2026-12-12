import { useEffect, useState, type SubmitEvent } from 'react';
import { ARMS, FEELINGS, MEDS, POSITIONS, localISO } from '@/shared/lib/clinical';
import { field } from '@/shared/lib/form';
import { useI18n } from '@/shared/i18n';
import { DateField, TimeField } from '@/shared/ui/DateField';
import { cleanRecord, seriesAverage, seriesSpread, uid, validMeasure, type Measure, type Reading } from '@/shared/lib/readings';

export type MeasureCount = 1 | 3;
interface Props { editing: Reading | null; count: MeasureCount; onSave: (r: Reading) => void; onCancel: () => void }

/** Ids of row i's inputs; the first row keeps the ids the rest of the app focuses (fSys...). */
const ids = (i: number) => ({ sys: `fSys${i || ''}`, dia: `fDia${i || ''}`, bpm: `fBpm${i || ''}` });

/** One minute between readings (SBC 2025, Quadro 3.1); optional, announced politely when it ends. */
function MinuteTimer() {
  const { t } = useI18n();
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!left) return;
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  return (
    <p className="timer" aria-live="polite">
      {left ? <span className="mono">{t.measure.waiting(left)}</span>
        : left === 0 ? <span>{t.measure.ready}</span>
        : <button className="btn btn--text" type="button" onClick={() => setLeft(60)}>{t.measure.wait}</button>}
    </p>
  );
}

/** Uncontrolled form: the page remounts it (via key) to reset or to load a reading for editing. */
export function ReadingForm({ editing: e, count, onSave, onCancel }: Props) {
  const { t } = useI18n();
  const [error, setError] = useState('');
  const [invalid, setInvalid] = useState<string[]>([]);
  // optional details (medication, feelings, notes) fold away on phones; the count says how many are filled
  const countExtras = (med: string, feelings: number, note: string) => (med && med !== 'na' ? 1 : 0) + feelings + (note.trim() ? 1 : 0);
  const [extras, setExtras] = useState(() => (e ? countExtras(e.med, e.feelings.length, e.note) : 0));
  const [more, setMore] = useState(extras > 0);
  const rows: (Measure | undefined)[] = Array.from({ length: count }, (_, i) => (e?.series ?? (e ? [e] : []))[i]);
  const [live, setLive] = useState<Measure[]>(() => rows.filter((m): m is Measure => !!m));

  const readRows = (fd: FormData) => rows.map((_, i) => ({ sys: field(fd, `sys${i}`), dia: field(fd, `dia${i}`), bpm: field(fd, `bpm${i}`) }));
  const toMeasures = (raw: ReturnType<typeof readRows>) =>
    raw.map((m) => ({ sys: Number(m.sys), dia: Number(m.dia), bpm: m.bpm ? Number(m.bpm) : null })).filter((m) => m.sys && m.dia && validMeasure(m));

  function submit(ev: SubmitEvent<HTMLFormElement>) {
    ev.preventDefault();
    const fm = ev.currentTarget, fd = new FormData(fm);
    const input = (id: string) => document.getElementById(id) as HTMLInputElement;
    const date = field(fd, 'date'), time = field(fd, 'time'), raw = readRows(fd);
    const errs: [string, string][] = [];
    raw.forEach((m, i) => {
      const id = ids(i), at = (msg: string) => (count > 1 ? t.measure.rowError(i + 1, msg) : msg);
      if (!m.sys || !input(id.sys).checkValidity()) errs.push([id.sys, at(t.form.errSys)]);
      if (!m.dia || !input(id.dia).checkValidity()) errs.push([id.dia, at(t.form.errDia)]);
      else if (m.sys && Number(m.dia) >= Number(m.sys)) errs.push([id.dia, at(t.form.errOrder)]);
      if (!input(id.bpm).checkValidity()) errs.push([id.bpm, at(t.form.errBpm)]);
    });
    if (!date) errs.push(['fDate', t.form.errDt]);
    else if (!time) errs.push(['fTime', t.form.errDt]);
    setInvalid(errs.map(([n]) => n));
    if (errs.length) { setError(errs[0][1]); document.getElementById(errs[0][0])?.focus(); return; }
    setError('');
    const ms = toMeasures(raw);
    onSave(cleanRecord({
      id: e?.id || uid(), dt: `${date}T${time}`, ...ms[0], ...(count > 1 ? { series: ms } : {}),
      irregular: fd.get('irregular') === 'on', arm: field(fd, 'arm'), pos: field(fd, 'pos'), med: field(fd, 'med'),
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
  const row = (m: Measure | undefined, i: number) => {
    const id = ids(i);
    return (
      <>
        <div className="field reading">
          <label htmlFor={id.sys}>{t.form.sys}</label>
          <input type="number" id={id.sys} name={`sys${i}`} inputMode="numeric" min={50} max={300} required defaultValue={m?.sys} aria-invalid={inv(id.sys)} />
        </div>
        <div className="field reading">
          <label htmlFor={id.dia}>{t.form.dia}</label>
          <input type="number" id={id.dia} name={`dia${i}`} inputMode="numeric" min={30} max={200} required defaultValue={m?.dia} aria-invalid={inv(id.dia)} />
        </div>
        <div className="field reading">
          <label htmlFor={id.bpm}>{t.form.bpm}</label>
          <input type="number" id={id.bpm} name={`bpm${i}`} inputMode="numeric" min={25} max={250} defaultValue={m?.bpm ?? ''} aria-invalid={inv(id.bpm)} />
        </div>
      </>
    );
  };
  const average = count > 1 && live.length === count ? seriesAverage(live) : null;

  return (
    <form onSubmit={submit} noValidate aria-labelledby="formTitle"
      onChange={(ev) => {
        const fd = new FormData(ev.currentTarget);
        setExtras(countExtras(field(fd, 'med'), fd.getAll('feel').length, field(fd, 'note')));
        if (count > 1) setLive(toMeasures(readRows(fd)));
      }}>
      <h2 id="formTitle" tabIndex={-1}>{e ? t.form.editTitle : count > 1 ? t.measure.three : t.form.title}</h2>
      <div className="form-grid">
        {count === 1 ? row(rows[0], 0) : rows.map((m, i) => (
          <fieldset className="span-3 series-row" key={i}>
            <legend>{t.measure.nth(i + 1)}</legend>
            <div className="form-grid">{row(m, i)}</div>
            {i < count - 1 && <MinuteTimer />}
          </fieldset>
        ))}
        {average && (
          <div className="span-3 series-avg" aria-live="polite">
            <strong className="mono">{t.measure.average(`${average.sys}/${average.dia}`)}</strong>
            {seriesSpread(live) && <p className="help">{t.measure.spread}</p>}
          </div>
        )}
        <label className="check span-3">
          <input type="checkbox" name="irregular" defaultChecked={e?.irregular} />
          {t.irregular.label}
        </label>
        <div className="field span-2">
          <label htmlFor="fDate">{t.form.date}</label>
          <DateField id="fDate" name="date" required defaultValue={dt0.slice(0, 10)} invalid={inv('fDate')} />
        </div>
        <div className="field">
          <label htmlFor="fTime">{t.form.time}</label>
          <TimeField id="fTime" name="time" required defaultValue={dt0.slice(11, 16)} invalid={inv('fTime')} />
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
        <button className="btn btn--text" type="button" onClick={onCancel}>{e ? t.form.cancelEdit : t.measure.cancel}</button>
      </div>
      <p className={error ? 'help help--error' : 'help'} aria-live="polite">{error}</p>
    </form>
  );
}
