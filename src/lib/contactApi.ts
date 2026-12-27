// Contact submissions data access. Takes a Supabase client so it can be tested without the Vite env.
// Every call goes through RLS (is_admin()) — a non-admin simply gets 0 rows / 0 affected rows.
import type { SupabaseClient } from "@supabase/supabase-js";
export type Submission = { id: string; name: string; email: string; subject: string; message: string; is_read: boolean; is_archived: boolean; created_at: string };
export type SubFilter = "all" | "unread" | "read" | "archived";
export const PAGE_SIZE = 20;
/** Quoted ilike pattern for PostgREST or(): quotes protect commas/parentheses; quote & backslash are stripped. (% and _ act as LIKE wildcards: a harmless superset match.) */
export const searchPattern = (q: string) => `"%${q.replace(/["\\]/g, "").slice(0, 100)}%"`;
export function makeContactApi(db: SupabaseClient) {
  const T = "contact_submissions";
  return {
    async list(filter: SubFilter, q: string, page: number): Promise<{ rows: Submission[]; count: number }> {
      let query = db.from(T).select("*", { count: "exact" }).order("created_at", { ascending: false }).range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
      if (filter === "unread") query = query.eq("is_read", false);
      if (filter === "read") query = query.eq("is_read", true);
      if (filter === "archived") query = query.eq("is_archived", true);
      const term = q.replace(/["\\]/g, "").trim();
      if (term) { const p = searchPattern(term); query = query.or(`name.ilike.${p},email.ilike.${p},message.ilike.${p}`); }
      const { data, error, count } = await query;
      if (error) {
        // PostgREST answers "416 / PGRST103" instead of an empty list when the offset is past the end (e.g. after deleting the last item of the last page).
        if (error.code === "PGRST103") { const m = /only (\d+) rows?/.exec(error.details ?? ""); return { rows: [], count: m ? Number(m[1]) : 0 }; }
        throw error;
      }
      return { rows: (data ?? []) as Submission[], count: count ?? 0 };
    },
    async update(id: string, patch: Partial<Pick<Submission, "is_read" | "is_archived">>): Promise<Submission> {
      const { data, error } = await db.from(T).update(patch).eq("id", id).select().maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Not updated: the message no longer exists or you no longer have access.");
      return data as Submission;
    },
    async remove(id: string): Promise<void> {
      const { data, error } = await db.from(T).delete().eq("id", id).select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Not deleted: the message no longer exists or you no longer have access.");
    },
  };
}
