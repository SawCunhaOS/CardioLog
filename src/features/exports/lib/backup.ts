import { ageOf } from '@/shared/lib/clinical';
import { cleanProfile, isObject, uid, type Profile } from '@/shared/lib/readings';

/* Backup: the whole active profile, birth date included */
export function backupBlob(p: Profile): Blob {
  return new Blob([JSON.stringify({ app: 'Cuidado Todo Dia', version: 1, exportedAt: new Date().toISOString(), profile: { id: p.id, name: p.name, birth: p.birth, records: p.records, mrpa: p.mrpa, meds: p.meds, heightCm: p.heightCm, diabetesMode: p.diabetesMode, elderlyCare: p.elderlyCare, glucose: p.glucose, anthro: p.anthro, medLogs: p.medLogs, annulled: p.annulled } }, null, 2)], { type: 'application/json' });
}

/** Throws when the file is not a Cuidado Todo Dia backup; the profile always gets a fresh id. */
export function parseBackup(json: string, fallbackName: string): Profile {
  const data: unknown = JSON.parse(json);
  const p = cleanProfile(isObject(data) && 'profile' in data ? data.profile : data, fallbackName);
  if (!p) throw new Error('formato');
  return { ...p, id: uid(), birth: ageOf(p.birth) ? p.birth : '' };
}
