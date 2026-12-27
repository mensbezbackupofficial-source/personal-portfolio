// Profile data access (single row, id = 1). Takes a Supabase client so it can be tested without the Vite env.
// Draft/published separation: edits touch ONLY draft_data; publishing copies exactly the saved draft into published_data;
// unpublishing clears published_data (the draft is kept). Public visitors can only read published_data (column grant + RLS).
import type { SupabaseClient } from "@supabase/supabase-js";
export type ProfileRec = { id: number; draft_data: Record<string, any>; published_data: Record<string, any> | null; version: number | null; published_at: string | null; updated_at: string; updated_by: string | null };
const CONFLICT = "The profile changed elsewhere or you no longer have access. Reload and try again.";
export const differsFromLive = (r: ProfileRec | null) => !!r?.published_data && JSON.stringify(r.published_data) !== JSON.stringify(r.draft_data);
export function makeProfileApi(db: SupabaseClient) {
  const stamp = (uid: string | null) => ({ updated_at: new Date().toISOString(), updated_by: uid });
  // Optimistic lock on updated_at: a stale tab cannot silently overwrite newer changes.
  const upd = async (rec: ProfileRec, patch: Record<string, unknown>): Promise<ProfileRec> => {
    const { data, error } = await db.from("profiles").update(patch).eq("id", 1).eq("updated_at", rec.updated_at).select().maybeSingle();
    if (error) throw error;
    if (!data) throw new Error(CONFLICT);
    return data as ProfileRec;
  };
  return {
    async load(): Promise<ProfileRec | null> {
      const { data, error } = await db.from("profiles").select("*").eq("id", 1).maybeSingle();
      if (error) throw error; return data as ProfileRec | null;
    },
    async saveDraft(rec: ProfileRec | null, draft: Record<string, any>, uid: string | null): Promise<ProfileRec> {
      if (rec) return upd(rec, { draft_data: draft, ...stamp(uid) });
      const { data, error } = await db.from("profiles").insert({ id: 1, draft_data: draft, ...stamp(uid) }).select().single();
      if (error) throw error; return data as ProfileRec;
    },
    publish: (rec: ProfileRec, uid: string | null) => upd(rec, { published_data: rec.draft_data, version: (rec.version ?? 0) + 1, published_at: new Date().toISOString(), ...stamp(uid) }),
    unpublish: (rec: ProfileRec, uid: string | null) => upd(rec, { published_data: null, ...stamp(uid) }),
  };
}
