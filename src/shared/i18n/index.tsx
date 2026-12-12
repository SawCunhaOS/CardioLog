import { createContext, use, useState, type ReactNode } from 'react';
import type { Age, RefLine, Scheme } from '@/shared/lib/clinical';
import { makeFormat, type Format } from './format';
import { en } from './messages/en';
import { es } from './messages/es';
import { ptBR, type Messages } from './messages/pt-BR';

export const LANGS = { 'pt-BR': ptBR, en, es } as const;
export type Lang = keyof typeof LANGS;
/** What non-React code (PDF, CSV, WhatsApp) needs to speak the user's language. */
export interface I18n { lang: Lang; t: Messages; f: Format }

const KEY = 'cardiolog:lang';
const isLang = (x: string | null): x is Lang => !!x && x in LANGS;

/** Saved choice, else the browser's language (pt → pt-BR, es → es), else English. */
export function initialLang(): Lang {
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storage blocked */ }
  if (isLang(saved)) return saved;
  const nav = (navigator.language || 'en').toLowerCase();
  return nav.startsWith('pt') ? 'pt-BR' : nav.startsWith('es') ? 'es' : 'en';
}

export const makeI18n = (lang: Lang): I18n => ({ lang, t: LANGS[lang], f: makeFormat(LANGS[lang].locale) });

function applyToDocument({ t }: I18n) {
  document.documentElement.lang = t.locale;
  document.title = t.meta.title;
  document.querySelector('meta[name="description"]')?.setAttribute('content', t.meta.description);
}

const I18nContext = createContext<(I18n & { setLang: (l: Lang) => void }) | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [i18n, setI18n] = useState(() => { const v = makeI18n(initialLang()); applyToDocument(v); return v; });
  const setLang = (lang: Lang) => {
    const next = makeI18n(lang);
    try { localStorage.setItem(KEY, lang); } catch { /* preference only */ }
    applyToDocument(next);
    setI18n(next);
  };
  return <I18nContext value={{ ...i18n, setLang }}>{children}</I18nContext>;
}

export function useI18n() {
  const v = use(I18nContext);
  if (!v) throw new Error('useI18n must be used inside <I18nProvider>');
  return v;
}

/* Clinical text in the active language */
export function ageText(t: Messages, age: Age | null): string {
  if (!age) return '';
  if (age.years >= 1) return t.age.years(age.years);
  if (age.months >= 1) return t.age.months(age.months);
  return t.age.days(age.days);
}

export function schemeText(t: Messages, sc: Scheme) {
  const s = t.schemes[sc.key];
  return sc.ped
    ? { name: s.name, expected: `${sc.ped.sys[0]}–${sc.ped.sys[1]} / ${sc.ped.dia[0]}–${sc.ped.dia[1]} mmHg`, notes: [t.ref.pedNote] }
    : s;
}

export function refLabel(t: Messages, r: RefLine): string {
  const axis = r.axis === 'sys' ? t.refLine.sys : t.refLine.dia;
  if (r.kind === 'target') return `${t.refLine.target} ${axis} ${r.v}`;
  if (r.kind === 'max') return `${axis} ${t.refLine.max} ${r.v}`;
  return `${axis} ${r.v}`;
}
