// Mare Liberum · the way to a large index of the web (since change 396): where neither the makers' own pages nor the open search engines hold the answer to a question, one search goes to
// Brave's independent index. The key lives only in this function's secrets (BRAVE_SEARCH_API_KEY), the owner types it in himself; the node never sees it, and neither does anybody who builds it.
// What comes back are signposts, addresses with a title and a line: the node opens the pages itself, by robots.txt, and quotes from them. Nothing of a question or a result is kept here
// (api-dashboard.search.brave.com, terms of service: no store and no cache of results, no passing them on as they are).
// Who may ask: the node (its own secret, checked by the database as in mare-mind), and a building session with a key the database names as valid, with a small share of its own.
// The purse (public.mare_web_take): Brave gives 5 dollars of credit a month, which is 1,000 searches. 950 of them are used, spread over the days, so that the last day of a month has some too.
// More is spent only out of what came in: ten cents of every euro of the month's settled sales. So it costs nothing before the sea earns, and grows by itself once it does.
//   POST { secret | key, at, sig, op: "ready" | "search" | "spent", body: { q, lang, country, fresh } }
// Deployed as the Edge Function "mare-web" (it does its own check, so it runs without a JWT).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const API = "https://api.search.brave.com/res/v1/web/search", FREE = 950, SHARE = 0.10, MICRO = 4_500; // (micro-euros a search: 5 dollars for 1,000)
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const env = (k: string) => Deno.env.get(k) ?? "";
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const rpc = (fn: string, body: unknown, key: string, ms = 5000) => fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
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
    return await crypto.subtle.verify("Ed25519", k, b64(sig), new TextEncoder().encode(`mare-web/v1\n${await sha(said)}\n${at}`));
  } catch { return false; }
}
// one search is taken from the purse before it goes out, and given back where Brave did not serve it
const purse = async (who: string, n: number) => { try { const r = await rpc("mare_web_take", { p_who: who, p_n: n, p_free: FREE, p_share: SHARE, p_micro: MICRO }, env("SUPABASE_SERVICE_ROLE_KEY")); return r.ok ? await r.json() : null; } catch { return null; } };
const plain = (s: unknown, n: number) => String(s ?? "").replace(/<[^>]+>/g, "").replace(/&(?:amp|#38);/g, "&").replace(/&(?:quot|#34);/g, '"').replace(/&(?:#x27|#39|apos);/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim().slice(0, n);
// the names Brave has for the languages it takes
const LANGS = new Set("ar bg bn ca cs da de el en es et eu fi fr gl gu he hi hr hu is it jp kn ko lt lv ml mr ms nb nl pa pl pt-br ro ru sk sl sr sv ta te th tr uk vi zh-hans".split(" ")), LANG: Record<string, string> = { ja: "jp", zh: "zh-hans", pt: "pt-br", no: "nb" };
let says: Record<string, string> | null = null; // what Brave itself writes beside an answer about what is left of the account
let shut = 0, why = ""; // Brave said no (no credit, a key that is not valid): nobody asks again for a while

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: 'POST { secret, op: "ready" | "search" | "spent", body }' }, 405);
  let b: any = null; try { const t = await req.text(); if (t.length <= 20_000) b = JSON.parse(t); } catch { /* not JSON */ }
  const op = String(b?.op ?? ""), said = JSON.stringify(b?.body ?? null); if (!["ready", "search", "spent"].includes(op)) return json({ error: "bad request" }, 400);
  const who = typeof b?.secret === "string" ? ((await writer(b.secret)) ? "node" : "") : ((await session(String(b?.key ?? ""), String(b?.at ?? ""), String(b?.sig ?? ""), `${op}\n${said}`)) ? "session" : "");
  if (!who) return json({ error: "not allowed" }, 403);
  const key = env("BRAVE_SEARCH_API_KEY").trim(); if (op === "ready") return json({ ready: !!key && shut < Date.now(), ...(key ? (shut > Date.now() ? { why } : {}) : { why: "no key yet" }) });
  if (op === "spent") return json({ who, ...((await purse(who, 0)) ?? { error: "the purse did not answer" }), ...(says ? { brave_says: says } : {}) });
  if (!key) return json({ error: "no key yet" }, 503); if (shut > Date.now()) return json({ error: why, until: new Date(shut).toISOString() }, 503);
  const x = b.body ?? {}, q = String(x.q ?? "").replace(/\s+/g, " ").trim().split(" ").slice(0, 48).join(" ").slice(0, 380); if (q.length < 3) return json({ error: "a question of at least three letters" }, 400);
  const p = await purse(who, 1); if (!p?.ok) return json({ error: p ? "the searches of today are used up" : "the purse did not answer", ...(p ?? {}) }, p ? 429 : 503);
  const u = new URL(API); u.searchParams.set("q", q); u.searchParams.set("count", "10"); u.searchParams.set("result_filter", "web"); u.searchParams.set("extra_snippets", "true"); u.searchParams.set("text_decorations", "false");
  const lang = LANG[String(x.lang ?? "")] ?? String(x.lang ?? ""); if (LANGS.has(lang)) u.searchParams.set("search_lang", lang); if (/^[A-Z]{2}$/.test(String(x.country ?? ""))) u.searchParams.set("country", x.country); if (["pd", "pw", "pm", "py"].includes(x.fresh)) u.searchParams.set("freshness", x.fresh);
  const t0 = Date.now(); let r: Response; try { r = await fetch(u, { headers: { accept: "application/json", "x-subscription-token": key }, signal: AbortSignal.timeout(Math.min(6000, Math.max(800, Number(x.ms) || 3000))) }); } catch { return json({ error: "Brave did not answer in time" }, 504); }
  says = Object.fromEntries([...r.headers].filter(([k]) => k.startsWith("x-ratelimit") || k.startsWith("x-credit")).map(([k, v]) => [k, v.slice(0, 80)]));
  if (!r.ok) { const t = (await r.text()).slice(0, 300); await purse(who, -1); const bad = r.status === 401 || /TOKEN_INVALID|invalid.{0,20}token/i.test(t); if (bad || [402, 403].includes(r.status) || (r.status === 429 && /quota|credit|USAGE_LIMIT|monthly/i.test(t))) { why = bad ? "Brave does not take the key" : "Brave says the credit is used up"; shut = Date.now() + (bad ? 120_000 : 1_800_000); } return json({ error: `Brave answers ${r.status}`, why: t.replace(/[A-Za-z0-9_-]{24,}/g, "…") }, 502); }
  const j = await r.json().catch(() => null), rows = (Array.isArray(j?.web?.results) ? j.web.results : []).filter((w: any) => /^https?:\/\//.test(w?.url ?? "")).slice(0, 10).map((w: any) => ({ url: String(w.url).slice(0, 600), title: plain(w.title, 160), says: [plain(w.description, 300), ...(Array.isArray(w.extra_snippets) ? w.extra_snippets.slice(0, 3).map((s: unknown) => plain(s, 300)) : [])].filter(Boolean).join(" … ").slice(0, 900), ...(w.page_age ? { day: String(w.page_age).slice(0, 10) } : {}) }));
  return json({ ok: true, rows, ms: Date.now() - t0, left_today: p.left_today, left: p.left });
});
