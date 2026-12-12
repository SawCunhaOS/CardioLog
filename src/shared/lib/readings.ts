import { ARMS, FEELINGS, MEDS, POSITIONS, TURNO_KEYS, classifyPA, localISO, turnoOf, type Feeling, type Scheme } from './clinical';

export interface Reading {
  id: string; dt: string; sys: number; dia: number; bpm: number | null;
  /** language-neutral keys (see clinical.ts); labels come from i18n */
  arm: string; pos: string; med: string; feelings: Feeling[]; note: string;
}
export interface Profile { id: string; name: string; birth: string; records: Reading[] }
export interface Filters { periodo: string; turno: string; sentimento: string; faixa: string; busca: string }

export const DEFAULT_FILTERS: Filters = { periodo: '30', turno: '', sentimento: '', faixa: '', busca: '' };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Untrusted input (storage, backups, share links) arrives as unknown and is narrowed here. */
export type Raw = Record<string, unknown>;
export const isObject = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x);
export const text = (x: unknown): string => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '');

export function validRecord(r: unknown): r is Raw & { dt: string } {
  return isObject(r) && typeof r.dt === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(r.dt)
    && Number.isFinite(Number(r.sys)) && Number.isFinite(Number(r.dia));
}

/** Values saved by the first, Portuguese-only version, mapped to today's keys. */
const LEGACY: Record<string, string> = {
  Esquerdo: 'left', Direito: 'right', Sentado: 'sitting', Deitado: 'lying', 'Em pé': 'standing',
  'Não se aplica': 'na', Antes: 'before', 'Após': 'after',
  Calmo: 'calm', 'Irritado / Estressado': 'irritated', Ansioso: 'anxious', Cansado: 'tired',
  'Dor de cabeça': 'headache', Tontura: 'dizzy', 'Feliz / Bem': 'happy', Agitado: 'agitated',
};
const key = (x: unknown) => LEGACY[text(x)] ?? text(x);
const oneOf = <T extends string>(list: readonly T[], x: unknown): T | '' => (list as readonly string[]).includes(key(x)) ? (key(x) as T) : '';

export function cleanRecord(r: Raw & { dt: string }): Reading {
  return {
    id: text(r.id) || uid(), dt: r.dt.slice(0, 16), sys: Number(r.sys), dia: Number(r.dia), bpm: r.bpm ? Number(r.bpm) : null,
    arm: oneOf(ARMS, r.arm), pos: oneOf(POSITIONS, r.pos), med: oneOf(MEDS, r.med),
    feelings: Array.isArray(r.feelings) ? r.feelings.map((f) => oneOf(FEELINGS, f)).filter((f): f is Feeling => f !== '') : [],
    note: text(r.note).slice(0, 500),
  };
}

/** A profile from untrusted data, or null; invalid readings are dropped. */
export function cleanProfile(p: unknown, fallbackName = 'Perfil'): Profile | null {
  if (!isObject(p) || !Array.isArray(p.records)) return null;
  const birth = text(p.birth);
  return {
    id: text(p.id) || uid(), name: text(p.name).slice(0, 40) || fallbackName,
    birth: /^\d{4}-\d\d-\d\d$/.test(birth) ? birth : '',
    records: p.records.filter(validRecord).map(cleanRecord),
  };
}

export function filterReadings(records: Reading[], f: Filters, sc: Scheme, now = new Date()): Reading[] {
  const text = f.busca.trim().toLowerCase();
  let min: string | null = null;
  if (f.periodo !== 'all') {
    const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (+f.periodo - 1)); min = localISO(d);
  }
  return records
    .filter((r) => (!min || r.dt >= min)
      && (!f.turno || turnoOf(r.dt) === f.turno)
      && (!f.sentimento || r.feelings.includes(f.sentimento as Feeling))
      && (!f.faixa || classifyPA(sc, r.sys, r.dia).key === f.faixa)
      && (!text || r.note.toLowerCase().includes(text)))
    .sort((a, b) => a.dt.localeCompare(b.dt));
}

const avg = (a: number[]) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
export interface Stats { n: number; sys: number | null; dia: number | null; bpm: number | null; pam: number | null; sysMin: number | null; sysMax: number | null; diaMin: number | null; diaMax: number | null }

export function stats(rs: Reading[]): Stats {
  const s = rs.map((r) => r.sys), d = rs.map((r) => r.dia), b = rs.map((r) => r.bpm).filter((x): x is number => !!x);
  return {
    n: rs.length, sys: avg(s), dia: avg(d), bpm: avg(b), pam: avg(rs.map((r) => (r.sys + 2 * r.dia) / 3)),
    sysMin: rs.length ? Math.min(...s) : null, sysMax: rs.length ? Math.max(...s) : null,
    diaMin: rs.length ? Math.min(...d) : null, diaMax: rs.length ? Math.max(...d) : null,
  };
}
export const byTurno = (rs: Reading[]) => TURNO_KEYS.map((k) => ({ k, ...stats(rs.filter((r) => turnoOf(r.dt) === k)) }));
export const byFeeling = (rs: Reading[]) =>
  FEELINGS.map((f) => ({ k: f, ...stats(rs.filter((r) => r.feelings.includes(f))) }))
    .filter((x) => x.n).sort((a, b) => b.sys! - a.sys!);

export const dash = (x: number | null | undefined) => (x == null ? '–' : x);
