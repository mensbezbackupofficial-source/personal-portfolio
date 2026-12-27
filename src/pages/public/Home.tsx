import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { CardList } from "./Cards";
import Hero from "./Hero";
import { useT } from "../../lib/prefs";
import { usePublishedProfile } from "../../lib/useContent";
const Head = ({ title, sub, to, all }: { title: string; sub: string; to: string; all: string }) => (
  <div className="mb-6 flex items-end justify-between gap-4"><div><h2 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h2><p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{sub}</p></div>
    <Link to={to} className="hidden shrink-0 items-center gap-1 text-sm font-medium text-indigo-600 hover:underline sm:flex dark:text-indigo-300">{all}<ArrowRight size={14} aria-hidden /></Link></div>);
export default function Home() {
  const T = useT(); const p = usePublishedProfile() ?? {};
  return (<div className="space-y-20 md:space-y-28">
    <Hero profile={p} />
    <section aria-labelledby="h-projects"><Head title={T.sections.projects} sub={T.sections.projectsSub} to="/projects" all={T.sections.viewAll} /><span id="h-projects" className="sr-only">{T.sections.projects}</span><CardList table="projects" limit={6} /></section>
    <section aria-labelledby="h-biz"><Head title={T.sections.businesses} sub={T.sections.businessesSub} to="/businesses" all={T.sections.viewAll} /><span id="h-biz" className="sr-only">{T.sections.businesses}</span><CardList table="businesses" limit={6} /></section>
    <section className="card relative overflow-hidden px-6 py-12 text-center md:py-16"><div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-br from-indigo-500/10 via-transparent to-sky-500/10" />
      <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{T.sections.contact}</h2><p className="mx-auto mt-2 max-w-md text-zinc-600 dark:text-zinc-400">{T.sections.contactSub}</p>
      <Link to="/contact" className="btn mt-6">{T.hero.cta2}<ArrowRight size={16} aria-hidden /></Link></section>
  </div>);
}
