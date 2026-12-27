// Reusable media picker for ANY admin module. Usage:
//   <MediaPicker accept={["images"]} publicOnly onPick={items => …} onClose={…} />
// onPick receives { asset, url } — url is the stable public URL for public assets, or null for private ones (use asset.id as the reference).
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { logErr, errMsg } from "../../lib/adminData";
import { Asset } from "../../lib/mediaApi";
import { CATEGORY_LABEL, Category, DEFAULT_SETTINGS, MediaSettings, fmtBytes } from "../../lib/mediaTypes";
import { useAssetUrls, useMediaApi } from "../../lib/useMedia";
import { AssetThumb, UploadPanel, VisBadge } from "./MediaParts";
export type Picked = { asset: Asset; url: string | null };
export default function MediaPicker({ accept, multiple = false, publicOnly = false, title = "Choose from the Media Library", onPick, onClose }: { accept?: Category[]; multiple?: boolean; publicOnly?: boolean; title?: string; onPick: (items: Picked[]) => void; onClose: () => void }) {
  const api = useMediaApi(); const [settings, setSettings] = useState<MediaSettings>(DEFAULT_SETTINGS); const [qIn, setQIn] = useState(""); const [q, setQ] = useState(""); const [cat, setCat] = useState<Category | "">(""); const [page, setPage] = useState(0); const [tick, setTick] = useState(0);
  const [rows, setRows] = useState<Asset[]>([]); const [count, setCount] = useState(0); const [loading, setLoading] = useState(true); const [err, setErr] = useState(""); const [chosen, setChosen] = useState<Asset[]>([]); const [up, setUp] = useState(false);
  const urls = useAssetUrls(api, rows); const SIZE = 18;
  useEffect(() => { api.settings().then(setSettings).catch(() => undefined); }, [api]);
  useEffect(() => { const h = setTimeout(() => { setQ(qIn.trim()); setPage(0); }, 300); return () => clearTimeout(h); }, [qIn]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  useEffect(() => { let live = true; setLoading(true);
    api.list({ status: "active", category: cat, categories: !cat && accept?.length ? accept : undefined, visibility: publicOnly ? "public" : "", q, sort: "created_at", page, pageSize: SIZE })
      .then(r => { if (live) { setRows(r.rows); setCount(r.count); setErr(""); setLoading(false); } }).catch(e => { if (live) { logErr("picker list", e); setErr(errMsg(e)); setLoading(false); } }); return () => { live = false; }; }, [api, cat, q, page, tick, publicOnly]); // eslint-disable-line
  const toggle = (a: Asset) => setChosen(c => (multiple ? (c.some(x => x.id === a.id) ? c.filter(x => x.id !== a.id) : [...c, a]) : [a]));
  const confirm = () => onPick(chosen.map(asset => ({ asset, url: api.isPublic(asset) ? api.publicUrl(asset) : null })));
  const pages = Math.max(1, Math.ceil(count / SIZE)); const cats = accept && accept.length > 1 ? accept : [];
  return <div className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-3" onClick={onClose}>
    <div role="dialog" aria-modal="true" aria-label={title} className="card flex max-h-[92vh] w-full max-w-4xl flex-col !bg-white dark:!bg-zinc-900" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold">{title}</h2><p className="text-xs opacity-60">{accept ? `Allowed: ${accept.map(c => CATEGORY_LABEL[c]).join(", ")}` : "All media types"}{publicOnly ? " · public assets only (the website needs a stable URL)" : ""}</p></div><button aria-label="Close" onClick={onClose}><X aria-hidden /></button></div>
      <div className="mt-3 flex flex-wrap items-center gap-2"><input aria-label="Search media" className="input min-w-[160px] flex-1" placeholder="Search…" value={qIn} onChange={e => setQIn(e.target.value)} />
        {cats.length > 0 && <select aria-label="Category" className="input !w-auto" value={cat} onChange={e => { setCat(e.target.value as any); setPage(0); }}><option value="">All allowed</option>{cats.map(c => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}</select>}
        <button className="btn-ghost" onClick={() => setUp(u => !u)}>{up ? "Hide upload" : "Upload new"}</button></div>
      {up && <div className="mt-3"><UploadPanel compact settings={settings} forceVisibility={publicOnly ? "public" : undefined} onUploaded={a => { setTick(t => t + 1); if (!accept || accept.includes(a.category)) setChosen(c => (multiple ? [...c, a] : [a])); }} /></div>}
      <div className="mt-3 min-h-[200px] flex-1 overflow-y-auto">{err ? <p role="alert" className="text-sm text-red-500">{err}</p> : loading && !rows.length ? <p role="status" className="text-sm opacity-60">Loading…</p>
        : !rows.length ? <p className="py-10 text-center text-sm opacity-60">No matching assets. Upload one above.</p>
        : <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">{rows.map(a => { const on = chosen.some(x => x.id === a.id); return <li key={a.id}><button aria-pressed={on} onClick={() => toggle(a)} onDoubleClick={() => !multiple && onPick([{ asset: a, url: api.isPublic(a) ? api.publicUrl(a) : null }])} className={`card block w-full overflow-hidden !p-0 text-left ${on ? "!border-indigo-500 ring-2 ring-indigo-500/40" : ""}`}>
          <AssetThumb a={a} thumb={urls.thumb[a.id]} full={urls.full[a.id]} className="aspect-square w-full" /><span className="block truncate px-2 pt-1 text-xs">{a.title || a.original_name}</span><span className="flex items-center justify-between px-2 pb-1.5 text-[10px] opacity-70"><span>{fmtBytes(a.size_bytes)}</span><VisBadge bucket={a.bucket} /></span></button></li>; })}</ul>}</div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs"><span className="flex items-center gap-2"><button className="btn-ghost !px-2 !py-1" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Prev</button>{page + 1} / {pages}<button className="btn-ghost !px-2 !py-1" disabled={page + 1 >= pages} onClick={() => setPage(p => p + 1)}>Next</button></span>
        <span className="flex items-center gap-2"><span className="opacity-70">{chosen.length ? `${chosen.length} selected` : "Nothing selected"}</span><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn" disabled={!chosen.length} onClick={confirm}>Select</button></span></div>
    </div></div>;
}
