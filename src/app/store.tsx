import { createContext, use, useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ageOf, classifyPA, schemeFor, type Age, type Scheme, type Turno } from '@/shared/lib/clinical';
import { useI18n } from '@/shared/i18n';
import type { Profile, Reading } from '@/shared/lib/readings';
import { createAppStore, newState, restore, type AppState, type Boot, type Engine } from '@/shared/lib/storage';
import type { ToastData } from '@/shared/ui/Toast';
import { parseShare } from '@/features/exports/lib/share';

export type Mode = 'light' | 'dark';

interface Store {
  state: AppState; profile: Profile; age: Age | null; scheme: Scheme;
  readOnly: boolean; engine: Engine; storageOk: boolean; nearFull: boolean; now: Date; mode: Mode; justSaved: string | null; toast: ToastData | null;
  toggleMode: () => void; clearToast: () => void;
  selectProfile: (id: string) => void; patchProfile: (id: string, patch: Partial<Profile>) => void;
  createProfile: (p: Profile) => void; deleteProfile: (id: string) => void; restoreProfile: (p: Profile) => string;
  saveReading: (r: Reading) => string; deleteReading: (r: Reading) => void;
  setReminders: (r: Record<Turno, string>) => void;
}

const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const s = use(StoreContext);
  if (!s) throw new Error('useStore must be used inside <StoreProvider>');
  return s;
}

const currentMode = (): Mode => (document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light');

export function StoreProvider({ boot, children }: { boot: Boot; children: ReactNode }) {
  // a share link opens a read-only copy that is never written to this browser's storage
  const { t, f } = useI18n();
  const [shared] = useState(() => parseShare(location.hash, t.exports.sharedName));
  const readOnly = !!shared;
  const [appStore] = useState(() => createAppStore(shared ? { ...newState(t.profiles.defaultName), profiles: [shared], activeId: shared.id } : restore(boot.raw, t.profiles.defaultName), shared ? null : boot.engine));
  const { state, storageOk, nearFull } = useSyncExternalStore(appStore.subscribe, appStore.getSnapshot);
  const setState = appStore.update;
  const [now, setNow] = useState(() => new Date());
  const [mode, setMode] = useState<Mode>(currentMode);
  const [justSaved, setJustSaved] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const profile = state.profiles.find((p) => p.id === state.activeId) ?? state.profiles[0];
  const age = ageOf(profile.birth, now);
  const scheme = schemeFor(age);

  const clearToast = useCallback(() => setToast(null), []);
  const setRecords = (id: string, fn: (rs: Reading[]) => Reading[]) =>
    setState((s) => ({ ...s, profiles: s.profiles.map((p) => (p.id === id ? { ...p, records: fn(p.records) } : p)) }));

  const store: Store = {
    state, profile, age, scheme, readOnly, engine: boot.engine, storageOk, nearFull, now, mode, justSaved, toast, clearToast,

    toggleMode() {
      const next: Mode = currentMode() === 'dark' ? 'light' : 'dark';
      // set synchronously so charts read the new tokens on the next render
      document.documentElement.dataset.mode = next;
      try { localStorage.setItem('cardiolog:mode', next); } catch { /* preference only */ }
      setMode(next);
    },

    selectProfile: (id) => setState((s) => ({ ...s, activeId: id })),
    patchProfile: (id, patch) => setState((s) => ({ ...s, profiles: s.profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
    createProfile: (p) => setState((s) => ({ ...s, activeId: p.id, profiles: [...s.profiles, p] })),
    deleteProfile: (id) => setState((s) => {
      const profiles = s.profiles.filter((p) => p.id !== id);
      return { ...s, profiles, activeId: s.activeId === id ? profiles[0].id : s.activeId };
    }),
    restoreProfile(p) {
      const existing = state.profiles.find((x) => x.name === p.name);
      if (existing) {
        if (!confirm(t.exports.restoreConfirm(p.name, existing.records.length, p.records.length))) return t.exports.restoreCancelled;
        setState((s) => ({ ...s, activeId: existing.id, profiles: s.profiles.map((x) => (x.id === existing.id ? { ...x, records: p.records, birth: p.birth || x.birth } : x)) }));
      } else {
        setState((s) => ({ ...s, activeId: p.id, profiles: [...s.profiles, p] }));
      }
      return t.exports.restored(p.records.length, p.name);
    },

    saveReading(r) {
      const existed = profile.records.some((x) => x.id === r.id);
      setRecords(profile.id, (rs) => (existed ? rs.map((x) => (x.id === r.id ? r : x)) : [...rs, r]));
      setJustSaved(r.id);
      setNow(new Date());
      return (existed ? t.form.updated : t.form.saved)(`${r.sys}/${r.dia}`, t.classes[classifyPA(scheme, r.sys, r.dia).key]);
    },
    deleteReading(r) {
      const pid = profile.id;
      setRecords(pid, (rs) => rs.filter((x) => x.id !== r.id));
      setToast({ msg: t.records.deleted(f.dateTime(r.dt)), undo: () => setRecords(pid, (rs) => [...rs, r]) });
    },

    setReminders: (reminders) => setState((s) => ({ ...s, reminders })),
  };

  return <StoreContext value={store}>{children}</StoreContext>;
}
