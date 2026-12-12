import type { Feeling } from '@/shared/lib/clinical';
import type { Reading } from '@/shared/lib/readings';
import type { Messages } from './messages/pt-BR';

/** A reading's stored keys as words in the active language (empty when not recorded). */
export function detailLabels(t: Messages, r: Reading) {
  const pick = <T extends Record<string, string>>(map: T, k: string) => (k in map ? map[k as keyof T] : '');
  return {
    arm: pick(t.arm, r.arm), pos: pick(t.position, r.pos), med: pick(t.med, r.med),
    feelings: r.feelings.map((x: Feeling) => t.feelings[x]).join(', '),
  };
}
