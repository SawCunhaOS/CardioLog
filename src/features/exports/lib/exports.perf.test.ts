import { describe, expect, it } from 'vitest';
import { makeI18n } from '@/shared/i18n';
import { SCHEMES, localISO } from '@/shared/lib/clinical';
import { DEFAULT_FILTERS, bucketAverages, cleanRecord, filterReadings, type Reading } from '@/shared/lib/readings';
import { csvBlob } from './csv';

/** Ten years, three readings a day, a third of them as series of three: about 11,000 records. */
function tenYears(): Reading[] {
  const rs: Reading[] = [], d = new Date('2016-12-13T12:00:00');
  for (let i = 0; d <= new Date('2026-12-12T12:00:00'); d.setDate(d.getDate() + 1)) {
    for (const h of [7, 13, 20]) {
      const s = 115 + (i % 30), di = 75 + (i % 9), dt = localISO(d).slice(0, 11) + `${String(h).padStart(2, '0')}:10`;
      rs.push(cleanRecord({ dt, sys: s, dia: di, bpm: 70, feelings: i % 5 ? [] : ['calm'], note: i % 11 ? '' : 'Dia corrido',
        ...(i % 3 ? {} : { series: [{ sys: s + 8, dia: di, bpm: 72 }, { sys: s, dia: di, bpm: 70 }, { sys: s, dia: di, bpm: 70 }] }) }));
      i++;
    }
  }
  return rs;
}

const time = (fn: () => unknown) => { const t0 = performance.now(); fn(); return performance.now() - t0; };

describe('10 anos de dados', () => {
  const rs = tenYears(), now = new Date('2026-12-12T12:00:00');
  it('filtra, agrupa e gera o CSV rápido', async () => {
    expect(rs.length).toBeGreaterThan(10_900);
    let rows: Reading[] = [];
    expect(time(() => { rows = filterReadings(rs, { ...DEFAULT_FILTERS, periodo: '3650' }, SCHEMES.adulto, now); })).toBeLessThan(200);
    expect(rows.length).toBeGreaterThan(10_900);
    expect(time(() => bucketAverages(rows, 'month'))).toBeLessThan(100);
    expect(bucketAverages(rows, 'month')).toHaveLength(121);
    let blob: Blob | null = null;
    expect(time(() => { blob = csvBlob({ id: 'p', name: 'Teste', birth: '', records: rs }, rows, makeI18n('pt-BR')); })).toBeLessThan(1000);
    expect((await blob!.text()).split('\r\n')).toHaveLength(rows.length + 1);
  });
});
