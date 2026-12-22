// Mare Liberum · the decision for a tool (since 3.147, "Note 10"). On 3 Dec 2026 two agents tested the sea at /mcp/app and asked
// decide for an MCP server that audits websites for accessibility and performance: one got a LinkedIn workflow for 15.99 GBP,
// the other a Windows Server licence for 19 USD, called a strong match because "server" stood in its title. A need for a tool,
// an API or an agent is no purchase in a store: it is answered from the open index, judged by the words that say what the tool
// must do, and the pick is checked live where it can be (an MCP endpoint is asked initialize and tools/list; a paid x402 endpoint
// is asked its price), so "found" and "works" are no longer the same word.
//   need      a tool need names an MCP server, an API, an SDK, x402, A2A, a package registry, an endpoint, a webhook or open source
//   words     the words that say what the tool does: the need without the words that say what kind of thing it is
//   fit       an entry fits when its name, description and tags name at least half of those words (whole or with an ending)
//   order     share of the words named, then verified live, then the index's score
//   verify    remote MCP (streamable-http, sse, http): initialize then tools/list, VERIFY.ms each, kept VERIFY.keepMs; x402: the
//             402 answer with its terms; a package: named as a package to run, never called; nothing is ever paid
// This module decides and verifies; it posts no call into the flow (no public request for a tool need).
import { fitIn, FIT } from './mem.mjs';

export const TOOLNEED = /\b(mcp|model context protocol|apis?|sdk|x402|a2a|npm|pypi|endpoint|webhook|open[- ]source|agent card)\b/i;
export const isToolNeed = (need) => TOOLNEED.test(String(need || ''));
const KINDWORDS = new Set(['mcp', 'model', 'context', 'protocol', 'server', 'servers', 'api', 'apis', 'sdk', 'x402', 'a2a', 'npm', 'pypi', 'endpoint', 'endpoints', 'webhook', 'webhooks', 'open', 'source', 'tool', 'tools', 'agent', 'agents', 'service', 'services', 'paid', 'free', 'card',
  'for', 'and', 'the', 'that', 'which', 'with', 'from', 'into', 'per', 'call', 'calls', 'find', 'need', 'needs', 'want', 'best', 'good', 'cheap', 'some', 'any', 'can', 'will', 'websites', 'website', 'web', 'site', 'sites', 'online']);
// the words that say what the tool must do; "websites" is kept when nothing else is left
export function toolWords(need) {
  const all = [...new Set(String(need || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2))];
  const keep = all.filter((w) => !KINDWORDS.has(w));
  return (keep.length ? keep : all.filter((w) => /^web|site/.test(w))).slice(0, 8);
}
export const kindsFor = (need) => {
  const s = String(need || '');
  if (/\bmcp\b|model context protocol/i.test(s)) return ['mcp'];
  if (/\bx402\b|\bper call\b|paid api/i.test(s)) return ['x402', 'api'];
  if (/\ba2a\b|agent card/i.test(s)) return ['a2a', 'agent'];
  return ['mcp', 'x402', 'api', 'a2a', 'skill'];
};
export const VERIFY = Object.freeze({ ms: 4000, keepMs: 12 * 3600e3, max: 2000, probesPerDecision: 6, perMinute: 60 });
export const TOOL_RULE = `A need that names an MCP server, an API, an SDK, x402, A2A, a package registry, an endpoint, a webhook or open source is a tool need: no store is asked and no public call is made. The open index is searched with the words that say what the tool must do; an entry fits when its name, description and tags name at least half of them (whole or with an ending). Order: share of the words named, then verified live, then the index's score. Verified live: a remote MCP endpoint answered initialize and tools/list within ${VERIFY.ms / 1000} s; a paid x402 endpoint answered 402 with its terms; nothing is paid. A package is named as a package to run, never called.`;

// the verdicts, kept in this process for VERIFY.keepMs
const KEPT = new Map();
export const keptVerdict = (url) => { const v = KEPT.get(String(url || '')); return v && Date.now() - v.t < VERIFY.keepMs ? v.verdict : null; };
const keep = (url, verdict) => { KEPT.set(url, { t: Date.now(), verdict }); if (KEPT.size > VERIFY.max) KEPT.delete(KEPT.keys().next().value); return verdict; };
// the sea asks at most VERIFY.perMinute new addresses a minute, so no one can make it a crawler of other servers
let minute = 0, asked = 0;
const mayAsk = () => { const m = Math.floor(Date.now() / 60000); if (m !== minute) { minute = m; asked = 0; } return ++asked <= VERIFY.perMinute; };
const busy = () => ({ at: new Date().toISOString(), live: null, ok: null, why: `the sea checks at most ${VERIFY.perMinute} new addresses a minute: ask again in a minute` });

// the body of a JSON-RPC answer, plain JSON or the last data line of an event stream that carries a result or an error
async function rpcBody(r, max = 200000) {
  const buf = new Uint8Array(await r.arrayBuffer()); if (buf.length > max) return null;
  const text = new TextDecoder().decode(buf);
  if (/event-stream/i.test(r.headers.get('content-type') || '')) {
    let last = null; for (const line of text.split(/\r?\n/)) { if (!line.startsWith('data:')) continue; try { const j = JSON.parse(line.slice(5).trim()); if (j && (j.result || j.error)) last = j; } catch {} }
    return last;
  }
  try { return JSON.parse(text); } catch { return null; }
}
// ask a remote MCP endpoint initialize and tools/list. safeUrl: the node's own check that an address is a plain public https one
export async function probeMcp(url, { safeUrl, ua = 'MareLiberum-check/1.0', version = '0', fetchFn = globalThis.fetch, ms = VERIFY.ms, full = false } = {}) {
  const kept = full ? null : keptVerdict(url); if (kept) return { ...kept, kept: true };
  if (!mayAsk()) return busy();
  const t0 = Date.now(), at = new Date().toISOString();
  try {
    const u = safeUrl ? await safeUrl(url) : new URL(url);
    const h = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'user-agent': ua, 'mcp-protocol-version': '2025-06-18' };
    const post = (body, extra = {}) => fetchFn(u, { method: 'POST', headers: { ...h, ...extra }, body: JSON.stringify(body), redirect: 'manual', signal: AbortSignal.timeout(ms) });
    const r1 = await post({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mare-liberum-check', version } } });
    if (r1.status === 401 || r1.status === 403) { await r1.body?.cancel(); return keep(url, { at, live: true, ok: false, status: r1.status, needs: 'authorization: the server answers, but only with a key or a login', ms: Date.now() - t0 }); }
    const j1 = await rpcBody(r1);
    if (!j1?.result) return keep(url, { at, live: false, ok: false, status: r1.status, why: 'no answer to initialize', ms: Date.now() - t0 });
    const sid = r1.headers.get('mcp-session-id'), sh = sid ? { 'mcp-session-id': sid } : {};
    await post({ jsonrpc: '2.0', method: 'notifications/initialized' }, sh).then((r) => r.body?.cancel()).catch(() => {});
    const r2 = await post({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, sh), j2 = await rpcBody(r2), tools = Array.isArray(j2?.result?.tools) ? j2.result.tools : null;
    // (since 3.250) full: the tools with their schemas go to the one who asked (node/capabilities.mjs), and are not kept here
    return (full ? (v) => ({ ...keep(url, v), list: tools, version: String(j1.result.serverInfo?.version || '') || undefined }) : (v) => keep(url, v))({ at, live: true, ok: !!tools, server: String(j1.result.serverInfo?.name || '').slice(0, 80) || undefined, protocol: j1.result.protocolVersion,
      tools: tools ? tools.length : null, names: tools ? tools.slice(0, 8).map((t) => String(t?.name || '').slice(0, 40)) : undefined, why: tools ? undefined : 'initialize answered, tools/list did not', ms: Date.now() - t0 });
  } catch (e) { return keep(url, { at, live: false, ok: false, why: String(e?.message || e).slice(0, 100), ms: Date.now() - t0 }); }
}
// how an entry is reached: a remote MCP address, a paid x402 address, or a package to run
export function reachOf(e) {
  const eps = Array.isArray(e?.metadata?.endpoints) ? e.metadata.endpoints : [];
  const remote = eps.find((x) => /^(streamable-http|sse|http|mcp)$/.test(String(x?.transport || '')) && /^https:\/\//.test(String(x?.url || '')));
  const paid = eps.find((x) => /x402/.test(String(x?.transport || '')) && /^https:\/\//.test(String(x?.url || '')));
  const pkg = eps.find((x) => x?.transport === 'package');
  if (remote && e?.metadata?.kind !== 'x402') return { how: 'remote', url: remote.url, transport: remote.transport };
  if (paid || (e?.metadata?.kind === 'x402' && /^https:\/\//.test(String(e?.url || '')))) return { how: 'x402', url: paid?.url || e.url, method: paid?.method };
  if (pkg) return { how: 'package', registry: pkg.registry, identifier: pkg.identifier, version: pkg.version, run: pkg.registry === 'npm' ? `npx -y ${pkg.identifier}` : pkg.registry === 'pypi' ? `uvx ${pkg.identifier}` : undefined };
  return { how: 'unknown' };
}
// one entry verified as far as the sea can without paying: probeMcp for a remote MCP address, readPaid for an x402 one
export async function verifyEntry(e, { safeUrl, readPaid, ua, version, fetchFn } = {}) {
  const r = reachOf(e);
  if (r.how === 'remote') return { reach: r, ...(await probeMcp(r.url, { safeUrl, ua, version, fetchFn })) };
  if (r.how === 'x402' && readPaid) {
    const kept = keptVerdict(r.url); if (kept) return { reach: r, ...kept, kept: true };
    if (!mayAsk()) return { reach: r, ...busy() };
    const at = new Date().toISOString(), t0 = Date.now();
    let host = ''; try { host = new URL(r.url).hostname.toLowerCase(); } catch {}
    const terms = await readPaid(r.url, host, VERIFY.ms).catch(() => null);
    return { reach: r, ...keep(r.url, terms ? { at, live: true, ok: true, price_usd: terms.pay?.priceUsd ?? undefined, ms: Date.now() - t0 } : { at, live: false, ok: false, why: 'no 402 with terms', ms: Date.now() - t0 }) };
  }
  if (r.how === 'package') return { reach: r, live: null, ok: null, why: 'a package you run yourself: the sea does not install or call it' };
  return { reach: r, live: null, ok: null, why: 'no address the sea can check' };
}

// the decision for a tool need. find(text, kinds) → index entries; verify(entry) → a verdict
export async function toolDecision(need, { find, verify, base = '' } = {}) {
  const words = toolWords(need), kinds = kindsFor(need);
  const found = (await find(words.join(' ') || String(need || ''), kinds).catch(() => [])) || [];
  const judged = found.map((e) => { const text = `${e.displayName || ''} ${e.description || ''} ${(e.tags || []).join(' ')}`, hit = words.filter((w) => fitIn(text, w) >= FIT.ending); return { e, hit, share: words.length ? hit.length / words.length : 0 }; })
    .filter((x) => x.share >= 0.5);
  // verify the strongest few, then order: share, verified live, the index's score
  const head = judged.sort((a, b) => b.share - a.share || (Number(b.e.score) || 0) - (Number(a.e.score) || 0)).slice(0, VERIFY.probesPerDecision);
  await Promise.all(head.map(async (x) => { x.v = await verify(x.e).catch(() => null); }));
  const live = (x) => (x.v?.ok ? 2 : x.v?.live ? 1 : x.v?.reach?.how === 'package' ? 0.5 : 0);
  const ordered = [...head.sort((a, b) => b.share - a.share || live(b) - live(a) || (Number(b.e.score) || 0) - (Number(a.e.score) || 0)), ...judged.slice(VERIFY.probesPerDecision)];
  const card = (x) => ({ identifier: x.e.identifier, name: x.e.displayName, kind: x.e.metadata?.kind, description: String(x.e.description || '').slice(0, 280), url: x.e.url,
    names: x.hit, price_usd: x.e.metadata?.pay?.priceUsd, verified: x.v || undefined });
  if (!ordered.length) return { understood: { kind: 'tool', words, kinds }, decision: { kind: 'tool', pick: null, considered: found.length, fitting: 0,
    note: `no entry of the open index names half of the words that say what the tool must do (${words.join(', ') || 'none'}); search with other words, or ask the brain with think`, rule: TOOL_RULE } };
  const best = ordered[0], v = best.v;
  const why = [`names ${best.hit.length} of ${words.length} words of the need: ${best.hit.join(', ')}`,
    v?.ok && v.tools != null ? `verified live ${String(v.at || '').slice(11, 16)} UTC: answered initialize and tools/list with ${v.tools} tools` : v?.ok && v.price_usd != null ? `verified live: answered 402 with its price, ${v.price_usd} USD per call` : v?.live && v.needs ? `answers, but ${v.needs}` : v?.reach?.how === 'package' ? `a package to run yourself${v.reach.run ? ` (${v.reach.run})` : ''}: not called by the sea` : v ? `not verified: ${v.why || 'no answer'}` : 'not verified',
    best.e.metadata?.attestedBy ? `listed by ${best.e.metadata.attestedBy}` : null].filter(Boolean);
  const confidence = Math.round(Math.min(0.95, 0.35 + 0.3 * best.share + (v?.ok ? 0.25 : v?.live ? 0.1 : 0) + (ordered.length >= 3 ? 0.05 : 0)) * 1000) / 1000;
  return { understood: { kind: 'tool', words, kinds },
    decision: { kind: 'tool', pick: card(best), why, alternatives: ordered.slice(1, 4).map(card), considered: found.length, fitting: ordered.length, confidence, rule: TOOL_RULE },
    next: v?.reach?.how === 'remote' ? { connect: v.reach.url, transport: v.reach.transport } : v?.reach?.how === 'package' ? { run: v.reach.run || `${v.reach.registry} ${v.reach.identifier}` } : v?.reach?.how === 'x402' ? { call: v.reach.url, pay: 'x402: the 402 answer names the price; your wallet pays, never the sea' } : undefined,
    report: { why: 'after you used it: one call, and the next agent finds what worked', http: { method: 'POST', url: `${base}/mark`, body: { entry: best.e.identifier, outcome: 'worked' } }, outcomes: ['worked', 'partly', 'failed'] } };
}
