import { compressToEncodedURIComponent } from 'lz-string';
import { describe, expect, it, vi } from 'vitest';
import { parseBackup } from './backup';
import { cleanProfile } from '@/shared/lib/readings';
import { isLocked, parseShare, shareURL, unlockShare } from './share';

describe('backup JSON', () => {
  it('recusa arquivo inválido e limpa campos estranhos', () => {
    expect(() => parseBackup('{"x":1}', 'Restaurado')).toThrow();
    const p = parseBackup(JSON.stringify({ profile: { name: 'Mãe', birth: '1950-02-02', records: [{ dt: '2026-12-01T08:00', sys: 120, dia: 80, feelings: ['calm', '<script>'] }, { dt: 'x' }] } }), 'Restaurado');
    expect(p.records).toHaveLength(1);
    expect(p.records[0].feelings).toEqual(['calm']);
    expect(p.birth).toBe('1950-02-02');
  });

  it('mantém o id do perfil, para a verificação de integridade continuar conferindo', () => {
    const p = parseBackup(JSON.stringify({ app: 'Cuidado Todo Dia', profile: { id: 'perfil-1', name: 'Pai', birth: '', records: [] } }), 'Restaurado');
    expect(p.id).toBe('perfil-1');
    expect(() => parseBackup(JSON.stringify({ name: 'Pai', records: [] }), 'Restaurado')).toThrow();
  });
});

describe('link somente leitura', () => {
  it('lê o perfil do link do relatório, inclusive com "+" no código', () => {
    // enough readings that the LZ alphabet produces '+'
    const r = Array.from({ length: 40 }, (_, i) => ({ dt: `2026-12-${String((i % 28) + 1).padStart(2, '0')}T08:00`, sys: 110 + i, dia: 70, feelings: ['calm'] }));
    const d = compressToEncodedURIComponent(JSON.stringify({ n: 'Pai', b: '1950-01-01', r }));
    expect(d).toMatch(/\+/);
    const p = parseShare(`#/relatorio?d=${d}`);
    expect(p?.name).toBe('Pai');
    expect(p?.records).toHaveLength(40);
    expect(parseShare('#/historico')).toBeNull();
    expect(parseShare('#/relatorio?d=lixo')).toBeNull();
    expect(parseShare(`#/compartilhado?d=${d}`)).toBeNull();
  });

  it('o link do relatório leva glicemia e peso do período; medicamentos só quando marcado', async () => {
    const now = new Date('2026-12-12T12:00:00');
    vi.stubGlobal('location', { origin: 'https://x', pathname: '/' });
    const p = cleanProfile({
      id: 'p', name: 'Mãe', birth: '1950-02-02', heightCm: 160, records: [{ dt: '2026-12-10T08:00', sys: 128, dia: 82 }],
      glucose: [{ dt: '2026-12-11T07:00', value: 98, moment: 'fasting' }, { dt: '2025-01-01T07:00', value: 140, moment: 'fasting' }],
      anthro: [{ dt: '2026-12-01T08:00', weightKg: 70, heightCm: 160 }],
      meds: [{ id: 'm1', name: 'Losartana', times: ['08:00'] }],
      medLogs: [{ medId: 'm1', medName: 'Losartana', date: '2026-12-11', time: '08:00', status: 'taken', at: '2026-12-11T08:02' }],
    })!;
    const open = async (meds: boolean) => {
      const { url, bundle } = await shareURL(p, p.records, '30', meds, now);
      expect(bundle).toMatch(/^[0-9a-f]{8}$/);
      return parseShare(url.slice(url.indexOf('#')))!;
    };
    const s = await open(false);
    expect([s.records.length, s.glucose?.length, s.anthro?.length, s.heightCm, s.meds]).toEqual([1, 1, 1, 160, undefined]);
    expect(s.records[0].hash).toBeUndefined();
    const m = await open(true);
    expect([m.meds?.[0].name, m.medLogs?.length]).toEqual(['Losartana', 1]);
    vi.unstubAllGlobals();
  });
});

describe('resumo para WhatsApp', () => {
  it('monta o texto completo em cada idioma, sem campos vazios', async () => {
    const { whatsText, waURL } = await import('./whatsapp');
    const { loadLang, makeI18n } = await import('@/shared/i18n');
    const { cleanRecord } = await import('@/shared/lib/readings');
    const rs = [cleanRecord({ dt: '2026-12-01T08:00', sys: 135, dia: 85, bpm: 72 }), cleanRecord({ dt: '2026-12-01T20:00', sys: 128, dia: 80 })];
    const p = { id: 'x', name: 'Mãe', birth: '1950-02-02', records: rs };
    for (const lang of ['pt-BR', 'en', 'es'] as const) {
      const i18n = makeI18n(await loadLang(lang));
      const txt = whatsText(p, rs, i18n.t.history.period('30'), i18n);
      expect(txt).not.toMatch(/undefined|null|NaN/);
      expect(txt).toMatch(/\d{3}\/\d{2} mmHg/);
      expect(decodeURIComponent(waURL(txt, true).replace('https://wa.me/?text=', ''))).toBe(txt);
      expect(waURL(txt, false)).toMatch(/^https:\/\/web\.whatsapp\.com\/send\?text=/);
    }
  });
});

describe('MRPA no backup', () => {
  it('guarda e valida o registro em andamento', () => {
    const ok = parseBackup(JSON.stringify({ profile: { name: 'A', records: [], mrpa: { start: '2026-12-01', days: 5 } } }), 'R');
    expect(ok.mrpa).toEqual({ start: '2026-12-01', days: 5 });
    const bad = parseBackup(JSON.stringify({ profile: { name: 'A', records: [], mrpa: { start: 'x', days: 9 } } }), 'R');
    expect(bad.mrpa).toBeUndefined();
  });
});

describe('glicemia e peso no backup', () => {
  it('voltam do backup; entradas inválidas são descartadas', () => {
    const p = parseBackup(JSON.stringify({ profile: { name: 'A', records: [],
      glucose: [{ dt: '2026-12-02T07:00', value: 98, moment: 'fasting' }, { dt: '2026-12-01T07:00', value: 900, moment: 'fasting' }],
      anthro: [{ dt: '2026-12-02T07:00', weightKg: 70, heightCm: 168, waistCm: 85 }] } }), 'R');
    expect(p.glucose).toHaveLength(1);
    expect(p.anthro?.[0]).toMatchObject({ weightKg: 70, heightCm: 168, waistCm: 85 });
  });

  it('link com senha: cifrado, recusa a senha errada e abre com a certa', async () => {
    vi.stubGlobal('location', { origin: 'https://x', pathname: '/' });
    const p = cleanProfile({ id: 'p', name: 'Mãe', birth: '1950-02-02', records: [{ dt: '2026-12-10T08:00', sys: 128, dia: 82 }] })!;
    const { url } = await shareURL(p, p.records, '30', false, new Date('2026-12-12T12:00:00'), 'segredo123');
    const hash = url.slice(url.indexOf('#'));
    expect(hash).toMatch(/^#\/relatorio\?e=[\w-]+$/);
    expect(hash).not.toContain('d=');
    expect(isLocked(hash)).toBe(true);
    expect(parseShare(hash)).toBeNull();
    expect(await unlockShare(hash, 'errada123')).toBe(false);
    expect(await unlockShare(hash, 'segredo123')).toBe(true);
    expect(isLocked(hash)).toBe(false);
    expect(parseShare(hash)?.records[0].sys).toBe(128);
    vi.unstubAllGlobals();
  });
});
