import { describe, expect, it } from 'vitest';
import { SCHEMES, ageOf, classifyBPM, classifyPA, schemeFor, turnDay, turnoOf, type SchemeKey } from './clinical';

const ref = new Date('2026-12-12T10:00:00');
const sc = (birth: string) => schemeFor(ageOf(birth, ref)).key;
const cls = (k: SchemeKey, s: number, d: number) => classifyPA(SCHEMES[k], s, d).key;

describe('faixas etárias', () => {
  it.each([
    ['', 'adulto'], ['2026-11-20', 'rn'], ['2026-06-01', 'lact'], ['2023-12-12', 'cri'], ['2021-01-01', 'pre'],
    ['2014-01-01', 'esc'], ['2013-12-12', 'ado'], ['2008-12-13', 'ado'], ['1980-05-05', 'adulto'],
    ['1961-12-12', 'idoso'], ['1940-01-01', 'idoso80'],
  ])('%s -> %s', (birth, key) => expect(sc(birth)).toBe(key));
  it('rejeita nascimento no futuro', () => expect(ageOf('2030-01-01', ref)).toBeNull());
});

describe('classificação de PA e BPM (SBC 2025, AHA)', () => {
  it.each([
    ['adulto', 118, 76, 'normal'], ['adulto', 118, 82, 'prehypertension'], ['adulto', 145, 85, 'has1'],
    ['adulto', 150, 102, 'has2'], ['adulto', 182, 90, 'has3'],
    ['ado', 125, 75, 'elevated'], ['ado', 125, 82, 'has1'], ['ado', 140, 70, 'has2'],
    ['idoso', 128, 78, 'onTarget'], ['idoso', 135, 78, 'aboveTarget'],
    ['idoso80', 125, 70, 'lowForAge'], ['idoso80', 135, 85, 'onTarget'],
    ['esc', 120, 70, 'pedAbove'], ['esc', 100, 65, 'pedExpected'], ['esc', 90, 65, 'pedBelow'],
  ] as const)('%s %i/%i -> %s', (k, s, d, key) => expect(cls(k, s, d)).toBe(key));
  it('BPM por idade', () => {
    expect(classifyBPM(SCHEMES.adulto, 55)?.key).toBe('below');
    expect(classifyBPM(SCHEMES.rn, 150)?.key).toBe('normal');
    expect(classifyBPM(SCHEMES.adulto, 120)?.key).toBe('above');
    expect(classifyBPM(SCHEMES.adulto, null)).toBeNull();
  });
});

describe('turnos (a noite atravessa a meia-noite)', () => {
  it.each([
    ['2026-12-12T05:00', 'manha'], ['2026-12-12T11:59', 'manha'], ['2026-12-12T12:00', 'tarde'],
    ['2026-12-12T18:00', 'noite'], ['2026-12-13T04:59', 'noite'],
  ])('%s -> %s', (dt, t) => expect(turnoOf(dt)).toBe(t));
  it('madrugada pertence à noite do dia anterior', () => {
    expect(turnDay('2026-12-13T02:00')).toBe('2026-12-12');
    expect(turnDay('2026-03-01T01:00')).toBe('2026-02-28');
  });
});
