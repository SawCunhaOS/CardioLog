import { isObject, text, uid } from './readings';

/**
 * A medicine as the person copied it from the prescription; the app never suggests a medicine, dose or change.
 * `freq`: every day, some weekdays (`days`, 0 = Sunday) or "when needed" (no fixed time).
 * `start`/`end` (optional) bound a fixed-term treatment. `active: false` keeps it in the history without reminders.
 */
export type MedFreq = 'daily' | 'weekdays' | 'sos';
export const MED_FORMS = ['tablet', 'capsule', 'drops', 'liquid', 'injection', 'inhaler', 'other'] as const;
export const MED_INSTRUCTIONS = ['fasting', 'withFood', 'bedtime', 'beforeBreakfast'] as const;
export const MED_PURPOSES = ['bp', 'glucose', 'cholesterol', 'other'] as const;
export type MedForm = (typeof MED_FORMS)[number];
export type MedInstruction = (typeof MED_INSTRUCTIONS)[number];
export type MedPurpose = (typeof MED_PURPOSES)[number];

export interface Med {
  id: string; name: string; strength: string; form?: MedForm; dose: string;
  freq: MedFreq; times: string[]; days: number[]; start?: string; end?: string;
  instructions: MedInstruction[]; purpose?: MedPurpose; active: boolean;
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/, DATE = /^\d{4}-\d\d-\d\d$/;
const pick = <T extends string>(v: unknown, opts: readonly T[]) => (opts as readonly string[]).includes(text(v)) ? (text(v) as T) : undefined;

/** Medicines from untrusted data (also the first version: name, dose, times). A name is required; at most 30. */
export function cleanMeds(x: unknown): Med[] {
  if (!Array.isArray(x)) return [];
  return x.filter(isObject).map((m): Med => {
    const freq = pick(m.freq, ['daily', 'weekdays', 'sos'] as const) ?? 'daily';
    const days = [...new Set((Array.isArray(m.days) ? m.days : []).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
    const start = DATE.test(text(m.start)) ? text(m.start) : undefined, end = DATE.test(text(m.end)) ? text(m.end) : undefined;
    const form = pick(m.form, MED_FORMS), purpose = pick(m.purpose, MED_PURPOSES);
    return {
      id: text(m.id) || uid(), name: text(m.name).trim().slice(0, 60), strength: text(m.strength).trim().slice(0, 30),
      dose: text(m.dose).trim().slice(0, 30), ...(form ? { form } : {}),
      freq: freq === 'weekdays' && !days.length ? 'daily' : freq,
      times: freq === 'sos' ? [] : [...new Set((Array.isArray(m.times) ? m.times.map(text) : []).filter((t) => HHMM.test(t)))].sort().slice(0, 6),
      days: freq === 'weekdays' ? days : [],
      ...(start ? { start } : {}), ...(end && (!start || end >= start) ? { end } : {}),
      instructions: [...new Set((Array.isArray(m.instructions) ? m.instructions : []).map((i) => pick(i, MED_INSTRUCTIONS)).filter((i): i is MedInstruction => !!i))],
      ...(purpose ? { purpose } : {}),
      active: m.active !== false,
    };
  }).filter((m) => m.name).slice(0, 30);
}

/** Times this medicine is due on a date ('YYYY-MM-DD'): none when paused, "when needed", outside its dates or on another weekday. */
export function dosesOn(m: Med, date: string): string[] {
  if (!m.active || m.freq === 'sos') return [];
  if ((m.start && date < m.start) || (m.end && date > m.end)) return [];
  if (m.freq === 'weekdays' && !m.days.includes(new Date(date + 'T12:00:00').getDay())) return [];
  return m.times;
}
