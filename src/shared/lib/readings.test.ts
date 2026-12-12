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

describe('série de medições (SBC 2025, Quadro 3.1)', () => {
  const m = (sys: number, dia: number, bpm: number | null = null) => ({ sys, dia, bpm });
  it('usa a média das duas últimas de três e guarda a série', () => {
    const x = r('2026-12-01T08:00', 0, { dia: 0, series: [m(150, 95, 80), m(131, 84, 72), m(128, 81, 71)] });
    expect(x).toMatchObject({ sys: 130, dia: 83, bpm: 72 });
    expect(x.series).toHaveLength(3);
  });
  it('a série manda na média, mesmo que o arquivo traga outra', () => {
    expect(r('2026-12-01T08:00', 200, { series: [m(120, 80), m(124, 82)] })).toMatchObject({ sys: 122, dia: 81, bpm: null });
  });
  it('descarta leituras inválidas e séries com menos de duas', () => {
    const x = r('2026-12-01T08:00', 120, { series: [m(120, 80), m(80, 120), { sys: 'x' }] });
    expect(x.series).toBeUndefined();
    expect(x.sys).toBe(120);
  });
  it('registro antigo, sem série, continua igual', () => {
    expect(r('2026-12-01T08:00', 120).series).toBeUndefined();
  });
  it('aponta diferença acima de 10 mmHg entre as leituras usadas', async () => {
    const { seriesSpread } = await import('./readings');
    expect(seriesSpread([m(160, 90), m(130, 80), m(142, 82)])).toBe(true);
    expect(seriesSpread([m(160, 90), m(130, 80), m(134, 82)])).toBe(false);
  });
});

describe('médias por período (gráficos e PDF longos)', async () => {
  const { bucketAverages, chartUnit } = await import('./readings');
  const rs = [r('2026-01-05T08:00', 120), r('2026-01-11T20:00', 130), r('2026-01-12T08:00', 140), r('2026-02-01T08:00', 110)];
  it('agrupa por semana (segunda a domingo), mês e ano, em ordem', () => {
    expect(bucketAverages(rs, 'week').map((b) => [b.dt, b.n, b.sys])).toEqual([['2026-01-05T12:00', 2, 125], ['2026-01-12T12:00', 1, 140], ['2026-01-26T12:00', 1, 110]]);
    expect(bucketAverages(rs, 'month').map((b) => [b.dt, b.n])).toEqual([['2026-01-01T12:00', 3], ['2026-02-01T12:00', 1]]);
    expect(bucketAverages(rs, 'year')).toHaveLength(1);
  });
  it('escolhe medições, semanas ou meses pelo tamanho do período', () => {
    expect(chartUnit(rs)).toBe('reading');
    expect(chartUnit([r('2026-01-01T08:00', 120), r('2026-12-01T08:00', 120)])).toBe('week');
    expect(chartUnit([r('2016-01-01T08:00', 120), r('2026-12-01T08:00', 120)])).toBe('month');
  });
});

describe('dentro da referência e período anterior', async () => {
  const { inReferenceShare, previousWindow } = await import('./readings');
  it('percentual de medições na faixa de severidade 0', () => {
    expect(inReferenceShare([], SCHEMES.adulto)).toBeNull();
    const ok = (dt: string, sys: number) => r(dt, sys, { dia: 70 });
    expect(inReferenceShare([ok('2026-12-01T08:00', 110)], SCHEMES.adulto)).toBe(100);
    expect(inReferenceShare([ok('2026-12-01T08:00', 110), ok('2026-12-01T20:00', 150), ok('2026-12-02T08:00', 125)], SCHEMES.adulto)).toBe(33);
  });
  it('janela anterior do mesmo tamanho, sem sobrepor a atual', () => {
    const recs = [r('2026-12-12T08:00', 120), r('2026-12-06T08:00', 121), r('2026-12-05T20:00', 122), r('2026-11-29T08:00', 123), r('2026-11-28T08:00', 124)];
    const f = { ...DEFAULT_FILTERS, periodo: '7' };
    expect(filterReadings(recs, f, SCHEMES.adulto, ref).map((x) => x.sys)).toEqual([121, 120]);
    expect(previousWindow(recs, f, SCHEMES.adulto, ref)!.map((x) => x.sys)).toEqual([123, 122]);
    expect(previousWindow(recs, { ...f, periodo: 'all' }, SCHEMES.adulto, ref)).toBeNull();
  });
});

describe('batimento irregular', () => {
  it('só guarda quando verdadeiro', () => {
    expect(r('2026-12-01T08:00', 120, { irregular: true }).irregular).toBe(true);
    expect(r('2026-12-01T08:00', 120, { irregular: 'sim' }).irregular).toBeUndefined();
    expect(r('2026-12-01T08:00', 120).irregular).toBeUndefined();
  });
});

describe('medicamentos', async () => {
  const { cleanMeds } = await import('./readings');
  it('valida nome, dose e horários vindos de backup', () => {
    const ms = cleanMeds([{ name: ' Losartana ', dose: '50 mg', times: ['20:00', '08:00', '25:00', 'x'] }, { name: '' }, 'lixo']);
    expect(ms).toHaveLength(1);
    expect(ms[0]).toMatchObject({ name: 'Losartana', dose: '50 mg', times: ['08:00', '20:00'] });
    expect(cleanMeds(null)).toEqual([]);
  });
});

describe('perfil ampliado', async () => {
  const { cleanProfile } = await import('./readings');
  it('aceita altura, modo de glicose e estado do idoso válidos e descarta o resto', () => {
    const ok = cleanProfile({ name: 'A', records: [], heightCm: 168, diabetesMode: 'treatment', elderlyCare: 'compromised' }, 'X')!;
    expect(ok).toMatchObject({ heightCm: 168, diabetesMode: 'treatment', elderlyCare: 'compromised' });
    const bad = cleanProfile({ name: 'A', records: [], heightCm: 1.68, diabetesMode: 'sim', elderlyCare: 'frágil' }, 'X')!;
    expect(bad.heightCm).toBeUndefined();
    expect(bad.diabetesMode).toBeUndefined();
    expect(bad.elderlyCare).toBeUndefined();
  });
});
