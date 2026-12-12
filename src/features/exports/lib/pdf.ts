import { ageOf, classifyBPM, classifyPA, fcMax, localISO, schemeFor, targetZone, turnoOf } from '@/shared/lib/clinical';
import { Chart, chartConfig, type ChartKind } from '@/shared/lib/chart';
import { ageText, schemeText, type I18n } from '@/shared/i18n';
import { detailLabels } from '@/shared/i18n/labels';
import { byFeeling, byTurno, dash, seriesText, stats, type Profile, type Reading } from '@/shared/lib/readings';

/* ponytail: colours are fixed RGB for print (jsPDF can't read CSS tokens) */
type RGB = [number, number, number];
const PDF_RGB: Record<string, RGB> = { ink: [24, 40, 36], muted: [92, 110, 104], accent: [16, 112, 80], rule: [214, 222, 210], sys: [16, 96, 68], dia: [92, 168, 132], bpm: [58, 92, 150], ref: [130, 140, 136] };

/** Chart drawn off screen in print colours on white, whatever the app's colour mode. */
function chartImage(rs: Reading[], p: Profile, kind: ChartKind, i18n: I18n): string {
  const c = document.createElement('canvas'); c.width = 1000; c.height = 380;
  const rgb = (a: RGB) => `rgb(${a.join(',')})`;
  const pal = { sys: rgb(PDF_RGB.sys), dia: rgb(PDF_RGB.dia), bpm: rgb(PDF_RGB.bpm), ref: rgb(PDF_RGB.ref), muted: rgb(PDF_RGB.muted), rule: rgb(PDF_RGB.rule), font: 'Helvetica' };
  const cfg = chartConfig(rs, schemeFor(ageOf(p.birth)), kind, pal, i18n);
  cfg.options!.responsive = false; cfg.options!.devicePixelRatio = 2;
  cfg.plugins = [{ id: 'bg', beforeDraw: (ch) => { const x = ch.ctx; x.save(); x.fillStyle = 'rgb(255,255,255)'; x.fillRect(0, 0, ch.width, ch.height); x.restore(); } }];
  const ch = new Chart(c, cfg); const url = ch.toBase64Image('image/png'); ch.destroy();
  return url;
}

/** Medical report in the active language; jsPDF loads only when a report is asked for. */
export async function pdfBlob(p: Profile, rs: Reading[], period: string, i18n: I18n): Promise<Blob> {
  const { t, f } = i18n, R = t.report;
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const age = ageOf(p.birth), sc = schemeFor(age), s = stats(rs), st = schemeText(t, sc);
  const W = 210, M = 14; let y = 18;
  const text = (str: string, size = 10, color = PDF_RGB.ink, style = 'normal') => {
    doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...color);
    const lines = doc.splitTextToSize(str, W - 2 * M) as string[]; doc.text(lines, M, y); y += lines.length * size * 0.42 + 2;
  };
  const table = (head: string[], body: (string | number)[][]) => {
    autoTable(doc, {
      startY: y, head: [head], body, margin: { left: M, right: M }, theme: 'plain',
      styles: { fontSize: 8.5, textColor: PDF_RGB.ink, lineColor: PDF_RGB.rule, lineWidth: 0.1 },
      headStyles: { fillColor: [255, 255, 255], textColor: PDF_RGB.muted, fontStyle: 'bold' },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  };
  const room = (h: number) => { if (y + h > 285) { doc.addPage(); y = 18; } };
  const heading = (str: string) => text(str, 12, PDF_RGB.accent, 'bold');

  text(R.title, 16, PDF_RGB.ink, 'bold');
  text(`${age ? R.who(p.name, ageText(t, age), f.date(p.birth)) : R.whoNoBirth(p.name)} ${R.generated(f.dateTime(localISO(new Date())))}`, 9.5, PDF_RGB.muted);
  text(R.filter(period, s.n, f.dateTime(rs[0].dt), f.dateTime(rs[rs.length - 1].dt)), 9.5, PDF_RGB.muted);
  y += 2;

  heading(R.reference);
  const ref = [`${R.band}: ${st.name}${age ? '' : R.defaultBand}`, `${t.ref.expected}: ${st.expected}`, `${t.ref.restingBpm}: ${sc.bpm[0]}–${sc.bpm[1]} BPM`];
  if (age && age.years >= 1) ref.push(`${t.ref.maxHr}: ${fcMax(age)} BPM`);
  if (age && age.years >= 13) ref.push(`${t.ref.zone}: ${targetZone(age).join('–')} BPM`);
  text(ref.concat(st.notes).join('\n'), 9.5);
  y += 2;

  heading(R.averages);
  table([R.sys, R.dia, t.history.cols.bpm, R.map, R.minMaxSys, R.minMaxDia, R.clsAvg],
    [[s.sys!, s.dia!, dash(s.bpm), s.pam!, `${s.sysMin} / ${s.sysMax}`, `${s.diaMin} / ${s.diaMax}`, t.classes[classifyPA(sc, s.sys!, s.dia!).key]]]);
  heading(t.history.byShift);
  const cols = t.history.cols;
  table([cols.shift, cols.pa, cols.bpm, cols.count], byTurno(rs).map((x) => [t.turnos[x.k], x.n ? `${x.sys}/${x.dia}` : '–', dash(x.bpm), x.n]));
  const feel = byFeeling(rs);
  if (feel.length) {
    room(30); heading(R.feelings);
    table([cols.feeling, cols.pa, cols.bpm, cols.count], feel.map((x) => [t.feelings[x.k], `${x.sys}/${x.dia}`, dash(x.bpm), x.n]));
  }
  for (const [kind, title] of [['pa', R.paChart], ['bpm', R.bpmChart]] as const) {
    room(80); text(title, 10.5, PDF_RGB.ink, 'bold');
    const h = (W - 2 * M) * 0.38;
    doc.addImage(chartImage(rs, p, kind, i18n), 'PNG', M, y, W - 2 * M, h); y += h + 6;
  }
  room(30); heading(R.readings);
  const rc = t.records.cols;
  table([rc.dt, cols.shift, rc.pa, rc.cls, rc.bpm, R.bpmAge, R.armPos, t.form.medication, R.notes],
    rs.slice().reverse().map((r) => {
      const d = detailLabels(t, r), bpm = classifyBPM(sc, r.bpm);
      return [f.dateTime(r.dt), t.turnos[turnoOf(r.dt)], r.series ? `${r.sys}/${r.dia}\n(${t.records.avgOf(r.series.length, seriesText(r))})` : `${r.sys}/${r.dia}`, t.classes[classifyPA(sc, r.sys, r.dia).key], dash(r.bpm),
        bpm ? t.bpmClass[bpm.key] : '–', [d.arm, d.pos].filter(Boolean).join(' / '), d.med, [d.feelings, r.note].filter(Boolean).join('. ')];
    }));
  room(16);
  text(R.footer, 8.5, PDF_RGB.muted);
  return doc.output('blob');
}
