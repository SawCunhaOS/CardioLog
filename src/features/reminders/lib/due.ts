import { turnDay, turnoOf, type Turno } from '@/shared/lib/clinical';
import { dosesOn, type Med } from '@/shared/lib/meds';
import type { Profile } from '@/shared/lib/readings';

/** One notification to show: `key` says it was shown already, `title` says for whom when there is more than one person. */
export interface Due { key: string; title: string; body: string; profileId: string }
export interface DueText { app: string; shift: (k: Turno, at: string) => string; med: (m: Med) => string }

const mins = (hhmm: string) => +hhmm.slice(0, 2) * 60 + +hhmm.slice(3, 5);

/**
 * What is due at `nowISO`, for every profile on the device, not only the one on screen: a shift with no reading after
 * its reminder time, and each medicine dose within 30 minutes of its time (opening the app at night does not replay the
 * day's doses). With more than one profile, the title is the person's name, and a profile that has never logged a blood
 * pressure gets no measuring reminder (a child followed only for medicines, say).
 */
export function dueReminders(profiles: Profile[], reminders: Record<Turno, string>, nowISO: string, text: DueText): Due[] {
  const many = profiles.length > 1, day = turnDay(nowISO), k = turnoOf(nowISO), at = reminders[k];
  const date = nowISO.slice(0, 10), hhmm = nowISO.slice(11, 16), out: Due[] = [];
  for (const p of profiles) {
    const title = many ? p.name : text.app;
    const measures = !many || p.records.length > 0;
    if (measures && hhmm >= at && !p.records.some((r) => turnDay(r.dt) === day && turnoOf(r.dt) === k)) {
      out.push({ key: `${p.id}:${day}:${k}`, title, body: text.shift(k, at), profileId: p.id });
    }
    for (const m of p.meds ?? []) {
      for (const time of dosesOn(m, date)) {
        const late = mins(hhmm) - mins(time);
        if (late >= 0 && late <= 30) out.push({ key: `${p.id}:${date}:${m.id}:${time}`, title, body: text.med(m), profileId: p.id });
      }
    }
  }
  return out;
}
