import { ReactNode, useEffect, useRef, useState } from "react";
import { File as FileIcon, FileText, Film, Globe, Image as ImageIcon, Lock, Music, Palette, RotateCw, Type, Upload, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Asset, DuplicateError } from "../../lib/mediaApi";
import { CATEGORY_LABEL, Category, EXT, MediaSettings, fmtBytes } from "../../lib/mediaTypes";
import { useMediaApi } from "../../lib/useMedia";
export const CAT_ICON: Record<Category, LucideIcon> = { images: ImageIcon, video: Film, audio: Music, documents: FileText, design: Palette, web: Type, other: FileIcon };
export const VisBadge = ({ bucket }: { bucket: string }) => bucket === "public-media"
  ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-500" title="Stable public URL"><Globe size={11} aria-hidden />Public</span>
  : <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-500" title="Only reachable through temporary signed links"><Lock size={11} aria-hidden />Private</span>;
export function AssetThumb({ a, thumb, full, className = "" }: { a: Asset; thumb?: string; full?: string; className?: string }) {
  const Icon = CAT_ICON[a.category]; const src = thumb || (a.category === "images" ? full : undefined);
  return <div className={`grid place-items-center overflow-hidden bg-zinc-500/10 ${className}`}>{src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" /> : <span className="grid place-items-center gap-1 text-zinc-400"><Icon size={26} aria-hidden /><span className="text-[10px] uppercase">{a.ext}</span></span>}</div>;
}
/** Safe previews only: <img>/<video>/<audio> elements, a cross-origin PDF frame, escaped text, FontFace samples. Everything else: download. */
export function AssetPreview({ a, url, poster }: { a: Asset; url?: string; poster?: string }) {
  const kind = EXT[a.ext ?? ""]?.preview ?? "none"; const [err, setErr] = useState(""); const [text, setText] = useState(""); const [font, setFont] = useState<"loading" | "ok" | "err">("loading");
  useEffect(() => { setErr(""); if (kind === "text" && url) fetch(url, { headers: { Range: "bytes=0-65535" } }).then(r => r.text()).then(setText).catch(() => setErr("Could not load a text preview.")); }, [kind, url]);
  useEffect(() => { if (kind !== "font" || !url) return; setFont("loading"); const f = new FontFace(`prev-${a.id}`, `url(${url})`); f.load().then(x => { document.fonts.add(x); setFont("ok"); }).catch(() => setFont("err")); }, [kind, url, a.id]);
  if (!url) return <p className="text-sm opacity-60">Loading preview…</p>;
  if (kind === "image") return <img src={url} alt={a.alt_en || a.title || ""} className="mx-auto max-h-72 rounded-lg object-contain" />;
  if (kind === "video") return <><video controls preload="metadata" poster={poster} src={url} className="max-h-72 w-full rounded-lg bg-black" onError={() => setErr("This browser cannot play this video format. Download it instead.")} />{err && <p className="mt-1 text-xs text-amber-500">{err}</p>}</>;
  if (kind === "audio") return <audio controls preload="metadata" src={url} className="w-full" onError={() => setErr("This browser cannot play this audio format. Download it instead.")} />;
  if (kind === "pdf") return <iframe title={`PDF preview: ${a.title ?? a.original_name}`} src={url} className="h-80 w-full rounded-lg border border-zinc-300 dark:border-white/10" />;
  if (kind === "text") return err ? <p className="text-xs text-amber-500">{err}</p> : <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-zinc-500/10 p-3 text-xs">{text || "Loading…"}</pre>;
  if (kind === "font") return font === "err" ? <p className="text-xs text-amber-500">This font could not be loaded for preview.</p> : <div style={{ fontFamily: font === "ok" ? `prev-${a.id}` : undefined }} className="rounded-lg bg-zinc-500/10 p-4"><p className="text-3xl">Aa Bb Cc 123</p><p className="mt-1">The quick brown fox jumps over the lazy dog.</p></div>;
  const Icon = CAT_ICON[a.category]; return <div className="grid place-items-center gap-1 rounded-lg bg-zinc-500/10 py-8 text-center text-sm opacity-80"><Icon aria-hidden /><p>No browser preview for .{a.ext} files.</p><p className="text-xs opacity-70">Use Download to open it in the right application.</p></div>;
}
export function ConfirmDialog({ title, children, label, busy, danger = true, onYes, onNo }: { title: string; children: ReactNode; label: string; busy?: boolean; danger?: boolean; onYes: () => void; onNo: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current?.focus(); const k = (e: KeyboardEvent) => e.key === "Escape" && onNo(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onNo]);
  return <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4" onClick={onNo}><div role="dialog" aria-modal="true" aria-labelledby="cfd" className="card w-full max-w-md !bg-white dark:!bg-zinc-900" onClick={e => e.stopPropagation()}>
    <h2 id="cfd" className="font-semibold">{title}</h2><div className="mt-2 text-sm opacity-80">{children}</div>
    <div className="mt-5 flex justify-end gap-2"><button ref={ref} className="btn-ghost" onClick={onNo} disabled={busy}>Cancel</button><button className={`btn ${danger ? "!bg-red-600 hover:!bg-red-500" : ""}`} onClick={onYes} disabled={busy}>{busy ? "Working…" : label}</button></div></div></div>;
}
type Item = { key: string; file: File; vis: "public" | "private"; status: "queued" | "uploading" | "done" | "error" | "cancelled"; progress: number; error?: string; ctrl: AbortController };
export function UploadPanel({ settings, folderId, forceVisibility, accept, onUploaded, compact }: { settings: MediaSettings; folderId?: string | null; forceVisibility?: "public" | "private"; accept?: Category[]; onUploaded: (a: Asset) => void; compact?: boolean }) {
  const api = useMediaApi(); const [vis, setVis] = useState<"public" | "private">(forceVisibility ?? "public"); const [items, setItems] = useState<Item[]>([]); const ref = useRef<Item[]>([]); const running = useRef(0); const [drag, setDrag] = useState(false); const input = useRef<HTMLInputElement>(null);
  const patch = (key: string, p: Partial<Item>) => { ref.current = ref.current.map(i => (i.key === key ? { ...i, ...p } : i)); setItems(ref.current); };
  const pump = () => { while (running.current < 2) { const n = ref.current.find(i => i.status === "queued"); if (!n) return; running.current++; patch(n.key, { status: "uploading", progress: 0 });
    api.upload(n.file, { visibility: n.vis, folderId }, { onProgress: f => patch(n.key, { progress: f }), signal: n.ctrl.signal }, settings)
      .then(a => { patch(n.key, { status: "done", progress: 1 }); onUploaded(a); })
      .catch(e => patch(n.key, e?.name === "AbortError" ? { status: "cancelled", error: "Cancelled" } : { status: "error", error: e instanceof DuplicateError ? e.message : e?.message || "Upload failed." }))
      .finally(() => { running.current--; pump(); }); } };
  const add = (files: FileList | File[]) => { const list = Array.from(files); if (!list.length) return; ref.current = [...ref.current, ...list.map(file => ({ key: crypto.randomUUID(), file, vis: forceVisibility ?? vis, status: "queued" as const, progress: 0, ctrl: new AbortController() }))]; setItems(ref.current); pump(); };
  const retry = (k: string) => { patch(k, { status: "queued", error: undefined, progress: 0, ctrl: new AbortController() }); pump(); };
  const cancel = (k: string) => { const i = ref.current.find(x => x.key === k); if (!i) return; if (i.status === "uploading") i.ctrl.abort(); else patch(k, { status: "cancelled", error: "Cancelled" }); };
  const clear = () => { ref.current = ref.current.filter(i => i.status === "queued" || i.status === "uploading"); setItems(ref.current); };
  const acceptAttr = accept ? undefined : undefined;
  return <div className="space-y-3">
    {!forceVisibility && <fieldset className="flex flex-wrap items-center gap-4 text-sm"><legend className="sr-only">Visibility of new uploads</legend>
      <label className="flex items-center gap-2"><input type="radio" name="vis" checked={vis === "public"} onChange={() => setVis("public")} /><Globe size={14} aria-hidden />Public — stable URL, usable on the website</label>
      <label className="flex items-center gap-2"><input type="radio" name="vis" checked={vis === "private"} onChange={() => setVis("private")} /><Lock size={14} aria-hidden />Private — temporary signed links only</label></fieldset>}
    <div role="button" tabIndex={0} aria-label="Upload files: drop here or press Enter to choose" onClick={() => input.current?.click()} onKeyDown={e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), input.current?.click())}
      onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
      className={`grid cursor-pointer place-items-center gap-1 rounded-2xl border-2 border-dashed text-center transition ${compact ? "py-5" : "py-9"} ${drag ? "border-indigo-500 bg-indigo-500/10" : "border-zinc-300 dark:border-white/15"}`}>
      <Upload aria-hidden className="opacity-60" /><p className="text-sm font-medium">Drag & drop files here, or click to browse</p><p className="text-xs opacity-60">Images, video, audio, documents, design files, fonts & web assets · max {Math.max(...Object.values(settings.limits_mb))} MB each</p>
      <input ref={input} type="file" multiple hidden accept={acceptAttr} onChange={e => { if (e.target.files) add(e.target.files); e.target.value = ""; }} /></div>
    {!!items.length && <div><ul className="space-y-1.5 text-sm">{items.map(i => <li key={i.key} className="card !p-2.5"><div className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate">{i.file.name} <span className="opacity-50">· {fmtBytes(i.file.size)}</span></span>
      <span className={`shrink-0 text-xs ${i.status === "error" ? "text-red-500" : i.status === "done" ? "text-emerald-500" : "opacity-70"}`}>{i.status === "uploading" ? `${Math.round(i.progress * 100)}%` : i.status}</span>
      {(i.status === "uploading" || i.status === "queued") && <button className="opacity-70 hover:opacity-100" aria-label={`Cancel ${i.file.name}`} onClick={() => cancel(i.key)}><X size={15} aria-hidden /></button>}
      {(i.status === "error" || i.status === "cancelled") && <button className="opacity-70 hover:opacity-100" aria-label={`Retry ${i.file.name}`} onClick={() => retry(i.key)}><RotateCw size={15} aria-hidden /></button>}</div>
      {i.status === "uploading" && <div className="mt-1.5 h-1.5 overflow-hidden rounded bg-zinc-500/20" role="progressbar" aria-valuenow={Math.round(i.progress * 100)} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-indigo-500 transition-all" style={{ width: `${i.progress * 100}%` }} /></div>}
      {i.error && i.status !== "cancelled" && <p role="alert" className="mt-1 text-xs text-red-500">{i.error}</p>}</li>)}</ul>
      <button className="mt-2 text-xs opacity-60 hover:opacity-100" onClick={clear}>Clear finished</button></div>}
    <span className="sr-only">{accept ? accept.map(c => CATEGORY_LABEL[c]).join(", ") : ""}</span>
  </div>;
}
