/**
 * Minimal i18n. The French text written in the code is the key; ui.de.json / ui.en.json map it to German / English.
 * A string missing from a dictionary falls back to French (and is listed by `npm run i18n:check`).
 * Placeholders: t('{n} leçons', { n: 3 }).
 * Official terms of the Code stay in English in every language (they are the FIG terms).
 */
import de from './ui.de.json';
import en from './ui.en.json';

export type Lang = 'fr' | 'de' | 'en';
export const LANGS: { id: Lang; label: string; flag: string }[] = [
  { id: 'fr', label: 'Français', flag: 'FR' },
  { id: 'de', label: 'Deutsch', flag: 'DE' },
  { id: 'en', label: 'English', flag: 'EN' },
];
const DICTS: Record<Lang, Record<string, string>> = { fr: {}, de, en };
const KEY = 'rg-lang';

function initialLang(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'fr' || v === 'de' || v === 'en') return v;
  } catch { /* storage unavailable */ }
  // First launch: English (Léa's choice, 2026-11-29). The choice made with the FR/DE/EN buttons is remembered.
  return 'en';
}

let current: Lang = initialLang();
if (typeof document !== 'undefined') document.documentElement.lang = current;
const listeners = new Set<(l: Lang) => void>();

export const getLang = () => current;
export function setLang(l: Lang) {
  current = l;
  try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
  if (typeof document !== 'undefined') document.documentElement.lang = l;
  listeners.forEach((f) => f(l));
}
export function onLangChange(f: (l: Lang) => void) { listeners.add(f); return () => { listeners.delete(f); }; }

export function t(fr: string, vars?: Record<string, string | number>): string {
  const s = current === 'fr' ? fr : DICTS[current][fr] ?? fr;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
}

/** Locale for numbers and dates. */
export const locale = () => ({ fr: 'fr-CH', de: 'de-CH', en: 'en-GB' })[current];
