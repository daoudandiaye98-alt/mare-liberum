// Mare Liberum · proof of the mirror of a maker (node/maker.mjs, node/makerdoor.mjs), since 3.257, order OMEGA II R1
//   asked     who searches for his own domain hears what stands there: other kinds are named, a domain without an entry is read at once, at its own files only
//   reached   a name that leads nowhere is told so, at /maker, at /join and in the data; nothing is listed for it
//   interest  a search for the name itself is no interest of others; the sea's own calls, crawlers and checkers count nowhere
//   private   words appear only when two networks asked them, a restart adds no network, no address and no key is on disk
//   bounded   one look an hour and domain, sixty an hour in all; a slow domain holds no search longer than said
//   honest    nothing in the mirror moves an entry; the page is in no search index
// Everything here is made up by the proof and stays in it. Negative controls at the end. No network. node tools/maker-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
const USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', J = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } }), calls = []; let slow = null;
const offer = (d) => J({ x402Version: 2, accepts: [{ scheme: 'exact', network: 'eip155:8453', amount: '2000', asset: USDC, payTo: '0x0524F4CED20DA21F43745b26F0f445630A8F8569' }], resource: { description: d } }, 402);
const FILES = { 'https://rechner.maker.dev/.well-known/x402': { resources: ['https://rechner.maker.dev/api/match'] }, 'https://www.wide.dev/.well-known/agent-card.json': { name: 'Wide Agent', description: 'Books a table in a restaurant for a given evening and number of guests.', url: 'https://www.wide.dev/a2a', skills: [{ id: 'book', name: 'book' }] },
  'https://other.dev/.well-known/ard.json': { entries: [{ identifier: 'urn:air:stranger.dev:api:x', displayName: 'Not mine', type: 'application/openapi+json', url: 'https://stranger.dev/x', description: 'claims the place of somebody else' }] } };
noNetwork(async (u) => { calls.push(u); if (slow && u.startsWith(slow)) return new Promise(() => {}); if (u === 'https://rechner.maker.dev/api/match') return offer('Reconcile invoice and payment files, returns the rows that do not match'); if (FILES[u]) return J(FILES[u]); if (/^https:\/\/gone\.maker\.dev\//.test(u)) throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } }); if (/^https:\/\/(?:[a-z0-9-]+\.)*(?:maker|wide|other|many\d+|plain)\.dev\//.test(u)) return new Response('no', { status: 404 }); return null; });
const { MAKER, byName, createShown, hostOfEntry, makerHost, readingOf, ownWords, mirrorOf } = await import('../node/maker.mjs'), { createMaker } = await import('../node/makerdoor.mjs'), { memoryKv } = await import('../node/flow.mjs'), n = await nodeOf(), get = async (p, o) => (await n.ask(p, o)).j;

say('who asks for his own domain');
await proof('a domain that nobody listed is read when somebody searches for it, and the answer holds its paid service with the price; the second search reads nothing', async () => {
  const r = await get('/search?q=rechner.maker.dev&kind=x402'); assert.equal(r.domain.entries, 1); assert.equal(r.domain.read_now, true); assert.equal(r.results[0].metadata.pay.priceUsd, 0.002, 'the coin is known by its address'); assert.equal(r.domain.mirror, 'https://mare.test/maker/rechner.maker.dev.json');
  assert.ok(calls.every((u) => /^https:\/\/rechner\.maker\.dev\/(?:\.well-known\/|api\/match$)/.test(u)), calls.join(' ')); const c = calls.length; await get('/search?q=rechner.maker.dev'); assert.equal(calls.length, c);
});
await proof('asked for a kind it does not have, the answer names the kinds it has instead of saying that there is nothing', async () => {
  const r = await get('/search?q=rechner.maker.dev&kind=mcp'); assert.equal(r.domain.entries, 0); assert.deepEqual(r.domain.other_kinds, { x402: 1 }); assert.match(r.domain.say, /nothing of the asked kind .* 1 entry of another: x402 1/); assert.equal(r.results.length, 0);
});
await proof('a domain that keeps its files at www. is found by its bare name; a file that names the place of somebody else lists nothing', async () => {
  const r = await get('/search?q=wide.dev'); assert.equal(r.domain.entries, 1, JSON.stringify(r.domain)); assert.equal(r.results[0].displayName, 'Wide Agent'); const o = await get('/search?q=other.dev'); assert.equal(o.domain.entries, 0); assert.ok(!JSON.stringify(o.results).includes('stranger.dev'));
});
await proof('a name that leads nowhere is told so at every door, and an empty domain gets the one file to publish', async () => {
  const j = await get('/join?url=gone.maker.dev'); assert.deepEqual(j.joined, []); assert.match(j.next, /gave no answer from here \(ENOTFOUND\)/); assert.equal(j.looked.length, 6); const m = await get('/maker/gone.maker.dev.json'); assert.equal(m.read.reached, false); assert.match(m.say, /does not lead to a public address/); assert.match(m.next.do, /bring the domain back/);
  const p = await get('/maker/plain.dev.json'); assert.equal(p.read.reached, true); assert.match(p.read.why, /none of the six files/); assert.equal(p.next.example.file, 'https://plain.dev/.well-known/ard.json');
  // the example it hands out can be joined as it stands
  FILES['https://plain.dev/.well-known/ard.json'] = p.next.example.body; const again = await get('/join?url=plain.dev'); assert.equal(again.joined.length, 1, JSON.stringify(again)); assert.equal((await get('/maker/plain.dev.json')).listed.length, 1, 'who joins sees it at once');
  assert.deepEqual(readingOf([{ file: 'a', got: 'json' }], 0).reached, true); assert.equal(readingOf([{ file: 'a', got: 'The operation was aborted' }]).reached, false);
});

say('what counts as interest');
await proof('two networks that search for the thing are two searches of others with their words; the name itself, a crawler, a checker and the sea count for nothing there', async () => {
  const q = '/search?q=reconcile+invoice+files'; await n.ask(q, { ip: '198.51.100.1' }); let m = (await get('/maker/rechner.maker.dev.json')).shown; assert.deepEqual([m.searches_of_others, m.words], [1, undefined], 'the words of one network stay out');
  await n.ask(q, { ip: '198.51.101.1' }); for (const ua of ['Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)', 'MareLiberum-session/1.0', 'registry-checker/1.0']) await n.ask(q, { ip: '198.51.102.1', ua }); await n.ask('/search?q=rechner', { ip: '198.51.103.1' });
  m = (await get('/maker/rechner.maker.dev.json')).shown; assert.equal(m.searches_of_others, 2, JSON.stringify(m)); assert.deepEqual(m.words, [{ words: 'reconcile invoice files', searches: 2 }]); assert.equal(m.networks_at_least, 2); assert.ok(m.for_your_name >= 2);
  // through the tool search of the open doors as well
  await n.ask('/mcp', { method: 'POST', ip: '198.51.104.1', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'search', arguments: { query: 'reconcile invoice files', federated: false } } } }); assert.equal((await get('/maker/rechner.maker.dev.json')).shown.searches_of_others, 3);
});
await proof('a name is told from the thing: one word that begins it, all of its words, the domain; not a word beside them, and not the words of a long description', () => {
  const p = 'pactorastro-freelancer-kit.x.chatgpt.site'; for (const [q, h, nm, w] of [['pactorastro', p, 'PactoRastro Data Check', true], ['kit', p, '', false], ['csv quality report', p, 'PactoRastro Data Check', false], ['Kestrel refund replay', 'kestrel-workshop.x.site', 'Kestrel Refund Replay', true], ['refund replay test', 'kestrel-workshop.x.site', 'Kestrel Refund Replay', false], ['tableunmerge', 'table-unmerge.y.host', '', true], ['reconcile invoice files', 'a.dev', 'Reconcile invoice and payment files, returns the rows', false]]) assert.equal(byName(q, h, nm), w, q);
  assert.equal(hostOfEntry({ metadata: { endpoints: [{ transport: 'repository', url: 'https://github.com/a/b' }, { url: 'https://www.a.dev/mcp' }] } }), 'a.dev'); assert.equal(hostOfEntry({ metadata: { publisher: 'registry.example', endpoints: [] } }), null, 'a directory is not the maker'); for (const bad of ['', 'localhost', '10.0.0.1', 'a b.dev', '../x', 'a'.repeat(120) + '.dev']) assert.equal(makerHost(bad), null, bad);
});
await proof('on disk stand counts and public words, no address and no other text; a restart makes no second network out of the first; four days later it is still there, ten days later not', async () => {
  const kv = memoryKv(); let t = Date.parse('2026-12-24T10:00:00Z'); const e = [{ displayName: 'X', metadata: { endpoints: [{ url: 'https://a.dev/x' }] } }], make = () => createShown(kv, { now: () => t, timer: () => 1 });
  for (let i = 0; i < 3; i++) { const s = make(); s.search('find tide tables', e, '198.51.100.9'); s.search('write to anna@example.org', e, '198.51.100.9'); s.open('https://a.dev/x?q=1'); await s.flush(); } let d = await make().of('a.dev'); assert.equal(d.n, 6); assert.equal(d.open, 3); const kept = JSON.stringify(await kv.get('shown:2026-12-24')); assert.ok(!/198\.51|anna|q=1/.test(kept), kept);
  const m = await mirrorOf({ host: 'a.dev', base: 'https://m', entries: e, shown: d }); assert.equal(m.shown.networks_at_least, 1); assert.equal(m.shown.words, undefined, 'one network after three restarts is one network'); t += 4 * 86400e3; assert.equal((await make().of('a.dev')).n, 6); t += 6 * 86400e3; assert.equal((await make().of('a.dev')).n, 0);
});

say('what a look costs');
await proof('a slow domain holds a search no longer than said, and what came late is there for the next one; a hundred domains in an hour are sixty looks', async () => {
  slow = 'https://slow.maker.dev/'; const t0 = performance.now(), r = await get('/search?q=slow.maker.dev'), ms = performance.now() - t0; slow = null; assert.equal(r.domain.entries, 0); assert.ok(ms < MAKER.waitMs + 900, `${Math.round(ms)} ms`);
  let looks = 0, late; const kv = memoryKv(), m = createMaker({ kv, base: 'https://m', joinNow: async (h) => { looks++; if (h === 'late.dev') await new Promise((ok) => { late = ok; }); return { looked: [], rows: 1 }; }, entriesOf: async () => [], placeOf: async () => null });
  assert.equal(await m.look('late.dev', { waitMs: 20 }), null); late(); await new Promise((ok) => { setTimeout(ok, 10); }); assert.equal((await m.look('late.dev')).rows, 1); assert.equal(looks, 1); for (let i = 0; i < 100; i++) await m.look(`d${i}.dev`); assert.equal(looks, MAKER.looksPerHour);
});
await proof('the order of the results is the same whatever the mirror counted, a payment stands in no figure, and page and data say noindex', async () => {
  const q = '/search?q=reconcile+invoice+files&pageSize=10', a = (await get(q)).results.map((e) => [e.identifier, e.score]); for (let i = 0; i < 20; i++) await n.ask(q, { ip: `198.51.110.${i}` }); await get('/maker/rechner.maker.dev.json'); assert.deepEqual((await get(q)).results.map((e) => [e.identifier, e.score]), a);
  const h = await n.ask('/maker/rechner.maker.dev', { accept: 'text/html' }); assert.equal(h.s, 200); assert.equal(h.h.get('x-robots-tag'), 'noindex'); assert.match(h.x, /<h1[^>]*>rechner\.maker\.dev<\/h1>/); const d = await n.ask('/maker/rechner.maker.dev.json'); assert.equal(d.h.get('x-robots-tag'), 'noindex'); assert.match(d.j.rule, /no payment does/); assert.equal((await n.ask('/maker/%3Cscript%3E.json')).s, 400);
  const x = await mirrorOf({ host: 'a.dev', base: 'https://m', entries: [{ identifier: 'urn:air:a.dev:x402:1', displayName: '<img src=x>', description: 'short', metadata: { kind: 'x402' } }] }), { makerPage } = await import('../node/makerdoor.mjs'); assert.ok(!makerPage('https://m', x).includes('<img src=x>')); assert.equal(x.missing.length, 2); assert.equal(ownWords({ displayName: 'A', description: 'The best of all' }, 'a.dev'), null);
});
await proof('the page for who wants to be listed shows files that work as they stand, makes no promise it cannot keep, and is reached by the addresses people try', async () => {
  const h = await n.ask('/maker', { accept: 'text/html' }), { paidExample } = await import('../node/makerdoor.mjs'), p = paidExample('example.com'); assert.equal(h.s, 200); assert.notEqual(h.h.get('x-robots-tag'), 'noindex'); assert.ok(!/name="robots" content="noindex/.test(h.x)); const text = h.x.replace(/&quot;/g, '"'); assert.ok(text.includes(JSON.stringify(p.body)) && text.includes('/.well-known/ard.json')); assert.deepEqual(Object.keys(p.body), Object.keys(FILES['https://rechner.maker.dev/.well-known/x402']), 'the shape this proof joined with'); assert.match(text, /Do you promise calls\?<\/h3><p>No\./);
  for (const a of ['/add', '/list', '/get-listed', '/makers']) { const r = await n.ask(a, { accept: 'text/html' }); assert.ok(r.s === 200 ? /List your service/.test(r.x) : /\/maker$/.test(r.h.get('location')), `${a} ${r.s}`); } const { HUB_PATHS } = await import('../node/hubs.mjs'); assert.ok(HUB_PATHS.includes('/maker')); assert.match((await n.ask('/x402-apis', { accept: 'text/html' })).x, /href="\/maker">List yours/);
  const { listPage } = await import('../node/makerdoor.mjs'); assert.ok(!/have listed themselves/.test(listPage('https://m', { makers: 2 })), 'a small number is no argument'); assert.match(listPage('https://m', { makers: 31, latest: ['a.dev'], counts: { x402: 80856 } }), /80,856 pay-per-call APIs stand in the open index[\s\S]*31 domains have listed themselves so far/);
});
await proof('the entry, the join and the search lead to the mirror; the app under review answers as before', async () => {
  const e = await get('/entry?id=urn:air:rechner.maker.dev:x402:api-match'); assert.equal(e.listing.mirror, 'https://mare.test/maker/rechner.maker.dev.json'); assert.match((await get('/join?url=rechner.maker.dev')).mirror, /\/maker\/rechner\.maker\.dev\.json$/);
  const app = await n.ask('/mcp/app', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'search', arguments: { query: 'rechner.maker.dev' } } } }); assert.ok(!/mirror|read_now/.test(app.x), app.x.slice(0, 300));
});
await finish('maker-proof.mjs', [
  ['a domain without an entry is not read', 'node/core.mjs', 'const l = await maker?.look(h).catch(() => null);', 'const l = null;'],
  ['the filter says that there is nothing', 'node/finddomain.mjs', ': all ? { other_kinds: kinds', ': false ? { other_kinds: kinds'],
  ['a search for the name counts as interest', 'node/maker.mjs', '{ r.by++; continue; }', '{ r.by++; }'],
  ['the words of one network are shown', 'node/maker.mjs', '.filter(([, x]) => netCount(x.nets) >= MAKER.minNets)', ''],
  ['a restart makes a new network', 'node/maker.mjs', 'Math.max(0, ...Object.values(m || {}).map((l) => l.length))', 'Object.values(m || {}).reduce((a, l) => a + l.length, 0)'],
  ['looks have no end', 'node/makerdoor.mjs', 'if (used >= MAKER.looksPerHour) return null;', ''],
  ['a slow domain is waited for', 'node/makerdoor.mjs', 'setTimeout(() => r(null), waitMs)', 'setTimeout(() => r(null), 60_000)'],
  ['a name that leads nowhere counts as reached', 'node/maker.mjs', 'if (looked.length && !answered.length)', 'if (false)'],
  ['the text of a maker is not escaped', 'node/makerdoor.mjs', '<td>${esc(x.name)}<br>', '<td>${x.name}<br>'],
  ['the coin needs its name', 'node/core.mjs', " || String(a.asset || '').toLowerCase() === USDC_BASE.toLowerCase())", ')'],
]);
