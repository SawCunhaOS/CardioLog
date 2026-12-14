import { describe, expect, it } from 'vitest';
import type { Med } from '@/shared/lib/meds';
import { cleanRecord, type Profile } from '@/shared/lib/readings';
import { dueReminders, type DueText } from './due';

const reminders = { manha: '08:00', tarde: '14:00', noite: '20:00' };
const text: DueText = { app: 'Cuidado Todo Dia', shift: (k, at) => `${k} ${at}`, med: (m) => `remédio ${m.name}` };
const med = (id: string, name: string, times: string[]): Med => ({ id, name, strength: '', dose: '', freq: 'daily', times, days: [], instructions: [], active: true });
const person = (id: string, name: string, p: Partial<Profile> = {}): Profile => ({ id, name, birth: '', records: [], ...p });
const bp = (dt: string) => cleanRecord({ dt, sys: 120, dia: 80 });

describe('dueReminders', () => {
  it('um perfil só: título é o app, avisa o turno mesmo sem nenhuma medição ainda', () => {
    const due = dueReminders([person('a', 'Ana')], reminders, '2026-12-14T08:05', text);
    expect(due).toEqual([{ key: 'a:2026-12-14:manha', title: 'Cuidado Todo Dia', body: 'manha 08:00', profileId: 'a' }]);
  });

  it('mais de um perfil: o título diz para quem é, e cada um tem a sua chave', () => {
    const ana = person('a', 'Ana', { records: [bp('2026-12-13T08:10')] });
    const joao = person('j', 'João', { records: [bp('2026-12-13T08:20')], meds: [med('m1', 'Losartana', ['08:00'])] });
    const due = dueReminders([ana, joao], reminders, '2026-12-14T08:10', text);
    expect(due.map((d) => [d.title, d.body, d.profileId])).toEqual([
      ['Ana', 'manha 08:00', 'a'],
      ['João', 'manha 08:00', 'j'],
      ['João', 'remédio Losartana', 'j'],
    ]);
    expect(new Set(due.map((d) => d.key)).size).toBe(3);
  });

  it('mais de um perfil: quem já mediu no turno não é avisado; quem nunca mediu pressão só recebe os remédios', () => {
    const ana = person('a', 'Ana', { records: [bp('2026-12-14T07:50')] });
    const bia = person('b', 'Bia', { meds: [med('m2', 'Vitamina', ['08:00'])] });
    const due = dueReminders([ana, bia], reminders, '2026-12-14T08:15', text);
    expect(due.map((d) => [d.title, d.body])).toEqual([['Bia', 'remédio Vitamina']]);
  });

  it('dose: só nos 30 minutos depois do horário', () => {
    const p = person('a', 'Ana', { records: [bp('2026-12-14T07:00')], meds: [med('m', 'X', ['08:00'])] });
    expect(dueReminders([p], reminders, '2026-12-14T07:59', text)).toEqual([]);
    expect(dueReminders([p], reminders, '2026-12-14T08:30', text).map((d) => d.body)).toEqual(['remédio X']);
    expect(dueReminders([p], reminders, '2026-12-14T08:31', text)).toEqual([]);
  });

  it('a noite atravessa a meia-noite: medida às 23h vale para as 02h', () => {
    const p = person('a', 'Ana', { records: [bp('2026-12-14T23:00')] });
    expect(dueReminders([p], reminders, '2026-12-15T02:00', text)).toEqual([]);
  });
});
