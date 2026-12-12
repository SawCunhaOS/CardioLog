/**
 * Local integrity check (spec §6): each saved entry gets a SHA-256 over a canonical payload that includes the
 * previous entry's hash in the same category (a hash chain from 'GENESIS'). It detects entries changed or removed
 * outside the app. Without a secret key anyone can recompute it: it is NOT proof against deliberate forgery and
 * not a digital signature (ICP-Brasil). The UI says so.
 */
export type Category = 'bp' | 'glucose' | 'anthro' | 'medLog';
export interface Signature { signedAt: string; prevHash: string; hash: string }
export type Signed = { id: string } & Partial<Signature>;
export type Check = 'valid' | 'mismatch';

const FIELDS: Record<Category, string[]> = {
  bp: ['dt', 'sys', 'dia', 'bpm', 'series', 'irregular', 'arm', 'pos', 'med', 'feelings', 'note'],
  glucose: ['dt', 'value', 'moment', 'tags', 'note'],
  anthro: ['dt', 'weightKg', 'heightCm', 'waistCm', 'note'],
  medLog: ['medId', 'medName', 'date', 'time', 'status', 'at', 'reason'],
};
export const GENESIS = 'GENESIS';

export function payload(cat: Category, r: Signed, profileId: string, sig: Pick<Signature, 'signedAt' | 'prevHash'>): string {
  const rec = r as Record<string, unknown>;
  return JSON.stringify([cat, r.id, profileId, ...FIELDS[cat].map((k) => rec[k] ?? null), sig.signedAt, sig.prevHash]);
}

export async function sha256(s: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/**
 * The chain as stored, followed link by link from GENESIS (not by sorting: entries signed together share
 * `signedAt`). Stops where a link is missing, so whatever comes after a removed entry is left out.
 */
function walk(all: Signed[]): Signed[] {
  const next = new Map<string, Signed>();
  for (const r of all) if (r.hash && r.signedAt && r.prevHash && !next.has(r.prevHash)) next.set(r.prevHash, r);
  const out: Signed[] = [];
  for (let cur = next.get(GENESIS); cur && out.length < all.length; cur = next.get(cur.hash!)) out.push(cur);
  return out;
}

/** Signatures for the unsigned entries, appended after the chain's tail in time order. */
export async function signPending(cat: Category, all: Signed[], profileId: string, signedAt: string): Promise<Map<string, Signature>> {
  const out = new Map<string, Signature>();
  let tail = walk(all).at(-1)?.hash ?? GENESIS;
  const time = (r: Signed) => { const x = r as Record<string, unknown>; return typeof x.dt === 'string' ? x.dt : typeof x.at === 'string' ? x.at : ''; };
  for (const r of all.filter((x) => !x.hash).sort((a, b) => time(a).localeCompare(time(b)) || a.id.localeCompare(b.id))) {
    const hash = await sha256(payload(cat, r, profileId, { signedAt, prevHash: tail }));
    out.set(r.id, { signedAt, prevHash: tail, hash });
    tail = hash;
  }
  return out;
}

/** Re-checks the whole chain: valid when the entry's own hash matches and it is reached from GENESIS. */
export async function verify(cat: Category, all: Signed[], profileId: string): Promise<Map<string, Check>> {
  const out = new Map<string, Check>();
  for (const r of all) if (r.hash) out.set(r.id, 'mismatch');
  for (const r of walk(all)) {
    if ((await sha256(payload(cat, r, profileId, { signedAt: r.signedAt!, prevHash: r.prevHash! }))) === r.hash) out.set(r.id, 'valid');
  }
  return out;
}

/** Signature fields from untrusted data, kept only when well formed. */
export function cleanSignature(x: Record<string, unknown>): Partial<Signature> {
  const signedAt = typeof x.signedAt === 'string' ? x.signedAt : '', prevHash = typeof x.prevHash === 'string' ? x.prevHash : '', hash = typeof x.hash === 'string' ? x.hash : '';
  return /^[0-9a-f]{64}$/.test(hash) && (prevHash === GENESIS || /^[0-9a-f]{64}$/.test(prevHash)) && /^\d{4}-\d\d-\d\dT[\d:.]+/.test(signedAt)
    ? { signedAt, prevHash, hash } : {};
}
