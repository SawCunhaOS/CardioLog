import { describe, expect, it } from 'vitest';
import { makeI18n } from '@/shared/i18n';
import { SCHEMES, localISO } from '@/shared/lib/clinical';
import { DEFAULT_FILTERS, bucketAverages, cleanRecord, filterReadings, type Reading } from '@/shared/lib/readings';
import { csvBlob } from './csv';
import { cleanGlucose, type Glucose } from '@/shared/lib/glucose';
import { adherence, cleanMedLogs, cleanMeds } from '@/shared/lib/meds';
import { signProfile, verifyProfile } from '@/shared/lib/signing';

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

describe('10 anos de pressão, glicemia 4x/dia e doses', () => {
  const now = new Date('2026-12-12T12:00:00');
  const days: string[] = [];
  for (const d = new Date('2016-12-13T12:00:00'); d <= now; d.setDate(d.getDate() + 1)) days.push(localISO(d).slice(0, 10));
  const glucose = days.flatMap((day, i) => (['07:00', '11:30', '15:00', '22:00'] as const).map((h, k) =>
    cleanGlucose({ dt: `${day}T${h}`, value: 90 + ((i + k) % 60), moment: (['fasting', 'preMeal', 'postMeal', 'bedtime'] as const)[k] }))).filter((g): g is Glucose => !!g);
  const meds = cleanMeds([{ id: 'm1', name: 'Losartana', times: ['08:00', '20:00'] }]);
  const medLogs = cleanMedLogs(days.flatMap((day, i) => ['08:00', '20:00'].filter((_, k) => (i + k) % 7).map((time) => ({ medId: 'm1', medName: 'Losartana', date: day, time, status: 'taken', at: `${day}T${time}` }))));

  it('adesão de 10 anos rápida', () => {
    expect(glucose.length).toBeGreaterThan(14_500);
    let pct: number | null = null;
    expect(time(() => { pct = adherence(meds, medLogs, days[0], days[days.length - 1], '23:59').pct; })).toBeLessThan(300);
    expect(pct).toBeGreaterThan(80);
  });

  it('assina e verifica ~33 mil registros em poucos segundos (roda em segundo plano)', async () => {
    const p = { id: 'p', name: 'Teste', birth: '', records: tenYears(), glucose, meds, medLogs };
    let t0 = performance.now();
    const signed = (await signProfile(p, '2026-12-12T12:00:00.000Z'))(p);
    const signMs = performance.now() - t0;
    t0 = performance.now();
    const checks = await verifyProfile(signed);
    const verifyMs = performance.now() - t0;
    expect(checks.size).toBe(p.records.length + glucose.length + medLogs.length);
    expect([...checks.values()].every((c) => c === 'valid')).toBe(true);
    expect(signMs).toBeLessThan(10_000);
    expect(verifyMs).toBeLessThan(10_000);
    console.info(`assinar ${checks.size}: ${Math.round(signMs)} ms; verificar: ${Math.round(verifyMs)} ms`);
  }, 30_000);
});
