import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Moon, Sun, Languages, Menu, X } from "lucide-react";
import { usePrefs, useT } from "../lib/prefs";
const links = [["/", "home"], ["/projects", "projects"], ["/businesses", "businesses"], ["/contact", "contact"]] as const;
const titleKey = (p: string) => (p.startsWith("/projects") ? "projects" : p.startsWith("/businesses") ? "businesses" : p.startsWith("/contact") ? "contact" : "home") as "home" | "projects" | "businesses" | "contact";
export default function Layout() {
  const { lang, setLang, dark, toggleTheme } = usePrefs();
  const T = useT(); const { pathname } = useLocation(); const [open, setOpen] = useState(false);
  const admin = pathname.startsWith("/admin");
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (admin) { document.title = "Admin — Niloy Dewan"; return; }
    document.title = `${T.title[titleKey(pathname)]} — ${T.brand}`;
    document.querySelector('meta[name="description"]')?.setAttribute("content", T.meta);
  }, [pathname, lang, admin, T]);
  const cls = ({ isActive }: { isActive: boolean }) => `rounded-lg px-3 py-1.5 text-sm font-medium transition ${isActive ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300" : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"}`;
  const ctl = "grid h-9 place-items-center rounded-lg border border-zinc-300 px-2.5 text-sm transition hover:border-indigo-400 dark:border-white/15";
  return (<div className="flex min-h-screen flex-col">
    <a href="#main" onClick={e => { e.preventDefault(); document.getElementById("main")?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-3 focus:py-2 focus:text-white">{T.skip}</a>
    <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-white/70 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/60">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white shadow-md shadow-indigo-500/30">ND</span>{T.brand}</Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label={T.nav.main}>{links.map(([to, k]) => <NavLink key={to} to={to} end={to === "/"} className={cls}>{T.nav[k]}</NavLink>)}</nav>
        <div className="flex items-center gap-2">
          <button className={`${ctl} gap-1.5 grid-flow-col`} aria-label={T.ctl.langLabel} onClick={() => setLang(lang === "en" ? "bn" : "en")}><Languages size={16} aria-hidden />{T.ctl.lang}</button>
          <button className={`${ctl} w-9 px-0`} aria-label={dark ? T.ctl.themeDark : T.ctl.themeLight} onClick={toggleTheme}>{dark ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}</button>
          <button className={`${ctl} w-9 px-0 md:hidden`} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? T.nav.close : T.nav.open} onClick={() => setOpen(o => !o)}>{open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}</button>
        </div>
      </div>
      {open && <nav id="mobile-nav" aria-label={T.nav.main} className="mx-auto flex max-w-6xl flex-col gap-1 border-t border-zinc-200/70 px-4 py-3 md:hidden dark:border-white/10">{links.map(([to, k]) => <NavLink key={to} to={to} end={to === "/"} className={cls}>{T.nav[k]}</NavLink>)}</nav>}
    </header>
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 outline-none md:py-14"><Outlet /></main>
    {!admin && <footer className="border-t border-zinc-200/70 dark:border-white/10"><div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-zinc-500 sm:flex-row">
      <p>© {new Date().getFullYear()} {T.brand}. {T.footer.rights}</p><p>{T.footer.built}</p></div></footer>}
  </div>);
}
