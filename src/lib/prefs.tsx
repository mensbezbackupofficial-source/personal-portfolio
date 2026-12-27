import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { dict, Lang } from "./i18n";
export type { Lang };
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; dark: boolean; toggleTheme: () => void }>(null!);
export const usePrefs = () => useContext(Ctx);
/** All UI strings: const T = useT(); T.nav.home */
export const useT = () => dict[useContext(Ctx).lang];
export function PrefsProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem("lang") as Lang) === "bn" ? "bn" : "en");
  const [dark, setDark] = useState(() => localStorage.getItem("theme") !== "light");
  useEffect(() => { localStorage.setItem("lang", lang); document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { localStorage.setItem("theme", dark ? "dark" : "light"); document.documentElement.classList.toggle("dark", dark); }, [dark]);
  return <Ctx.Provider value={{ lang, setLang, dark, toggleTheme: () => setDark(d => !d) }}>{children}</Ctx.Provider>;
}
/** Pick the localized DB field with fallback to the other language. */
export const t = (d: Record<string, any>, field: string, lang: Lang) => d?.[`${field}_${lang}`] || d?.[`${field}_en`] || d?.[`${field}_bn`] || "";
