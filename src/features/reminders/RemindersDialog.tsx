import { useState, type SubmitEvent } from 'react';
import { TURNO_KEYS, type Turno } from '@/shared/lib/clinical';
import { field } from '@/shared/lib/form';
import { useI18n } from '@/shared/i18n';
import { TimeField } from '@/shared/ui/DateField';

interface Props { reminders: Record<Turno, string>; onSave: (r: Record<Turno, string>) => void; onClose: () => void }

export function RemindersDialog({ reminders, onSave, onClose }: Props) {
  const { t } = useI18n();
  const supported = 'Notification' in window;
  const [help, setHelp] = useState(!supported ? t.reminders.unsupported : Notification.permission === 'granted' ? t.reminders.enabled : '');
  function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget), next = { ...reminders };
    for (const k of TURNO_KEYS) { const v = field(fd, k); if (/^\d\d:\d\d$/.test(v)) next[k] = v; }
    onSave(next);
  }
  async function ask() {
    const r = await Notification.requestPermission();
    setHelp(r === 'granted' ? t.reminders.enabled : t.reminders.blocked);
  }
  return (
    <>
      <h2 id="dlgRemTitle">{t.reminders.title}</h2>
      <form className="stack" onSubmit={submit} noValidate>
        <div className="form-grid">
          {TURNO_KEYS.map((k) => (
            <div className="field" key={k}>
              <label htmlFor={`rem-${k}`}>{t.turnos[k]}</label>
              <TimeField id={`rem-${k}`} name={k} defaultValue={reminders[k]} />
            </div>
          ))}
        </div>
        <p className="small muted">{t.reminders.hint}</p>
        <p className="help" aria-live="polite">{help}</p>
        <div className="dialog-actions">
          {supported && <button className="btn" type="button" onClick={() => void ask()}>{t.reminders.enable}</button>}
          <button className="btn" type="button" onClick={onClose}>{t.reminders.cancel}</button>
          <button className="btn btn--primary" type="submit">{t.reminders.save}</button>
        </div>
      </form>
    </>
  );
}
