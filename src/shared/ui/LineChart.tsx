import { useEffect, useRef } from 'react';
import { Chart, chartConfig, tokenPalette, type ChartKind } from '@/shared/lib/chart';
import type { Scheme } from '@/shared/lib/clinical';
import type { Reading } from '@/shared/lib/readings';
import { useI18n } from '@/shared/i18n';

interface Props { rows: Reading[]; scheme: Scheme; kind: ChartKind; mode: string; label: string }

/** Chart.js line chart; `mode` and the language are dependencies so colours and labels follow a switch. */
export function LineChart({ rows, scheme, kind, mode, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { t, f, lang } = useI18n();
  useEffect(() => {
    const ch = new Chart(ref.current!, chartConfig(rows, scheme, kind, tokenPalette(), { t, f, lang }));
    return () => ch.destroy();
  }, [rows, scheme, kind, mode, t, f, lang]);
  return <canvas ref={ref} role="img" aria-label={label} />;
}
