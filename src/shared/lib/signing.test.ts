import { describe, expect, it } from 'vitest';
import { cleanProfile, cleanRecord } from './readings';
import { needsSigning, signProfile, verifyProfile } from './signing';

describe('assinatura do perfil', () => {
  it('assina tudo, sobrevive ao backup (JSON + cleanProfile) e detecta alteração', async () => {
    const p = cleanProfile({
      id: 'p', name: 'A', records: [cleanRecord({ dt: '2026-12-01T08:00', sys: 128, dia: 82, series: [{ sys: 130, dia: 84 }, { sys: 128, dia: 82 }, { sys: 126, dia: 80 }] })],
      glucose: [{ dt: '2026-12-01T07:00', value: 98, moment: 'fasting' }],
      medLogs: [{ medId: 'm', medName: 'X', date: '2026-12-01', time: '08:00', status: 'taken', at: '2026-12-01T08:03' }],
    })!;
    expect(needsSigning(p)).toBe(true);
    const signed = (await signProfile(p, '2026-12-12T10:00:00.000Z'))(p);
    expect(needsSigning(signed)).toBe(false);
    const restored = cleanProfile(JSON.parse(JSON.stringify(signed)))!;
    expect([...(await verifyProfile(restored)).values()]).toEqual(['valid', 'valid', 'valid']);
    const tampered = { ...restored, records: restored.records.map((r) => ({ ...r, sys: 118 })) };
    expect((await verifyProfile(tampered)).get(`bp:${p.records[0].id}`)).toBe('mismatch');
  });

  it('anulado continua na cadeia', async () => {
    const p = cleanProfile({ id: 'p', name: 'A', records: [], glucose: [{ id: 'a', dt: '2026-12-01T07:00', value: 98, moment: 'fasting' }, { id: 'b', dt: '2026-12-02T07:00', value: 99, moment: 'fasting' }] })!;
    const s = (await signProfile(p, '2026-12-12T10:00:00.000Z'))(p);
    const [a, b] = s.glucose!;
    const annulled = { ...s, glucose: [b], annulled: [{ category: 'glucose' as const, record: a, at: '2026-12-12T11:00', reason: 'Digitei errado' }] };
    expect([...(await verifyProfile(cleanProfile(JSON.parse(JSON.stringify(annulled)))!)).values()]).toEqual(['valid', 'valid']);
  });
});
