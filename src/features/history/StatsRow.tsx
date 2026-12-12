import { useStore } from '@/app/store';
import { classifyPA } from '@/shared/lib/clinical';
import { useI18n } from '@/shared/i18n';
import { dash, stats, type Reading } from '@/shared/lib/readings';

export function StatsRow({ rows }: { rows: Reading[] }) {
  const { scheme } = useStore();
  const { t } = useI18n();
  const s = stats(rows), L = t.history.stats;
  const cells: [string, string | number | null, string][] = [
    [L.sys, s.sys, s.n ? L.range(s.sysMin!, s.sysMax!) : 'mmHg'],
    [L.dia, s.dia, s.n ? L.range(s.diaMin!, s.diaMax!) : 'mmHg'],
    [L.bpm, s.bpm, 'BPM'],
    [L.map, s.pam, L.mapSub],
    [L.cls, s.n ? t.classes[classifyPA(scheme, s.sys!, s.dia!).key] : null, L.clsSub],
    [L.count, s.n, L.countSub],
  ];
  return (
    <dl className="stats">
      {cells.map(([label, v, sub]) => <div key={label}><dt>{label}</dt><dd>{v ?? dash(null)}<small>{sub}</small></dd></div>)}
    </dl>
  );
}
