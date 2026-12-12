import { signPending, verify, type Category, type Check, type Signature, type Signed } from './integrity';
import type { Profile } from './readings';

const CATEGORIES: Category[] = ['bp', 'glucose', 'anthro', 'medLog'];

/** Every entry of one category, active and annulled: the chain covers both. */
function entries(p: Profile, c: Category): Signed[] {
  const active: Signed[] = c === 'bp' ? p.records : c === 'glucose' ? p.glucose ?? [] : c === 'anthro' ? p.anthro ?? [] : p.medLogs ?? [];
  return [...active, ...(p.annulled ?? []).filter((a) => a.category === c).map((a) => a.record)];
}

export const needsSigning = (p: Profile) => CATEGORIES.some((c) => entries(p, c).some((r) => !r.hash));

/**
 * Signs whatever is unsigned and returns how to apply it to the latest state (entries added meanwhile stay
 * unsigned and are signed on the next pass, after the new tail).
 */
export async function signProfile(p: Profile, signedAt: string): Promise<(latest: Profile) => Profile> {
  const sigs = new Map<string, Signature>();
  for (const c of CATEGORIES) for (const [id, s] of await signPending(c, entries(p, c), p.id, signedAt)) sigs.set(`${c}:${id}`, s);
  const put = <T extends Signed>(c: Category, r: T): T => (!r.hash && sigs.has(`${c}:${r.id}`) ? { ...r, ...sigs.get(`${c}:${r.id}`) } : r);
  return (x) => ({
    ...x,
    records: x.records.map((r) => put('bp', r)),
    ...(x.glucose ? { glucose: x.glucose.map((r) => put('glucose', r)) } : {}),
    ...(x.anthro ? { anthro: x.anthro.map((r) => put('anthro', r)) } : {}),
    ...(x.medLogs ? { medLogs: x.medLogs.map((r) => put('medLog', r)) } : {}),
    ...(x.annulled ? { annulled: x.annulled.map((a) => ({ ...a, record: put(a.category, a.record) })) } : {}),
  });
}

/** Result of re-checking every chain of the profile, keyed `<category>:<id>`. */
export async function verifyProfile(p: Profile): Promise<Map<string, Check>> {
  const out = new Map<string, Check>();
  for (const c of CATEGORIES) for (const [id, v] of await verify(c, entries(p, c), p.id)) out.set(`${c}:${id}`, v);
  return out;
}
