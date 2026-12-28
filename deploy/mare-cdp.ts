// Mare Liberum · the way to Coinbase's x402 facilitator (since 3.269): a node that proves its secret has one payment verified or settled there.
// Why: Coinbase's catalogue (Agentic Market, the x402 Bazaar) learns a door from the first payment that its own facilitator settles for it, and
// that facilitator asks for an API key. The key (CDP_API_KEY_ID, CDP_API_KEY_SECRET: an Ed25519 key of a CDP project) lives only in this
// function's secrets; the operator types it into the Supabase dashboard himself. The node never sees it, and neither does anybody who builds it.
// The node sends its own secret (checked by the database, as in mare-mpp) and what the facilitator needs; this function answers what Coinbase said.
// It passes on nothing else: only verify and settle, only USDC on Base, only to the two wallets of the sea (the one its node
// is set to and the default of node/pricing.mjs; MARE_PAY_TO here adds a third), at most one dollar. Without the two secrets it says { ready: false } and the node stays with the facilitator it has. Nothing here is secret;
// deployed as the Edge Function "mare-cdp" (it does its own check, so it runs without a JWT).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const HOST = "api.cdp.coinbase.com", AT = "/platform/v2/x402", USDC = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913", WALLETS = ["0x0b8108a7dce4cf3c5cbb83f5e82a74f284c3b27c", "0x0cac7d3c89be4f478e4c8f713c0d3d2d0954678d"];
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const b64u = (x: Uint8Array | string) => { const b = typeof x === "string" ? new TextEncoder().encode(x) : x; let s = ""; for (const c of b) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };

// the bearer Coinbase asks for: a JWT for exactly one call, two minutes long, signed with the Ed25519 key (64 bytes: seed and public half, base64)
export async function bearer(id: string, secret: string, call: string, now = Math.floor(Date.now() / 1000)): Promise<string> {
  const raw = Uint8Array.from(atob(secret.trim()), (c) => c.charCodeAt(0)); if (raw.length !== 64) throw new Error("not an Ed25519 key of 64 bytes");
  const key = await crypto.subtle.importKey("jwk", { kty: "OKP", crv: "Ed25519", d: b64u(raw.subarray(0, 32)), x: b64u(raw.subarray(32)) }, { name: "Ed25519" }, false, ["sign"]);
  const nonce = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const head = b64u(JSON.stringify({ alg: "EdDSA", kid: id, typ: "JWT", nonce })), body = b64u(JSON.stringify({ sub: id, iss: "cdp", uris: [call], iat: now, nbf: now, exp: now + 120 }));
  return `${head}.${body}.${b64u(new Uint8Array(await crypto.subtle.sign("Ed25519", key, new TextEncoder().encode(`${head}.${body}`))))}`;
}

// what may go through: a payment of at most a dollar in USDC on Base to a wallet of the sea → null, else why not
export function closed(b: any, wallets: string[]): string | null {
  const r = b?.paymentRequirements, sum = Number(r?.amount ?? r?.maxAmountRequired);
  if (!b || typeof b !== "object" || ![1, 2].includes(b.x402Version) || !b.paymentPayload || typeof b.paymentPayload !== "object" || !r || typeof r !== "object") return "not a payment";
  if (!wallets.includes(String(r.payTo ?? "").toLowerCase())) return "another wallet";
  if (String(r.asset ?? "").toLowerCase() !== USDC || !["base", "eip155:8453"].includes(r.network) || r.scheme !== "exact") return "not USDC on Base, exact";
  return Number.isSafeInteger(sum) && sum > 0 && sum <= 1_000_000 ? null : "the sum";
}

// the database itself says whether it knows this secret: the long memory answers only to a writer
async function writer(url: string, anon: string, secret: string): Promise<boolean> {
  try {
    const r = await fetch(`${url}/rest/v1/rpc/mare_mem_get`, { method: "POST", headers: { apikey: anon, authorization: `Bearer ${anon}`, "content-type": "application/json" }, body: JSON.stringify({ secret, ks: [] }) });
    await r.body?.cancel(); return r.ok;
  } catch { return false; /* the database did not answer */ }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST { secret, action: \"ready\" | \"verify\" | \"settle\", body }" }, 405);
  let b: Record<string, any> | null = null; try { const t = await req.text(); if (t.length <= 65_536) b = JSON.parse(t); } catch { /* not JSON */ }
  const secret = String(b?.secret ?? ""), action = String(b?.action ?? ""), env = (k: string) => Deno.env.get(k) ?? "";
  if (secret.length < 32 || secret.length > 256) return json({ error: "not allowed" }, 403);
  if (!["ready", "verify", "settle"].includes(action)) return json({ error: "bad request" }, 400);
  if (!(await writer(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), secret))) return json({ error: "not allowed" }, 403);
  const id = env("CDP_API_KEY_ID").trim(), key = env("CDP_API_KEY_SECRET").trim(); if (!id || !key) return json({ ready: false, why: "no key yet" }, action === "ready" ? 200 : 503);
  // ready means that Coinbase takes the key: the list of what it settles costs nothing and needs the same bearer
  const call = action === "ready" ? ["GET", `${AT}/supported`] : ["POST", `${AT}/${action}`], why = action === "ready" ? null : closed(b!.body, [...WALLETS, env("MARE_PAY_TO").toLowerCase()].filter(Boolean));
  if (why) return json({ error: "not passed on", why }, 400);
  let token = ""; try { token = await bearer(id, key, `${call[0]} ${HOST}${call[1]}`); } catch (e) { return json({ ready: false, why: `the key cannot sign: ${String((e as Error)?.message ?? e).slice(0, 120)}` }, action === "ready" ? 200 : 503); }
  try {
    const r = await fetch(`https://${HOST}${call[1]}`, { method: call[0], headers: { authorization: `Bearer ${token}`, "content-type": "application/json", accept: "application/json" }, ...(action === "ready" ? {} : { body: JSON.stringify(b!.body) }), signal: AbortSignal.timeout(action === "settle" ? 55_000 : 8_000) });
    if (action === "ready") { await r.body?.cancel(); return json({ ready: r.ok, ...(r.ok ? {} : { why: `Coinbase answers ${r.status}` }) }); }
    const said = await r.text(), ext = r.headers.get("extension-responses");
    return new Response(said, { status: r.status, headers: { "content-type": "application/json", "cache-control": "no-store", ...(ext ? { "extension-responses": ext } : {}) } });
  } catch { return json({ error: "Coinbase did not answer" }, 504); }
});
