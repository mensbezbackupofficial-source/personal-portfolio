import { cors, json, requireAdmin, decrypt } from "../_shared/mod.ts";
import { adapters } from "../_shared/adapters.ts";
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const db = await requireAdmin(req);
  if (!db) return json({ error: "Forbidden" }, 403);
  try {
    const { id } = await req.json();
    const { data: c } = await db.from("ai_provider_configs").select("*").eq("id", id).single();
    if (!c) return json({ error: "Not found" }, 404);
    const adapter = adapters[c.provider_type];
    if (!adapter) return json({ ok: false, error: "No adapter for this provider type yet" });
    const r = await adapter(c, await decrypt(c.key_cipher), "Reply with the single word: ok", 8);
    await db.from("ai_provider_configs").update({ status: r.ok ? "connected" : "failed", last_error: r.ok ? null : r.error, last_tested_at: r.ok ? new Date().toISOString() : c.last_tested_at }).eq("id", id);
    return json({ ok: r.ok, error: r.error, usage: r.usage });
  } catch { return json({ ok: false, error: "Test failed (check server secret configuration)" }, 500); }
});
