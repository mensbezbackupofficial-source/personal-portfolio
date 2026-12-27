// Provider adapters: each owns auth, request format, response parsing, timeout. Add new providers here.
export type Cfg = { provider_type: string; base_url: string; model: string; api_version?: string | null; org_id?: string | null; extra_params?: Record<string, unknown> };
export type Result = { ok: boolean; text?: string; error?: string; usage?: unknown };
const trim = (u: string) => u.replace(/\/+$/, "");
async function post(url: string, headers: Record<string, string>, body: unknown): Promise<Result & { raw?: any }> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
    const raw = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, error: r.status === 401 || r.status === 403 ? "Invalid credentials" : r.status === 404 ? "Model or endpoint not found" : `Provider error ${r.status}` };
    return { ok: true, raw };
  } catch (e) { return { ok: false, error: (e as Error).name === "TimeoutError" ? "Request timed out" : "Network error" }; }
}
export const adapters: Record<string, (c: Cfg, key: string, prompt: string, maxTokens: number) => Promise<Result>> = {
  async openai_compatible(c, key, prompt, max) {
    const h: Record<string, string> = { Authorization: `Bearer ${key}` }; if (c.org_id) h["OpenAI-Organization"] = c.org_id;
    const r = await post(`${trim(c.base_url)}/chat/completions`, h, { model: c.model, max_tokens: max, messages: [{ role: "user", content: prompt }], ...c.extra_params });
    return r.ok ? { ok: true, text: r.raw?.choices?.[0]?.message?.content ?? "", usage: r.raw?.usage } : r;
  },
  async anthropic(c, key, prompt, max) {
    const r = await post(`${trim(c.base_url)}/v1/messages`, { "x-api-key": key, "anthropic-version": c.api_version || "2023-06-01" }, { model: c.model, max_tokens: max, messages: [{ role: "user", content: prompt }] });
    return r.ok ? { ok: true, text: r.raw?.content?.[0]?.text ?? "", usage: r.raw?.usage } : r;
  },
  async gemini(c, key, prompt, max) {
    const r = await post(`${trim(c.base_url)}/v1beta/models/${encodeURIComponent(c.model)}:generateContent`, { "x-goog-api-key": key }, { contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: max } });
    return r.ok ? { ok: true, text: r.raw?.candidates?.[0]?.content?.parts?.[0]?.text ?? "", usage: r.raw?.usageMetadata } : r;
  },
};
