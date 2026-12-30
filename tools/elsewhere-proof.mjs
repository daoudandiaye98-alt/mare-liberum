// Mare Liberum · proof of the list for pages our reader cannot read (node/elsewhere.mjs), since 3.250
//   said      a page that holds no text without its script says so over /r, /read, /mcp and /mcp/lean, with the services that run it; the reviewed door answers as before
//   never     for a page with words, an error, a page whose robots.txt turns readers away: nobody is named as a way around a no
//   fair      no key first, then the alphabet; a partner link moves nobody, is marked everywhere, and comes only from the operator, whole and https
//   no sale   a page that could not be read names what the sea would do instead, never a purchase
// Negative controls at the end. No network. node tools/elsewhere-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
const E = await import('../node/elsewhere.mjs'), SHELL = '<!doctype html><html><head><title>App</title><script src="/a.js"></script></head><body><div id="root"></div><script>go()</script></body></html>', TEXT = `<!doctype html><html><head><title>Text</title></head><body><main><p>${'These are the words of a page that needs no script. '.repeat(20)}</p></main></body></html>`, html = (b, status = 200) => new Response(b, { status, headers: { 'content-type': 'text/html' } });
noNetwork(async (u) => (/robots\.txt/.test(u) ? new Response('User-agent: *\nDisallow: /closed\n', { status: 200, headers: { 'content-type': 'text/plain' } }) : /example\.com\/app/.test(u) ? html(SHELL) : /example\.com\/text/.test(u) ? html(TEXT) : /example\.com\/gone/.test(u) ? html('x', 404) : null));
const { ask } = await nodeOf(), P = 'https://example.com', tool = (d, url) => ask(d, { method: 'POST', accept: 'application/json, text/event-stream', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'read_page', arguments: { url } } } }), NAMES = /Jina|Firecrawl|Olostep|Browserbase|Apify|Bright Data|Cloudflare/;
await proof('an empty page says why it is empty and who runs its script, on every open way to the reader; the reviewed door answers as before', async () => {
  const md = (await ask(`/r/${P}/app`, { accept: 'text/markdown' })).x; assert.match(md, /only appears after a script has run/); assert.match(md, /https:\/\/r\.jina\.ai\/https:\/\/example\.com\/app/); assert.match(md, NAMES); const j = (await ask(`/read?url=${P}/app`)).j; assert.equal(j.elsewhere.why, E.WHY); assert.equal(j.elsewhere.services.length, E.SERVICES.length); assert.equal(j.elsewhere.services[0].open, 'https://r.jina.ai/https://example.com/app'); assert.ok(!('partner_rule' in j.elsewhere));
  assert.match((await tool('/mcp', `${P}/app`)).x, NAMES); assert.match((await tool('/mcp/lean', `${P}/app`)).x, NAMES); const app = (await tool('/mcp/app', `${P}/app`)).x; assert.ok(!NAMES.test(app) && !/elsewhere/.test(app));
});
await proof('nobody is named for a page with words, for one that is gone, and least of all where robots.txt says no; what could not be read names another way and no purchase', async () => {
  for (const p of ['text', 'closed/a', 'gone']) { const a = await ask(`/read?url=${P}/${p}`), b = await ask(`/r/${P}/${p}`, { accept: 'text/markdown' }); assert.ok(!NAMES.test(a.x + b.x), p); assert.equal(a.j.elsewhere, undefined); if (a.s >= 400) { assert.ok(!/api\/buy|price_usd/.test(a.x + (a.h.get('x-mare-next') || '')), p); assert.equal(a.j.next ?? null, null, `${p}: a step was named that nobody opened`); /* (since 3.265) until then the llms.txt of the site was named unseen */ } }
  assert.equal(E.elsewhereFor({ jsOnly: true, words: 0, blocked: true, url: `${P}/x` }), null); assert.equal(E.elsewhereFor({ jsOnly: true, words: 0, error: 'x' }), null); assert.equal(E.elsewhereFor({ jsOnly: true, words: 400 }), null); assert.equal(E.elsewhereFor({ words: 0 }), null);
});
await proof('fair: no key first, then the alphabet; a partner is marked and moves nobody; only a whole https link of the operator counts', () => {
  const names = (l) => l.map((x) => x.name), keyed = E.SERVICES.filter((s) => s.key).map((s) => s.name); assert.deepEqual(keyed, [...keyed].sort((a, b) => a.localeCompare(b))); assert.ok(E.SERVICES.findIndex((s) => s.key) >= E.SERVICES.filter((s) => !s.key).length); const p = E.partnersOf({ MARE_PARTNERS: JSON.stringify({ olostep: { url: 'https://olostep.example/?ref=mare', since: '2027-01-02' }, firecrawl: { url: 'http://x.example', since: '2027-01-02' }, jina: { url: 'https://a"b', since: '2027-01-02' }, apify: { url: 'https://apify.example/' }, stranger: { url: 'https://stranger.example/', since: '2027-01-02' } }) }); assert.deepEqual(Object.keys(p), ['olostep']);
  assert.deepEqual(names(E.listOf(p)), names(E.listOf({}))); const d = E.elsewhereFor({ jsOnly: true, words: 0, final: `${P}/app` }, 'https://m', p), o = d.services.find((x) => x.name === 'Olostep'); assert.equal(o.partner, true); assert.equal(o.url, 'https://olostep.example/?ref=mare'); assert.equal(d.partner_rule, E.PARTNER_RULE); assert.equal(d.services.filter((x) => x.partner).length, 1); assert.match(E.shellNote({ jsOnly: true, words: 0, final: `${P}/app` }, p), /Olostep \(partner\)/); const h = E.elsewherePage('https://m', p); assert.match(h, /rel="sponsored nofollow noopener">Olostep/); assert.match(h, /class="tag">partner/);
  assert.deepEqual(E.partnersOf({ MARE_PARTNERS: 'no json' }), {}); assert.deepEqual(E.partnersOf({}), {}, 'as it ships nobody pays'); for (const s of E.SERVICES) { assert.match(s.docs, /^https:\/\//); assert.ok(s.does.length < 120); }
});
await proof('/elsewhere shows the list with its rules and sources, as a page and as data; in the sitemap, in llms.txt, in the terms; package.json runs this proof', async () => {
  const a = await ask('/elsewhere', { accept: 'text/html' }), d = await ask('/elsewhere.json'); assert.equal(a.s, 200); assert.match(a.x, /Today nobody does/); assert.equal(d.j.services.length, E.SERVICES.length); assert.equal(d.j.partners, 0); assert.ok(d.j.services.every((s) => s.documentation)); assert.match((await ask('/sitemaps/hubs.xml')).x, /\/elsewhere</); assert.match(readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), /mareliberum\.dev\/elsewhere/); assert.match((await ask('/de/agb', { accept: 'text/html' })).x + (await ask('/de/datenschutz', { accept: 'text/html' })).x, /Shops und Diensten/); assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:elsewhere'], 'node tools/elsewhere-proof.mjs');
});
await finish('elsewhere-proof.mjs', [
  ['a way around a no', 'node/elsewhere.mjs', '!r.error && !r.blocked && ', ''],
  ['named beside an answer', 'node/elsewhere.mjs', ' && (Number(r.words) || 0) < ELSEWHERE.words', ''],
  ['a partner without its mark', 'node/elsewhere.mjs', "...(p ? { partner: true } : {}) }; });", '}; });'],
  ['a partner moves up', 'node/elsewhere.mjs', '=> SERVICES.map((s) => {', '=> [...SERVICES].sort((a, b) => (partners[b.id] ? 1 : 0) - (partners[a.id] ? 1 : 0)).map((s) => {'],
  ['the empty page keeps quiet', 'node/compact.mjs', "const shell = shellNote(r) ||", "const shell = '' ||"],
  ['the reviewed door is changed', 'node/core.mjs', "if (!app && name === 'read_page') { const other", "if (name === 'read_page') { const other"],
  ['a refusal sells', 'node/core.mjs', "if (res.status >= 400 && h.has('x-mare-glove-why')) {", 'if (false) {'],
]);
