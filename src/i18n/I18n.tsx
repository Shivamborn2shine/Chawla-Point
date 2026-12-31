import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LANGS, isLang, type Lang, type Text } from './lang';

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (x: Text) => string };
const C = createContext<Ctx>(null!);
const KEY = 'dmp-lang';

const initial = (): Lang => {
  try { const v = localStorage.getItem(KEY); if (isLang(v)) return v; } catch { /* storage blocked */ }
  return navigator.language?.startsWith('hi') ? 'hi' : 'en';
};

export function I18n({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initial);
  useEffect(() => {
    document.documentElement.lang = LANGS.find((x) => x.id === lang)!.html;
    try { localStorage.setItem(KEY, lang); } catch { /* storage blocked */ }
  }, [lang]);
  const value = useMemo<Ctx>(() => ({ lang, setLang, t: (x) => x[lang] }), [lang]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
export const useI18n = () => useContext(C);
