import { useEffect, useRef, type ReactNode, type SyntheticEvent } from 'react';

interface Props {
  open: boolean; onClose: () => void; labelledBy: string; children: ReactNode; className?: string;
  /** Esc: call preventDefault to keep the dialog open (unsaved input) */ onCancel?: (e: SyntheticEvent<HTMLDialogElement>) => void;
  /** false: Esc does not close it (the first-visit profile) */ dismissible?: boolean;
}

/** Native <dialog> driven by a boolean: focus trap, Esc and backdrop come from the platform. */
export function Dialog({ open, onClose, labelledBy, children, className, onCancel, dismissible = true }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    // showModal focuses the first control; a focusable title (tabIndex -1) is read first instead
    if (open && !d.open) { d.showModal(); document.getElementById(labelledBy)?.focus(); }
    if (!open && d.open) d.close();
  }, [open, labelledBy]);
  // the title only exists while open, so the reference does too
  return <dialog ref={ref} className={className} aria-labelledby={open ? labelledBy : undefined} onClose={onClose} onCancel={dismissible ? onCancel : (e) => e.preventDefault()}>{open && children}</dialog>;
}
