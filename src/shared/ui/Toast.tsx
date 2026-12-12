import { useEffect } from 'react';

export interface ToastData { msg: string; undo?: () => void }

/** Status message that leaves after 7s; an optional undo makes destructive actions reversible. */
export function Toast({ toast, onDone, undoLabel }: { toast: ToastData | null; onDone: () => void; undoLabel: string }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDone, 7000);
    return () => clearTimeout(t);
  }, [toast, onDone]);
  return (
    <div className="toast" role="status" hidden={!toast}>
      <span>{toast?.msg}</span>
      {toast?.undo && <button className="btn btn--text" type="button" onClick={() => { toast.undo!(); onDone(); }}>{undoLabel}</button>}
    </div>
  );
}
