import { describe, expect, it } from 'vitest';
import { cleanRecord } from './readings';
import { mrpaPeriod, mrpaReport } from './mrpa';

const m = (sys: number, dia: number) => ({ sys, dia, bpm: 70 });
const series = (dt: string, sys = 128, dia = 82) => cleanRecord({ dt, sys, dia, series: [m(sys, dia), m(sys - 2, dia), m(sys - 4, dia - 2)] });
const plan = { start: '2026-12-01', days: 4 as const };

/** n days of 3 morning + 3 evening readings, starting the day after set-up. */
function protocol(n: number) {
  const rs = [];
  for (let d = 2; d < 2 + n; d++) {
    const day = `2026-12-0${d}`;
    rs.push(series(`${day}T07:30`), series(`${day}T19:30`, 134, 84));
  }
  return rs;
}

describe('MRPA (Diretriz de Medidas da PA 2023)', () => {
  it('manhã de 05h a 11h59; noite a partir das 17h; tarde fica fora', () => {
    expect(mrpaPeriod('2026-12-01T05:00')).toBe('manha');
    expect(mrpaPeriod('2026-12-01T14:00')).toBeNull();
    expect(mrpaPeriod('2026-12-01T17:30')).toBe('noite');
    expect(mrpaPeriod('2026-12-02T01:00')).toBe('noite');
  });

  it('protocolo completo: 24 medidas, aceito, médias total, manhã e noite', () => {
    const rep = mrpaReport(protocol(4), plan, new Date('2026-12-07T10:00:00'));
    expect(rep.valid).toBe(24);
    expect(rep.accepted).toBe(true);
    expect(rep.finished).toBe(true);
    expect(rep.manha).toMatchObject({ sys: 126, dia: 81 });
    expect(rep.noite).toMatchObject({ sys: 132, dia: 83 });
    expect(rep.total).toMatchObject({ sys: 129, dia: 82 });
    expect(rep.days.map((d) => d.manha.length + d.noite.length)).toEqual([6, 6, 6, 6]);
  });

  it('o dia 0 (instalação) e as medidas da tarde não entram', () => {
    const rs = [...protocol(4), series('2026-12-01T19:00', 180, 100), series('2026-12-03T14:00', 180, 100)];
    expect(mrpaReport(rs, plan).valid).toBe(24);
  });

  it('a medida depois da meia-noite conta no dia anterior', () => {
    const rep = mrpaReport([series('2026-12-03T00:30')], plan);
    expect(rep.days[0].date).toBe('2026-12-02');
    expect(rep.days[0].noite).toHaveLength(3);
  });

  it('não aceita com menos medidas que o mínimo ou com um dia sem noite', () => {
    const short = protocol(4).slice(0, 4);
    expect(mrpaReport(short, plan).accepted).toBe(false);
    const noEvening = protocol(4).filter((r) => r.dt !== '2026-12-05T19:30');
    const rep = mrpaReport(noEvening, plan);
    expect(rep.valid).toBe(21);
    expect(rep.accepted).toBe(false);
  });

  it('exclui medidas discrepantes (pressão de pulso, limites, vizinhas)', () => {
    const rs = [...protocol(4), cleanRecord({ dt: '2026-12-02T08:30', sys: 120, dia: 105 })];
    const rep = mrpaReport(rs, plan);
    expect(rep.excluded).toBe(1);
    expect(rep.valid).toBe(24);
  });
});
