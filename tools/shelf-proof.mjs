// Mare Liberum · proof of how the paid doors stand in the catalogues paying agents search, and of what the switch from another reader needs (since 3.266, order DIRECT FLOW)
//   shelf    each paid door names itself in at most 32 plain letters, with at most five words, a picture and a description that begins with the work and ends with who runs it
//   schema   what each door says about its call fits the schema it ships beside it: the catalogues refuse a door where one is missing
//   path     a payment reaches the settling service with the description of the door in it, unchanged: that is the only way into both catalogues
//   honest   a page that was too slow is not named again as a way; the short guide says what to do when the own read failed
// Negative controls at the end. No network. node tools/shelf-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf, BASE } from './omega-kit.mjs';
const unb64 = (s) => JSON.parse(Buffer.from(s, 'base64').toString('utf8')), PAYER = '0x1111111111111111111111111111111111111111', sent = [];
noNetwork((u, o) => { const k = /facilitator\.payai\.network\/(verify|settle)/.exec(u)?.[1]; if (!k) return null; sent.push([k, JSON.parse(o.body)]); return new Response(JSON.stringify(k === 'verify' ? { isValid: true, payer: PAYER } : { success: true, transaction: `0x${'ab'.repeat(32)}`, network: 'eip155:8453', payer: PAYER }), { headers: { 'content-type': 'application/json' } }); });
const { shelfOf } = await import('../node/pricing.mjs'), { gloveOf } = await import('../node/orderh.mjs'), N = await nodeOf();
const DOORS = [['GET', '/x402/read'], ['GET', '/x402/check'], ['GET', '/x402/pack'], ['GET', '/x402/deal'], ['POST', '/route'], ['POST', '/reader/credit']], terms = new Map();
for (const [method, path] of DOORS) { const r = await N.ask(path, { method }); terms.set(path, { s: r.s, t: unb64(r.h.get('payment-required') || 'e30=') }); }
// as much of JSON Schema as these six use: type, const, enum, required, properties, additionalProperties, items
const fits = (v, s, at = '') => { const bad = (w) => { throw new Error(`${at || '/'}: ${w}`); }, is = (t) => (t === 'array' ? Array.isArray(v) : t === 'null' ? v === null : t === 'number' ? typeof v === 'number' : t === 'object' ? v !== null && typeof v === 'object' && !Array.isArray(v) : typeof v === t);
  if (s.type && ![].concat(s.type).some(is)) bad(`is no ${s.type}`); if ('const' in s && v !== s.const) bad(`is not ${s.const}`); if (s.enum && !s.enum.includes(v)) bad(`is none of ${s.enum}`); for (const k of s.required || []) if (!(k in v)) bad(`${k} is missing`);
  if (s.properties && is('object')) for (const [k, x] of Object.entries(v)) { if (s.properties[k]) fits(x, s.properties[k], `${at}/${k}`); else if (s.additionalProperties === false) bad(`${k} is not named`); } if (s.items && Array.isArray(v)) v.forEach((x, i) => fits(x, s.items, `${at}/${i}`)); };

say('shelf');
await proof('every paid door names itself: a name of at most 32 plain letters, one to five words of at most 32, a picture, each name once', () => {
  const names = new Set(); for (const [path, { s, t }] of terms) { assert.equal(s, 402, path); const r = t.resource; assert.match(r.serviceName, /^[\x20-\x7e]{4,32}$/, path); assert.ok(r.tags.length >= 1 && r.tags.length <= 5 && new Set(r.tags).size === r.tags.length, path); for (const w of r.tags) assert.match(w, /^[\x20-\x7e]{2,32}$/, w); assert.equal(r.iconUrl, `${BASE}/icon-512.png`); names.add(r.serviceName); }
  assert.equal(names.size, DOORS.length);
});
await proof('a description begins with the work and says who runs it; the price in it is the price of the door', () => {
  for (const [path, { t }] of terms) { const d = t.resource.description, usd = Number(t.accepts[0].amount) / 1e6; assert.match(d, /Mare Liberum/, path); if (path !== '/reader/credit') assert.doesNotMatch(d, /^Mare Liberum/, path); const said = /(\d+\.\d+) USDC per/.exec(d); if (said) assert.equal(Number(said[1]), usd, path); }
});
await proof('a page bought where it was read stands on no shelf', () => { assert.deepEqual(shelfOf(`${BASE}/r/https://example.com`), {}); assert.deepEqual(shelfOf('no address'), {}); });
say('schema');
await proof('the example of every door fits the schema that stands beside it', () => { for (const [path, { t }] of terms) { const b = t.extensions?.bazaar; assert.ok(b?.info?.input && b.schema?.properties?.input, path); try { fits(b.info, b.schema); } catch (e) { assert.fail(`${path} ${e.message}`); } } });
say('path');
await proof('the payment comes to the settling service with resource and extension as the door named them', async () => {
  const { t } = terms.get('/route'), pay = { x402Version: 2, resource: t.resource, accepted: t.accepts[0], payload: { signature: `0x${'cd'.repeat(65)}`, authorization: { from: PAYER, to: t.accepts[0].payTo, value: t.accepts[0].amount, validAfter: '0', validBefore: String(Math.floor(Date.now() / 1000) + 200), nonce: `0x${'12'.repeat(32)}` } }, extensions: t.extensions };
  const r = await N.ask('/route?q=read+a+web+page', { method: 'POST', headers: { 'payment-signature': Buffer.from(JSON.stringify(pay)).toString('base64') } }); assert.equal(r.s, 200); assert.ok(sent.length >= 1); for (const [, b] of sent) { assert.deepEqual(b.paymentPayload.resource, t.resource); assert.deepEqual(b.paymentPayload.extensions, t.extensions); }
});
say('honest');
await proof('a page that was too slow is not named as its own way; a way that was opened still is', () => {
  const slow = gloveOf(BASE, { url: 'https://slow.example/a', host: 'slow.example', error: 'the page did not answer in time (timeout)' }, 'https://slow.example/a'); assert.equal(slow.next, null); assert.match(slow.would, /another source/); assert.doesNotMatch(slow.would, /once more/);
  const way = gloveOf(BASE, { url: 'https://x.example/a', host: 'x.example', error: 'timeout', way: { url: 'https://x.example/llms.txt', by: 'x.example', gives: 'its own guide' } }, 'https://x.example/a'); assert.match(way.next, /\/r\/https:\/\/x\.example\/llms\.txt/);
});
await proof('the short guide says what to do when the own read failed', async () => { const g = await N.ask('/llms.txt', { accept: 'text/plain' }); if (g.s === 200) assert.match(g.x, /your own fetch failed\? .*\/read\?url=<address>&after=403/); const { shortGuide } = await import('../node/tariff.mjs'); assert.match(shortGuide(BASE), /your own fetch failed\? Say why/); });

await proof('the file that makes the entry in the Agent Phonebook ours: both doors on this host, in plain words, each answers', async () => {
  const r = await N.ask('/.well-known/agent-phonebook.json'); assert.equal(r.s, 200); assert.equal(r.j.agents.length, 2); for (const a of r.j.agents) { assert.ok(a.endpoint.startsWith(`${BASE}/`), a.endpoint); assert.ok(['a2a', 'mcp'].includes(a.protocol)); assert.ok(a.name.length <= 60 && a.description.length <= 300, a.name); assert.doesNotMatch(a.description, /\bsea\b/); assert.notEqual((await N.ask(new URL(a.endpoint).pathname)).s, 404); }
});

await finish('shelf-proof.mjs', [
  ['an entry that points somewhere else', 'node/core.mjs', "endpoint: `${base}/a2a`, protocol: 'a2a', homepage: base, tags: ['tool discovery'", "endpoint: 'https://example.com/a2a', protocol: 'a2a', homepage: base, tags: ['tool discovery'"],
  ['a door without a name', 'node/readpay.mjs', "mimeType: 'application/json', ...shelfOf(t.resource) }, accepts: [t.v2], ...(t.listed === false ? {} : { extensions: { bazaar: readBazaar(b, { list: t.list }) } }) };\n  const body = { x402Version: 1", "mimeType: 'application/json' }, accepts: [t.v2], ...(t.listed === false ? {} : { extensions: { bazaar: readBazaar(b, { list: t.list }) } }) };\n  const body = { x402Version: 1"],
  ['a name too long for the shelf', 'node/pricing.mjs', "'Ask a website'", "'Ask a website, its documentation or a PDF a question'"],
  ['the schema of the route left out', 'node/pay.mjs', "  schema: { $schema: 'https://json-schema.org/draft/2020-12/schema', type: 'object', required: ['input'], properties: {\n    input: { type: 'object', required: ['type', 'method', 'bodyType', 'body']", "  scheme: { type: 'object', properties: {\n    input: { type: 'object', required: ['type', 'method', 'bodyType', 'body']"],
  ['the description lost on the way', 'node/pay.mjs', 'paymentPayload: learned(pay, t),', 'paymentPayload: { ...learned(pay, t), extensions: undefined },'],
  ['the slow page named again', 'node/orderh.mjs', "(own ? `${b}/r/${way.url}?via=glove` : way.url) : null;", "(own ? `${b}/r/${way.url}?via=glove` : way.url) : slow ? `${b}/r/${r.url}` : null;"],
  ['the guide silent about a failed read', 'node/tariff.mjs', ' · your own fetch failed? Say why', ' · something else: say'],
]);
