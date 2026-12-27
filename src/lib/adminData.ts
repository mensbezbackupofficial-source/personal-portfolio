// Shared admin data-access layer. Uses the anon key + the signed-in user's JWT; every call is enforced by RLS / is_admin() in the database.
import { supabase } from "./supabase";
export const CONTENT_TABLES = ["projects", "businesses", "ventures", "experiments", "creative_works", "timeline_entries", "skills"] as const;
export type ContentTable = typeof CONTENT_TABLES[number];
export type Rec = { id: string; slug: string; status: "draft" | "published" | "unpublished" | "archived"; visibility: "public" | "private"; draft_data: Record<string, any>; published_data: Record<string, any> | null; sort_order: number; is_featured: boolean; version: number; published_at: string | null; created_at: string; updated_at: string };
const db = () => { if (!supabase) throw new Error("Supabase is not configured"); return supabase; };
const ok = <T,>(r: { data: T | null; error: any }): T => { if (r.error) throw r.error; return r.data as T; };
export const listRecords = (t: ContentTable) => db().from(t).select("*").order("sort_order").order("created_at", { ascending: false }).then(r => ok<Rec[]>(r as any));
export const createRecord = (t: ContentTable, row: Partial<Rec>) => db().from(t).insert(row).select().single().then(r => ok<Rec>(r as any));
export const updateRecord = (t: ContentTable, id: string, patch: Partial<Rec>) => db().from(t).update(patch).eq("id", id).select().single().then(r => ok<Rec>(r as any));
export const deleteRecord = (t: ContentTable, id: string) => db().from(t).delete().eq("id", id).then(r => { if (r.error) throw r.error; });
export const publishRecord = (t: ContentTable, id: string) => db().rpc("publish_content", { _table: t, _id: id }).then(r => { if (r.error) throw r.error; });
export const unpublishRecord = (t: ContentTable, id: string) => db().rpc("unpublish_content", { _table: t, _id: id }).then(r => { if (r.error) throw r.error; });
export const listVersions = (t: ContentTable, id: string) => db().from("content_versions").select("version,published_at").eq("table_name", t).eq("record_id", id).order("version", { ascending: false }).then(r => ok<{ version: number; published_at: string }[]>(r as any));
/** Log full diagnostics to the console (admin area only); return a human-readable message for the UI. */
export const logErr = (ctx: string, e: any) => console.error(`[admin] ${ctx}:`, { code: e?.code, message: e?.message, details: e?.details, hint: e?.hint, status: e?.status });
export const errMsg = (e: any) =>
  e?.code === "42501" ? "Permission denied by the database (42501)." :
  e?.message ? `${e.message}${e.code ? ` (${e.code})` : ""}` :
  e?.code ? `Database error (code ${e.code}).` : "Unexpected error. See the browser console for details.";
