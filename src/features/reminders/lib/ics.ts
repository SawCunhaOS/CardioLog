/** One daily reminder; `time` is 'HH:MM' in the person's own clock. */
export interface IcsEvent { uid: string; title: string; description: string; time: string; start: string; count?: number }

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

/** RFC 5545 §3.1: lines longer than 75 octets continue on the next line after a space; never split a UTF-8 character. */
export function fold(line: string): string {
  const enc = new TextEncoder(), out: string[] = [];
  let cur = '', size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; size = 0; }
    cur += ch; size += n;
  }
  return [...out, cur].join('\r\n ');
}

/**
 * Calendar file with repeating events and an alarm at the time of each one. Times are "floating"
 * (no time zone): the calendar shows them at that hour wherever the person is, which is what a
 * medicine or measurement time means. The same UID replaces the event when the file is imported again.
 */
export function icsText(events: IcsEvent[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cuidado Todo Dia//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${e.uid}`, `DTSTAMP:${stamp}`,
      `DTSTART:${e.start.replace(/-/g, '')}T${e.time.replace(':', '')}00`, 'DURATION:PT10M',
      `RRULE:FREQ=DAILY${e.count ? `;COUNT=${e.count}` : ''}`,
      `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.description)}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
