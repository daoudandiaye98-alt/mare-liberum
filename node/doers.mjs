// Mare Liberum · the service that does it, in the brain's own answer (since 3.254). A leaf: it imports nothing.
// On 23 December 2026, 16 needs whose service stood among the first three of the search were put to the brain. Not one answer named it: "no door
// here fits it exactly, use your own search now", and beside it the encyclopedia. The short form had asked nobody in the index since 3.248, because a
// search took half a second. It takes a few milliseconds now (node/wordix.mjs), so the answer says which service of the index does what the task asks.
//   when      no agent has confirmed a way yet and the sea holds the thing itself behind no door of its own; the door of its index (HANDS_ON) only says
//             "search there", so the services stand in its place
//   which     an entry says at least LINE of what the question says, in its own words: four tenths of it with four words, or six tenths with three.
//             Of 600 servers described in one sentence by a list that was not in the index then, 385 sentences got a service and the very one stood among
//             them 249 times; of 1,000 questions about history, nature and people 16 got one (artifacts/omega/services-2026-12-23)
//   what      its name, what it does in its own words, where it is, how one gets in, what it costs. Nobody here has tried it for this task: the answer says so
export const SERVICES = Object.freeze({ most: 3, ask: 6, does: 130, kinds: Object.freeze(['mcp', 'api', 'x402', 'a2a']), line: Object.freeze([[0.4, 4], [0.6, 3]]) });
export const HANDS_ON = Object.freeze(['sea-index']);
// (since 3.257) the brief says how to do a thing oneself, it does not do it. On 23 December 2026 "reconcile an invoice csv with a payment csv" got the brief and
// nothing else, while the first hit of the index was a service that does exactly that, listed by its maker the same day: he had searched for himself 44 times
export const SELF = Object.freeze(['sea-brief']);
export const fits = (f) => !!f && SERVICES.line.some(([cover, words]) => f.cover >= cover && f.words >= words);
const cut = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : t; };
const https = (u) => (/^https:\/\/[^\s"'<>]+$/.test(String(u || '')) ? String(u) : null);
// (a package is named, not the line that runs it: it is a stranger's program, and nobody here has looked into it)
// one entry of the search as a service, or null where it says no address one can use
export function serviceOf(e) {
  const m = e?.metadata || {}, ends = m.endpoints || [], name = cut(e?.displayName, 80); if (!name) return null;
  const far = ends.find((x) => https(x.url) && /http|sse|a2a|jsonrpc/i.test(x.transport || '') && !/repository|page|openapi/i.test(x.transport || '')), pack = ends.find((x) => x.transport === 'package' && /^[@\w./-]{1,120}(?:[:=]*[\w.-]+)?$/.test(String(x.identifier || ''))), code = ends.find((x) => x.transport === 'repository' && https(x.url)), spec = ends.find((x) => x.transport === 'openapi' && https(x.url)), paid = m.kind === 'x402' || !!m.pay;
  const at = https(far?.url) || https(spec?.url) || https(code?.url) || https(e.url); if (!at && !pack) return null;
  const own = !far && pack ? `${String(pack.registry || 'package').slice(0, 20)} ${pack.identifier}` : null, usd = Number(m.pay?.priceUsd);
  const how = far && m.kind === 'mcp' ? 'a remote MCP server' : m.kind === 'a2a' ? 'an A2A agent' : own ? 'a program you run yourself: read it first' : spec ? 'an API with an OpenAPI description' : m.kind === 'mcp' ? (at === code?.url ? 'the code of an MCP server' : 'an MCP server, this is its card') : m.kind === 'x402' ? 'an API paid by the call' : 'an API, this is its page';
  const free = (e.tags || []).includes('no key') ? ', no key' : (e.tags || []).includes('api key') ? ', wants a key' : (e.tags || []).includes('oauth') ? ', wants a sign-in' : '';
  return { name, does: cut(e.description, SERVICES.does) || undefined, at: at || undefined, ...(own ? { package: own } : {}), how: `${how}${free}`, ...(paid ? { price: Number.isFinite(usd) && usd > 0 ? `$${usd} a call` : 'paid by the call' } : {}) };
}
// (since 3.268) who asks how to do a thing does not ask to buy it done. On 28 December 2026 "how to stream a chat completion with the openai python sdk" got no answer
// and beside it "AI chat completions, $0.02 a call": the words of the offer were the words of the question. A service paid by the call is left out of such a
// question; one that costs nothing stays, and a task that is no question of how ("reconcile an invoice csv with a payment csv") gets its service as before
export const ASKS_HOW = /^\s*(?:how (?:to|do i|can i|do you|would i|should i|does one)|what is the (?:way|command|syntax) to|wie (?:kann ich|mache ich|geht|macht man))\b/i;
// the results of a search with their fit (node/mem.mjs, fit) as at most three services, each address and each name once
export function servicesFrom(results, q = '') {
  const how = ASKS_HOW.test(String(q || '')), out = [], seen = new Set(); for (const e of results || []) { if (!fits(e?.fit)) continue; const s = serviceOf(e); if (!s || (how && s.price)) continue; const k = [s.name.toLowerCase(), s.at || s.package]; if (k.some((x) => seen.has(x))) continue; k.forEach((x) => seen.add(x)); out.push(s); if (out.length >= SERVICES.most) break; }
  return out;
}
// the two ways where the door above is the brief: do it oneself, or let the service do it, with what it costs and who has to say yes
export const eitherLine = (l, lay) => `Two ways: do it yourself with the brief above, or let ${l[0].name} do it (${l[0].how}${l[0].price ? `, ${l[0].price}: only within a budget your person gave you` : ''}). Nobody has reported on it for this task here, so check what it returns. Did it do the job? Lay it for the next agent: ${lay}`;
// the sentence of the next step: what stands there, that nobody has tried it for this, and how the next agent gets it as a way
export const servicesLine = (l, lay) => `${l.length === 1 ? 'The open index holds one service whose own words fit this task' : `The open index holds ${l.length} services whose own words fit this task`}: look at ${l[0].name} first (${l[0].how}). Nobody has reported on it for this task here, so check what it returns, and search on your own beside it. Did it do the job? Lay it for the next agent: ${lay}`;
