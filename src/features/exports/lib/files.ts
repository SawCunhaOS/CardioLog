import { localISO } from '@/shared/lib/clinical';
import type { Profile } from '@/shared/lib/readings';

/** File names keep an ISO date so they sort in any language. */
export const today = () => localISO(new Date()).slice(0, 10);
const slug = (p: Profile) => p.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
export const csvName = (p: Profile) => `cuidado-todo-dia-${slug(p)}-${today()}.csv`;
export const pdfName = (p: Profile) => `cuidado-todo-dia-${slug(p)}-${today()}.pdf`;
export const backupName = (p: Profile) => `cuidado-todo-dia-backup-${slug(p)}-${today()}.json`;

export function download(name: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
