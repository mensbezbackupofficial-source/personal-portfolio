import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
export const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey", "Content-Type": "application/json" };
export const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: cors });
/** Verifies JWT + admin membership. Returns a service-role client for trusted operations, or null. */
export async function requireAdmin(req: Request) {
  const url = Deno.env.get("SUPABASE_URL")!;
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
  const { data: { user } } = await asUser.auth.getUser();
  if (!user) return null;
  const { data: ok } = await asUser.rpc("is_admin");
  return ok ? createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!) : null;
}
async function key() {
  const secret = Deno.env.get("AI_KEY_ENCRYPTION_SECRET");
  if (!secret || secret.length < 32) throw new Error("AI_KEY_ENCRYPTION_SECRET missing or too short");
  const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export async function encrypt(plain: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(), new TextEncoder().encode(plain)));
  return b64(iv) + "." + b64(ct);
}
export async function decrypt(blob: string) {
  const [iv, ct] = blob.split(".");
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, await key(), unb64(ct)));
}
