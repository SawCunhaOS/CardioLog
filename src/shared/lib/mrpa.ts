import { MRPA, localISO, turnDay, type MrpaDays } from './clinical';
import { stats, type Measure, type Reading } from './readings';

export interface MrpaPlan { start: string; days: MrpaDays }
export type MrpaPeriod = 'manha' | 'noite';
export interface MrpaMeasure extends Measure { dt: string; period: MrpaPeriod; excluded: boolean }
export interface MrpaDay { n: number; date: string; manha: MrpaMeasure[]; noite: MrpaMeasure[]; avg: Measure | null }
export interface MrpaReport {
  plan: MrpaPlan; days: MrpaDay[]; valid: number; excluded: number; minValid: number;
  /** enough valid readings, every day with morning and evening readings (the guideline's quality rule) */
  accepted: boolean; finished: boolean; today: number;
  total: Measure | null; manha: Measure | null; noite: Measure | null;
}

/** Morning is 05:00–11:59; "late afternoon or evening" is 17:00–04:59. Other hours do not count. */
export function mrpaPeriod(dt: string): MrpaPeriod | null {
  const h = +dt.slice(11, 13);
  return h >= 5 && h < 12 ? 'manha' : h >= 17 || h < 5 ? 'noite' : null;
}

const addDays = (date: string, n: number) => { const d = new Date(date + 'T12:00:00'); d.setDate(d.getDate() + n); return localISO(d).slice(0, 10); };
const mean = (ms: Measure[]): Measure | null => {
  if (!ms.length) return null;
  const s = stats(ms as Reading[]);
  return { sys: s.sys!, dia: s.dia!, bpm: s.bpm };
};

/** Discrepant readings (Diretriz de Medidas 2023, Part 4), judged against their neighbours in time. */
function markExcluded(ms: MrpaMeasure[]) {
  const L = MRPA.limits;
  ms.forEach((m, i) => {
    const prev = ms[i - 1], next = ms[i + 1], pulse = m.sys - m.dia;
    m.excluded = m.sys < L.sys[0] || m.sys > L.sys[1] || m.dia < L.dia[0] || m.dia > L.dia[1]
      || pulse < L.pulse[0] || pulse > L.pulse[1]
      || [prev, next].some((o) => o && (m.sys < o.dia || m.dia > o.sys));
  });
}

/**
 * The MRPA record from the profile's own readings: each reading of a series counts on its own.
 * Day 0 is `plan.start`; days 1..N follow. Only organises the numbers for the doctor; it draws no conclusion.
 */
export function mrpaReport(records: Reading[], plan: MrpaPlan, now = new Date()): MrpaReport {
  const dates = Array.from({ length: plan.days }, (_, i) => addDays(plan.start, i + 1));
  const all: MrpaMeasure[] = [];
  for (const r of [...records].sort((a, b) => a.dt.localeCompare(b.dt))) {
    const period = mrpaPeriod(r.dt);
    if (!period || !dates.includes(turnDay(r.dt))) continue;
    for (const m of r.series ?? [r]) all.push({ sys: m.sys, dia: m.dia, bpm: m.bpm, dt: r.dt, period, excluded: false });
  }
  markExcluded(all);
  const ok = all.filter((m) => !m.excluded);
  const days = dates.map((date, i) => {
    const mine = all.filter((m) => turnDay(m.dt) === date);
    return { n: i + 1, date, manha: mine.filter((m) => m.period === 'manha'), noite: mine.filter((m) => m.period === 'noite'), avg: mean(mine.filter((m) => !m.excluded)) };
  });
  const minValid = MRPA.minValid[plan.days];
  const today = localISO(now).slice(0, 10);
  return {
    plan, days, valid: ok.length, excluded: all.length - ok.length, minValid,
    accepted: ok.length >= minValid && days.every((d) => d.manha.some((m) => !m.excluded) && d.noite.some((m) => !m.excluded)),
    finished: turnDay(localISO(now)) > dates[dates.length - 1],
    today: today <= plan.start ? 0 : Math.min(dates.filter((d) => d <= turnDay(localISO(now))).length, plan.days),
    total: mean(ok), manha: mean(ok.filter((m) => m.period === 'manha')), noite: mean(ok.filter((m) => m.period === 'noite')),
  };
}
