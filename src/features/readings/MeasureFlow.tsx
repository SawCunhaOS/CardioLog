import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/app/store';
import { useI18n } from '@/shared/i18n';
import type { Reading } from '@/shared/lib/readings';
import { ReadingForm, type MeasureCount } from './ReadingForm';

type Step = 'guide' | 'kind' | 'form';
interface Prefs { skipGuide: boolean; count: MeasureCount }
interface Props { onSave: (r: Reading) => void; onCancel: () => void }

/* device preference, not profile data: kept apart from the readings */
const KEY = 'cuidado:measure';
function loadPrefs(): Prefs {
  try {
    const p: unknown = JSON.parse(localStorage.getItem(KEY) || '{}');
    const o = typeof p === 'object' && p ? (p as Record<string, unknown>) : {};
    return { skipGuide: o.skipGuide === true, count: o.count === 1 ? 1 : 3 };
  } catch { return { skipGuide: false, count: 3 }; }
}
function savePrefs(p: Prefs) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* preference only */ } }

/**
 * Blood pressure as a short guided flow: how to measure (SBC 2025, Fig. 3.1), one or three readings, then the form.
 * Opens on the guide, or straight on the choice when the person asked to skip it.
 */
export function MeasureFlow({ onSave, onCancel }: Props) {
  const { profile } = useStore();
  const { t } = useI18n();
  const [prefs, setPrefs] = useState(loadPrefs);
  const [step, setStep] = useState<Step>(() => (prefs.skipGuide ? 'kind' : 'guide'));
  const [count, setCount] = useState<MeasureCount>(prefs.count);
  const heading = useRef<HTMLHeadingElement>(null);

  // each step (the first included: the flow opens on demand) moves focus to its title, for screen readers
  useEffect(() => { (heading.current ?? document.getElementById('formTitle'))?.focus(); }, [step]);

  const update = (p: Partial<Prefs>) => { const next = { ...prefs, ...p }; setPrefs(next); savePrefs(next); };
  const M = t.measure;

  return (
    <div className="measure">
      {step === 'guide' && (
        <>
          <h2 ref={heading} tabIndex={-1}>{M.guideTitle}</h2>
          <ul className="checklist">
            {M.guide.map((g) => <li key={g}>{g}</li>)}
            {!profile.records.length && <li><strong>{M.bothArms}</strong></li>}
          </ul>
          <p className="help">{M.source}</p>
          <label className="check">
            <input type="checkbox" checked={prefs.skipGuide} onChange={(e) => update({ skipGuide: e.target.checked })} />
            {M.skipGuide}
          </label>
          <div className="form-actions">
            <button className="btn btn--primary" type="button" onClick={() => setStep('kind')}>{M.next}</button>
            <button className="btn btn--text" type="button" onClick={onCancel}>{M.cancel}</button>
          </div>
        </>
      )}

      {step === 'kind' && (
        <form onSubmit={(e) => { e.preventDefault(); update({ count }); setStep('form'); }}>
          <h2 ref={heading} tabIndex={-1}>{M.kindTitle}</h2>
          <fieldset className="choices">
            <legend className="visually-hidden">{M.kindTitle}</legend>
            {([3, 1] as const).map((n) => (
              <label className="choice" key={n}>
                <input type="radio" name="count" value={n} checked={count === n} onChange={() => setCount(n)} />
                <span>
                  <strong>{n === 3 ? M.three : M.one}</strong>
                  {n === 3 && <span className="badge">{M.recommended}</span>}
                  <small>{n === 3 ? M.threeHint : M.oneHint}</small>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="form-actions">
            <button className="btn btn--primary" type="submit">{M.next}</button>
            <button className="btn btn--text" type="button" onClick={() => setStep('guide')}>{prefs.skipGuide ? M.howTo : M.back}</button>
            <button className="btn btn--text" type="button" onClick={onCancel}>{M.cancel}</button>
          </div>
        </form>
      )}

      {step === 'form' && (
        <ReadingForm count={count}
          onSave={onSave} onCancel={onCancel} />
      )}
    </div>
  );
}
