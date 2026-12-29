// Mare Liberum · the way to a mind that is rented by the token (since 3.271): a node that proves its secret has one question thought about, or
// one list of texts turned into vectors, on the GPUs behind Hetzner's Inference API (open models, in Hetzner's own data centres in the EU,
// nothing of a question is kept there: docs.hetzner.com/ai/inference-api).
// The key (HETZNER_INFERENCE_KEY) lives only in this function's secrets; the operator types it into the Supabase dashboard himself. The node never
// sees it, and neither does anybody who builds it. Hetzner stops the key at its own monthly ceiling; this function stops earlier, at so much a day.
// Who may ask: the node (its own secret, checked by the database as in mare-mpp), and a building session with a key the database names as valid
// (mare_ship.keys, the same keys that may deliver code), so that a change can be measured before it is delivered. Both have a purse of their own.
// (since 29 December 2026) Two more are for the simulated customers (body.purse, only from the node; node/panel.mjs): "paid" for looks somebody paid for,
// "taste" for the free ones. So many looks never leave the shared brain without a mind, and the free ones never eat what was paid for. An answer says
// which purse it came from: by that the node knows that the free looks have one of their own, and gives out more of them.
//   POST { secret | key, at, sig, op: "ready" | "chat" | "embed" | "spent", body }
// It passes on nothing else: four named models, at most 2,000 tokens out, no tools, no files. Nothing here is secret; deployed as the Edge Function
// "mare-mind" (it does its own check, so it runs without a JWT).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const API = "https://inference.hetzner.com/v1";
// micro-euros for a million tokens, value added tax included (19 %): in, in from the cache, out
export const MODELS: Record<string, { id: string; in: number; cached: number; out: number; quiet: string }> = {
  flash: { id: "zai-org/GLM-5.3-Flash", in: 119_000, cached: 29_750, out: 476_000, quiet: "low" },
  qwen: { id: "Qwen/Qwen4-35B-A3B", in: 65_450, cached: 11_900, out: 392_700, quiet: "none" },
  elf: { id: "Aleph-Alpha/Bienenelfe-1", in: 83_300, cached: 21_420, out: 333_200, quiet: "none" },
  big: { id: "zai-org/GLM-5.3", in: 749_700, cached: 188_020, out: 2_998_800, quiet: "low" },
};
const EMBED = { id: "BAAI/bge-m3", in: 11_900 };
const DAY = { node: Number(Deno.env.get("MARE_MIND_DAY_NODE") ?? 600_000), session: Number(Deno.env.get("MARE_MIND_DAY_SESSION") ?? 1_500_000), paid: Number(Deno.env.get("MARE_MIND_DAY_PAID") ?? 3_000_000), taste: Number(Deno.env.get("MARE_MIND_DAY_TASTE") ?? 2_000_000) };
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const env = (k: string) => Deno.env.get(k) ?? "";
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

const rpc = (fn: string, body: unknown, key: string, ms = 8000) => fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
// a yes is remembered for five minutes in this instance, by the checksum of the secret; a no is asked again every time
const known = new Map<string, number>();
async function writer(secret: string): Promise<boolean> {
  if (secret.length < 32 || secret.length > 256) return false; const h = await sha(secret); if ((known.get(h) ?? 0) > Date.now()) return true;
  try { const r = await rpc("mare_mem_get", { secret, ks: [] }, env("SUPABASE_ANON_KEY")); await r.body?.cancel(); if (r.ok) { if (known.size > 20) known.clear(); known.set(h, Date.now() + 300_000); } return r.ok; } catch { return false; }
}
async function session(key: string, at: string, sig: string, said: string): Promise<boolean> {
  if (!/^[A-Za-z0-9+/]{43}=$/.test(key) || !/^\d{10}$/.test(at) || !/^[A-Za-z0-9+/]{86}==$/.test(sig) || Math.abs(Date.now() / 1000 - Number(at)) > 120) return false;
  try {
    const r = await rpc("mare_ship_keys", {}, env("SUPABASE_ANON_KEY")), l = r.ok ? await r.json() : []; if (!Array.isArray(l) || !l.some((x) => x?.pub === key && Date.parse(x.expires_at) > Date.now())) return false;
    const k = await crypto.subtle.importKey("raw", b64(key), { name: "Ed25519" }, false, ["verify"]);
    return await crypto.subtle.verify("Ed25519", k, b64(sig), new TextEncoder().encode(`mare-mind/v1\n${await sha(said)}\n${at}`));
  } catch { return false; }
}
// the purse of the day: what a call may cost at most is taken before it goes out, and corrected when the bill is there. No purse, no call
const book = async (who: string, model: string, d: { calls: number; tin: number; tout: number; micro: number }, cap: number): Promise<number | null> => {
  try { const r = await rpc("mare_mind_book", { p_who: who, p_model: model, p_calls: d.calls, p_in: d.tin, p_out: d.tout, p_micro: d.micro, p_cap: cap }, env("SUPABASE_SERVICE_ROLE_KEY")); return r.ok ? Number(await r.json()) : null; } catch { return null; }
};
const later = (p: Promise<unknown>) => { try { (globalThis as any).EdgeRuntime.waitUntil(p); } catch { /* the instance waits for it anyway */ } };
const weigh = (s: string) => Math.ceil(new TextEncoder().encode(s).length / 2.6);

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST { secret, op: \"ready\" | \"chat\" | \"embed\" | \"spent\", body }" }, 405);
  let b: any = null; try { const t = await req.text(); if (t.length <= 1_500_000) b = JSON.parse(t); } catch { /* not JSON */ }
  const op = String(b?.op ?? ""), said = JSON.stringify(b?.body ?? null); if (!["ready", "chat", "embed", "spent"].includes(op)) return json({ error: "bad request" }, 400);
  const own = typeof b?.secret === "string" ? ((await writer(b.secret)) ? "node" : "") : ((await session(String(b?.key ?? ""), String(b?.at ?? ""), String(b?.sig ?? ""), `${op}\n${said}`)) ? "session" : "");
  if (!own) return json({ error: "not allowed" }, 403); const who = own === "node" && ["paid", "taste"].includes(b?.body?.purse) ? b.body.purse : own;
  const key = env("HETZNER_INFERENCE_KEY").trim(), cap = DAY[who as "node" | "session" | "paid" | "taste"]; if (op === "spent") return json({ who, day_micro_eur: await book(who, "-", { calls: 0, tin: 0, tout: 0, micro: 0 }, 1e15), cap_micro_eur: cap });
  if (!key) return json({ ready: false, why: "no key yet" }, op === "ready" ? 200 : 503);
  const auth = { authorization: `Bearer ${key}`, "content-type": "application/json", accept: "application/json" };
  if (op === "ready") { try { const r = await fetch(`${API}/models`, { headers: auth, signal: AbortSignal.timeout(8000) }), j = r.ok ? await r.json() : (await r.body?.cancel(), null); return json({ ready: r.ok, ...(r.ok ? { models: (j?.data ?? []).map((m: any) => m.id).slice(0, 20) } : { why: `Hetzner answers ${r.status}` }) }); } catch { return json({ ready: false, why: "Hetzner did not answer" }); } }

  const x = b.body ?? {}, t0 = Date.now();
  if (op === "embed") {
    const list = Array.isArray(x.input) ? x.input.map((s: unknown) => String(s ?? "").slice(0, 4000)) : []; if (!list.length || list.length > 256 || list.some((s: string) => !s.trim())) return json({ error: "1 to 256 texts" }, 400);
    const worst = list.reduce((n: number, s: string) => n + weigh(s), 0), max = Math.ceil(worst * EMBED.in / 1e6), left = await book(who, "bge-m3", { calls: 1, tin: worst, tout: 0, micro: max }, cap); if (left === null || left < 0) return json({ error: left === null ? "the purse did not answer" : "the purse of the day is empty" }, left === null ? 503 : 429);
    let r: Response; try { r = await fetch(`${API}/embeddings`, { method: "POST", headers: auth, body: JSON.stringify({ model: EMBED.id, input: list, encoding_format: "float" }), signal: AbortSignal.timeout(60_000) }); } catch { return json({ error: "Hetzner did not answer" }, 504); }
    if (!r.ok) { const why = (await r.text()).slice(0, 200); later(book(who, "bge-m3", { calls: 0, tin: -worst, tout: 0, micro: -max }, 1e15)); return json({ error: `Hetzner answers ${r.status}`, why, retry_after: r.headers.get("retry-after") }, r.status === 429 ? 429 : 502); }
    const j = await r.json(), rows = (j.data ?? []).sort((a: any, c: any) => a.index - c.index), dims = rows[0]?.embedding?.length ?? 0, out = new Int8Array(rows.length * dims);
    // one byte a number: every vector is made one long, then stretched by the same 480, which holds what bge-m3 gives (nothing past 0.26 seen)
    rows.forEach((d: any, i: number) => { let s = 0; for (const v of d.embedding) s += v * v; const f = 480 / (Math.sqrt(s) || 1); for (let k = 0; k < dims; k++) out[i * dims + k] = Math.max(-127, Math.min(127, Math.round(d.embedding[k] * f))); });
    const tin = Number(j.usage?.prompt_tokens ?? worst); later(book(who, "bge-m3", { calls: 0, tin: tin - worst, tout: 0, micro: Math.ceil(tin * EMBED.in / 1e6) - max }, 1e15));
    let s = ""; const u = new Uint8Array(out.buffer); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
    return json({ ok: true, n: rows.length, dims, i8: btoa(s), tokens: tin, ms: Date.now() - t0 });
  }

  const m = MODELS[String(x.model ?? "flash")], msgs = Array.isArray(x.messages) ? x.messages.filter((q: any) => ["system", "user", "assistant"].includes(q?.role) && typeof q.content === "string") : [];
  if (!m || !msgs.length || msgs.length > 12) return json({ error: "a model by its short name and 1 to 12 messages" }, 400);
  const most = Math.min(2000, Math.max(16, Number(x.max_tokens) || 400)), size = msgs.reduce((n: number, q: any) => n + weigh(q.content), 0); if (size > 60_000) return json({ error: "too long" }, 413);
  const name = String(x.model ?? "flash"), max = Math.ceil((size * m.in + most * m.out) / 1e6), left = await book(who, name, { calls: 1, tin: size, tout: most, micro: max }, cap);
  if (left === null || left < 0) return json({ error: left === null ? "the purse did not answer" : "the purse of the day is empty" }, left === null ? 503 : 429);
  const back = () => later(book(who, name, { calls: 0, tin: -size, tout: -most, micro: -max }, 1e15));
  let r: Response; try { r = await fetch(`${API}/chat/completions`, { method: "POST", headers: auth, signal: AbortSignal.timeout(Math.min(90_000, Math.max(1500, Number(x.ms) || 30_000))),
    body: JSON.stringify({ model: m.id, messages: msgs, max_tokens: most, temperature: Number.isFinite(x.temperature) ? x.temperature : 0, seed: 7, reasoning_effort: ["low", "high"].includes(x.effort) ? x.effort : m.quiet, ...(x.schema && typeof x.schema === "object" ? { response_format: { type: "json_schema", json_schema: { name: "answer", strict: true, schema: x.schema } } } : {}) }) }); }
  catch (e) { return json({ error: (e as Error)?.name === "TimeoutError" ? "the model took too long" : "Hetzner did not answer" }, 504); }
  if (!r.ok) { const why = (await r.text()).slice(0, 300); back(); return json({ error: `Hetzner answers ${r.status}`, why, retry_after: r.headers.get("retry-after") }, r.status === 429 ? 429 : 502); }
  const j = await r.json(), u = j.usage ?? {}, tin = Number(u.prompt_tokens ?? size), hit = Number(u.prompt_tokens_details?.cached_tokens ?? 0), tout = Number(u.completion_tokens ?? most), micro = Math.ceil(((tin - hit) * m.in + hit * m.cached + tout * m.out) / 1e6);
  later(book(who, name, { calls: 0, tin: tin - size, tout: tout - most, micro: micro - max }, 1e15));
  return json({ ok: true, text: String(j.choices?.[0]?.message?.content ?? ""), ended: j.choices?.[0]?.finish_reason ?? null, model: m.id, tokens: { in: tin, cached: hit, out: tout }, micro_eur: micro, purse: who, ms: Date.now() - t0 });
});
