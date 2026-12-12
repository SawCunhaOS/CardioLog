import { useStore } from '@/app/store';
import { fcMax, targetZone } from '@/shared/lib/clinical';
import { ageText, schemeText, useI18n } from '@/shared/i18n';

/** The clinical reference for the active profile's age (or the adult default). */
export function ReferenceCard() {
  const { profile, age, scheme } = useStore();
  const { t } = useI18n();
  const st = schemeText(t, scheme), r = t.ref;
  const rows: [string, string][] = [
    [r.ageBand, st.name + (age ? '' : r.defaultSuffix)],
    [r.expected, st.expected],
    [r.restingBpm, `${scheme.bpm[0]}–${scheme.bpm[1]} BPM`],
  ];
  if (age && age.years >= 1) rows.push([r.maxHr, `${fcMax(age)} BPM`]);
  if (age && age.years >= 13) rows.push([r.zone, `${targetZone(age).join('–')} BPM`]);
  return (
    <article className="refcard" aria-labelledby="refTitle">
      <h3 id="refTitle">{age ? r.titleAge : r.titleAdult}</h3>
      <p className="small muted">{age ? `${profile.name}, ${ageText(t, age)}` : r.defaultNote}</p>
      <dl className="refcard__grid">
        {rows.map(([dt, dd]) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}
      </dl>
      <div className="refcard__notes">
        {st.notes.map((n) => <p key={n}>{n}</p>)}
        {(!age || age.years >= 18) && <p>{r.homeNote}</p>}
      </div>
    </article>
  );
}
