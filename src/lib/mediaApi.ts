// Media Library data access + upload pipeline. Takes a Supabase client + env so it is testable without Vite.
// Security lives in the database (RLS is_admin(), restrictive storage policy, bucket limits); this layer adds validation, hashing,
// SVG sanitizing, metadata, thumbnails, duplicate detection, progress/cancel, cleanup of failed uploads, and reference-checked deletion.
import type { SupabaseClient } from "@supabase/supabase-js";
import { Category, DEFAULT_SETTINGS, MediaSettings, PRIVATE_BUCKET, PUBLIC_BUCKET, extOf, slugify } from "./mediaTypes";
import { sanitizeSvg, validateFile } from "./mediaValidate";
export type Asset = { id: string; bucket: string; path: string; mime: string | null; size_bytes: number | null; title: string | null; description: string | null; alt_en: string | null; alt_bn: string | null; tags: string[]; folder_id: string | null; category: Category; original_name: string | null; ext: string | null; status: "active" | "archived"; width: number | null; height: number | null; duration_seconds: number | null; sha256: string | null; thumb_path: string | null; created_at: string; updated_at: string; archived_at: string | null };
export type Folder = { id: string; name: string };
export type Ref = { source: string; record: string; state: string };
export type ListParams = { status: "active" | "archived"; category?: Category | ""; categories?: Category[]; ext?: string; folder?: string; visibility?: "public" | "private" | ""; q?: string; from?: string; to?: string; minMb?: number; maxMb?: number; sort: "created_at" | "original_name" | "size_bytes" | "ext"; asc?: boolean; page: number; pageSize: number };
export type Env = { baseUrl: string; anonKey: string; getToken: () => Promise<string | null> };
export class DuplicateError extends Error { constructor(public existing: { id: string; title: string | null; status: string }) { super(`An identical file already exists${existing.status === "archived" ? " in the Archive" : ""}: “${existing.title ?? "untitled"}”.`); this.name = "DuplicateError"; } }
export class InUseError extends Error { constructor(public refs: Ref[]) { super(`This asset is used by ${refs.length} item(s) and cannot be deleted.`); this.name = "InUseError"; } }
const bucketOf = (v: "public" | "private") => (v === "public" ? PUBLIC_BUCKET : PRIVATE_BUCKET);
const cleanTerm = (q: string) => q.replace(/["\\]/g, "").trim().slice(0, 100);
export function xhrUpload(o: { baseUrl: string; anonKey: string; token: string; bucket: string; path: string; body: Blob; mime: string; onProgress?: (f: number) => void; signal?: AbortSignal }): Promise<void> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest(); const url = `${o.baseUrl}/storage/v1/object/${o.bucket}/${o.path.split("/").map(encodeURIComponent).join("/")}`;
    const abort = () => x.abort(); const cleanup = () => o.signal?.removeEventListener("abort", abort);
    if (o.signal?.aborted) return reject(Object.assign(new Error("Upload cancelled."), { name: "AbortError" }));
    x.open("POST", url); x.setRequestHeader("apikey", o.anonKey); x.setRequestHeader("Authorization", `Bearer ${o.token}`); x.setRequestHeader("Content-Type", o.mime); x.setRequestHeader("x-upsert", "false"); x.setRequestHeader("cache-control", "max-age=31536000");
    x.upload.onprogress = ev => ev.lengthComputable && o.onProgress?.(ev.loaded / ev.total);
    x.onload = () => { cleanup(); if (x.status >= 200 && x.status < 300) { o.onProgress?.(1); resolve(); } else { let m = ""; try { m = JSON.parse(x.responseText).message; } catch { /* ignore */ } reject(Object.assign(new Error(m || `Upload failed (HTTP ${x.status}).`), { status: x.status })); } };
    x.onerror = () => { cleanup(); reject(new Error("Network error during upload.")); }; x.onabort = () => { cleanup(); reject(Object.assign(new Error("Upload cancelled."), { name: "AbortError" })); };
    o.signal?.addEventListener("abort", abort); x.send(o.body);
  });
}
export function makeMediaApi(db: SupabaseClient, env: Env, meta?: { sha256Hex: (b: Blob) => Promise<string>; imageMeta: (b: Blob) => Promise<any>; videoMeta: (b: Blob) => Promise<any>; audioMeta: (b: Blob) => Promise<any> }) {
  const T = "media_assets";
  const api = {
    async settings(): Promise<MediaSettings> { const { data, error } = await db.from("media_settings").select("*").eq("id", 1).maybeSingle(); if (error) throw error; return data ? { limits_mb: { ...DEFAULT_SETTINGS.limits_mb, ...data.limits_mb }, quota_mb: data.quota_mb, extra_extensions: data.extra_extensions ?? [] } : DEFAULT_SETTINGS; },
    async saveSettings(s: MediaSettings, uid: string | null) { const { error } = await db.from("media_settings").upsert({ id: 1, limits_mb: s.limits_mb, quota_mb: s.quota_mb, extra_extensions: s.extra_extensions, updated_at: new Date().toISOString(), updated_by: uid }); if (error) throw error; },
    async list(p: ListParams): Promise<{ rows: Asset[]; count: number }> {
      let q = db.from(T).select("*", { count: "exact" }).eq("status", p.status).order(p.sort, { ascending: !!p.asc }).order("id").range(p.page * p.pageSize, p.page * p.pageSize + p.pageSize - 1);
      if (p.category) q = q.eq("category", p.category); if (p.categories?.length) q = q.in("category", p.categories); if (p.ext) q = q.eq("ext", p.ext);
      if (p.folder === "none") q = q.is("folder_id", null); else if (p.folder) q = q.eq("folder_id", p.folder);
      if (p.visibility) q = q.eq("bucket", bucketOf(p.visibility));
      if (p.from) q = q.gte("created_at", `${p.from}T00:00:00`); if (p.to) q = q.lte("created_at", `${p.to}T23:59:59.999`);
      if (p.minMb != null) q = q.gte("size_bytes", Math.round(p.minMb * 1048576)); if (p.maxMb != null) q = q.lte("size_bytes", Math.round(p.maxMb * 1048576));
      const term = cleanTerm(p.q ?? "");
      if (term) { const pat = `"%${term}%"`; const tag = term.toLowerCase().replace(/[{},]/g, ""); q = q.or(`title.ilike.${pat},original_name.ilike.${pat},description.ilike.${pat}${tag ? `,tags.cs.{"${tag}"}` : ""}`); }
      const { data, error, count } = await q; if (error) {
        // PostgREST answers "416 / PGRST103" instead of an empty list when the offset is past the end (e.g. after deleting the last item of the last page).
        if (error.code === "PGRST103") { const m = /only (\d+) rows?/.exec(error.details ?? ""); return { rows: [], count: m ? Number(m[1]) : 0 }; }
        throw error;
      } return { rows: (data ?? []) as Asset[], count: count ?? 0 };
    },
    async update(id: string, patch: Partial<Pick<Asset, "title" | "description" | "alt_en" | "alt_bn" | "tags" | "folder_id">>): Promise<Asset> { const { data, error } = await db.from(T).update(patch).eq("id", id).select().maybeSingle(); if (error) throw error; if (!data) throw new Error("Not updated: the asset no longer exists or you no longer have access."); return data as Asset; },
    async bulk(ids: string[], patch: Record<string, unknown>) { if (!ids.length) return; const { data, error } = await db.from(T).update(patch).in("id", ids).select("id"); if (error) throw error; if ((data?.length ?? 0) !== ids.length) throw new Error(`Only ${data?.length ?? 0} of ${ids.length} assets were updated.`); },
    archive: (ids: string[]) => api.bulk(ids, { status: "archived", archived_at: new Date().toISOString() }),
    restore: (ids: string[]) => api.bulk(ids, { status: "active", archived_at: null }),
    moveTo: (ids: string[], folder: string | null) => api.bulk(ids, { folder_id: folder }),
    async refs(id: string): Promise<Ref[]> { const { data, error } = await db.rpc("media_references", { _asset: id }); if (error) throw error; return (data ?? []) as Ref[]; },
    /** Permanent delete: refuses while draft/published content references the asset. Retry-safe order: check → storage → row. */
    async remove(a: Asset) {
      const refs = await api.refs(a.id); if (refs.length) throw new InUseError(refs);
      const paths = [a.path, ...(a.thumb_path ? [a.thumb_path] : [])]; const { error: se } = await db.storage.from(a.bucket).remove(paths); if (se) throw se;
      const { data, error } = await db.from(T).delete().eq("id", a.id).select("id"); if (error) throw error; if (!data?.length) throw new Error("The asset record no longer exists.");
    },
    async folders(): Promise<Folder[]> { const { data, error } = await db.from("media_folders").select("id,name").order("name"); if (error) throw error; return data as Folder[]; },
    async addFolder(name: string): Promise<Folder> { const { data, error } = await db.from("media_folders").insert({ name: name.trim() }).select("id,name").single(); if (error) throw error; return data as Folder; },
    async renameFolder(id: string, name: string) { const { error } = await db.from("media_folders").update({ name: name.trim() }).eq("id", id); if (error) throw error; },
    async removeFolder(id: string) { const { error } = await db.from("media_folders").delete().eq("id", id); if (error) throw error; }, // assets become unfiled (on delete set null)
    async stats() { const { data, error } = await db.rpc("media_stats"); if (error) throw error; return (data ?? []) as { category: Category; bucket: string; status: string; files: number; bytes: number }[]; },
    publicUrl: (a: Pick<Asset, "bucket" | "path">) => db.storage.from(a.bucket).getPublicUrl(a.path).data.publicUrl,
    isPublic: (a: Pick<Asset, "bucket">) => a.bucket === PUBLIC_BUCKET,
    /** Preview/thumbnail URLs: stable public URLs for public assets; one batched 1-hour signed-URL call for private ones. */
    async resolve(rows: Asset[]): Promise<{ full: Record<string, string>; thumb: Record<string, string> }> {
      const full: Record<string, string> = {}, thumb: Record<string, string> = {}, priv = rows.filter(r => r.bucket === PRIVATE_BUCKET);
      for (const r of rows.filter(r => r.bucket === PUBLIC_BUCKET)) { full[r.id] = api.publicUrl(r); if (r.thumb_path) thumb[r.id] = api.publicUrl({ bucket: r.bucket, path: r.thumb_path }); }
      if (priv.length) { const paths = [...new Set(priv.flatMap(r => [r.path, ...(r.thumb_path ? [r.thumb_path] : [])]))]; const { data, error } = await db.storage.from(PRIVATE_BUCKET).createSignedUrls(paths, 3600); if (error) throw error;
        const m = new Map((data ?? []).map(d => [d.path, d.signedUrl])); for (const r of priv) { const u = m.get(r.path); if (u) full[r.id] = u; const t = r.thumb_path && m.get(r.thumb_path); if (t) thumb[r.id] = t; } }
      return { full, thumb };
    },
    async downloadUrl(a: Asset): Promise<string> { const name = a.original_name ?? `${slugify(a.title ?? "file")}.${a.ext}`; if (a.bucket === PUBLIC_BUCKET) return `${api.publicUrl(a)}?download=${encodeURIComponent(name)}`;
      const { data, error } = await db.storage.from(a.bucket).createSignedUrl(a.path, 300, { download: name }); if (error) throw error; return data.signedUrl; },
    async upload(file: File, o: { visibility: "public" | "private"; folderId?: string | null; tags?: string[] }, h: { onProgress?: (f: number) => void; signal?: AbortSignal } = {}, settings: MediaSettings = DEFAULT_SETTINGS): Promise<Asset> {
      if (!meta) throw new Error("Browser helpers unavailable.");
      const v = await validateFile(file, settings); if (!v.ok) throw new Error(v.error);
      let body: Blob = file; if (v.ext === "svg") { try { body = new Blob([sanitizeSvg(await file.text())], { type: "image/svg+xml" }); } catch (e) { throw new Error((e as Error).message); } }
      const bucket = bucketOf(o.visibility), hash = await meta.sha256Hex(body);
      const dup = await db.from(T).select("id,title,status").eq("sha256", hash).eq("bucket", bucket).limit(1).maybeSingle(); if (dup.error) throw dup.error; if (dup.data) throw new DuplicateError(dup.data as any);
      let m: any = {}; try { m = v.info.cat === "images" && v.ext !== "ico" ? await meta.imageMeta(body) : v.info.cat === "video" ? await meta.videoMeta(body) : v.info.cat === "audio" ? await meta.audioMeta(body) : {}; } catch { m = {}; }
      const token = await env.getToken(); if (!token) throw new Error("You are signed out. Please sign in again.");
      const now = new Date(), id8 = crypto.randomUUID().slice(0, 8), path = `${v.info.cat}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${id8}-${slugify(file.name)}.${v.ext}`;
      const sent: string[] = []; const cleanup = () => db.storage.from(bucket).remove(sent).catch(() => undefined);
      try {
        await xhrUpload({ ...env, token, bucket, path, body, mime: v.info.mime, onProgress: h.onProgress, signal: h.signal }); sent.push(path);
        let thumb_path: string | null = null;
        if (m.thumb) { const tp = `_thumbs/${id8}.webp`; try { await xhrUpload({ ...env, token, bucket, path: tp, body: m.thumb, mime: "image/webp", signal: h.signal }); sent.push(tp); thumb_path = tp; } catch (e) { if ((e as Error).name === "AbortError") throw e; /* thumbnail is optional */ } }
        const row = { bucket, path, mime: v.info.mime, size_bytes: body.size, title: file.name.replace(/\.[^.]+$/, "").slice(0, 200), original_name: file.name.slice(0, 255), ext: v.ext, category: v.info.cat, tags: o.tags ?? [], folder_id: o.folderId ?? null, width: m.width ?? null, height: m.height ?? null, duration_seconds: m.duration ?? null, sha256: hash, thumb_path };
        const { data, error } = await db.from(T).insert(row).select().single(); if (error) throw error; return data as Asset;
      } catch (e) { await cleanup(); throw e; }   // no orphaned files after a failed/cancelled upload
    },
  };
  return api;
}
