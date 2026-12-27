import { useEffect, useMemo, useState } from "react";
import { Eye, EyeOff, Save, Undo2, Upload } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { errMsg, logErr } from "../../lib/adminData";
import { ProfileRec, differsFromLive, makeProfileApi } from "../../lib/profileApi";
import Hero from "../public/Hero";
import MediaPicker from "./MediaPicker";
type F = { key: string; label: string; type?: "text" | "textarea" | "url"; max: number; required?: boolean; hint?: string; hidden?: boolean };
const GROUPS: { title: string; fields: F[] }[] = [
  { title: "Identity", fields: [{ key: "name", label: "Display name", max: 100, required: true }, { key: "profile_image_url", label: "Profile image URL", type: "url", max: 500, hint: "Choose an image from the Media Library (recommended) or paste an https:// link. Choosing an image only changes the draft — nothing is published until you press Publish." }, { key: "profile_image_asset_id", label: "Image asset", max: 64, hidden: true }] },
  { title: "Hero headline & introduction", fields: [{ key: "headline_en", label: "Headline (English)", max: 160 }, { key: "headline_bn", label: "Headline (Bangla)", max: 160 }, { key: "intro_en", label: "Introduction (English)", type: "textarea", max: 600 }, { key: "intro_bn", label: "Introduction (Bangla)", type: "textarea", max: 600 }] },
  { title: "Details", fields: [{ key: "location_en", label: "Location (English)", max: 120 }, { key: "location_bn", label: "Location (Bangla)", max: 120 }, { key: "education_en", label: "Education (English)", max: 200 }, { key: "education_bn", label: "Education (Bangla)", max: 200 }, { key: "current_role_en", label: "Current role (English)", max: 120 }, { key: "current_role_bn", label: "Current role (Bangla)", max: 120 }] }];
const FIELDS = GROUPS.flatMap(g => g.fields);
const LEGACY: Record<string, string> = { location: "location_en", education: "education_en", current_role: "current_role_en" }; // keys seeded before bilingual fields existed
const toForm = (d: Record<string, any> = {}) => Object.fromEntries(FIELDS.map(f => [f.key, String(d[f.key] ?? d[Object.keys(LEGACY).find(k => LEGACY[k] === f.key) ?? ""] ?? "")]));
const toDraft = (base: Record<string, any>, form: Record<string, string>) => { const d = { ...base }; Object.keys(LEGACY).forEach(k => delete d[k]); FIELDS.forEach(f => { const v = form[f.key].trim(); if (v) d[f.key] = v; else delete d[f.key]; }); return d; };
export default function ProfileEditor() {
  const api = useMemo(() => makeProfileApi(supabase!), []);
  const [rec, setRec] = useState<ProfileRec | null>(null); const [state, setState] = useState<"loading" | "ready" | "error">("loading"); const [loadErr, setLoadErr] = useState<{ msg: string; perm: boolean }>({ msg: "", perm: false });
  const [form, setForm] = useState<Record<string, string>>(toForm()); const [errs, setErrs] = useState<Record<string, string>>({}); const [prev, setPrev] = useState(false);
  const [pick, setPick] = useState(false); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [uid, setUid] = useState<string | null>(null); const [tick, setTick] = useState(0);
  useEffect(() => { supabase!.auth.getSession().then(({ data }) => setUid(data.session?.user.id ?? null)); }, []);
  useEffect(() => { let live = true; setState("loading"); api.load().then(r => { if (!live) return; setRec(r); setForm(toForm(r?.draft_data)); setState("ready"); })
    .catch(e => { if (!live) return; logErr("profile load", e); setLoadErr({ msg: errMsg(e), perm: e?.code === "42501" }); setState("error"); }); return () => { live = false; }; }, [api, tick]);
  const base = useMemo(() => toForm(rec?.draft_data), [rec]);
  const dirty = JSON.stringify(form) !== JSON.stringify(base);
  useEffect(() => { if (!dirty) return; const h = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener("beforeunload", h); return () => window.removeEventListener("beforeunload", h); }, [dirty]);
  const validate = () => { const e: Record<string, string> = {};
    FIELDS.forEach(f => { const v = form[f.key].trim(); if (f.required && !v) e[f.key] = "This field is required."; else if (v.length > f.max) e[f.key] = `Maximum ${f.max} characters.`; else if (f.type === "url" && v && !/^https:\/\/\S+$/i.test(v)) e[f.key] = "Must be a valid https:// URL."; });
    setErrs(e); return !Object.keys(e).length; };
  const run = async (fn: () => Promise<ProfileRec>, ok: string, resetForm = false) => { setBusy(true); setMsg(null);
    try { const r = await fn(); setRec(r); if (resetForm) setForm(toForm(r.draft_data)); setMsg({ ok: true, t: ok }); } catch (e: any) { logErr("profile action", e); setMsg({ ok: false, t: e?.code === "42501" ? "Permission denied by the database. Apply the proposed migration supabase/proposed/0004_grant_authenticated_profiles.sql so the admin account can write to profiles." : errMsg(e) }); } setBusy(false); };
  const save = () => validate() && run(() => api.saveDraft(rec, toDraft(rec?.draft_data ?? {}, form), uid), "Draft saved. The public site is unchanged.", true);
  const publish = () => { if (rec && !dirty && confirm("Publish this profile to the public website?")) run(() => api.publish(rec, uid), "Published."); };
  const unpublish = () => { if (rec && confirm("Hide the profile from the public website? Your draft is kept; the site falls back to default text.")) run(() => api.unpublish(rec, uid), "Unpublished. Draft kept."); };
  if (state === "loading") return <p role="status">Loading…</p>;
  if (state === "error") return <div role="alert" className="card space-y-3 text-sm"><p className="text-red-500">{loadErr.msg}</p>
    {loadErr.perm && <p className="opacity-70">The admin account cannot read the profiles table yet. This needs the proposed migration <code>supabase/proposed/0004_grant_authenticated_profiles.sql</code>, which you apply manually after review.</p>}
    <button className="btn" onClick={() => setTick(t => t + 1)}>Retry</button></div>;
  const published = !!rec?.published_data; const differs = differsFromLive(rec);
  const input = "input";
  return (<div className="space-y-5">
    <div className="flex flex-wrap items-center gap-2"><h1 className="text-xl font-semibold">Profile</h1>
      <span className={`rounded-full px-2 py-0.5 text-xs ${published ? "bg-emerald-500/15 text-emerald-500" : "bg-amber-500/15 text-amber-500"}`}>{published ? `Published · v${rec?.version ?? 0}` : "Not published"}</span>
      {differs && <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-xs text-sky-500">Draft differs from live</span>}{dirty && <span className="text-xs text-amber-500">Unsaved changes</span>}</div>
    {!rec && <p className="card text-sm opacity-80">No profile record exists yet. Fill in the form and choose “Save draft” to create it. The public site uses default text until you publish.</p>}
    <div className="card space-y-6">{GROUPS.map(g => <fieldset key={g.title} className="space-y-3"><legend className="mb-1 text-sm font-semibold opacity-80">{g.title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{g.fields.filter(f => !f.hidden).map(f => <div key={f.key} className={f.type === "textarea" || f.type === "url" ? "sm:col-span-2" : ""}>
        <label htmlFor={`p-${f.key}`} className="mb-1 block text-xs font-medium opacity-70">{f.label}{f.required && " *"}</label>
        {f.type === "textarea" ? <textarea id={`p-${f.key}`} className={`${input} h-24`} maxLength={f.max + 50} value={form[f.key]} aria-invalid={!!errs[f.key]} onChange={e => setForm({ ...form, [f.key]: e.target.value })} />
          : <input id={`p-${f.key}`} className={input} type={f.type === "url" ? "url" : "text"} maxLength={f.max + 50} value={form[f.key]} aria-invalid={!!errs[f.key]} onChange={e => setForm({ ...form, [f.key]: e.target.value, ...(f.key === "profile_image_url" ? { profile_image_asset_id: "" } : {}) })} />}
        {f.key === "profile_image_url" && <div className="mt-2 flex flex-wrap gap-2"><button type="button" className="btn-ghost" onClick={() => setPick(true)}>Choose from library</button>{form.profile_image_url && <button type="button" className="btn-ghost" onClick={() => setForm({ ...form, profile_image_url: "", profile_image_asset_id: "" })}>Remove image</button>}</div>}
        {f.hint && <p className="mt-1 text-xs opacity-50">{f.hint}</p>}{errs[f.key] && <p role="alert" className="mt-1 text-xs text-red-500">{errs[f.key]}</p>}</div>)}</div></fieldset>)}</div>
    {prev && <div className="card"><p className="mb-3 text-xs text-sky-500">Preview of the DRAFT hero (not public). Unsaved edits are included.</p><Hero profile={toDraft(rec?.draft_data ?? {}, form)} /></div>}
    {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"}`}>{msg.t}</p>}
    <div className="flex flex-wrap gap-2">
      <button className="btn" disabled={busy || (!dirty && !!rec)} onClick={save}><Save size={16} aria-hidden />Save draft</button>
      <button className="btn-ghost" onClick={() => setPrev(p => !p)}>{prev ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}Preview</button>
      {rec && <button className="btn-ghost" disabled={busy || dirty || !rec.draft_data.name || (published && !differs)} title={dirty ? "Save the draft first" : undefined} onClick={publish}><Upload size={16} aria-hidden />{published ? "Publish changes" : "Publish"}</button>}
      {published && <button className="btn-ghost" disabled={busy} onClick={unpublish}><Undo2 size={16} aria-hidden />Unpublish</button>}</div>
    {pick && <MediaPicker accept={["images"]} publicOnly title="Choose a profile image" onClose={() => setPick(false)} onPick={items => { const x = items[0]; if (x?.url) setForm(f => ({ ...f, profile_image_url: x.url!, profile_image_asset_id: x.asset.id })); setPick(false); }} />}
  </div>);
}

