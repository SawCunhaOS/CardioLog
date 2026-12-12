import { medLabel, medSchedule } from '@/features/meds/lib/schedule';
import { MRPA, ageOf, localISO } from '@/shared/lib/clinical';
import { ageText, type I18n } from '@/shared/i18n';
import type { MrpaReport } from '@/shared/lib/mrpa';
import type { Measure, Profile } from '@/shared/lib/readings';
import { PDF_RGB, pdfWriter } from '@/features/exports/lib/pdf';

/**
 * Report in the layout the guideline asks of an MRPA: protocol, quality, total / morning / evening and daily means.
 * It states the guideline's reference but draws no conclusion; that belongs to the doctor.
 */
export async function mrpaPdfBlob(p: Profile, rep: MrpaReport, i18n: I18n): Promise<Blob> {
  const { t, f } = i18n;
  const P = t.mrpa.pdf, w = await pdfWriter(), { text, table, heading, room } = w;
  const age = ageOf(p.birth), pa = (m: Measure | null) => (m ? `${m.sys}/${m.dia}` : '–');
  const first = rep.days[0].date, last = rep.days[rep.days.length - 1].date;

  text(P.title, 15, PDF_RGB.ink, 'bold');
  text(`${age ? t.report.who(p.name, ageText(t, age), f.date(p.birth)) : t.report.whoNoBirth(p.name)} ${t.report.generated(f.dateTime(localISO(new Date())))}`, 9.5, PDF_RGB.muted);
  text(P.protocol(rep.plan.days, f.date(first), f.date(last)), 9.5);
  w.y += 2;

  heading(P.quality);
  text([P.valid(rep.valid, rep.minValid, MRPA.ideal.join('–')), P.excluded(rep.excluded), rep.accepted ? P.accepted : P.insufficient].join('\n'), 9.5);
  w.y += 2;

  heading(t.meds.report);
  if (p.meds?.length) table([t.meds.name, t.meds.times, t.meds.instructions], p.meds.map((m) => [medLabel(m), medSchedule(m, i18n), m.instructions.map((k) => t.meds.instr[k]).join(', ') || '–']));
  else text(t.meds.reportNone, 9.5);
  heading(P.averages);
  table([P.total, t.mrpa.period.manha, t.mrpa.period.noite], [[pa(rep.total), pa(rep.manha), pa(rep.noite)]]);
  heading(P.daily);
  const n = (ms: { excluded: boolean }[]) => ms.filter((m) => !m.excluded).length;
  table([P.day, P.date, t.mrpa.period.manha, t.mrpa.period.noite, P.total],
    rep.days.map((d) => [d.n, f.date(d.date), `${n(d.manha)}/${MRPA.perSession}`, `${n(d.noite)}/${MRPA.perSession}`, pa(d.avg)]));

  room(40);
  text(P.reference, 9.5);
  text(P.caveat, 9.5, PDF_RGB.ink, 'bold');
  w.y += 2;
  text(t.report.footer, 8.5, PDF_RGB.muted);
  return w.doc.output('blob');
}
