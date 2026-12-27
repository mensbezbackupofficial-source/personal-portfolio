import { ArrowUpRight, Boxes, Briefcase } from "lucide-react";
import { usePublished } from "../../lib/useContent";
import { usePrefs, useT, t } from "../../lib/prefs";
import { tr } from "../../lib/i18n";
const dot = (s: string) => /run|complete|সম্পন্ন|চলমান/i.test(s) ? "bg-emerald-400" : /plan|research|develop|পরিকল্পনা|গবেষণা/i.test(s) ? "bg-amber-400" : /hold|স্থগিত/i.test(s) ? "bg-zinc-400" : "bg-indigo-400";
/** One public card. Also used by Admin Preview so the preview is exactly what visitors will see. */
export function ItemCard({ r, table = "projects" }: { r: Record<string, any>; table?: "projects" | "businesses" }) {
  const { lang } = usePrefs(); const T = useT(); const Icon = table === "projects" ? Boxes : Briefcase;
  const status = tr(T.status, r.status); const type = tr(T.type, r.type); const role = tr(T.roles, r.role);
  return (<li className="card card-hover group flex list-none flex-col">
    <div className="flex items-start justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-500/10 text-indigo-500 dark:text-indigo-300"><Icon size={18} aria-hidden /></span>
      <ArrowUpRight size={16} aria-hidden className="text-zinc-400 transition group-hover:text-indigo-500" /></div>
    <h3 className="mt-4 text-lg font-semibold tracking-tight">{t(r, "title", lang)}</h3>
    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{t(r, "summary", lang)}</p>
    <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
      {status && <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-2.5 py-1 dark:border-white/10"><span className={`h-1.5 w-1.5 rounded-full ${dot(status)}`} aria-hidden /><span className="sr-only">{T.card.status}: </span>{status}</span>}
      {type && <span className="rounded-full bg-indigo-500/10 px-2.5 py-1 text-indigo-600 dark:text-indigo-300"><span className="sr-only">{T.card.type}: </span>{type}</span>}
      {role && <span className="rounded-full bg-zinc-500/10 px-2.5 py-1"><span className="sr-only">{T.card.role}: </span>{role}</span>}
    </div></li>);
}
export function CardList({ table, limit }: { table: "projects" | "businesses"; limit?: number }) {
  const { rows, loading, error, usingFallback } = usePublished(table);
  const T = useT(); const Icon = table === "projects" ? Boxes : Briefcase;
  if (loading) return <div role="status" aria-label={T.state.loading} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map(i => <div key={i} className="card h-40 animate-pulse" />)}</div>;
  if (error) return <div role="alert" className="card text-sm text-red-500">{T.state.error}</div>;
  const list = limit ? rows.slice(0, limit) : rows;
  return (<>
    {usingFallback && <p className="mb-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-600 dark:text-amber-400">{T.state.dev}</p>}
    {!list.length ? (
      <div className="card grid place-items-center gap-3 px-6 py-14 text-center"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-500/10 text-indigo-500"><Icon aria-hidden /></span>
        <h3 className="font-semibold">{T.empty.title}</h3><p className="max-w-sm text-sm text-zinc-500 dark:text-zinc-400">{T.empty[table]}</p></div>
    ) : <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map(r => <ItemCard key={r.slug} r={r} table={table} />)}</ul>}
  </>);
}
