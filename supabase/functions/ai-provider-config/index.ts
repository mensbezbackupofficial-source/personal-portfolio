import { cors, json, requireAdmin, encrypt } from "../_shared/mod.ts";
const PUBLIC = "id,name,provider_type,base_url,model,api_version,org_id,extra_params,key_last4,is_active,status,last_tested_at,last_error";
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const db = await requireAdmin(req);
  if (!db) return json({ error: "Forbidden" }, 403);
  try {
    const b = await req.json();
    switch (b.action) {
      case "list": { const { data } = await db.from("ai_provider_configs").select(PUBLIC); return json({ configs: data }); }
      case "save": { // create, or update; api_key optional on update (= keep existing)
        const row: Record<string, unknown> = { name: b.name, provider_type: b.provider_type, base_url: b.base_url, model: b.model, api_version: b.api_version || null, org_id: b.org_id || null, extra_params: b.extra_params ?? {}, status: "untested", updated_at: new Date().toISOString() };
        if (!/^https:\/\//.test(b.base_url ?? "")) return json({ error: "Base URL must use https" }, 400);
        if (b.api_key) { row.key_cipher = await encrypt(b.api_key); row.key_last4 = String(b.api_key).slice(-4); }
        const q = b.id ? db.from("ai_provider_configs").update(row).eq("id", b.id) : (b.api_key ? db.from("ai_provider_configs").insert(row) : null);
        if (!q) return json({ error: "API key required" }, 400);
        const { data, error } = await q.select(PUBLIC).single();
        return error ? json({ error: "Save failed" }, 400) : json({ config: data }); // key is never returned
      }
      case "activate": { await db.from("ai_provider_configs").update({ is_active: false }).eq("is_active", true); const { error } = await db.from("ai_provider_configs").update({ is_active: true }).eq("id", b.id); return json({ ok: !error }); }
      case "deactivate": { await db.from("ai_provider_configs").update({ is_active: false }).eq("id", b.id); return json({ ok: true }); }
      case "remove": { if (!b.confirm) return json({ error: "Confirmation required" }, 400); await db.from("ai_provider_configs").delete().eq("id", b.id); return json({ ok: true }); }
      default: return json({ error: "Unknown action" }, 400);
    }
  } catch { return json({ error: "Request failed" }, 500); } // never echo internals/secrets
});
