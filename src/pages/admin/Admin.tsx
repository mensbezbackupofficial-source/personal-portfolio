import { useState } from "react";
import { supabaseConfigured } from "../../lib/supabase";
import { useAdminAuth } from "../../lib/adminAuth";
import Dashboard from "./Dashboard";
import ContentManager from "./ContentManager";
import ContactSubmissions from "./ContactSubmissions";
import ProfileEditor from "./ProfileEditor";
import MediaLibrary from "./MediaLibrary";
import { projectsConfig } from "./modules";
const MODULES = ["Dashboard","Profile","About Me","Skills","Websites & Apps","Projects","Businesses","Ventures","Experiments","Creative Works","Journey","Contact Submissions","Media Library","Navigation","SEO","Appearance","Languages","AI Assistant","AI Provider & API","Settings"];
const LIVE: Record<string, (go: (m: string) => void) => JSX.Element> = { Dashboard: go => <Dashboard go={go} />, Projects: () => <ContentManager key="projects" config={projectsConfig} />, "Contact Submissions": () => <ContactSubmissions />, Profile: () => <ProfileEditor />, "Media Library": () => <MediaLibrary /> };
export default function Admin() {
  const { state, signIn, signOut, recheck } = useAdminAuth();
  const [cred, setCred] = useState({ email: "", password: "" }); const [msg, setMsg] = useState(""); const [active, setActive] = useState(MODULES[0]);
  if (!supabaseConfigured) return <div className="card mx-auto max-w-md"><h1 className="font-semibold">Admin unavailable</h1><p className="mt-2 text-sm opacity-70">Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.</p></div>;
  if (state === "loading") return <p role="status">Loading…</p>;
  if (state === "error") return <div className="card mx-auto max-w-md space-y-3" role="alert"><p>Could not verify admin access. Check your connection.</p><button className="btn" onClick={recheck}>Retry</button></div>;
  if (state !== "in") return (<form className="card mx-auto max-w-sm space-y-3" onSubmit={async e => { e.preventDefault(); setMsg((await signIn(cred.email, cred.password)) ? "" : "Login failed"); }}>
    <h1 className="text-xl font-semibold">Admin login</h1>
    <input aria-label="Email" className="input" type="email" autoComplete="username" placeholder="email" value={cred.email} onChange={e => setCred({ ...cred, email: e.target.value })} />
    <input aria-label="Password" className="input" type="password" autoComplete="current-password" placeholder="password" value={cred.password} onChange={e => setCred({ ...cred, password: e.target.value })} />
    <button className="btn">Sign in</button>
    {state === "denied" && <p className="text-sm text-red-500" role="alert">This account is not an authorized admin.</p>}{msg && <p className="text-sm text-red-500" role="alert">{msg}</p>}
    {state === "denied" && <button type="button" className="text-xs opacity-60" onClick={signOut}>Sign out</button>}</form>);
  return (<div className="grid gap-6 md:grid-cols-[220px_1fr]">
    <aside className="card h-fit"><ul className="space-y-1 text-sm">{MODULES.map(m => <li key={m}><button onClick={() => setActive(m)} aria-current={active === m} className={`w-full rounded px-2 py-1 text-left ${active === m ? "bg-indigo-500/15 text-indigo-400" : "opacity-70"}`}>{m}{LIVE[m] ? "" : " ·"}</button></li>)}</ul>
      <p className="mt-3 text-xs opacity-50">· = coming next</p><button className="mt-3 text-xs opacity-60" onClick={signOut}>Sign out</button></aside>
    <section className="min-w-0">{LIVE[active] ? LIVE[active](setActive) : <div className="card"><h1 className="text-xl font-semibold">{active}</h1><p className="mt-2 text-sm opacity-70">This module is not built yet.</p></div>}</section></div>);
}
