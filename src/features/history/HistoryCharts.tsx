import type { CSSProperties } from 'react';
import { useStore } from '@/app/store';
import { refLabel, useI18n } from '@/shared/i18n';
import { chartUnit, type Reading } from '@/shared/lib/readings';
import { LineChart } from '@/shared/ui/LineChart';

const swatch = (v: string) => ({ '--sw': `var(${v})` }) as CSSProperties;

/** Two small charts instead of one with two y-axes: pressure (mmHg) and heart rate (BPM), each with its age references. */
export function HistoryCharts({ rows }: { rows: Reading[] }) {
  const { scheme, mode } = useStore();
  const { t } = useI18n();
  const C = t.history.charts;
  if (!rows.length) return <p className="help chart-empty">{C.empty}</p>;
  const note = C.bucket[chartUnit(rows)];
  return (
    <>
    <div className="charts">
      <figure className="chart">
        <h2>{C.pa}</h2>
        <div className="chart__box"><LineChart rows={rows} scheme={scheme} kind="pa" mode={mode} label={C.paAria} /></div>
        <div className="legend">
          <span style={swatch('--chart-sys')}>{C.sys}</span>
          <span style={swatch('--chart-dia')}>{C.dia}</span>
          <span className="dash" style={swatch('--chart-ref')}>{C.ref(scheme.refs.map((r) => refLabel(t, r)).join(', '))}</span>
        </div>
      </figure>
      <figure className="chart">
        <h2>{C.bpm}</h2>
        <div className="chart__box"><LineChart rows={rows} scheme={scheme} kind="bpm" mode={mode} label={C.bpmAria} /></div>
        <div className="legend">
          <span style={swatch('--chart-bpm')}>{t.history.cols.bpm}</span>
          <span className="dash" style={swatch('--chart-ref')}>{C.resting(scheme.bpm[0], scheme.bpm[1])}</span>
        </div>
      </figure>
    </div>
    {note && <p className="help">{note}</p>}
    </>
  );
}
