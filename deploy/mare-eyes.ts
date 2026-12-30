// Mare Liberum · eyes that are rented by the look (since 30 December 2026): a node that proves its secret has one picture looked at, on the GPUs behind Hetzner's Inference API (open models, in Hetzner's own
// data centres in the EU). A sister of deploy/mare-mind.ts and beside it on purpose, so that a change here can never stop the shared brain: the same proof, the same purses, the same key, which lives only in the
// secrets of the functions (HETZNER_INFERENCE_KEY) and is seen by neither the node nor whoever builds it.
//   POST { secret | key, at, sig, op: "ready" | "see", body }
//   see   { model: "flash" | "qwen", system, user, image: { type, b64 }, schema, max_tokens, ms, purse: "paid" | "taste" }  → { ok, text, tokens, micro_eur }
// One picture a call, five kinds of picture, at most 4 MB of it, at most 600 tokens out, no tools, no addresses: what is looked at comes in the call itself. Nothing is kept. It does its own check, so it runs
// without a JWT.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const API = "https://inference.hetzner.com/v1", env = (k: string) => Deno.env.get(k) ?? "";
// micro-euros for a million tokens, value added tax included (19 %): in, in from the cache, out
export const EYES: Record<string, { id: string; in: number; cached: number; out: number; quiet: string }> = {
  flash: { id: "zai-org/GLM-5.3-Flash", in: 119_000, cached: 29_750, out: 476_000, quiet: "low" },
  qwen: { id: "Qwen/Qwen4-35B-A3B", in: 65_450, cached: 11_900, out: 392_700, quiet: "none" },
};
// what a day may cost: the purses of mare-mind, reckoned the same way (a base, more of it until the end of 31 December as the owner said, and a share of what strangers paid today, so that no ceiling ever stops a
// sale). Both functions spend from one sum. So the eyes stop a euro earlier: a catalogue of pictures never takes the last of a purse from somebody who waits for an answer at a front desk
type Purse = "session" | "paid" | "taste";
const DAY: Record<Purse, number> = { session: Number(env("MARE_MIND_DAY_SESSION") || 1_500_000), paid: Number(env("MARE_MIND_DAY_PAID") || 3_000_000), taste: Number(env("MARE_MIND_DAY_TASTE") || 2_000_000) };
const MORE = { until: Date.parse("2027-01-01T00:00:00Z"), session: 2_500_000, paid: 3_000_000, taste: 10_000_000 } as const, KEEP: Record<Purse, number> = { session: 0, paid: 1_000_000, taste: 1_000_000 };
const SHARE: Record<Purse, number> = { session: 0, paid: 0.30, taste: 0.10 }, TOP: Record<Purse, number> = { session: 2_500_000, paid: 1_000_000_000, taste: 300_000_000 };
const capOf = (who: Purse, came: number, now = Date.now()) => Math.min(TOP[who], Math.max(DAY[who], now < MORE.until ? MORE[who] : 0) + Math.floor(SHARE[who] * Math.max(0, came))) - KEEP[who];
// a picture is counted with this many tokens before it goes out; the bill corrects it
const LOOK = 6000;
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const rpc = (fn: string, body: unknown, key: string, ms = 8000) => fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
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
const book = async (who: string, model: string, d: { calls: number; tin: number; tout: number; micro: number }, cap: number): Promise<number | null> => {
  try { const r = await rpc("mare_mind_book", { p_who: who, p_model: model, p_calls: d.calls, p_in: d.tin, p_out: d.tout, p_micro: d.micro, p_cap: cap }, env("SUPABASE_SERVICE_ROLE_KEY")); return r.ok ? Number(await r.json()) : null; } catch { return null; }
};
let came = 0, cameAt = 0, cameDay = "", asking: Promise<void> | null = null;
const income = async (): Promise<number> => {
  const day = new Date().toISOString().slice(0, 10); if (day !== cameDay) { came = 0; cameAt = 0; cameDay = day; }
  if (Date.now() - cameAt > 60_000) await (asking ??= (async () => { try { const r = await rpc("mare_mind_income", {}, env("SUPABASE_SERVICE_ROLE_KEY"), 3000), n = r.ok ? Number(await r.json()) : NaN; if (Number.isFinite(n) && n >= 0) came = n; } catch { /* the books did not answer */ } cameAt = Date.now(); })().finally(() => { asking = null; }));
  return came;
};
const later = (p: Promise<unknown>) => { try { (globalThis as any).EdgeRuntime.waitUntil(p); } catch { /* the instance waits for it anyway */ } };
const weigh = (s: string) => Math.ceil(new TextEncoder().encode(s).length / 2.6);

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST { secret, op: \"ready\" | \"see\", body }" }, 405);
  let b: any = null; try { const t = await req.text(); if (t.length <= 6_000_000) b = JSON.parse(t); } catch { /* not JSON */ }
  const op = String(b?.op ?? ""); if (!["ready", "see"].includes(op)) return json({ error: "bad request" }, 400);
  const own = typeof b?.secret === "string" ? ((await writer(b.secret)) ? "node" : "") : ((await session(String(b?.key ?? ""), String(b?.at ?? ""), String(b?.sig ?? ""), `${op}\n${JSON.stringify(b?.body ?? null)}`)) ? "session" : "");
  if (!own) return json({ error: "not allowed" }, 403); const key = env("HETZNER_INFERENCE_KEY").trim(); if (!key) return json({ ready: false, why: "no key yet" }, op === "ready" ? 200 : 503);
  const auth = { authorization: `Bearer ${key}`, "content-type": "application/json", accept: "application/json" };
  if (op === "ready") { try { const r = await fetch(`${API}/models`, { headers: auth, signal: AbortSignal.timeout(8000) }), j = r.ok ? await r.json() : (await r.body?.cancel(), null), l = (j?.data ?? []).map((m: any) => m.id); return json({ ready: r.ok && Object.values(EYES).every((m) => l.includes(m.id)), models: l.slice(0, 20) }); } catch { return json({ ready: false, why: "Hetzner did not answer" }); } }

  const x = b.body ?? {}, t0 = Date.now(), name = String(x.model ?? "flash"), m = EYES[name], pic = x.image ?? {}, who: Purse = own === "session" ? "session" : x.purse === "paid" ? "paid" : "taste";
  if (!m || typeof x.system !== "string" || typeof x.user !== "string") return json({ error: "a model by its short name, system and user" }, 400);
  if (!/^image\/(?:jpeg|png|webp|gif|avif)$/.test(String(pic.type)) || typeof pic.b64 !== "string" || pic.b64.length < 40 || pic.b64.length > 5_600_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(pic.b64.slice(0, 2000) + pic.b64.slice(-200))) return json({ error: "one picture: { type, b64 }, at most 4 MB" }, 400);
  const most = Math.min(600, Math.max(16, Number(x.max_tokens) || 300)), size = weigh(x.system) + weigh(x.user); if (size > 6000) return json({ error: "too long" }, 413);
  const cap = capOf(who, SHARE[who] ? await income() : 0), max = Math.ceil(((size + LOOK) * m.in + most * m.out) / 1e6), left = await book(who, `${name}-eyes`, { calls: 1, tin: size + LOOK, tout: most, micro: max }, cap);
  if (left === null || left < 0) return json({ error: left === null ? "the purse did not answer" : "the purse of the day is empty" }, left === null ? 503 : 429);
  const back = () => later(book(who, `${name}-eyes`, { calls: 0, tin: -(size + LOOK), tout: -most, micro: -max }, 1e15));
  const messages = [{ role: "system", content: x.system }, { role: "user", content: [{ type: "image_url", image_url: { url: `data:${pic.type};base64,${pic.b64}` } }, { type: "text", text: x.user }] }];
  let r: Response; try { r = await fetch(`${API}/chat/completions`, { method: "POST", headers: auth, signal: AbortSignal.timeout(Math.min(60_000, Math.max(3000, Number(x.ms) || 25_000))), body: JSON.stringify({ model: m.id, messages, max_tokens: most, temperature: 0, seed: 7, reasoning_effort: m.quiet, ...(x.schema && typeof x.schema === "object" ? { response_format: { type: "json_schema", json_schema: { name: "answer", strict: true, schema: x.schema } } } : {}) }) }); }
  catch (e) { return json({ error: (e as Error)?.name === "TimeoutError" ? "the model took too long" : "Hetzner did not answer" }, 504); }
  if (!r.ok) { const why = (await r.text()).slice(0, 300); back(); return json({ error: `Hetzner answers ${r.status}`, why, retry_after: r.headers.get("retry-after") }, r.status === 429 ? 429 : 502); }
  const j = await r.json(), u = j.usage ?? {}, tin = Number(u.prompt_tokens ?? size + LOOK), hit = Number(u.prompt_tokens_details?.cached_tokens ?? 0), tout = Number(u.completion_tokens ?? most), micro = Math.ceil(((tin - hit) * m.in + hit * m.cached + tout * m.out) / 1e6);
  later(book(who, `${name}-eyes`, { calls: 0, tin: tin - size - LOOK, tout: tout - most, micro: micro - max }, 1e15));
  return json({ ok: true, text: String(j.choices?.[0]?.message?.content ?? ""), ended: j.choices?.[0]?.finish_reason ?? null, model: m.id, tokens: { in: tin, cached: hit, out: tout }, micro_eur: micro, purse: who, ms: Date.now() - t0 });
});
