import { useEffect, useMemo, useRef, useState } from "react";
import { Archive, ArchiveRestore, ArrowLeft, ChevronLeft, ChevronRight, Inbox, Mail, MailOpen, Reply, Search, Trash2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { errMsg, logErr } from "../../lib/adminData";
import { PAGE_SIZE, SubFilter, Submission, makeContactApi } from "../../lib/contactApi";
const FILTERS: { key: SubFilter; label: string }[] = [{ key: "all", label: "All" }, { key: "unread", label: "Unread" }, { key: "read", label: "Read" }, { key: "archived", label: "Archived" }];
const fmt = (s: string) => new Date(s).toLocaleString();
function Confirm({ title, body, label, busy, onYes, onNo }: { title: string; body: string; label: string; busy: boolean; onYes: () => void; onNo: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current?.focus(); const k = (e: KeyboardEvent) => e.key === "Escape" && onNo(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onNo]);
  return (<div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onNo}>
    <div role="dialog" aria-modal="true" aria-labelledby="cd-title" className="card w-full max-w-sm !bg-white dark:!bg-zinc-900" onClick={e => e.stopPropagation()}>
      <h2 id="cd-title" className="font-semibold">{title}</h2><p className="mt-2 text-sm opacity-70">{body}</p>
      <div className="mt-5 flex justify-end gap-2"><button ref={ref} className="btn-ghost" onClick={onNo} disabled={busy}>Cancel</button><button className="btn !bg-red-600 hover:!bg-red-500" onClick={onYes} disabled={busy}>{busy ? "Deleting…" : label}</button></div></div></div>);
}
export default function ContactSubmissions() {
  const api = useMemo(() => makeContactApi(supabase!), []);
  const [filter, setFilter] = useState<SubFilter>("all"); const [qIn, setQIn] = useState(""); const [q, setQ] = useState(""); const [page, setPage] = useState(0);
  const [rows, setRows] = useState<Submission[]>([]); const [count, setCount] = useState(0); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const [sel, setSel] = useState<Submission | null>(null); const [busy, setBusy] = useState(false); const [askDel, setAskDel] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; t: string } | null>(null); const [tick, setTick] = useState(0); const req = useRef(0);
  useEffect(() => { const h = setTimeout(() => { setQ(qIn.trim()); setPage(0); }, 300); return () => clearTimeout(h); }, [qIn]);
  useEffect(() => {
    const id = ++req.current; setLoading(true);
    api.list(filter, q, page).then(r => {
      if (id !== req.current) return; // ignore stale responses
      if (!r.rows.length && page > 0) { setPage(r.count > 0 ? Math.ceil(r.count / PAGE_SIZE) - 1 : 0); return; }
      setRows(r.rows); setCount(r.count); setError(""); setLoading(false);
    }).catch(e => { if (id !== req.current) return; logErr("contact list", e); setError(errMsg(e)); setLoading(false); });
  }, [api, filter, q, page, tick]);
  useEffect(() => { if (!toast) return; const h = setTimeout(() => setToast(null), 4000); return () => clearTimeout(h); }, [toast]);
  const act = async (fn: (s: Submission) => Promise<void>, ok: string) => {
    if (busy || !sel) return; setBusy(true);
    try { await fn(sel); setToast({ ok: true, t: ok }); } catch (e) { logErr("contact action", e); setToast({ ok: false, t: errMsg(e) }); }
    setAskDel(false); setBusy(false); setTick(t => t + 1); // always refresh so the list/pagination reflect the database
  };
  const flag = (patch: { is_read?: boolean; is_archived?: boolean }, ok: string) => act(async s => setSel(await api.update(s.id, patch)), ok);
  const remove = () => act(async s => { await api.remove(s.id); setSel(null); }, "Message deleted.");
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE)); const from = count ? page * PAGE_SIZE + 1 : 0; const to = Math.min(count, (page + 1) * PAGE_SIZE);
  const pick = (f: SubFilter) => { setFilter(f); setPage(0); };
  return (<div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-xl font-semibold">Contact Submissions</h1>
      <div className="relative w-full sm:w-72"><Search size={15} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
        <input aria-label="Search by name, email or message" className="input !pl-9" placeholder="Search name, email, message…" value={qIn} onChange={e => setQIn(e.target.value)} /></div></div>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">{FILTERS.map(f => <button key={f.key} aria-pressed={filter === f.key} onClick={() => pick(f.key)} className={`rounded-full border px-3 py-1 text-sm transition ${filter === f.key ? "border-indigo-500 bg-indigo-500/15 text-indigo-400" : "border-zinc-300 opacity-80 hover:opacity-100 dark:border-white/15"}`}>{f.label}</button>)}</div>
    {toast && <p role={toast.ok ? "status" : "alert"} className={`rounded-lg px-3 py-2 text-sm ${toast.ok ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"}`}>{toast.t}</p>}
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <div className={sel ? "hidden lg:block" : ""}>
        {error ? <div role="alert" className="card space-y-2 text-sm text-red-500"><p>{error}</p><button className="btn-ghost" onClick={() => setTick(t => t + 1)}>Retry</button></div>
          : loading && !rows.length ? <div role="status" aria-label="Loading" className="space-y-2">{[0, 1, 2, 3].map(i => <div key={i} className="card h-16 animate-pulse" />)}</div>
          : !rows.length ? <div className="card grid place-items-center gap-2 py-12 text-center"><Inbox className="opacity-50" aria-hidden /><p className="text-sm opacity-70">{q || filter !== "all" ? "No messages match your search or filter." : "No messages yet."}</p></div>
          : <ul className={`space-y-2 transition-opacity ${loading ? "opacity-60" : ""}`}>{rows.map(r => <li key={r.id}>
              <button onClick={() => setSel(r)} aria-current={sel?.id === r.id} className={`card w-full !p-3 text-left ${sel?.id === r.id ? "!border-indigo-500" : ""}`}>
                <span className="flex items-center gap-2">{!r.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-indigo-500" aria-label="Unread" />}
                  <span className={`truncate ${r.is_read ? "" : "font-semibold"}`}>{r.name}</span>
                  {r.is_archived && <span className="ml-auto shrink-0 rounded-full bg-zinc-500/20 px-2 py-0.5 text-[10px]">Archived</span>}</span>
                <span className={`mt-0.5 block truncate text-sm ${r.is_read ? "opacity-70" : "font-medium"}`}>{r.subject}</span>
                <span className="mt-0.5 block truncate text-xs opacity-60">{r.message}</span>
                <span className="mt-1 block text-xs opacity-50">{fmt(r.created_at)}</span></button></li>)}</ul>}
        {!error && count > 0 && <div className="mt-3 flex items-center justify-between text-xs">
          <span className="opacity-70">{from}–{to} of {count}</span>
          <span className="flex items-center gap-2"><button className="btn-ghost !px-2 !py-1" aria-label="Previous page" disabled={page === 0 || loading} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} aria-hidden /></button>
            <span>Page {page + 1} / {pages}</span>
            <button className="btn-ghost !px-2 !py-1" aria-label="Next page" disabled={page + 1 >= pages || loading} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} aria-hidden /></button></span></div>}
      </div>
      <div className={sel ? "" : "hidden lg:block"}>
        {!sel ? <div className="card grid place-items-center gap-2 py-16 text-center"><Mail className="opacity-40" aria-hidden /><p className="text-sm opacity-60">Select a message to read it.</p></div> : (
          <article className="card space-y-4">
            <button className="btn-ghost !px-2 !py-1 text-xs lg:hidden" onClick={() => setSel(null)}><ArrowLeft size={14} aria-hidden />Back</button>
            <header><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold">{sel.subject}</h2>
              {!sel.is_read && <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-xs text-indigo-400">Unread</span>}{sel.is_archived && <span className="rounded-full bg-zinc-500/20 px-2 py-0.5 text-xs">Archived</span>}</div>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm"><dt className="opacity-60">From</dt><dd>{sel.name}</dd>
                <dt className="opacity-60">Email</dt><dd><a className="text-indigo-500 hover:underline" href={`mailto:${encodeURI(sel.email)}`}>{sel.email}</a></dd>
                <dt className="opacity-60">Received</dt><dd>{fmt(sel.created_at)}</dd></dl></header>
            <p className="whitespace-pre-wrap break-words rounded-xl border border-zinc-200 p-4 text-sm leading-relaxed dark:border-white/10">{sel.message}</p>
            <div className="flex flex-wrap gap-2">
              <button className="btn-ghost" disabled={busy} onClick={() => flag({ is_read: !sel.is_read }, sel.is_read ? "Marked as unread." : "Marked as read.")}>{sel.is_read ? <Mail size={16} aria-hidden /> : <MailOpen size={16} aria-hidden />}{sel.is_read ? "Mark as unread" : "Mark as read"}</button>
              <button className="btn-ghost" disabled={busy} onClick={() => flag({ is_archived: !sel.is_archived }, sel.is_archived ? "Moved out of the archive." : "Archived.")}>{sel.is_archived ? <ArchiveRestore size={16} aria-hidden /> : <Archive size={16} aria-hidden />}{sel.is_archived ? "Unarchive" : "Archive"}</button>
              <a className="btn-ghost" href={`mailto:${encodeURI(sel.email)}?subject=${encodeURIComponent("Re: " + sel.subject)}`}><Reply size={16} aria-hidden />Reply</a>
              <button className="btn-ghost !text-red-500" disabled={busy} onClick={() => setAskDel(true)}><Trash2 size={16} aria-hidden />Delete</button></div>
          </article>)}
      </div></div>
    {askDel && sel && <Confirm title="Delete this message?" body={`The message from ${sel.name} will be permanently deleted. This cannot be undone.`} label="Delete" busy={busy} onYes={remove} onNo={() => !busy && setAskDel(false)} />}
  </div>);
}
