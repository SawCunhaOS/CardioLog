import { useState, type SubmitEvent } from 'react';
import { useStore } from '@/app/store';
import { localISO } from '@/shared/lib/clinical';
import { field } from '@/shared/lib/form';
import { bmiOf, cleanAnthro } from '@/shared/lib/anthro';
import { uid } from '@/shared/lib/readings';
import { useI18n } from '@/shared/i18n';
import { DateField, TimeField } from '@/shared/ui/DateField';

interface Props { onDone: (message: string) => void; onCancel: () => void }

const num = (s: string) => (s.trim() ? Number(s.trim().replace(',', '.')) : NaN);

/** Weight, height (filled from the last entry, editable: older adults lose height) and an optional waist. */
export function AnthroForm({ onDone, onCancel }: Props) {
  const { profile, patchProfile } = useStore();
  const { t, f } = useI18n(), A = t.anthro;
  const [error, setError] = useState<{ id: string; msg: string } | null>(null);
  const now = localISO(new Date());
  const lastHeight = profile.anthro?.at(-1)?.heightCm ?? profile.heightCm;

  function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget), date = field(fd, 'date'), time = field(fd, 'time');
    const w = num(field(fd, 'weight')), h = num(field(fd, 'height')), waistText = field(fd, 'waist'), waist = num(waistText);
    const err = !(w >= 2 && w <= 400) ? { id: 'aWeight', msg: A.errWeight }
      : !(Number.isInteger(h) && h >= 50 && h <= 250) ? { id: 'aHeight', msg: A.errHeight }
      : waistText.trim() && !(waist >= 30 && waist <= 250) ? { id: 'aWaist', msg: A.errWaist }
      : !date || !time ? { id: !date ? 'aDate' : 'aTime', msg: t.form.errDt } : null;
    const a = err ? null : cleanAnthro({ id: uid(), dt: `${date}T${time}`, weightKg: w, heightCm: h, waistCm: waist, note: field(fd, 'note').trim() });
    if (!a) { setError(err); document.getElementById(err?.id ?? 'aWeight')?.focus(); return; }
    setError(null);
    patchProfile(profile.id, { heightCm: a.heightCm, anthro: [...(profile.anthro ?? []), a].sort((x, y) => x.dt.localeCompare(y.dt)) });
    onDone(A.saved(f.number(bmiOf(a.weightKg, a.heightCm))));
  }

  return (
    <form onSubmit={submit} noValidate>
      <h2 id="formTitle" tabIndex={-1}>{A.title}</h2>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="aWeight">{A.weight}</label>
          <input id="aWeight" name="weight" type="text" inputMode="decimal" autoComplete="off" required aria-invalid={error?.id === 'aWeight' || undefined} />
        </div>
        <div className="field">
          <label htmlFor="aHeight">{A.height}</label>
          <input id="aHeight" name="height" type="text" inputMode="numeric" autoComplete="off" required defaultValue={lastHeight ?? ''} aria-describedby={lastHeight ? 'aHeightHint' : undefined} aria-invalid={error?.id === 'aHeight' || undefined} />
        </div>
        <div className="field">
          <label htmlFor="aWaist">{A.waist}</label>
          <input id="aWaist" name="waist" type="text" inputMode="decimal" autoComplete="off" placeholder={A.optional} aria-invalid={error?.id === 'aWaist' || undefined} />
        </div>
        {lastHeight && <p className="help span-3" id="aHeightHint">{A.heightHint}</p>}
        <div className="field span-2">
          <label htmlFor="aDate">{t.form.date}</label>
          <DateField id="aDate" name="date" required defaultValue={now.slice(0, 10)} invalid={error?.id === 'aDate' || undefined} />
        </div>
        <div className="field">
          <label htmlFor="aTime">{t.form.time}</label>
          <TimeField id="aTime" name="time" required defaultValue={now.slice(11, 16)} invalid={error?.id === 'aTime' || undefined} />
        </div>
        <div className="field span-3">
          <label htmlFor="aNote">{t.form.notes}</label>
          <textarea id="aNote" name="note" maxLength={200} />
        </div>
      </div>
      <p className="help">{A.note}</p>
      <div className="form-actions">
        <button className="btn btn--primary" type="submit">{A.save}</button>
        <button className="btn btn--text" type="button" onClick={onCancel}>{A.cancel}</button>
      </div>
      <p className={error ? 'help help--error' : 'help'} aria-live="polite">{error?.msg}</p>
    </form>
  );
}
