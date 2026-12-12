import { compressToEncodedURIComponent } from 'lz-string';
import { describe, expect, it } from 'vitest';
import { parseBackup } from './backup';
import { parseShare } from './share';

describe('backup JSON', () => {
  it('recusa arquivo inválido e limpa campos estranhos', () => {
    expect(() => parseBackup('{"x":1}', 'Restaurado')).toThrow();
    const p = parseBackup(JSON.stringify({ profile: { name: 'Mãe', birth: '1950-02-02', records: [{ dt: '2026-12-01T08:00', sys: 120, dia: 80, feelings: ['Calmo', '<script>'] }, { dt: 'x' }] } }), 'Restaurado');
    expect(p.records).toHaveLength(1);
    expect(p.records[0].feelings).toEqual(['calm']);
    expect(p.birth).toBe('1950-02-02');
  });

  it('aceita backups da época em que o app se chamava CardioLog', () => {
    const old = { app: 'CardioLog', version: 1, profile: { name: 'Pai', birth: '', records: [{ dt: '2026-01-01T08:00', sys: 130, dia: 85 }] } };
    expect(parseBackup(JSON.stringify(old), 'Restaurado').records).toHaveLength(1);
  });
});

describe('link somente leitura', () => {
  it('lê o perfil da rota compartilhada, inclusive com "+" no código', () => {
    // enough readings that the LZ alphabet produces '+'
    const r = Array.from({ length: 40 }, (_, i) => ({ dt: `2026-12-${String((i % 28) + 1).padStart(2, '0')}T08:00`, sys: 110 + i, dia: 70, feelings: ['calm'] }));
    const d = compressToEncodedURIComponent(JSON.stringify({ n: 'Pai', b: '1950-01-01', r }));
    expect(d).toMatch(/\+/);
    const p = parseShare(`#/compartilhado?d=${d}`);
    expect(p?.name).toBe('Pai');
    expect(p?.records).toHaveLength(40);
    expect(parseShare('#/historico')).toBeNull();
    expect(parseShare('#/compartilhado?d=lixo')).toBeNull();
  });
});

describe('resumo para WhatsApp', () => {
  it('monta o texto completo em cada idioma, sem campos vazios', async () => {
    const { whatsText, waURL } = await import('./whatsapp');
    const { makeI18n } = await import('@/shared/i18n');
    const { cleanRecord } = await import('@/shared/lib/readings');
    const rs = [cleanRecord({ dt: '2026-12-01T08:00', sys: 135, dia: 85, bpm: 72 }), cleanRecord({ dt: '2026-12-01T20:00', sys: 128, dia: 80 })];
    const p = { id: 'x', name: 'Mãe', birth: '1950-02-02', records: rs };
    for (const lang of ['pt-BR', 'en', 'es'] as const) {
      const i18n = makeI18n(lang);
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
});
