import { useStore } from '@/app/store';
import { classifyPA } from '@/shared/lib/clinical';
import { useI18n } from '@/shared/i18n';
import { dash, inReferenceShare, stats, type Reading } from '@/shared/lib/readings';

interface Props { rows: Reading[]; previous: Reading[] | null; periodo: string }

/**
 * Period averages. The share within the reference replaces the plain count for ages 13 and up
 * (children need percentile tables); the change against the previous period is shown as a number only.
 */
export function StatsRow({ rows, previous, periodo }: Props) {
  const { scheme, age } = useStore();
  const { t } = useI18n();
  const s = stats(rows), L = t.history.stats;
  const p = previous?.length ? stats(previous) : null;
  const signed = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '0');
  const sub = (range: string, now: number | null, before: number | null | undefined) =>
    now != null && before != null ? `${range}; ${L.delta(signed(now - before), t.history.previous(periodo))}` : range;
  const share = !age || age.years >= 13 ? inReferenceShare(rows, scheme) : null;
  const cells: [string, string | number | null, string][] = [
    [L.sys, s.sys, s.n ? sub(L.range(s.sysMin!, s.sysMax!), s.sys, p?.sys) : 'mmHg'],
    [L.dia, s.dia, s.n ? sub(L.range(s.diaMin!, s.diaMax!), s.dia, p?.dia) : 'mmHg'],
    [L.bpm, s.bpm, 'BPM'],
    [L.map, s.pam, L.mapSub],
    [L.cls, s.n ? t.classes[classifyPA(scheme, s.sys!, s.dia!).key] : null, L.clsSub],
    share != null ? [L.inRef, `${share}%`, L.inRefSub(s.n)] : [L.count, s.n, L.countSub],
  ];
  return (
    <dl className="stats">
      {cells.map(([label, v, sub]) => <div key={label}><dt>{label}</dt><dd>{v ?? dash(null)}<small>{sub}</small></dd></div>)}
    </dl>
  );
}
