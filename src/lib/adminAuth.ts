import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
export type AuthState = "loading" | "out" | "denied" | "in" | "error";
/** Single source of truth for admin auth. Authorization = server-side is_admin() RPC; the UI guard is only convenience (RLS enforces it). */
export function useAdminAuth() {
  const [state, setState] = useState<AuthState>("loading");
  const check = useCallback(async () => {
    if (!supabase) return setState("out");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return setState("out");
      const { data, error } = await supabase.rpc("is_admin");
      setState(error ? "error" : data ? "in" : "denied");
    } catch { setState("error"); }
  }, []);
  useEffect(() => {
    check();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange(ev => { if (ev === "SIGNED_OUT") setState("out"); else if (ev === "SIGNED_IN") check(); });
    return () => data.subscription.unsubscribe();
  }, [check]);
  const signIn = async (email: string, password: string) => { const { error } = await supabase!.auth.signInWithPassword({ email, password }); if (!error) await check(); return !error; };
  const signOut = async () => { await supabase!.auth.signOut(); setState("out"); };
  return { state, signIn, signOut, recheck: check };
}
