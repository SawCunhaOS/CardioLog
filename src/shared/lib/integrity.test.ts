import { describe, expect, it } from 'vitest';
import { GENESIS, cleanSignature, sha256, signPending, verify, type Signed } from './integrity';

const g = (id: string, dt: string, value: number) => ({ id, dt, value, moment: 'fasting', tags: [], note: '' });
async function signAll(rs: Signed[], at: string) {
  const sig = await signPending('glucose', rs, 'p', at);
  return rs.map((r) => ({ ...r, ...sig.get(r.id) }));
}

describe('verificação de integridade (SHA-256 em cadeia)', () => {
  it('SHA-256 conhecido', async () => {
    expect(await sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
  it('assina em ordem de tempo a partir de GENESIS e confere', async () => {
    const rs = await signAll([g('b', '2026-12-02T07:00', 110), g('a', '2026-12-01T07:00', 98)], '2026-12-12T10:00:00');
    const a = rs.find((r) => r.id === 'a')!, b = rs.find((r) => r.id === 'b')!;
    expect(a.prevHash).toBe(GENESIS);
    expect(b.prevHash).toBe(a.hash);
    expect([...(await verify('glucose', rs, 'p')).values()]).toEqual(['valid', 'valid']);
  });
  it('ids fora da ordem das datas, todos assinados juntos (backup restaurado), conferem', async () => {
    const rs = await signAll([g('z', '2026-12-01T07:00', 98), g('a', '2026-12-02T07:00', 110), g('m', '2026-12-03T07:00', 99)], '2026-12-12T10:00:00');
    expect([...(await verify('glucose', rs, 'p')).values()]).toEqual(['valid', 'valid', 'valid']);
  });
  it('novos registros entram depois do fim da cadeia', async () => {
    const first = await signAll([g('a', '2026-12-01T07:00', 98)], '2026-12-12T10:00:00');
    const rs = await signAll([...first, g('c', '2026-11-01T07:00', 90)], '2026-12-12T11:00:00');
    expect(rs[1].prevHash).toBe(first[0].hash);
  });
  it('valor alterado, registro removido ou outro perfil não conferem', async () => {
    const rs = await signAll([g('a', '2026-12-01T07:00', 98), g('b', '2026-12-02T07:00', 110), g('c', '2026-12-03T07:00', 120)], '2026-12-12T10:00:00');
    const changed = rs.map((r) => (r.id === 'b' ? { ...r, value: 99 } : r));
    expect(Object.fromEntries(await verify('glucose', changed, 'p'))).toEqual({ a: 'valid', b: 'mismatch', c: 'valid' });
    const removed = rs.filter((r) => r.id !== 'b');
    expect((await verify('glucose', removed, 'p')).get('c')).toBe('mismatch');
    expect((await verify('glucose', rs, 'outro')).get('a')).toBe('mismatch');
  });
  it('assinatura malformada vinda de arquivo é descartada', () => {
    expect(cleanSignature({ signedAt: '2026-12-12T10:00:00', prevHash: GENESIS, hash: 'x' })).toEqual({});
    const h = 'a'.repeat(64);
    expect(cleanSignature({ signedAt: '2026-12-12T10:00:00', prevHash: GENESIS, hash: h })).toEqual({ signedAt: '2026-12-12T10:00:00', prevHash: GENESIS, hash: h });
  });
});
