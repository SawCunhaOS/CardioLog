import { ageOf, classifyBPM, classifyPA, schemeFor, turnoOf } from '@/shared/lib/clinical';
import type { I18n } from '@/shared/i18n';
import { detailLabels } from '@/shared/i18n/labels';
import { seriesText, type Profile, type Reading } from '@/shared/lib/readings';

/**
 * CSV in UTF-8 with BOM. The separator follows what Excel expects in each region:
 * ';' where the decimal mark is a comma (pt-BR, es), ',' in English.
 */
export function csvBlob(p: Profile, rs: Reading[], i18n: I18n): Blob {
  const { t, f, lang } = i18n;
  const sep = lang === 'en' ? ',' : ';';
  const sc = schemeFor(ageOf(p.birth));
  const q = (x: string | number) => `"${String(x).replace(/"/g, '""')}"`;
  const c = t.csv;
  const head = [c.date, c.time, c.shift, c.sys, c.dia, c.bpm, c.series, c.irregular, c.cls, c.bpmCls, c.arm, c.position, c.med, c.feelings, c.notes];
  const rows = rs.map((r) => {
    const d = detailLabels(t, r), bpm = classifyBPM(sc, r.bpm);
    return [f.date(r.dt), f.time(r.dt.slice(11, 16)), t.turnos[turnoOf(r.dt)], r.sys, r.dia, r.bpm ?? '', seriesText(r), r.irregular ? t.irregular.yes : '',
      t.classes[classifyPA(sc, r.sys, r.dia).key], bpm ? t.bpmClass[bpm.key] : '', d.arm, d.pos, d.med, d.feelings, r.note].map(q).join(sep);
  });
  return new Blob(['﻿' + [head.map(q).join(sep), ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8' });
}
