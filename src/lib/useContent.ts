import { useEffect, useState } from "react";
import { supabase, supabaseConfigured } from "./supabase";
import { FALLBACK } from "../data/seed";
type Row = Record<string, any>;
const cache = new Map<string, Row[]>();
/** Reads ONLY published_data (anon role has column-level SELECT; drafts are unreachable). Cached per session. */
export function usePublished(table: "projects" | "businesses") {
  const [rows, setRows] = useState<Row[]>(cache.get(table) ?? []);
  const [loading, setLoading] = useState(!cache.has(table) && supabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!supabase || cache.has(table)) return;
    supabase.from(table).select("slug,published_data,is_featured,sort_order").order("sort_order").then(({ data, error }) => {
      if (error) setError(error.message);
      else { const r = (data ?? []).filter(d => d.published_data).map(d => ({ slug: d.slug, ...d.published_data })); cache.set(table, r); setRows(r); }
      setLoading(false);
    });
  }, [table]);
  return { rows: (supabaseConfigured ? rows : FALLBACK[table]) as Row[], loading, error, usingFallback: !supabaseConfigured };
}
const pcache: { v?: Row | null } = {};
/** Published profile (hero headline/intro). Returns null if none published → UI uses translated fallback. */
export function usePublishedProfile() {
  const [p, setP] = useState<Row | null>(pcache.v ?? null);
  useEffect(() => {
    if (!supabase || pcache.v !== undefined) return;
    supabase.from("profiles").select("published_data").eq("id", 1).maybeSingle().then(({ data }) => { pcache.v = data?.published_data ?? null; setP(pcache.v ?? null); });
  }, []);
  return p;
}
