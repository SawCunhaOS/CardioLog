import { useEffect, useRef, type ReactNode } from 'react';

interface Props { open: boolean; onClose: () => void; labelledBy: string; children: ReactNode }

/** Native <dialog> driven by a boolean: focus trap, Esc and backdrop come from the platform. */
export function Dialog({ open, onClose, labelledBy, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return <dialog ref={ref} aria-labelledby={labelledBy} onClose={onClose}>{open && children}</dialog>;
}
