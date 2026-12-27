import { CardList } from "./Cards";
import { useT } from "../../lib/prefs";
const Page = ({ title, sub, table }: { title: string; sub: string; table: "projects" | "businesses" }) => (
  <><header className="mb-8 max-w-2xl"><h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">{title}</h1><p className="mt-2 text-zinc-600 dark:text-zinc-400">{sub}</p></header><CardList table={table} /></>);
export const Projects = () => { const T = useT(); return <Page title={T.sections.projects} sub={T.sections.projectsSub} table="projects" />; };
export const Businesses = () => { const T = useT(); return <Page title={T.sections.businesses} sub={T.sections.businessesSub} table="businesses" />; };
