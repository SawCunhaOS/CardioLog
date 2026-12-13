import { describe, expect, it } from 'vitest';
import { makeI18n } from '@/shared/i18n';
import { localISO } from '@/shared/lib/clinical';
import { cleanRecord, type Profile } from '@/shared/lib/readings';
import { REPORT_ROW_LIMIT, buildReport } from './report';

const i18n = makeI18n('pt-BR'), now = new Date('2026-12-12T12:00:00');
const reading = (dt: string, sys = 128) => cleanRecord({ dt, sys, dia: 82, bpm: 70 });

describe('buildReport', () => {
  const p: Profile = {
    id: 'p', name: 'Maria', birth: '1965-03-10', heightCm: 170,
    records: [reading('2026-12-10T08:00'), reading('2026-12-11T20:00', 140)],
    glucose: [{ id: 'g', dt: '2026-12-12T09:30', value: 95, moment: 'fasting', tags: [], note: '' }],
    anthro: [{ id: 'a', dt: '2026-12-01T08:00', weightKg: 74.5, heightCm: 170, waistCm: 92, note: '' }],
  };

  it('tem as quatro seções na ordem da página, com médias e tabelas', () => {
    const r = buildReport(p, p.records, '30', i18n, now);
    expect(r.sections.map((s) => s.id)).toEqual(['bp', 'glucose', 'weight', 'meds']);
    const bp = r.sections[0];
    expect(bp.kpis[0]).toEqual(['Média', '134/82 mmHg']);
    expect(bp.tables[0].rows).toHaveLength(2);
    expect(bp.tables[0].rows[0][0]).toContain('11/12/2026'); // newest first
    expect(r.sections[1].kpis[0][1]).toBe('95 mg/dL');
    expect(r.sections[3].empty).toBeTruthy();
    expect(r.meta.map(([k]) => k)).toContain('Gerado em');
  });

  it('usa só as medições que recebe (o período), sem os filtros do Histórico', () => {
    const r = buildReport(p, [], '30', i18n, now);
    expect(r.sections[0].empty).toBeTruthy();
    expect(r.sections[1].empty).toBeUndefined();
  });

  it('lista a dose extra pelo horário em que foi tomada (sem horário agendado)', () => {
    const q: Profile = { ...p, meds: [{ id: 'd', name: 'Dipirona', strength: '500 mg', dose: '1', freq: 'sos', times: [], days: [], instructions: [], active: true }],
      medLogs: [{ id: 'x', medId: 'd', medName: 'Dipirona', date: '2026-12-11', time: '', status: 'extra', at: '2026-12-11T16:20' }] };
    const rows = buildReport(q, q.records, '30', i18n, now).sections[3].tables.at(-1)!.rows;
    expect(rows[0][1]).toBe('16:20');
  });

  it('corta a lista longa nos dois (página e PDF) e é rápido com 10 anos', () => {
    const rs = [];
    for (let d = new Date('2016-12-13T08:00'); d <= now; d.setHours(d.getHours() + 8)) rs.push(reading(localISO(d)));
    expect(rs.length).toBeGreaterThan(REPORT_ROW_LIMIT);
    const t0 = performance.now();
    const r = buildReport({ ...p, records: rs }, rs, '3650', i18n, now);
    expect(performance.now() - t0).toBeLessThan(1000);
    expect(r.sections[0].tables[0]).toMatchObject({ cut: true, rows: [] });
    expect(r.sections[0].kpis.find(([k]) => k === 'Medições')?.[1]).toBe(String(rs.length));
  });
});
