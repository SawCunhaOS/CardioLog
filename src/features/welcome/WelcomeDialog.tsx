import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/app/store';
import { ageOf } from '@/shared/lib/clinical';
import { useI18n } from '@/shared/i18n';
import { DateField } from '@/shared/ui/DateField';

const KEY = 'cardiolog:welcome';

/** First visit: shown once, to a browser with no readings yet; never on a read-only shared link. */
export function shouldWelcome(readOnly: boolean, readings: number): boolean {
  if (readOnly || readings) return false;
  try { return !localStorage.getItem(KEY); } catch { return false; }
}
export function markWelcomed() { try { localStorage.setItem(KEY, '1'); } catch { /* preference only */ } }

/** What the app does, in four short steps; the last one asks for the birth date, optionally. */
export function WelcomeDialog({ onClose }: { onClose: () => void }) {
  const { profile, patchProfile } = useStore();
  const { t } = useI18n();
  const W = t.welcome, n = W.steps.length;
  const [i, setI] = useState(0);
  const [birth, setBirth] = useState('');
  const title = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    title.current?.focus();
  }, [i]);

  const last = i === n - 1;
  const finish = () => {
    if (birth && ageOf(birth)) patchProfile(profile.id, { birth });
    onClose();
  };
  return (
    <div className="welcome">
      <p className="welcome__step muted">{W.step(i + 1, n)}</p>
      {i === 0 && <img className="welcome__icon" src="./icon.svg" alt="" width="64" height="64" />}
      <h2 id="dlgWelcomeTitle" ref={title} tabIndex={-1}>{W.steps[i].title}</h2>
      {i === 0 && <p className="welcome__slogan">{t.slogan}</p>}
      <p>{W.steps[i].body}</p>
      {last && (
        <>
          {!profile.birth && (
            <div className="field">
              <label htmlFor="welcomeBirth">{t.birth.label}</label>
              <DateField id="welcomeBirth" name="birth" autoComplete="bday" onChange={setBirth} />
              <p className="help">{W.birthHint}</p>
            </div>
          )}
          <p className="help">{W.disclaimer}</p>
        </>
      )}
      <ol className="welcome__dots" aria-hidden="true">
        {W.steps.map((s, k) => <li key={s.title} data-on={k === i} />)}
      </ol>
      <div className="dialog-actions">
        {!last && <button className="btn btn--text" type="button" onClick={onClose}>{W.skip}</button>}
        {i > 0 && <button className="btn" type="button" onClick={() => setI(i - 1)}>{W.back}</button>}
        {last
          ? <button className="btn btn--primary" type="button" onClick={finish}>{W.start}</button>
          : <button className="btn btn--primary" type="button" onClick={() => setI(i + 1)}>{W.next}</button>}
      </div>
    </div>
  );
}
