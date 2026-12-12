import { medLabel, medSchedule, periodAdherence } from '@/features/meds/lib/schedule';
import { ageOf, classifyBPM, classifyPA, fcMax, localISO, schemeFor, targetZone, turnoOf } from '@/shared/lib/clinical';
import { bmiOf, classifyBmi, classifyWhtr, whtrOf } from '@/shared/lib/anthro';
import { classifyGlucose, shareInRange, targetGroup } from '@/shared/lib/glucose';
import { Chart, chartConfig, type ChartKind } from '@/shared/lib/chart';
import { ageText, schemeText, type I18n } from '@/shared/i18n';
import { detailLabels } from '@/shared/i18n/labels';
import { bucketAverages, inReferenceShare, byFeeling, byTurno, chartUnit, dash, periodStart, seriesText, stats, type Profile, type Reading } from '@/shared/lib/readings';

/* ponytail: colours are fixed RGB for print (jsPDF can't read CSS tokens) */
type RGB = [number, number, number];
export const PDF_RGB: Record<string, RGB> = { ink: [24, 40, 36], muted: [92, 110, 104], accent: [16, 112, 80], rule: [214, 222, 210], sys: [16, 96, 68], dia: [92, 168, 132], bpm: [58, 92, 150], ref: [130, 140, 136] };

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

const W = 210, M = 14;

/** A4 document with the report's text, table and page-break helpers; `y` is the writing position in mm. */
export async function pdfWriter() {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const w = {
    doc, y: 18,
    text: (str: string, size = 10, color = PDF_RGB.ink, style = 'normal') => {
      doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...color);
      const lines = doc.splitTextToSize(str, W - 2 * M) as string[]; doc.text(lines, M, w.y); w.y += lines.length * size * 0.42 + 2;
    },
    table: (head: string[], body: (string | number)[][]) => {
      if (w.y > 270) { doc.addPage(); w.y = 18; }
      autoTable(doc, {
        startY: w.y, head: [head], body, margin: { left: M, right: M }, theme: 'plain',
        styles: { fontSize: 8.5, textColor: PDF_RGB.ink, lineColor: PDF_RGB.rule, lineWidth: 0.1 },
        headStyles: { fillColor: [255, 255, 255], textColor: PDF_RGB.muted, fontStyle: 'bold' },
      });
      w.y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
    },
    room: (h: number) => { if (w.y + h > 285) { doc.addPage(); w.y = 18; } },
    heading: (str: string) => { w.text(str, 12, PDF_RGB.accent, 'bold'); },
  };
  return w;
}

/** Above this many readings the full list in the PDF is opt-in (the CSV always carries every reading). */
export const PDF_FULL_LIMIT = 2000;
const CHUNK = 500;
export interface PdfOptions { full?: boolean; onProgress?: (pct: number) => void; signal?: AbortSignal; /** period key for glucose, weight and adherence */ periodo?: string }

/** Lets the page paint and respond between batches; throws when the user cancelled. */
async function breathe(signal?: AbortSignal) {
  await new Promise((r) => setTimeout(r, 0));
  if (signal?.aborted) throw new DOMException('cancelled', 'AbortError');
}

/**
 * Medical report in the active language; jsPDF loads only when a report is asked for.
 * Built in batches so ten years of readings never freeze the page; long periods add yearly and monthly averages.
 */
export async function pdfBlob(p: Profile, rs: Reading[], period: string, i18n: I18n, opt: PdfOptions = {}): Promise<Blob> {
  const { full = rs.length <= PDF_FULL_LIMIT, onProgress, signal, periodo = 'all' } = opt;
  onProgress?.(0);
  const { t, f } = i18n, R = t.report;
  const w = await pdfWriter(), { doc, text, table, room, heading } = w;
  const age = ageOf(p.birth), sc = schemeFor(age), s = stats(rs), st = schemeText(t, sc);

  text(R.title, 16, PDF_RGB.ink, 'bold');
  text(`${age ? R.who(p.name, ageText(t, age), f.date(p.birth)) : R.whoNoBirth(p.name)} ${R.generated(f.dateTime(localISO(new Date())))}`, 9.5, PDF_RGB.muted);
  text(rs.length ? R.filter(period, s.n, f.dateTime(rs[0].dt), f.dateTime(rs[rs.length - 1].dt)) : R.periodOnly(period), 9.5, PDF_RGB.muted);
  if (p.heightCm) text(R.height(p.heightCm), 9.5, PDF_RGB.muted);
  w.y += 2;

  heading(R.reference);
  const ref = [`${R.band}: ${st.name}${age ? '' : R.defaultBand}`, `${t.ref.expected}: ${st.expected}`, `${t.ref.restingBpm}: ${sc.bpm[0]}–${sc.bpm[1]} BPM`];
  if (age && age.years >= 1) ref.push(`${t.ref.maxHr}: ${fcMax(age)} BPM`);
  if (age && age.years >= 13) ref.push(`${t.ref.zone}: ${targetZone(age).join('–')} BPM`);
  text(ref.concat(st.notes, !age || age.years >= 18 ? [t.ref.homeNote] : []).join('\n'), 9.5);
  w.y += 2;

  if (rs.length) {
  room(30); text(R.bp, 14, PDF_RGB.ink, 'bold');
  heading(R.averages);
  table([R.sys, R.dia, t.history.cols.bpm, R.map, R.minMaxSys, R.minMaxDia, R.clsAvg],
    [[s.sys!, s.dia!, dash(s.bpm), s.pam!, `${s.sysMin} / ${s.sysMax}`, `${s.diaMin} / ${s.diaMax}`, t.classes[classifyPA(sc, s.sys!, s.dia!).key]]]);
  const share = !age || age.years >= 13 ? inReferenceShare(rs, sc) : null;
  if (share != null) text(R.inRef(share), 9.5);
  const irregular = rs.filter((r) => r.irregular).length;
  if (irregular) text(`${t.irregular.count(irregular)} ${t.irregular.note}`, 9.5);
  heading(t.history.byShift);
  const cols = t.history.cols;
  table([cols.shift, cols.pa, cols.bpm, cols.count], byTurno(rs).map((x) => [t.turnos[x.k], x.n ? `${x.sys}/${x.dia}` : '–', dash(x.bpm), x.n]));
  const feel = byFeeling(rs);
  if (feel.length) {
    room(30); heading(R.feelings);
    table([cols.feeling, cols.pa, cols.bpm, cols.count], feel.map((x) => [t.feelings[x.k], `${x.sys}/${x.dia}`, dash(x.bpm), x.n]));
  }
  const days = (+new Date(rs[rs.length - 1].dt) - +new Date(rs[0].dt)) / 864e5;
  if (days > 365) {
    const avgRow = (b: { dt: string; n: number; sys: number; dia: number; bpm: number | null }, label: string) => [label, `${b.sys}/${b.dia}`, dash(b.bpm), b.n];
    room(30); heading(R.byYear);
    table([R.period, cols.pa, cols.bpm, cols.count], bucketAverages(rs, 'year').map((b) => avgRow(b, b.dt.slice(0, 4))));
    await breathe(signal);
    room(30); heading(R.byMonth);
    table([R.period, cols.pa, cols.bpm, cols.count], bucketAverages(rs, 'month').map((b) => avgRow(b, f.monthYear(b.dt))));
  }
  onProgress?.(10);
  await breathe(signal);
  const unitNote = t.history.charts.bucket[chartUnit(rs)];
  for (const [kind, title] of [['pa', R.paChart], ['bpm', R.bpmChart]] as const) {
    room(80); text(unitNote ? `${title}. ${unitNote}` : title, 10.5, PDF_RGB.ink, 'bold');
    const h = (W - 2 * M) * 0.38;
    doc.addImage(chartImage(rs, p, kind, i18n), 'PNG', M, w.y, W - 2 * M, h, undefined, 'FAST'); w.y += h + 6;
    await breathe(signal);
  }
  onProgress?.(20);
  room(30); heading(R.readings);
  if (!full) text(R.noFullList, 9.5, PDF_RGB.muted);
  else {
    const rc = t.records.cols, head = [rc.dt, cols.shift, rc.pa, rc.cls, rc.bpm, R.bpmAge, R.armPos, t.form.medication, R.notes];
    const newest = rs.slice().reverse();
    // one table per batch; each later batch starts a new page so its header sits on top
    for (let i = 0; i < newest.length; i += CHUNK) {
      if (i) { doc.addPage(); w.y = 18; }
      table(head, newest.slice(i, i + CHUNK).map((r) => {
        const d = detailLabels(t, r), bpm = classifyBPM(sc, r.bpm);
        return [f.dateTime(r.dt), t.turnos[turnoOf(r.dt)], r.series ? `${r.sys}/${r.dia}\n(${t.records.avgOf(r.series.length, seriesText(r))})` : `${r.sys}/${r.dia}`, t.classes[classifyPA(sc, r.sys, r.dia).key], r.irregular ? `${dash(r.bpm)}\n${t.irregular.short}` : dash(r.bpm),
          bpm ? t.bpmClass[bpm.key] : '–', [d.arm, d.pos].filter(Boolean).join(' / '), d.med, [d.feelings, r.note].filter(Boolean).join('. ')];
      }));
      onProgress?.(20 + Math.round((75 * Math.min(i + CHUNK, newest.length)) / newest.length));
      await breathe(signal);
    }
  }
  }
  otherSections(w, p, periodo, i18n);
  room(16);
  text(R.footer, 8.5, PDF_RGB.muted);
  const blob = doc.output('blob');
  onProgress?.(100);
  return blob;
}

/** Glucose, weight and medicines of the period, each in its own section, as in the History page. */
function otherSections(w: Awaited<ReturnType<typeof pdfWriter>>, p: Profile, periodo: string, i18n: I18n) {
  const { t, f } = i18n, R = t.report, now = new Date(), min = periodStart(periodo, now) ?? '';
  const years = ageOf(p.birth)?.years ?? null;
  const section = (title: string) => { w.room(40); w.text(title, 14, PDF_RGB.ink, 'bold'); };

  const gs = (p.glucose ?? []).filter((g) => g.dt >= min);
  if (gs.length) {
    const G = t.glucose, group = targetGroup(years, p.elderlyCare), pct = shareInRange(gs);
    section(G.history);
    if (pct !== null) w.text(G.inRange(pct, gs.length), 9.5);
    w.text(p.diabetesMode === 'treatment' ? G.source : `${G.monitoringNote} ${G.capillaryNote}`, 8.5, PDF_RGB.muted);
    w.table([G.cols.dt, G.cols.value, G.cols.moment, G.cols.cls, G.cols.notes], [...gs].reverse().map((g) => {
      const c = classifyGlucose(g.value, g.moment, p.diabetesMode, group);
      return [f.dateTime(g.dt), `${g.value} mg/dL`, G.momentsShort[g.moment], c.sev !== null ? G.cls[c.key] : '–', [...g.tags.map((x) => G.tagLabels[x]), g.note].filter(Boolean).join(' · ')];
    }));
  }

  const as = (p.anthro ?? []).filter((a) => a.dt >= min);
  if (as.length) {
    const A = t.anthro;
    section(A.history);
    w.text(`${years !== null && years < 20 ? A.under20 : `${A.scheme[years !== null && years >= 60 ? 'elderly' : 'adult']}. ${A.note}`} ${A.source}`, 8.5, PDF_RGB.muted);
    w.table([A.cols.dt, A.cols.weight, A.cols.bmi, A.cols.cls, A.cols.waist], [...as].reverse().map((a) => {
      const bmi = bmiOf(a.weightKg, a.heightCm), c = classifyBmi(bmi, years), r = a.waistCm ? whtrOf(a.waistCm, a.heightCm) : null;
      return [f.date(a.dt), `${f.number(a.weightKg)} kg`, f.number(bmi), c ? A.cls[c.key] : '–', r !== null ? `${f.number(r)} (${A.whtrCls[classifyWhtr(r).key]})` : '–'];
    }));
  }

  if (p.meds?.length) {
    section(R.medsSection);
    w.table([t.meds.name, t.meds.times, t.meds.instructions], p.meds.map((m) => [medLabel(m), medSchedule(m, i18n), m.instructions.map((k) => t.meds.instr[k]).join(', ') || '–']));
    const a = periodAdherence(p, periodo, now);
    if (a) { w.text(t.doses.adherence(a.pct, a.taken, a.expected), 9.5); w.text(t.doses.adherenceNote, 8.5, PDF_RGB.muted); }
  }
}
