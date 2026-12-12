import type { Turno } from './clinical';
import { cleanProfile, isObject, text, uid, type Profile } from './readings';

export interface AppState { profiles: Profile[]; activeId: string; reminders: Record<Turno, string> }
/** localStorage holds about 5 million characters per site; warn well before that. */
const NEAR_FULL = 4_000_000;
export interface Snapshot { state: AppState; storageOk: boolean; nearFull: boolean }

const KEY = 'cardiolog:v1';
const HHMM = /^\d\d:\d\d$/;

export function newState(profileName: string): AppState {
  const p: Profile = { id: uid(), name: profileName, birth: '', records: [] };
  return { profiles: [p], activeId: p.id, reminders: { manha: '08:00', tarde: '14:00', noite: '20:00' } };
}

/** Saved state, sanitised like any untrusted input; a fresh state when absent or corrupt. */
export function load(profileName: string): AppState {
  const fresh = newState(profileName);
  try {
    const s: unknown = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!isObject(s) || !Array.isArray(s.profiles)) return fresh;
    const profiles = s.profiles.map((p) => cleanProfile(p)).filter((p): p is Profile => !!p);
    if (!profiles.length) return fresh;
    const r = isObject(s.reminders) ? s.reminders : {};
    const time = (k: Turno) => (HHMM.test(text(r[k])) ? text(r[k]) : fresh.reminders[k]);
    return {
      profiles,
      activeId: profiles.some((p) => p.id === s.activeId) ? text(s.activeId) : profiles[0].id,
      reminders: { manha: time('manha'), tarde: time('tarde'), noite: time('noite') },
    };
  } catch { return fresh; }
}

/**
 * External store for useSyncExternalStore: every update persists to localStorage
 * (unless read-only) and records whether the browser accepted it.
 */
export function createAppStore(initial: AppState, persist: boolean) {
  let snapshot: Snapshot = { state: initial, storageOk: true, nearFull: false };
  const listeners = new Set<() => void>();
  return {
    subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
    getSnapshot: () => snapshot,
    update: (fn: (s: AppState) => AppState) => {
      const state = fn(snapshot.state);
      let storageOk = true, nearFull = false;
      if (persist) {
        const json = JSON.stringify(state);
        nearFull = json.length > NEAR_FULL;
        try { localStorage.setItem(KEY, json); } catch { storageOk = false; }
      }
      snapshot = { state, storageOk, nearFull };
      listeners.forEach((l) => l());
    },
  };
}
