import { Link } from "react-router-dom";
import { ArrowRight, MapPin, Mail } from "lucide-react";
import { usePrefs, useT, t } from "../../lib/prefs";
/** Public hero. `profile` is published profile data (or, in Admin Preview, the draft). Missing fields fall back to translated defaults. */
export default function Hero({ profile: p }: { profile: Record<string, any> }) {
  const T = useT(); const { lang } = usePrefs();
  const name: string = (p.name || T.brand).trim(); const [first, ...rest] = name.split(/\s+/);
  const headline = t(p, "headline", lang) || T.hero.headline; const intro = t(p, "intro", lang) || T.hero.intro;
  const location = t(p, "location", lang) || T.hero.location;
  const img = typeof p.profile_image_url === "string" && /^https:\/\//i.test(p.profile_image_url) ? p.profile_image_url : "";
  return (
    <section className="relative grid items-center gap-12 lg:grid-cols-[1.15fr_.85fr]">
      <div aria-hidden className="grid-bg pointer-events-none absolute inset-x-[-10%] top-[-3rem] -z-10 h-[34rem]" />
      <div className="rise">
        <p className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden />{T.hero.eyebrow}</p>
        <h1 className="mt-5 text-5xl font-extrabold tracking-tight sm:text-6xl">{rest.length ? <>{first} <span className="gradient-text">{rest.join(" ")}</span></> : <span className="gradient-text">{first}</span>}</h1>
        <ul className="mt-5 flex flex-wrap gap-2" aria-label={T.identities.join(", ")}>{T.identities.map(i => <li key={i} className="rounded-full border border-zinc-300 px-3 py-1 text-sm dark:border-white/15">{i}</li>)}</ul>
        <p className="mt-7 max-w-xl text-2xl font-semibold leading-snug tracking-tight md:text-3xl">{headline}</p>
        <p className="mt-4 max-w-xl leading-relaxed text-zinc-600 dark:text-zinc-400">{intro}</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link to="/projects" className="btn">{T.hero.cta1}<ArrowRight size={16} aria-hidden /></Link><Link to="/contact" className="btn-ghost"><Mail size={16} aria-hidden />{T.hero.cta2}</Link></div>
        <p className="mt-6 flex items-center gap-1.5 text-sm text-zinc-500"><MapPin size={14} aria-hidden />{location}</p>
      </div>
      <div className="relative mx-auto hidden h-80 w-full max-w-sm lg:block" style={{ perspective: "1000px" }}>
        <div aria-hidden={!img} className="float absolute inset-0" style={{ transform: "rotateY(-18deg) rotateX(8deg)", transformStyle: "preserve-3d" }}>
          <div aria-hidden className="absolute inset-6 translate-x-8 translate-y-8 rounded-3xl border border-violet-400/20 bg-violet-500/10" />
          <div aria-hidden className="absolute inset-6 translate-x-4 translate-y-4 rounded-3xl border border-sky-400/20 bg-sky-500/10" />
          <div className="absolute inset-6 grid place-items-center overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-br from-indigo-500 to-violet-700 shadow-2xl shadow-indigo-600/30">
            {img ? <img src={img} alt={name} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : <span aria-hidden className="text-7xl font-black tracking-tighter text-white/95">{name.split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase()}</span>}
          </div>
        </div></div>
    </section>);
}
