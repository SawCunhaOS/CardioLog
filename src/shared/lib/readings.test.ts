import { describe, expect, it } from 'vitest';
import { SCHEMES } from './clinical';
import { DEFAULT_FILTERS, cleanRecord, filterReadings } from './readings';

const ref = new Date('2026-12-12T10:00:00');
const r = (dt: string, sys: number, extra = {}) => cleanRecord({ dt, sys, dia: 80, ...extra });

describe('filtros combináveis', () => {
  const recs = [r('2026-12-12T08:00', 150), r('2026-12-01T20:00', 118, { feelings: ['anxious'], note: 'Trabalho' }), r('2026-10-01T09:00', 130)];
  it('período, turno, faixa, sentimento e busca', () => {
    const f = (o = {}) => filterReadings(recs, { ...DEFAULT_FILTERS, ...o }, SCHEMES.adulto, ref).length;
    expect(f()).toBe(2);
    expect(f({ periodo: 'all' })).toBe(3);
    expect(f({ periodo: '7' })).toBe(1);
    expect(f({ periodo: 'all', turno: 'noite' })).toBe(1);
    expect(f({ periodo: 'all', faixa: 'has1' })).toBe(1);
    expect(f({ sentimento: 'anxious', busca: 'trab' })).toBe(1);
  });
});

describe('dados da primeira versão (em português)', () => {
  it('converte valores antigos para chaves neutras', () => {
    const x = r('2026-12-01T08:00', 120, { arm: 'Esquerdo', pos: 'Em pé', med: 'Após', feelings: ['Calmo', 'Dor de cabeça', '<script>'] });
    expect(x).toMatchObject({ arm: 'left', pos: 'standing', med: 'after', feelings: ['calm', 'headache'] });
  });
  it('descarta valores desconhecidos', () => {
    expect(r('2026-12-01T08:00', 120, { arm: 'x', pos: 1 })).toMatchObject({ arm: '', pos: '' });
  });
});
