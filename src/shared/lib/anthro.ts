import { cleanSignature, type Signature } from './integrity';
import { BMI, type Sev } from './clinical';
import { isObject, text, uid } from './readings';

export interface Anthro extends Partial<Signature> { id: string; dt: string; weightKg: number; heightCm: number; waistCm?: number; note: string }
export type BmiKey = 'low' | 'adequate' | 'over' | 'ob1' | 'ob2' | 'ob3';
export type WhtrKey = 'ok' | 'increased' | 'high';

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

export function cleanAnthro(x: unknown): Anthro | null {
  if (!isObject(x)) return null;
  const weightKg = round(Number(x.weightKg), 1), heightCm = Number(x.heightCm), waist = Number(x.waistCm), dt = text(x.dt);
  if (!(weightKg >= 2 && weightKg <= 400) || !Number.isInteger(heightCm) || heightCm < 50 || heightCm > 250) return null;
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(dt)) return null;
  return {
    id: text(x.id) || uid(), dt, weightKg, heightCm,
    ...(Number.isFinite(waist) && waist >= 30 && waist <= 250 ? { waistCm: round(waist, 1) } : {}),
    note: text(x.note).slice(0, 200),
    ...cleanSignature(x),
  };
}

export const bmiOf = (kg: number, cm: number) => round(kg / (cm / 100) ** 2, 1);
export const whtrOf = (waist: number, cm: number) => round(waist / cm, 2);

/** SISVAN/MS cut-offs by age; null under 20 (z-score curves) so no label is shown. No age: adult table. */
export function classifyBmi(bmi: number, ageYears: number | null): { key: BmiKey; sev: Sev; scheme: 'adult' | 'elderly' } | null {
  if (ageYears !== null && ageYears < BMI.minAge) return null;
  if (ageYears !== null && ageYears >= BMI.elderlyAge) {
    const e = BMI.elderly;
    return bmi <= e.low ? { key: 'low', sev: 1, scheme: 'elderly' } : bmi < e.over ? { key: 'adequate', sev: 0, scheme: 'elderly' } : { key: 'over', sev: 2, scheme: 'elderly' };
  }
  const [low, over, ob1, ob2, ob3] = BMI.adult;
  const key: BmiKey = bmi < low ? 'low' : bmi < over ? 'adequate' : bmi < ob1 ? 'over' : bmi < ob2 ? 'ob1' : bmi < ob3 ? 'ob2' : 'ob3';
  const sev: Record<BmiKey, Sev> = { low: 1, adequate: 0, over: 1, ob1: 2, ob2: 3, ob3: 4 };
  return { key, sev: sev[key], scheme: 'adult' };
}

export function classifyWhtr(r: number): { key: WhtrKey; sev: Sev } {
  return r >= BMI.whtr.high ? { key: 'high', sev: 2 } : r >= BMI.whtr.increased ? { key: 'increased', sev: 1 } : { key: 'ok', sev: 0 };
}

/** Weight (kg) for the "adequate" band at this height, rounded inwards; null under 20. */
export function adequateWeight(cm: number, ageYears: number | null): [number, number] | null {
  if (ageYears !== null && ageYears < BMI.minAge) return null;
  const m2 = (cm / 100) ** 2, elderly = ageYears !== null && ageYears >= BMI.elderlyAge;
  const [lo, hi] = elderly ? [BMI.elderly.low + 0.1, BMI.elderly.over - 0.1] : [BMI.adult[0], BMI.adult[1] - 0.1];
  return [Math.ceil(lo * m2 * 10) / 10, Math.floor(hi * m2 * 10) / 10];
}
