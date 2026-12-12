import { describe, expect, it } from 'vitest';
import { cleanMeds, dosesOn } from './meds';

describe('medicamentos', () => {
  it('lê o formato antigo (nome, dose, horários) como uso diário ativo', () => {
    const [m] = cleanMeds([{ name: ' Losartana ', dose: '50 mg', times: ['20:00', '08:00', '25:00', 'x'] }]);
    expect(m).toMatchObject({ name: 'Losartana', dose: '50 mg', times: ['08:00', '20:00'], freq: 'daily', active: true, days: [] });
    expect(cleanMeds([{ name: '' }, 'lixo'])).toEqual([]);
    expect(cleanMeds(null)).toEqual([]);
  });
  it('valida frequência, dias, datas, forma e instruções', () => {
    const [m] = cleanMeds([{ name: 'A', freq: 'weekdays', days: [5, 1, 1, 9], times: ['08:00'], start: '2026-12-01', end: '2026-11-01', form: 'tablet', instructions: ['fasting', 'x'], purpose: 'bp' }]);
    expect(m).toMatchObject({ freq: 'weekdays', days: [1, 5], start: '2026-12-01', form: 'tablet', instructions: ['fasting'], purpose: 'bp' });
    expect(m.end).toBeUndefined();
    expect(cleanMeds([{ name: 'B', freq: 'weekdays', days: [] }])[0].freq).toBe('daily');
    expect(cleanMeds([{ name: 'C', freq: 'sos', times: ['08:00'] }])[0].times).toEqual([]);
  });
  it('doses do dia: dias da semana, período, pausa e SOS', () => {
    const [d, w, t, s, off] = cleanMeds([
      { name: 'D', times: ['08:00', '20:00'] },
      { name: 'W', freq: 'weekdays', days: [1, 3, 5], times: ['09:00'] },
      { name: 'T', times: ['12:00'], start: '2026-12-10', end: '2026-12-16' },
      { name: 'S', freq: 'sos' },
      { name: 'O', times: ['07:00'], active: false },
    ]);
    expect(dosesOn(d, '2026-12-12')).toEqual(['08:00', '20:00']);
    expect(dosesOn(w, '2026-12-14')).toEqual(['09:00']); // segunda-feira
    expect(dosesOn(w, '2026-12-13')).toEqual([]); // domingo
    expect(dosesOn(t, '2026-12-16')).toEqual(['12:00']);
    expect(dosesOn(t, '2026-12-17')).toEqual([]);
    expect(dosesOn(t, '2026-12-09')).toEqual([]);
    expect(dosesOn(s, '2026-12-12')).toEqual([]);
    expect(dosesOn(off, '2026-12-12')).toEqual([]);
  });
});
