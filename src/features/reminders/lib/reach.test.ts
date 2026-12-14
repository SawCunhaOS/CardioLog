import { describe, expect, it } from 'vitest';
import { reminderReach } from './reach';

describe('reminderReach: instalado x só web', () => {
  it('Android/desktop no navegador: avisa só com a aba aberta', () => {
    expect(reminderReach({ notifications: true, installed: false, ios: false })).toBe('tab');
  });
  it('Android/desktop instalado: avisa enquanto o app estiver aberto', () => {
    expect(reminderReach({ notifications: true, installed: true, ios: false })).toBe('app');
  });
  it('iPhone no Safari: pede para instalar na tela de início primeiro', () => {
    expect(reminderReach({ notifications: false, installed: false, ios: true })).toBe('installFirst');
    expect(reminderReach({ notifications: true, installed: false, ios: true })).toBe('installFirst');
  });
  it('iPhone instalado (iOS 16.4+): avisa com o app aberto', () => {
    expect(reminderReach({ notifications: true, installed: true, ios: true })).toBe('app');
  });
  it('iPhone instalado em iOS antigo, sem a API: sem suporte', () => {
    expect(reminderReach({ notifications: false, installed: true, ios: true })).toBe('unsupported');
  });
  it('navegador sem notificações, instalado ou não: sem suporte', () => {
    expect(reminderReach({ notifications: false, installed: false, ios: false })).toBe('unsupported');
    expect(reminderReach({ notifications: false, installed: true, ios: false })).toBe('unsupported');
  });
});
