import { useState } from 'react';
import { useStore } from '@/app/store';
import { FEELINGS, TURNO_KEYS } from '@/shared/lib/clinical';
import { useI18n } from '@/shared/i18n';
import { DEFAULT_FILTERS, type Filters } from '@/shared/lib/readings';
import { Icon } from '@/shared/ui/Icon';

export const PERIODS = ['1', '7', '15', '30', '90', '365', '730', '1825', '3650', 'all'];

/** Period only: the filter shared by glucose, weight, medicines and the report. */
export function PeriodSelect({ value, onChange, id = 'flPeriod' }: { value: string; onChange: (p: string) => void; id?: string }) {
  const { t } = useI18n();
  return (
    <div className="field period-select">
      <label htmlFor={id}>{t.history.filters.period}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {PERIODS.map((p) => <option key={p} value={p}>{p === 'all' ? t.history.filters.everything : t.history.period(p)}</option>)}
      </select>
    </div>
  );
}

/**
 * Period, shift, feeling, pressure band (from the age scheme) and text search; all combinable.
 * On phones only the period shows; the rest opens under "Filters", which counts the active ones.
 */
export function HistoryFilters({ filters, onChange }: { filters: Filters; onChange: (f: Filters) => void }) {
  const { scheme } = useStore();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const L = t.history.filters;
  const active = [filters.turno, filters.sentimento, filters.faixa, filters.busca].filter(Boolean).length;
  const set = (k: keyof Filters) => (e: { target: { value: string } }) => onChange({ ...filters, [k]: e.target.value });
  return (
    <form className="filters" onSubmit={(e) => e.preventDefault()} onReset={(e) => { e.preventDefault(); onChange(DEFAULT_FILTERS); }}>
      <div className="field">
        <label htmlFor="flPeriod">{L.period}</label>
        <select id="flPeriod" value={filters.periodo} onChange={set('periodo')}>
          {PERIODS.map((p) => <option key={p} value={p}>{p === 'all' ? L.everything : t.history.period(p)}</option>)}
        </select>
      </div>
      <button className="btn filters__toggle" type="button" aria-expanded={open} aria-controls="filtersMore" onClick={() => setOpen((o) => !o)}>
        <Icon name="filter" />{L.more(active)}
      </button>
      <div className="filters__more" id="filtersMore" data-open={open}>
        <div className="field">
          <label htmlFor="flTurno">{L.shift}</label>
          <select id="flTurno" value={filters.turno} onChange={set('turno')}>
            <option value="">{L.all}</option>{TURNO_KEYS.map((k) => <option key={k} value={k}>{t.turnos[k]}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="flFeel">{L.feeling}</label>
          <select id="flFeel" value={filters.sentimento} onChange={set('sentimento')}>
            <option value="">{L.all}</option>{FEELINGS.map((f) => <option key={f} value={f}>{t.feelings[f]}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="flBand">{L.band}</label>
          <select id="flBand" value={filters.faixa} onChange={set('faixa')}>
            <option value="">{L.allBands}</option>{scheme.classes.map((c) => <option key={c.key} value={c.key}>{t.classes[c.key]}</option>)}
          </select>
        </div>
        <div className="field filters__search">
          <label htmlFor="flText">{L.search}</label>
          <input type="search" id="flText" autoComplete="off" value={filters.busca} onChange={set('busca')} />
        </div>
        <button className="btn btn--text" type="reset">{L.clear}</button>
      </div>
    </form>
  );
}
