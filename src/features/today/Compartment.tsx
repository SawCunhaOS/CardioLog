import type { ReactNode } from 'react';

/** Card tones: the three shifts (time of day, per docs/cores.txt) and three neutral ones for entries without a shift. */
export type Tone = 'manha' | 'tarde' | 'noite' | 'mint' | 'sky' | 'lilac';

/** The day's organiser compartment: a card in the shift's colour with a title, a line under it, its reading and a stub. */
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

/** What a compartment holds, straight on its colour: a caption, the value (none while empty), an optional line and a status. */
export function Label({ caption, value, unit, extra, stamp, grey, fresh }: {
  caption: ReactNode; value?: ReactNode; unit?: string; extra?: ReactNode; stamp?: ReactNode; grey?: boolean; fresh?: boolean;
}) {
  return (
    <div className={'label-card' + (fresh ? ' label-card--new' : '')}>
      <span className="label-card__caption">{caption}</span>
      {value != null && <span className="label-card__reading num">{value}{unit && <small> {unit}</small>}</span>}
      {extra}
      {stamp && <span className={'stamp' + (grey ? ' stamp--grey' : '')}>{stamp}</span>}
    </div>
  );
}
