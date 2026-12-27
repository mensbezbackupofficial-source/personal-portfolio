import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import { Asset, makeMediaApi } from "./mediaApi";
import { audioMeta, imageMeta, sha256Hex, videoMeta } from "./mediaMeta";
export function useMediaApi() {
  return useMemo(() => makeMediaApi(supabase!, { baseUrl: import.meta.env.VITE_SUPABASE_URL as string, anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string, getToken: async () => (await supabase!.auth.getSession()).data.session?.access_token ?? null }, { sha256Hex, imageMeta, videoMeta, audioMeta }), []);
}
/** Resolves preview/thumbnail URLs (signed for private assets) for the visible rows. */
export function useAssetUrls(api: ReturnType<typeof useMediaApi>, rows: Asset[]) {
  const [u, setU] = useState<{ full: Record<string, string>; thumb: Record<string, string> }>({ full: {}, thumb: {} });
  useEffect(() => { let live = true; if (!rows.length) { setU({ full: {}, thumb: {} }); return; } api.resolve(rows).then(r => live && setU(r)).catch(() => live && setU({ full: {}, thumb: {} })); return () => { live = false; }; }, [api, rows]);
  return u;
}
