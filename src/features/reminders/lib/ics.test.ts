import { describe, expect, it } from 'vitest';
import { fold, icsText } from './ics';

describe('calendário .ics (RFC 5545)', () => {
  const ics = icsText([{ uid: 'p-manha@cuidadotododia', title: 'Medir a pressão; manhã', description: 'Sente-se 5 min,\nbraço apoiado', time: '08:00', start: '2026-12-12', count: 6 }], new Date('2026-12-12T10:00:00Z'));

  it('evento diário com alarme, CRLF e texto escapado', () => {
    expect(ics).toMatch(/^BEGIN:VCALENDAR\r\n/);
    expect(ics).toContain('DTSTART:20261212T080000\r\n');
    expect(ics).toContain('RRULE:FREQ=DAILY;COUNT=6\r\n');
    expect(ics).toContain('SUMMARY:Medir a pressão\\; manhã\r\n');
    expect(ics).toContain('DESCRIPTION:Sente-se 5 min\\,\\nbraço apoiado\r\n');
    expect(ics).toContain('DTSTAMP:20261212T100000Z');
    expect(ics).toContain('BEGIN:VALARM\r\nACTION:DISPLAY');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('dobra linhas em 75 octetos sem partir acentos', () => {
    const long = 'DESCRIPTION:' + 'ação '.repeat(40);
    const parts = fold(long).split('\r\n ');
    const enc = new TextEncoder();
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(enc.encode(p).length).toBeLessThanOrEqual(75);
    expect(parts.join('')).toBe(long);
  });
});
