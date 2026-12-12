import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { cleanProfile, isObject, type Profile, type Reading } from '@/shared/lib/readings';

/* Read-only link: the filtered readings and the birth date travel in the URL (#/compartilhado?d=...) */
export const SHARE_ROUTE = '/compartilhado';

export function shareURL(p: Profile, rs: Reading[]): string {
  const payload = { n: p.name, b: p.birth, r: rs.map(({ id: _id, ...r }) => r) };
  return `${location.origin}${location.pathname}#${SHARE_ROUTE}?d=${compressToEncodedURIComponent(JSON.stringify(payload))}`;
}

/** Reads the shared profile from a hash such as '#/compartilhado?d=...'; null when absent or damaged. */
export function parseShare(hash: string, fallbackName = 'Cuidado Todo Dia'): Profile | null {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  // not URLSearchParams: it would turn the '+' of the LZ-String alphabet into spaces
  const d = path === SHARE_ROUTE ? query.match(/(?:^|&)d=([^&]+)/)?.[1] : null;
  if (!d) return null;
  try {
    const data: unknown = JSON.parse(decompressFromEncodedURIComponent(d) || 'null');
    if (!isObject(data)) return null;
    return cleanProfile({ id: 'share', name: data.n, birth: data.b, records: data.r }, fallbackName);
  } catch { return null; }
}
