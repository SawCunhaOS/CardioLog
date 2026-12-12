import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { sha256 } from '@/shared/lib/integrity';
import { cleanProfile, isObject, periodStart, type Profile, type Reading } from '@/shared/lib/readings';

/* Read-only link: the period's data travel compressed in the URL. Old links used /compartilhado; both open. */
export const SHARE_ROUTE = '/compartilhado';
export const REPORT_ROUTE = '/relatorio';

/** Without ids and signatures: the link is a copy for reading, and 64-character hashes would not fit in a URL. */
const bare = <T extends { id: string }>(xs: T[]) => xs.map(({ id: _id, hash: _h, prevHash: _p, signedAt: _s, ...x }: T & { hash?: string; prevHash?: string; signedAt?: string }) => x);

/** Number of entries a link for this period would carry (URLs get too long past a few thousand). */
export function shareSize(p: Profile, rs: Reading[], periodo: string, withMeds: boolean, now = new Date()) {
  const min = periodStart(periodo, now) ?? '';
  return rs.length + (p.glucose ?? []).filter((g) => g.dt >= min).length + (p.anthro ?? []).filter((a) => a.dt >= min).length
    + (withMeds ? (p.medLogs ?? []).filter((l) => l.date >= min.slice(0, 10)).length : 0);
}

/**
 * The link and its bundle code (first 8 hex digits of the SHA-256 of what it carries), so the person and whoever
 * opens it can tell they are looking at the same package. Medicines go only when asked (LGPD).
 */
export async function shareURL(p: Profile, rs: Reading[], periodo: string, withMeds: boolean, now = new Date()) {
  const min = periodStart(periodo, now) ?? '';
  const data = {
    n: p.name, b: p.birth, h: p.heightCm, dm: p.diabetesMode, ec: p.elderlyCare,
    r: bare(rs), g: bare((p.glucose ?? []).filter((g) => g.dt >= min)), a: bare((p.anthro ?? []).filter((a) => a.dt >= min)),
    ...(withMeds && p.meds?.length ? { m: p.meds, l: (p.medLogs ?? []).filter((l) => l.date >= min.slice(0, 10)).map(({ hash: _h, prevHash: _p, signedAt: _s, ...l }) => l) } : {}),
  };
  const json = JSON.stringify(data);
  return { url: `${location.origin}${location.pathname}#${REPORT_ROUTE}?d=${compressToEncodedURIComponent(json)}`, bundle: (await sha256(json)).slice(0, 8) };
}

/** The JSON a share hash carries, or null; works for both routes. */
export function shareJSON(hash: string): string | null {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  // not URLSearchParams: it would turn the '+' of the LZ-String alphabet into spaces
  const d = path === SHARE_ROUTE || path === REPORT_ROUTE ? query.match(/(?:^|&)d=([^&]+)/)?.[1] : null;
  return d ? decompressFromEncodedURIComponent(d) || null : null;
}

/** Reads the shared profile from a hash such as '#/relatorio?d=...'; null when absent or damaged. */
export function parseShare(hash: string, fallbackName = 'Cuidado Todo Dia'): Profile | null {
  try {
    const data: unknown = JSON.parse(shareJSON(hash) ?? 'null');
    if (!isObject(data)) return null;
    return cleanProfile({ id: 'share', name: data.n, birth: data.b, heightCm: data.h, diabetesMode: data.dm, elderlyCare: data.ec, records: data.r, glucose: data.g, anthro: data.a, meds: data.m, medLogs: data.l }, fallbackName);
  } catch { return null; }
}
