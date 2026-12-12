import type { I18n } from '@/shared/i18n';
import type { Med } from '@/shared/lib/meds';

/** "Losartana, 50 mg, 1 comprimido" */
export const medLabel = (m: Med) => [m.name, m.strength, m.dose].filter(Boolean).join(', ');

/** "Seg, Qua · 08:00, 20:00 · até 20/12/2026", in the active language. */
export function medSchedule(m: Med, { t, f }: Pick<I18n, 't' | 'f'>): string {
  const M = t.meds;
  const when = m.freq === 'sos' ? M.sos : `${m.freq === 'weekdays' ? m.days.map(f.weekday).join(', ') : M.freqs.daily} · ${m.times.map(f.time).join(', ')}`;
  return [when, m.start && M.from(f.date(m.start)), m.end && M.until(f.date(m.end)), !m.active && M.paused].filter(Boolean).join(' · ');
}
