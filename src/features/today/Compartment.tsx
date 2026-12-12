import type { ReactNode } from 'react';

/** Card tones: the three shifts (time of day, per docs/cores.txt) and three neutral ones for entries without a shift. */
export type Tone = 'manha' | 'tarde' | 'noite' | 'mint' | 'sky' | 'lilac';

/** The day's organiser compartment: a tinted card with a title, a line under it, a label card and a stub. */
export function Compartment({ tone, title, sub, stub, children }: { tone: Tone; title: string; sub?: ReactNode; stub?: ReactNode; children: ReactNode }) {
  return (
    <div className="compartment" data-tone={tone}>
      <h3>{title}</h3>
      {sub && <span className="compartment__when">{sub}</span>}
      {children}
      {stub && <span className="compartment__stub">{stub}</span>}
    </div>
  );
}

/** The pharmacy-style label inside a compartment: a caption, the value, an optional line and a stamp. */
export function Label({ caption, value, unit, extra, stamp, grey, fresh }: {
  caption: ReactNode; value: ReactNode; unit?: string; extra?: ReactNode; stamp?: ReactNode; grey?: boolean; fresh?: boolean;
}) {
  return (
    <div className="label-card">
      <span className="muted">{caption}</span>
      <span className="label-card__reading">{value}{unit && <small> {unit}</small>}</span>
      {extra}
      {stamp && <span className={'stamp' + (grey ? ' stamp--grey' : '') + (fresh ? ' stamp--new' : '')}>{stamp}</span>}
    </div>
  );
}
