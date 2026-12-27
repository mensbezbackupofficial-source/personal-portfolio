import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { CONTENT_TABLES, ContentTable, errMsg, logErr } from "../../lib/adminData";
const LABEL: Record<ContentTable, string> = { projects: "Projects", businesses: "Businesses", ventures: "Ventures", experiments: "Experiments", creative_works: "Creative Works", timeline_entries: "Journey", skills: "Skills" };
type Row = { slug: string; status: string; updated_at: string; title: string | null };
type Data = { tables: Record<string, { rows?: Row[]; error?: string }>; contact?: { total: number; unread: number; latest: { id: string; name: string; subject: string; created_at: string }[]; error?: string } };
export default function Dashboard({ go }: { go: (m: string) => void }) {
  const [d, setD] = useState<Data | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const db = supabase!;
      const tabs = await Promise.all(CONTENT_TABLES.map(async t => {
        const r = await db.from(t).select("slug,status,updated_at,title:draft_data->>title_en,name:draft_data->>name_en").order("updated_at", { ascending: false });
        return [t, r.error ? (logErr(`dashboard ${t}`, r.error), { error: errMsg(r.error) }) : { rows: (r.data as any[]).map(x => ({ ...x, title: x.title ?? x.name })) as Row[] }] as const;
      }));
      // Plain GET queries (not HEAD) so a failure returns the real code/message. limit(1) keeps payloads tiny; counts come from Content-Range.
      const [tot, unr, lat] = await Promise.all([
        db.from("contact_submissions").select("id", { count: "exact" }).limit(1),
        db.from("contact_submissions").select("id", { count: "exact" }).eq("is_read", false).limit(1),
        db.from("contact_submissions").select("id,name,subject,created_at").order("created_at", { ascending: false }).limit(3)]);
      const err = tot.error || unr.error || lat.error;
      if (err) logErr("dashboard contact_submissions", err);
      if (live) setD({ tables: Object.fromEntries(tabs), contact: err ? { total: 0, unread: 0, latest: [], error: errMsg(err) } : { total: tot.count ?? 0, unread: unr.count ?? 0, latest: lat.data as any } });
    })().catch(e => live && setD({ tables: Object.fromEntries(CONTENT_TABLES.map(t => [t, { error: errMsg(e) }])) }));
    return () => { live = false; };
  }, []);
  if (!d) return <p role="status">Loading…</p>;
  const all = CONTENT_TABLES.flatMap(t => (d.tables[t].rows ?? []).map(r => ({ ...r, t })));
  const n = (s: string) => all.filter(r => r.status === s).length;
  const recent = [...all].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 6);
  const stat = (label: string, v: number | string) => <div className="card"><p className="text-xs text-zinc-500">{label}</p><p className="mt-1 text-2xl font-bold">{v}</p></div>;
  return (<div className="space-y-8">
    <h1 className="text-xl font-semibold">Dashboard</h1>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{stat("Total records", all.length)}{stat("Draft", n("draft"))}{stat("Published", n("published"))}{stat("Unpublished", n("unpublished"))}</div>
    <section><h2 className="mb-2 text-sm font-semibold opacity-70">Content by module</h2>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs opacity-60"><tr><th className="py-1">Module</th><th>Total</th><th>Draft</th><th>Published</th><th>Unpublished</th></tr></thead><tbody>
        {CONTENT_TABLES.map(t => { const x = d.tables[t]; const r = x.rows ?? []; const c = (s: string) => r.filter(y => y.status === s).length;
          return <tr key={t} className="border-t border-zinc-200 dark:border-white/10"><td className="py-2"><button className="text-indigo-500 hover:underline" onClick={() => go(LABEL[t])}>{LABEL[t]}</button></td>
            {x.error ? <td colSpan={4} className="text-red-500" role="alert">{x.error}</td> : <><td>{r.length}</td><td>{c("draft")}</td><td>{c("published")}</td><td>{c("unpublished")}</td></>}</tr>; })}</tbody></table></div></section>
    <div className="grid gap-6 md:grid-cols-2">
      <section><h2 className="mb-2 text-sm font-semibold opacity-70">Recent activity</h2>
        {!recent.length ? <p className="text-sm opacity-60">No content yet.</p> : <ul className="space-y-2 text-sm">{recent.map(r => <li key={r.t + r.slug} className="card flex justify-between gap-3 !p-3"><span>{r.title || r.slug} <span className="opacity-50">· {LABEL[r.t]}</span></span><span className="shrink-0 opacity-60">{r.status} · {new Date(r.updated_at).toLocaleString()}</span></li>)}</ul>}</section>
      <section><h2 className="mb-2 text-sm font-semibold opacity-70">Contact submissions</h2>
        {d.contact?.error ? <p className="text-sm text-red-500" role="alert">{d.contact.error}</p> : <>
          <p className="text-sm">{d.contact?.total} total · <b>{d.contact?.unread}</b> unread</p>
          <ul className="mt-2 space-y-2 text-sm">{d.contact?.latest.map(m => <li key={m.id} className="card !p-3"><b>{m.name}</b> — {m.subject}<br /><span className="opacity-60">{new Date(m.created_at).toLocaleString()}</span></li>)}</ul></>}
        <button className="btn-ghost mt-3" onClick={() => go("Contact Submissions")}>Open inbox</button></section></div></div>);
}
