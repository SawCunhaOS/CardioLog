import { describe, expect, it } from 'vitest';
import { restore } from './storage';

describe('restore (estado salvo, IndexedDB ou localStorage)', () => {
  it('estado ausente ou corrompido vira um perfil novo', () => {
    for (const raw of [null, undefined, 'lixo', { profiles: 'x' }, { profiles: [] }]) {
      const s = restore(raw, 'Meu perfil');
      expect(s.profiles).toHaveLength(1);
      expect(s.profiles[0].name).toBe('Meu perfil');
    }
  });

  it('mantém perfis válidos, corrige perfil ativo e horários inválidos', () => {
    const s = restore({
      profiles: [{ id: 'a', name: 'Ana', records: [{ dt: '2026-12-01T08:00', sys: 120, dia: 80 }] }, { name: 'sem registros' }],
      activeId: 'nao-existe', reminders: { manha: '07:30', tarde: 'x' },
    }, 'P');
    expect(s.profiles.map((p) => p.name)).toEqual(['Ana']);
    expect(s.activeId).toBe('a');
    expect(s.reminders).toEqual({ manha: '07:30', tarde: '14:00', noite: '20:00' });
  });
});
