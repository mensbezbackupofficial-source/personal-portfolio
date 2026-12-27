// Reusable Draft → Preview → Publish → Unpublish manager. A module = a Config; no per-module logic.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, EyeOff, Plus, Save, Trash2, Undo2, Upload } from "lucide-react";
import { ContentTable, Rec, createRecord, deleteRecord, errMsg, listRecords, listVersions, publishRecord, unpublishRecord, updateRecord } from "../../lib/adminData";
import { ItemCard } from "../public/Cards";
export type Field = { key: string; label: string; type: "text" | "textarea" | "select" | "url"; options?: string[]; suggestions?: string[]; required?: boolean };
export type Config = { table: ContentTable; singular: string; fields: Field[]; previewTable?: "projects" | "businesses" };
type Form = { slug: string; sort_order: string; is_featured: boolean; visibility: "public" | "private"; data: Record<string, string> };
const toForm = (c: Config, r?: Rec): Form => ({ slug: r?.slug ?? "", sort_order: String(r?.sort_order ?? 0), is_featured: r?.is_featured ?? false, visibility: r?.visibility ?? "public", data: Object.fromEntries(c.fields.map(f => [f.key, String(r?.draft_data?.[f.key] ?? "")])) });
const toDraft = (c: Config, base: Record<string, any>, f: Form) => { const d = { ...base }; c.fields.forEach(x => { const v = f.data[x.key].trim(); if (v) d[x.key] = v; else delete d[x.key]; }); return d; };
const badge: Record<string, string> = { draft: "bg-amber-500/15 text-amber-500", published: "bg-emerald-500/15 text-emerald-500", unpublished: "bg-zinc-500/20 text-zinc-400", archived: "bg-zinc-500/20 text-zinc-400" };
export default function ContentManager({ config: c }: { config: Config }) {
  const [rows, setRows] = useState<Rec[] | null>(null); const [err, setErr] = useState(""); const [q, setQ] = useState(""); const [fs, setFs] = useState("all");
  const [sel, setSel] = useState<string | null>(null); // record id | "new" | null
  const [form, setForm] = useState<Form>(toForm(c)); const [prev, setPrev] = useState(false); const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [vers, setVers] = useState<{ version: number; published_at: string }[]>([]);
  const rec = useMemo(() => rows?.find(r => r.id === sel), [rows, sel]);
  const base = useMemo(() => toForm(c, rec), [c, rec]);
  const dirtyDraft = sel !== null && JSON.stringify({ d: form.data, s: sel === "new" ? form.slug : "" }) !== JSON.stringify({ d: base.data, s: "" });
  const dirtySet = sel !== null && sel !== "new" && (form.sort_order !== base.sort_order || form.is_featured !== base.is_featured || form.visibility !== base.visibility);
  const dirty = dirtyDraft || dirtySet || (sel === "new" && !!form.slug);
  const load = useCallback(() => Promise.resolve(listRecords(c.table)).then(setRows).catch((e: unknown) => setErr(errMsg(e))), [c.table]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (sel && sel !== "new") Promise.resolve(listVersions(c.table, sel)).then(setVers).catch(() => setVers([])); else setVers([]); }, [c.table, sel, rec?.version]);
  useEffect(() => { if (!dirty) return; const h = (e: BeforeUnloadEvent) => { e.preventDefault(); }; window.addEventListener("beforeunload", h); return () => window.removeEventListener("beforeunload", h); }, [dirty]);
  const open = (id: string | null) => { if (dirty && !confirm("You have unsaved changes. Discard them?")) return; setSel(id); setPrev(false); setMsg(null); setForm(toForm(c, rows?.find(r => r.id === id))); };
  const replace = (r: Rec) => setRows(rs => rs && rs.map(x => x.id === r.id ? r : x));
  const run = async (fn: () => Promise<void>, ok: string) => { setBusy(true); setMsg(null); try { await fn(); setMsg({ ok: true, t: ok }); } catch (e) { setMsg({ ok: false, t: errMsg(e) }); } setBusy(false); };
  const validate = () => {
    if (sel === "new" && !/^[a-z0-9-]+$/.test(form.slug)) return "Slug must use lowercase letters, numbers and hyphens only.";
    for (const f of c.fields) { const v = form.data[f.key].trim(); if (f.required && !v) return `${f.label} is required.`; if (f.type === "url" && v && !/^https?:\/\//i.test(v)) return `${f.label} must start with http:// or https://`; }
    if (!Number.isInteger(Number(form.sort_order))) return "Display order must be a whole number."; return "";
  };
  const save = () => { const v = validate(); if (v) return setMsg({ ok: false, t: v }); run(async () => {
    if (sel === "new") { const r = await createRecord(c.table, { slug: form.slug, draft_data: toDraft(c, {}, form), sort_order: Number(form.sort_order), is_featured: form.is_featured, visibility: form.visibility }); setRows(rs => [r, ...(rs ?? [])]); setSel(r.id); setForm(toForm(c, r)); }
    else if (rec) { const r = await updateRecord(c.table, rec.id, { draft_data: toDraft(c, rec.draft_data, form) }); replace(r); setForm(f => ({ ...toForm(c, r), sort_order: f.sort_order, is_featured: f.is_featured, visibility: f.visibility })); } }, "Draft saved. The public site is unchanged."); };
  const applyLive = () => rec && run(async () => { const v = validate(); if (v) throw new Error(v); const r = await updateRecord(c.table, rec.id, { sort_order: Number(form.sort_order), is_featured: form.is_featured, visibility: form.visibility }); replace(r); setForm(f => ({ ...f, ...toForm(c, r), data: f.data })); }, "Live settings applied.");
  const refetch = async () => { const r = (await listRecords(c.table)); setRows(r); const x = r.find(y => y.id === sel); if (x) setForm(f => ({ ...f, data: toForm(c, x).data })); };
  const publish = () => { if (!rec) return; if (!confirm(`Publish "${rec.draft_data.title_en || rec.slug}" to the public website?`)) return; run(async () => { await publishRecord(c.table, rec.id); await refetch(); }, "Published."); };
  const unpublish = () => { if (rec && confirm("Hide this from the public website? Its data is kept and can be republished.")) run(async () => { await unpublishRecord(c.table, rec.id); await refetch(); }, "Unpublished. Data kept."); };
  const del = () => { if (rec && confirm(`Permanently delete "${rec.slug}"? This cannot be undone${rec.status === "published" ? " and removes it from the public site" : ""}.`)) run(async () => { await deleteRecord(c.table, rec.id); setRows(rs => rs && rs.filter(x => x.id !== rec.id)); setSel(null); setForm(toForm(c)); }, "Deleted."); };
  if (err) return <p role="alert" className="text-red-500">{err}</p>;
  if (!rows) return <p role="status">Loading…</p>;
  const shown = rows.filter(r => (fs === "all" || r.status === fs) && (`${r.slug} ${r.draft_data.title_en ?? ""}`.toLowerCase().includes(q.toLowerCase())));
  const differs = !!rec?.published_data && JSON.stringify(rec.published_data) !== JSON.stringify(rec.draft_data);
  const lbl = "mb-1 block text-xs font-medium opacity-70";
  return (<div className="grid gap-6 lg:grid-cols-[280px_1fr]">
    <div className="space-y-3">
      <div className="flex gap-2"><input aria-label="Search" className="input" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} /><select aria-label="Filter by status" className="input !w-auto" value={fs} onChange={e => setFs(e.target.value)}>{["all", "draft", "published", "unpublished"].map(s => <option key={s}>{s}</option>)}</select></div>
      <button className="btn w-full" onClick={() => open("new")}><Plus size={16} aria-hidden />New {c.singular}</button>
      {!rows.length ? <p className="text-sm opacity-60">No {c.singular}s yet.</p> : !shown.length ? <p className="text-sm opacity-60">No matches.</p> :
        <ul className="space-y-2">{shown.map(r => <li key={r.id}><button onClick={() => open(r.id)} className={`card w-full !p-3 text-left ${sel === r.id ? "!border-indigo-500" : ""}`}><span className="block font-medium">{r.draft_data.title_en || r.slug}</span><span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs ${badge[r.status]}`}>{r.status}</span></button></li>)}</ul>}
    </div>
    <div>{sel === null ? <p className="card text-sm opacity-70">Select a {c.singular} or create a new one.</p> : (
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{sel === "new" ? `New ${c.singular}` : form.data.title_en || rec?.slug}</h2>
          {rec && <span className={`rounded-full px-2 py-0.5 text-xs ${badge[rec.status]}`}>{rec.status}{rec.version ? ` · v${rec.version}` : ""}</span>}
          {differs && <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-xs text-sky-500">Draft differs from live</span>}{dirty && <span className="text-xs text-amber-500">Unsaved changes</span>}</div>
        <div><label className={lbl} htmlFor="f-slug">Slug {sel !== "new" && "(fixed after creation)"}</label><input id="f-slug" className="input" disabled={sel !== "new"} value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} /></div>
        <div className="grid gap-4 sm:grid-cols-2">{c.fields.map(f => <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : ""}><label className={lbl} htmlFor={`f-${f.key}`}>{f.label}{f.required && " *"}</label>
          {f.type === "textarea" ? <textarea id={`f-${f.key}`} className="input h-24" value={form.data[f.key]} onChange={e => setForm({ ...form, data: { ...form.data, [f.key]: e.target.value } })} /> :
            f.type === "select" ? <select id={`f-${f.key}`} className="input" value={form.data[f.key]} onChange={e => setForm({ ...form, data: { ...form.data, [f.key]: e.target.value } })}><option value="">—</option>{f.options!.map(o => <option key={o}>{o}</option>)}</select> :
              <><input id={`f-${f.key}`} list={f.suggestions ? `dl-${f.key}` : undefined} className="input" type={f.type === "url" ? "url" : "text"} value={form.data[f.key]} onChange={e => setForm({ ...form, data: { ...form.data, [f.key]: e.target.value } })} />{f.suggestions && <datalist id={`dl-${f.key}`}>{f.suggestions.map(o => <option key={o} value={o} />)}</datalist>}</>}</div>)}</div>
        <fieldset className="rounded-xl border border-amber-500/30 p-3"><legend className="px-1 text-xs text-amber-500">Live settings — apply to the public site immediately if published</legend>
          <div className="flex flex-wrap items-end gap-4 text-sm"><div><label className={lbl} htmlFor="f-order">Display order</label><input id="f-order" className="input !w-24" inputMode="numeric" value={form.sort_order} onChange={e => setForm({ ...form, sort_order: e.target.value })} /></div>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.is_featured} onChange={e => setForm({ ...form, is_featured: e.target.checked })} />Featured</label>
            <div><label className={lbl} htmlFor="f-vis">Visibility</label><select id="f-vis" className="input" value={form.visibility} onChange={e => setForm({ ...form, visibility: e.target.value as any })}><option>public</option><option>private</option></select></div>
            {sel !== "new" && <button className="btn-ghost" disabled={busy || !dirtySet} onClick={applyLive}>Apply live settings</button>}</div></fieldset>
        {prev && <div><p className="mb-2 text-xs text-sky-500">Preview of the DRAFT (exactly as visitors would see it once published; not public).</p><ul className="max-w-sm"><ItemCard r={toDraft(c, rec?.draft_data ?? {}, form)} table={c.previewTable ?? "projects"} /></ul></div>}
        {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"}`}>{msg.t}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={busy || (!dirtyDraft && sel !== "new")} onClick={save}><Save size={16} aria-hidden />Save draft</button>
          <button className="btn-ghost" onClick={() => setPrev(p => !p)}>{prev ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}Preview</button>
          {rec && <button className="btn-ghost" disabled={busy || dirtyDraft || !form.data.title_en?.trim() || (rec.status === "published" && !differs)} title={dirtyDraft ? "Save the draft first" : undefined} onClick={publish}><Upload size={16} aria-hidden />{rec.status === "published" ? "Publish changes" : "Publish"}</button>}
          {rec?.status === "published" && <button className="btn-ghost" disabled={busy} onClick={unpublish}><Undo2 size={16} aria-hidden />Unpublish</button>}
          {rec && <button className="btn-ghost !text-red-500" disabled={busy} onClick={del}><Trash2 size={16} aria-hidden />Delete</button>}</div>
        {!!vers.length && <details className="text-xs opacity-80"><summary className="cursor-pointer">Publication history ({vers.length})</summary><ul className="mt-1 space-y-0.5">{vers.map(v => <li key={v.version}>v{v.version} — {new Date(v.published_at).toLocaleString()}</li>)}</ul></details>}
      </div>)}</div></div>);
}
