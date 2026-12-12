import { useEffect, useRef, type ReactNode } from 'react';

interface Props { open: boolean; onClose: () => void; labelledBy: string; children: ReactNode; /** false: Esc does not close it (the first-visit profile) */ dismissible?: boolean }

/** Native <dialog> driven by a boolean: focus trap, Esc and backdrop come from the platform. */
export function Dialog({ open, onClose, labelledBy, children, dismissible = true }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  // the title only exists while open, so the reference does too
  return <dialog ref={ref} aria-labelledby={open ? labelledBy : undefined} onClose={onClose} onCancel={dismissible ? undefined : (e) => e.preventDefault()}>{open && children}</dialog>;
}
