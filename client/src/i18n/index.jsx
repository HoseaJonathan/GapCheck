import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './en.js';
import id from './id.js';
import { translateDeep, translateText } from './content.js';

/*
 * App-wide display language. One provider at the root, one dictionary per language,
 * and a `t(key, params)` lookup. The choice is a purely client-side view setting:
 * it is kept in localStorage, never sent to the API, and changing it re-renders from
 * data already loaded (no request is made). English is the default for new visitors.
 *
 * Server-written prose (diagnostic headlines, module bodies, path reasons) arrives in
 * Indonesian and is shown as received; only UI text lives in these dictionaries.
 */
export const LANGS = ['en', 'id'];
const DICTS = { en, id };
const STORAGE_KEY = 'gc_lang';

function initialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch { /* storage blocked: fall back to the default */ }
  return 'en';
}

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLang);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = useCallback((next) => {
    if (!LANGS.includes(next)) return;
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* not persisted, still applied */ }
    setLangState(next);
  }, []);

  const value = useMemo(() => {
    const dict = DICTS[lang];
    // Unknown keys fall back to English, then to the key itself, so a gap is visible but never crashes.
    const t = (key, params) => {
      const raw = dict[key] ?? en[key] ?? key;
      return params ? raw.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? `{${k}}`) : raw;
    };
    // tc: translate text/data that the server wrote (module material, questions, generated sentences).
    const tc = (value) => translateDeep(value, lang);
    return { lang, setLang, t, tc, tcText: (s) => translateText(lang, s) };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
