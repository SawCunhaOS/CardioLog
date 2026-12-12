// Clinical references: the single source of truth (docs/documenta_o_hist_rico_de_press_o_arterial.md).
// Sources: SBC 2025, CONITEC/MS, AHA, NIH/NCBI. Change a limit here and in the doc together.
// Only numbers and keys live here; every label is translated in shared/i18n.

export type Sev = 'low' | 0 | 1 | 2 | 3 | 4;
export type Turno = 'manha' | 'tarde' | 'noite';
export type SchemeKey = 'rn' | 'lact' | 'cri' | 'pre' | 'esc' | 'ado' | 'adulto' | 'idoso' | 'idoso80';
export type ClassKey =
  | 'normal' | 'elevated' | 'prehypertension' | 'has1' | 'has2' | 'has3'
  | 'onTarget' | 'aboveTarget' | 'lowForAge' | 'pedAbove' | 'pedBelow' | 'pedExpected';
export type BpmKey = 'below' | 'normal' | 'above';

export interface PAClass { key: ClassKey; sev: Sev; test: (s: number, d: number) => boolean }
/** A dashed reference line: which axis, the value, and whether it is a target or a paediatric maximum. */
export interface RefLine { axis: 'sys' | 'dia'; v: number; kind?: 'target' | 'max' }
export interface Scheme {
  key: SchemeKey; ped?: { sys: [number, number]; dia: [number, number] };
  bpm: [number, number]; refs: RefLine[]; classes: PAClass[];
}
export interface Age { years: number; months: number; days: number }

export const FEELINGS = ['calm', 'irritated', 'anxious', 'tired', 'headache', 'dizzy', 'happy', 'agitated'] as const;
export type Feeling = (typeof FEELINGS)[number];
export const ARMS = ['left', 'right'] as const;
export const POSITIONS = ['sitting', 'lying', 'standing'] as const;
export const MEDS = ['na', 'before', 'after'] as const;
export const TURNO_KEYS: Turno[] = ['manha', 'tarde', 'noite'];

// Adult SBC 2025 stages, reused for ages >= 65 (diagnosis of HAS >= 140/90).
const HAS_STAGES: PAClass[] = [
  { key: 'has3', sev: 4, test: (s, d) => s >= 180 || d >= 110 },
  { key: 'has2', sev: 3, test: (s, d) => s >= 160 || d >= 100 },
  { key: 'has1', sev: 2, test: (s, d) => s >= 140 || d >= 90 },
];

function ped(key: SchemeKey, sys: [number, number], dia: [number, number], bpm: [number, number]): Scheme {
  return {
    key, ped: { sys, dia }, bpm,
    refs: [{ axis: 'sys', v: sys[1], kind: 'max' }, { axis: 'dia', v: dia[1], kind: 'max' }],
    classes: [
      { key: 'pedAbove', sev: 2, test: (s, d) => s > sys[1] || d > dia[1] },
      { key: 'pedBelow', sev: 'low', test: (s, d) => s < sys[0] || d < dia[0] },
      { key: 'pedExpected', sev: 0, test: () => true },
    ],
  };
}

export const SCHEMES: Record<SchemeKey, Scheme> = {
  rn: ped('rn', [60, 90], [30, 60], [100, 160]),
  lact: ped('lact', [80, 100], [50, 65], [80, 140]),
  cri: ped('cri', [80, 100], [50, 65], [80, 130]),
  pre: ped('pre', [90, 105], [55, 70], [80, 110]),
  esc: ped('esc', [95, 115], [60, 75], [70, 100]),
  ado: {
    key: 'ado', bpm: [60, 100],
    refs: [{ axis: 'sys', v: 120 }, { axis: 'sys', v: 130 }, { axis: 'dia', v: 80 }],
    classes: [
      { key: 'has2', sev: 3, test: (s, d) => s >= 140 || d >= 90 },
      { key: 'has1', sev: 2, test: (s, d) => s >= 130 || d >= 80 },
      { key: 'elevated', sev: 1, test: (s) => s >= 120 },
      { key: 'normal', sev: 0, test: () => true },
    ],
  },
  adulto: {
    key: 'adulto', bpm: [60, 100],
    refs: [{ axis: 'sys', v: 120 }, { axis: 'sys', v: 140 }, { axis: 'dia', v: 80 }, { axis: 'dia', v: 90 }],
    classes: [...HAS_STAGES,
      { key: 'prehypertension', sev: 1, test: (s, d) => s >= 120 || d >= 80 },
      { key: 'normal', sev: 0, test: () => true }],
  },
  idoso: {
    key: 'idoso', bpm: [60, 100],
    refs: [{ axis: 'sys', v: 130, kind: 'target' }, { axis: 'sys', v: 140 }, { axis: 'dia', v: 80 }, { axis: 'dia', v: 90 }],
    classes: [...HAS_STAGES,
      { key: 'aboveTarget', sev: 1, test: (s, d) => s >= 130 || d >= 80 },
      { key: 'onTarget', sev: 0, test: () => true }],
  },
  idoso80: {
    key: 'idoso80', bpm: [60, 100],
    refs: [{ axis: 'sys', v: 140, kind: 'target' }, { axis: 'sys', v: 130 }, { axis: 'dia', v: 90, kind: 'target' }],
    classes: [...HAS_STAGES,
      { key: 'lowForAge', sev: 'low', test: (s) => s < 130 },
      { key: 'onTarget', sev: 0, test: () => true }],
  },
};

export function ageOf(birth: string | undefined, ref = new Date()): Age | null {
  if (!birth) return null;
  const b = new Date(birth + 'T00:00:00');
  if (isNaN(+b) || b > ref) return null;
  let months = (ref.getFullYear() - b.getFullYear()) * 12 + (ref.getMonth() - b.getMonth());
  if (ref.getDate() < b.getDate()) months--;
  return { years: Math.floor(months / 12), months, days: Math.floor((+ref - +b) / 864e5) };
}

export function schemeFor(age: Age | null): Scheme {
  if (!age) return SCHEMES.adulto;
  const y = age.years;
  if (age.months < 1) return SCHEMES.rn;
  if (y < 1) return SCHEMES.lact;
  if (y <= 3) return SCHEMES.cri;
  if (y <= 5) return SCHEMES.pre;
  if (y <= 12) return SCHEMES.esc;
  if (y <= 17) return SCHEMES.ado;
  if (y <= 64) return SCHEMES.adulto;
  if (y <= 79) return SCHEMES.idoso;
  return SCHEMES.idoso80;
}

export const classifyPA = (sc: Scheme, s: number, d: number): PAClass => sc.classes.find((c) => c.test(s, d))!;

export function classifyBPM(sc: Scheme, b: number | null): { key: BpmKey; sev: Sev } | null {
  if (!b) return null;
  if (b < sc.bpm[0]) return { key: 'below', sev: 'low' };
  if (b > sc.bpm[1]) return { key: 'above', sev: 2 };
  return { key: 'normal', sev: 0 };
}

export const fcMax = (age: Age) => 220 - age.years;
export const targetZone = (age: Age): [number, number] => [Math.round(fcMax(age) * 0.5), Math.round(fcMax(age) * 0.85)];

/* time helpers: readings store local time as 'YYYY-MM-DDTHH:mm' (language-neutral; formatted by i18n) */
const pad = (n: number) => String(n).padStart(2, '0');
export const localISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

// Night runs 18:00–04:59 and crosses midnight: hours 0–4 belong to the previous day's night.
export function turnoOf(dt: string): Turno {
  const h = +dt.slice(11, 13);
  return h >= 5 && h < 12 ? 'manha' : h >= 12 && h < 18 ? 'tarde' : 'noite';
}
export function turnDay(dt: string): string {
  if (+dt.slice(11, 13) >= 5) return dt.slice(0, 10);
  const d = new Date(dt.slice(0, 10) + 'T12:00:00');
  d.setDate(d.getDate() - 1);
  return localISO(d).slice(0, 10);
}

/*
 * MRPA (home blood pressure monitoring), Diretrizes Brasileiras de Medidas da PA Dentro e Fora do Consultório 2023, Part 4:
 * day 0 (set-up) is left out; then 4, 5 or 6 days with 3 readings in the morning and 3 in the late afternoon or evening;
 * at least 14 / 15 / 18 valid readings, with readings every day in both periods; 24–36 is ideal;
 * abnormal when the overall mean is >= 130 and/or >= 80 mmHg (also SBC 2025, Quadro 3.4).
 */
export const MRPA = {
  minValid: { 4: 14, 5: 15, 6: 18 } as Record<4 | 5 | 6, number>,
  perSession: 3, ideal: [24, 36] as const, ref: { sys: 130, dia: 80 },
  /* discrepant readings, excluded unless the doctor keeps them */
  limits: { sys: [70, 250], dia: [40, 140], pulse: [20, 100] },
} as const;
export type MrpaDays = 4 | 5 | 6;

/*
 * Capillary glucose (mg/dL). SBD Ed. 2026: "Metas de controle glicêmico", Tabela 1 (targets by group);
 * "Diagnóstico de DM", Tabela 1 (fasting reference only: the 2 h cut-offs are for the 75 g OGTT, not a meal);
 * SBD "Orientações sobre hipoglicemia" 2023 (level 1: 70–54; level 2: < 54).
 * Ranges are inclusive; "< 180" after meals is stored as 179. null = the guideline sets no target.
 */
export type GlucoseMoment = 'fasting' | 'preMeal' | 'postMeal' | 'bedtime' | 'random';
export type TargetGroup = 'adult' | 'compromised' | 'veryCompromised' | 'child';
type Range = readonly [number, number];
export const GLUCOSE = {
  limits: [20, 600] as Range,
  hypo: { level1: 70, level2: 54 },
  fastingRef: { attention: 100, high: 126 },
  inRange: [70, 180] as Range,
  targets: {
    adult: { fasting: [80, 130], preMeal: [80, 130], postMeal: [70, 179], bedtime: [90, 150], random: null },
    compromised: { fasting: [90, 150], preMeal: [90, 150], postMeal: [70, 179], bedtime: [100, 180], random: null },
    veryCompromised: { fasting: [100, 180], preMeal: [100, 180], postMeal: null, bedtime: [110, 200], random: null },
    child: { fasting: [70, 130], preMeal: [70, 130], postMeal: [70, 179], bedtime: [90, 150], random: null },
  } as Record<TargetGroup, Record<GlucoseMoment, Range | null>>,
} as const;

/*
 * BMI. SISVAN/MS "Orientações para a coleta e análise de dados antropométricos": adults 20–59 (Quadro 16, WHO 1995;
 * obesity grades from WHO) and older adults >= 60 (Quadro 18, Lipschitz 1994: <= 22 / > 22 and < 27 / >= 27).
 * Under 20 the SISVAN uses BMI-for-age z-scores, out of scope here.
 * Waist-to-height ratio: NICE obesity guideline (2022 update): < 0.5 / 0.5–0.59 increased / >= 0.6 high.
 */
export const BMI = {
  minAge: 20, elderlyAge: 60,
  adult: [18.5, 25, 30, 35, 40] as const,
  elderly: { low: 22, over: 27 },
  whtr: { increased: 0.5, high: 0.6 },
} as const;
