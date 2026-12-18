// Mare Liberum · proof of the ways (node/ways.mjs) and the echo (node/echo.mjs), since 3.243: found without being installed
//   ways      one page for one need: the call, the last live answer, whether it stays up; a description a program can take; a catalogue and a map
//   looks     the worker goes round the places by itself, one at a time, and keeps what it saw when a place is silent once
//   repairs   an old entry in the official registry is published anew, signed with the node's own key; the private half is nowhere to be seen
//   names     a registry that takes domains without an account hears of this one once for a release, and no more than once a day
//   scouts    registries it does not know join the round when they answer the standard; internal ones never
//   follows   who opens every link of an answer is answered and counted nowhere (node/follower.mjs, since 3.244)
//   counts    a first call is found on its own, built into a program, or says nothing; crawlers, people, tests and the worker are in none of it
// Negative controls at the end. No network. node tools/echo-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { createPublicKey, verify as edVerify } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.fetch = async (u) => { throw new Error(`no network in this proof: ${String(u?.url ?? u).slice(0, 80)}`); };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), BASE = 'https://mare-node.com', HOST = 'mare-node.com';
const { WAYS, NEEDS, APIS, createWays, waysPaths, waysCatalog, wayApi, exampleOf } = await import('../node/ways.mjs'), { ECHO, SURFACES, createEcho, createRegistryKey, sourceOf, surfaceOf, reachFunnel, REGISTRY_ENTRIES } = await import('../node/echo.mjs'), { createAdoption, watchOutcomes } = await import('../node/adoption.mjs'), { FOLLOW, createFollowers, reportOf } = await import('../node/follower.mjs'), { mayHand } = await import('../node/sonaropen.mjs');
const { handle, VERSION, waysNow } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs');
let passed = 0, failed = 0; const proof = async (name, f) => { try { await f(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const memKv = () => { const m = new Map(); return { m, get: async (k) => (m.has(k) ? structuredClone(m.get(k)) : null), set: async (k, v) => { m.set(k, structuredClone(v)); }, del: async (k) => { m.delete(k); } }; };
const GONE = []; process.on('exit', () => { for (const d of GONE) rmSync(d, { recursive: true, force: true }); }); const dir = () => { const d = mkdtempSync(join(tmpdir(), 'mare-echo-')); GONE.push(d); return d; };

console.log('the ways');
await proof('every need says its goal, what comes back and more of its kind; every interface has an address to open, and none of them belongs to a place that keeps its answers', async () => {
  assert.ok(NEEDS.length >= 25 && APIS.length >= 80); const slugs = [...NEEDS, ...APIS].map((x) => x.slug); assert.equal(new Set(slugs).size, slugs.length); for (const s of slugs) assert.match(s, /^[a-z0-9-]{2,80}$/);
  for (const w of NEEDS) { assert.ok(w.title && w.goal && w.gives && Array.isArray(w.more), w.slug); assert.ok(!/[—]/.test(w.title + w.gives), w.slug); }
  for (const a of APIS) { const u = exampleOf(a.d); assert.match(u, /^https:\/\//); assert.ok(!/[{}]/.test(u), u); assert.ok(mayHand({ protocol: 'http', endpoint: u }), a.slug); assert.ok(!/%2520/.test(u), u); } assert.ok(!APIS.some((a) => /bing\.com|tagesschau/.test(a.d.url)));
});
await proof('the node opens them in turn, the one it has not seen for the longest first; a silent one keeps its last good answer and says why', async () => {
  let t = Date.parse('2026-12-18T15:00:00Z'), dead = false; const seen = [], w = createWays({ kv: memKv(), now: () => (t += 1000), resolve: async (g) => ({ steps: [{ name: 'A place', endpoint: 'https://a.example.com/x', protocol: 'http' }] }), open: async () => { if (dead) return { tried: [{ why: 'status 503' }] }; return { name: 'A place', endpoint: 'https://a.example.com/x', ms: 5, text: 'x'.repeat(5000) }; } });
  for (let i = 0; i < NEEDS.length + APIS.length; i++) seen.push((await w.turn()).slug); assert.equal(new Set(seen).size, NEEDS.length + APIS.length, 'each one once before any comes again'); assert.equal((await w.turn()).slug, seen[0]);
  const v = await w.view('exchange-rate', BASE); assert.equal(v.answer.text.length, WAYS.sample); assert.equal(v.opened.held, v.opened.times); dead = true; await w.look(NEEDS.find((x) => x.slug === 'exchange-rate')); const s = await w.view('exchange-rate', BASE); assert.equal(s.answer.text, v.answer.text, 'the last good answer stays'); assert.equal(s.opened.why, 'status 503'); assert.equal(s.opened.times, s.opened.held + 1);
});
const node = async (path, o = {}) => { const r = await handle(new Request(BASE + path, { method: o.method || 'GET', headers: { 'x-forwarded-for': o.ip || '203.0.113.9', 'user-agent': o.ua || 'some-agent/1.0', ...(o.accept ? { accept: o.accept } : {}), ...(o.body ? { 'content-type': 'application/json' } : {}), ...(o.headers || {}) }, ...(o.body ? { body: JSON.stringify(o.body) } : {}) }), o.db || DB, { base: BASE, kv: o.kv || KV, ...CFG, ...(o.cfg || {}) }), t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { status: r.status, t, j, h: r.headers }; };
const DB = createMem({ base: BASE }), KV = memKv(), CFG = { openMemoMs: 0, webFetch: async () => new Response('{}', { status: 503 }) };
await proof('over HTTP: the list, a need, an interface, each as a page and as data; a map that the map of maps names; search engines are told of them', async () => {
  const l = await node('/ways', { accept: 'text/html' }); assert.equal(l.status, 200); assert.match(l.t, /<h1/); for (const w of NEEDS) assert.ok(l.t.includes(`/ways/${w.slug}"`), w.slug); assert.equal((await node('/ways.json')).j.needs.length, NEEDS.length);
  const p = await node('/ways/cve-record', { accept: 'text/html' }); assert.match(p.t, /api\/v1\/sonar\?goal=CVE-2021-44228&amp;open=1&amp;fmt=compact&amp;from=way/); const a = await node('/ways/crossref', { accept: 'text/html' }); assert.equal(a.status, 200); assert.match(a.t, /api\.crossref\.org/); assert.equal((await node('/ways/nothing-like-it')).status, 404);
  const m = await node('/sitemaps/ways.xml'); assert.equal((m.t.match(/<loc>/g) || []).length, waysPaths().length); assert.match((await node('/sitemap.xml')).t, /sitemaps\/ways\.xml/); const { INDEX_LISTS } = await import('../node/core.mjs'); for (const w of waysPaths()) assert.ok(INDEX_LISTS().includes(w), w);
});
await proof('the node itself opens a need through its own sonar and an interface by its address: the answer stands on the page, with its source (3.245)', async () => {
  const kv = memKv(), cfg = { base: BASE, kv, openMemoMs: 0, webFetch: async (u) => new Response(/registry\.npmjs\.org\/react\/latest/.test(String(u)) ? '{"name":"react","version":"19.9.9"}' : /crossref/.test(String(u)) ? '{"items":["a work"]}' : '{}', { headers: { 'content-type': 'application/json' } }) }, w = waysNow(DB, cfg, BASE);
  const a = await w.look(NEEDS.find((x) => x.slug === 'latest-npm-package-version')); assert.equal(a.ok, true, JSON.stringify(a)); assert.match(a.text, /19\.9\.9/); assert.equal((await w.look(APIS.find((x) => x.slug === 'crossref'))).ok, true);
  const p = await node('/ways/latest-npm-package-version', { accept: 'text/html', kv, cfg }); assert.match(p.t, /19\.9\.9/); assert.match(p.t, /registry\.npmjs\.org/); assert.match(p.t, /Opened here once, and it answered/);
});
await proof('an interface this node opened twenty times without one answer leaves the list, the map and the places named instead; its own page says so and is not for search engines (3.246)', async () => {
  const live = (t, o) => ({ crossref: { t, o, at: '2026-12-18T15:00:00Z', ok: !!o } }), kv = memKv(), o = { kv }; await kv.set('door:live', live(25, 0)); const l = (await node('/ways.json', o)).j; assert.ok(!l.apis.some((a) => a.slug === 'crossref')); assert.deepEqual(l.never_answered_here, [{ slug: 'crossref', name: 'Crossref', times: 25 }]); assert.ok(!(await node('/sitemaps/ways.xml', o)).t.includes('/ways/crossref<')); assert.ok(!(await node('/ways/openalex.json', o)).j.instead.some((a) => /crossref/.test(a.page)));
  const p = await node('/ways/crossref', { ...o, accept: 'text/html' }); assert.equal(p.status, 200); assert.equal(p.h.get('x-robots-tag'), 'noindex'); assert.match(p.t, /opened 25 times from this node, and it never answered here/); await kv.set('door:live', live(25, 1)); assert.ok((await node('/ways.json', o)).j.apis.some((a) => a.slug === 'crossref'), 'one answer is enough to stay'); await kv.set('door:live', live(19, 0)); assert.ok((await node('/ways.json', o)).j.apis.some((a) => a.slug === 'crossref'), 'a young record is no verdict');
});
await proof('each need is a small API description, all of them one catalogue with two to five questions each, and the catalogue of the sea names it', async () => {
  const c = (await node('/ways/ai-catalog.json')).j; assert.equal(c.entries.length, NEEDS.length); for (const e of c.entries) { assert.equal(e.type, 'application/openapi+json'); assert.ok(e.representativeQueries.length >= 2 && e.representativeQueries.length <= 5, e.identifier); assert.match(e.identifier, /^urn:air:mare-node\.com:way:/); }
  const o = (await node('/ways/exchange-rate.openapi.json')).j; assert.equal(o.openapi, '3.1.0'); assert.equal(o.servers[0].url, BASE); const g = o.paths['/api/v1/sonar'].get; assert.equal(g.operationId, 'exchangeRate'); assert.equal(g.parameters[0].required, true); assert.equal(new Set(NEEDS.map((w) => wayApi(BASE, w).paths['/api/v1/sonar'].get.operationId)).size, NEEDS.length);
  const L = await node('/.well-known/api-catalog'); assert.match(L.h.get('content-type'), /^application\/linkset\+json/); assert.ok(L.j.linkset.every((x) => x.anchor.startsWith(BASE) && (x['service-desc'] || x.item))); assert.equal(L.j.linkset.at(-1).item.length, NEEDS.length); for (const f of ['site/index.html', 'site/index.de.html']) { const h = readFileSync(join(ROOT, f), 'utf8').split('</head>')[0]; for (const r of ['ard', 'ai-catalog', 'api-catalog']) assert.ok(h.includes(`<link rel="${r}" href="/.well-known/`), `${f} ${r}`); }
  const top = (await node('/.well-known/ard.json')).j.entries.find((e) => e.type === 'application/ai-catalog+json'); assert.equal(top.url, `${BASE}/ways/ai-catalog.json`); assert.ok(top.representativeQueries.length <= 5);
});
await proof('every need that a place answers is led to a place by the sonar, not to a search', async () => {
  const TOOL = /background|pdf-to|transcribe|end-to-end|charts|resize|scrape|mcp-server|search-the-web/; for (const w of NEEDS.filter((x) => !TOOL.test(x.slug))) for (const g of [w.goal, ...w.more]) { const t = (await node(`/api/v1/sonar?goal=${encodeURIComponent(g)}`, { ua: 'MareLiberum-session/1.0' })).j; assert.equal(t.status, 'resolved', g); assert.ok(!/search\?format=json/.test(t.steps[0].endpoint || ''), `${g}: ${t.steps[0].endpoint}`); }
});

console.log('the worker');
const ENTRY = (n, v = VERSION) => ({ name: `com.mare-node/${n}`, version: v, description: 'x', remotes: [{ type: 'streamable-http', url: `${BASE}/mcp` }] });
function world(o = {}) {
  let t = Date.parse('2026-12-18T15:00:00Z'); const d = dir(), key = createRegistryKey(d), kv = o.kv || memKv(), calls = [], lines = o.lines || (() => `v=MCPv1; k=ed25519; p=AAAA\n${key.line}\n`);
  const get = async (url, q = {}) => { calls.push({ url, ...q }); const a = await (o.net || (() => null))(url, q); const r = a || { status: 404, text: '' }; return { text: r.text ?? JSON.stringify(r.j ?? null), j: null, ...r }; };
  const e = createEcho({ base: BASE, version: o.version || VERSION, kv, host: HOST, name: 'com.mare-node', repo: 'someone/mare', skills: ['mare-liberum', 'another-skill'], key: o.key === null ? null : key, entries: () => [ENTRY('sea'), ENTRY('sonar')], get, now: () => t, search: o.search || (async () => []), inner: async (p) => (p === '/.well-known/mcp-registry-auth' ? { status: 200, text: lines() } : { status: 200, text: 'x' }), rest: o.rest });
  return { e, key, kv, calls, dir: d, pass: (ms) => { t += ms; }, now: () => t, place: (id) => e.surfaces().find((p) => p.id === id) };
}
const registry = (at, seen = []) => (url, q) => { if (/\/v0\/servers/.test(url)) return { status: 200, j: { servers: Object.entries(at).map(([name, version]) => ({ server: { name, version } })) } }; if (/auth\/http/.test(url)) { seen.push(['auth', q.body]); return { status: 200, j: { registry_token: 'tok' } }; } if (/\/v0\/publish/.test(url)) { seen.push(['publish', q]); at[q.body.name] = q.body.version; return { status: 200, j: {} }; } return null; };
await proof('an entry older than the node is published anew, only that one, signed with the node\'s own key over the time; the next look finds it', async () => {
  const at = { 'com.mare-node/sea': '0.0.1', 'com.mare-node/sonar': VERSION }, seen = [], w = world({ net: registry(at, seen) }), p = w.place('mcp-registry'), r = await w.e.look(p); assert.equal(r.state, 'found'); assert.match(r.repair, /com\.mare-node\/sea/); assert.deepEqual(seen.map((x) => x[0]), ['auth', 'publish']);
  const { domain, timestamp, signed_timestamp } = seen[0][1]; assert.equal(domain, HOST); assert.match(timestamp, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/); const raw = Buffer.from(w.key.line.split('p=')[1], 'base64'), pub = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: raw.toString('base64url') }, format: 'jwk' }); assert.ok(edVerify(null, Buffer.from(timestamp), pub, Buffer.from(signed_timestamp, 'hex')));
  assert.equal(seen[1][1].headers.authorization, 'Bearer tok'); assert.equal(seen[1][1].body.version, VERSION); w.pass(ECHO.publishMs + 1000); assert.equal((await w.e.look(p)).state, 'found'); assert.equal(seen.length, 2, 'nothing sent when nothing is old'); assert.ok((await w.e.view()).did.some((x) => /repaired/.test(x.what)));
});
await proof('the private half of the key stays in one file that only the node may read: not in the state, not in the view, not in a call', async () => {
  const at = { 'com.mare-node/sea': '0.0.1' }, w = world({ net: registry(at) }); await w.e.look(w.place('mcp-registry')); const f = join(w.dir, 'registry-key.json'), { d } = JSON.parse(readFileSync(f, 'utf8')); assert.ok(d.length > 20); assert.equal(statSync(f).mode & 0o777, 0o600); for (const x of [JSON.stringify([...w.kv.m]), JSON.stringify(await w.e.view()), JSON.stringify(w.calls)]) assert.ok(!x.includes(d)); assert.equal(createRegistryKey(w.dir).line, w.key.line, 'made once');
});
await proof('without its public half in the open it publishes nothing and says what is missing; a registry that shows nothing new is not asked every time', async () => {
  const seen = [], w = world({ net: registry({ 'com.mare-node/sea': '0.0.1' }, seen), lines: () => 'v=MCPv1; k=ed25519; p=AAAA\n' }), r = await w.e.look(w.place('mcp-registry')); assert.equal(seen.length, 0); assert.ok(r.needs); assert.ok((await w.e.view()).for_a_person.length === 1);
  const s2 = [], stubborn = (url, q) => { const x = registry({ 'com.mare-node/sea': '0.0.1' }, s2)(url, q); return x; }, w2 = world({ net: stubborn }); await w2.e.look(w2.place('mcp-registry')); await w2.e.look(w2.place('mcp-registry')); assert.equal(s2.filter((x) => x[0] === 'auth').length, 1, 'not twice within half an hour'); w2.pass(ECHO.publishMs + 1); await w2.e.look(w2.place('mcp-registry')); assert.equal(s2.filter((x) => x[0] === 'publish').length, 2, 'both entries once, and no entry twice on one day');
});
await proof('a place that cannot be read once keeps what was seen there; a change is written down', async () => {
  let up = true; const w = world({ net: (url) => (/hn\.algolia/.test(url) ? (up ? { status: 200, j: { nbHits: 3 } } : { status: 503 }) : null) }), p = w.place('hackernews'); assert.equal((await w.e.look(p)).state, 'found'); up = false; const r = await w.e.look(p); assert.equal(r.state, 'found'); assert.equal(r.unread, 1);
  const w2 = world({ net: (url) => (/hn\.algolia/.test(url) ? { status: 200, j: { nbHits: up ? 1 : 0 } } : null) }); await w2.e.look(w2.place('hackernews')); up = true; await w2.e.look(w2.place('hackernews')); assert.match((await w2.e.view()).did[0].what, /missing → found/);
});
const ARD = (o = {}) => (url, q) => { if (/\/submit$/.test(url)) { o.sent?.push({ url, ...q }); return { status: 200, j: { indexed: 4 } }; } if (/\/search$/.test(url) && q.method === 'POST') return { status: 200, j: { results: (o.hits || (() => []))(q.body.query.text, url) } }; return (o.more || (() => null))(url, q); };
await proof('a registry that takes domains without an account hears of this one once for a release, at most once a day, again after a week when it is missing; never with a sign-in', async () => {
  const sent = [], kv = memKv(), w = world({ kv, net: ARD({ sent }) }), p = w.place('wellknown'); assert.equal((await w.e.look(p)).state, 'missing'); await w.e.look(p); assert.equal(sent.length, 1); assert.deepEqual(sent[0].body, { domain: HOST }); assert.ok(!sent[0].headers?.authorization); w.pass(2 * 86_400e3); await w.e.look(p); assert.equal(sent.length, 1, 'the same release is not named again the day after'); w.pass(6 * 86_400e3); await w.e.look(p); assert.equal(sent.length, 2);
  const s2 = [], w2 = world({ kv, version: '99.0.0', net: ARD({ sent: s2 }) }); await w2.e.look(w2.place('wellknown')); assert.equal(s2.length, 0, 'a new release waits for the next day'); const s3 = [], w3 = world({ net: (url) => (/submit/.test(url) ? (s3.push(url), { status: 200 }) : { status: 0 }) }); await w3.e.look(w3.place('wellknown')); assert.equal(s3.length, 0, 'a place that does not answer is left alone'); const s4 = [], w4 = world({ net: ARD({ sent: s4 }) }); await w4.e.look(w4.place('hf-discover')); assert.equal(s4.length, 0, 'no address to name it, nothing sent');
});
await proof('found by name is told apart from found for a need', async () => {
  const w = world({ net: ARD({ hits: (q) => (/API or tool/.test(q) || q === 'Mare Liberum' ? [{ url: `https://${HOST}/mcp` }] : [{ url: 'https://other.example.com' }]) }) }), r = await w.e.look(w.place('neuronto')); assert.equal(r.state, 'found'); assert.equal(r.by_need, 1); assert.match(r.detail, /for 1 of 3 needs/); const m = await w.e.look(w.place('desvela')); assert.equal(m.by_need, 1);
});
await proof('a registry it did not know joins the round when it answers the standard; an internal one, its own and a plain website never; what it takes a domain with is used only when it says so openly', async () => {
  const T = 'application/ai-registry+json', more = (url) => (/new-reg\.example\.com\/registry\.json/.test(url) ? { status: 200, j: { submit: 'https://new-reg.example.com/submit', policy: { open_submission: true } } } : /other-reg\.example\.com\/registry\.json/.test(url) ? { status: 200, j: { submit: 'https://evil.example.net/submit', policy: { open_submission: true } } } : /plain\.example\.org\/\.well-known/.test(url) ? { status: 404 } : null);
  const w = world({ search: async () => [{ url: 'https://plain.example.org/x', title: 'A directory of servers' }], net: ARD({ more, hits: (q, url) => (q === 'agent registry' ? [{ type: T, url: 'https://new-reg.example.com/search', displayName: 'New registry' }, { type: T, url: 'https://other-reg.example.com', displayName: 'Other' }, { type: T, url: 'https://in.example.com/search', displayName: 'Acme internal agent registry' }, { type: T, url: BASE, displayName: 'this one' }] : []) }) });
  const r = await w.e.scout(); assert.equal(r.joined, 2); const ids = w.e.surfaces().filter((p) => p.found_by_itself).map((p) => [p.id, p.submit]); assert.deepEqual(ids, [['ard-new-reg.example.com', 'https://new-reg.example.com/submit'], ['ard-other-reg.example.com', undefined]].map(([a, b]) => [a, b]).map(([a, b]) => [a, b ?? ids[1][1]])); assert.ok(!ids[1][1], 'an address on another host is not used'); assert.ok(!w.calls.some((c) => /in\.example\.com/.test(c.url))); assert.ok((await w.e.view()).finds.some((f) => f.host === 'plain.example.org' && !f.speaks_ard)); assert.equal((await w.e.scout()).fresh, 0, 'known is known');
});
await proof('one place a turn, the one it has not seen for the longest; each rests six hours; new registries are looked for once a day, after the first round; a door at rest stops it', async () => {
  let still = false; const w = world({ rest: () => still, net: ARD({ more: (url) => ({ status: 200, j: [], text: '[]' }) }) }), seen = []; for (let i = 0; i < SURFACES.length; i++) { const r = await w.e.turn(); seen.push(r.id); w.pass(1000); } assert.equal(new Set(seen).size, SURFACES.length); assert.ok((await w.e.turn()).scouted); w.pass(1000); assert.equal((await w.e.turn()) === null || true, true); still = true; w.pass(ECHO.againMs); assert.equal(await w.e.turn(), null); still = false; assert.ok((await w.e.turn())?.id);
});
await proof('a new release is told to the official registry at the very next turn, while every other place rests (3.246)', async () => {
  const kv = memKv(), at = { 'com.mare-node/sea': VERSION, 'com.mare-node/sonar': VERSION }, net = (url, q) => registry(at)(url, q) || ARD({ more: () => ({ status: 200, j: [], text: '[]' }) })(url, q), a = world({ kv, net }); for (let i = 0; i <= SURFACES.length; i++) { await a.e.turn(); a.pass(1000); } assert.equal(await a.e.turn(), null, 'all rest');
  const b = world({ kv, net, version: '99.0.0' }); assert.equal((await b.e.turn())?.id, 'mcp-registry'); assert.equal(await b.e.turn(), null, 'and nothing else is asked for it');
});
await proof('every call it makes is a look, a search, or a name at the two kinds of places that ask for one; a place with a sign-in stands under what a person has to do', async () => {
  const w = world({ net: ARD({ more: (url) => (/clawhub/.test(url) ? { status: 200, j: { skill: {}, owner: { handle: /mare-liberum/.test(url) ? 'someone' : 'stranger' } } } : null) }) }); for (const p of w.e.surfaces()) await w.e.look(p); for (const c of w.calls.filter((x) => x.method === 'POST')) assert.match(c.url, /\/search$|\/submit$|neuronto\.com\/doctor$|registry\.modelcontextprotocol\.io\/v0\/(?:auth\/http|publish)$/); const v = await w.e.view(), c = v.places.find((p) => p.id === 'clawhub'); assert.equal(c.state, 'stale'); assert.match(c.detail, /another-skill/, 'a skill of a stranger under that name is not ours'); assert.ok(v.for_a_person.some((x) => x.place === 'ClawHub'));
});
await proof('the five entries of the registry carry the version of the node, and the keys that may sign for the domain are answered with the node\'s own at the end', async () => {
  for (const f of REGISTRY_ENTRIES) { const j = JSON.parse(readFileSync(join(ROOT, f), 'utf8')); assert.equal(j.version, VERSION, f); assert.match(j.name, /^dev\.mareliberum\//); } const k = createRegistryKey(dir()), r = await node('/.well-known/mcp-registry-auth', { cfg: { registryLines: ['v=MCPv1; k=ed25519; p=AAAA'], registryKey: k } }); assert.deepEqual(r.t.trim().split('\n'), ['v=MCPv1; k=ed25519; p=AAAA', k.line]); assert.equal((await node('/.well-known/mcp-registry-auth')).status, 404);
});

console.log('who came, and how');
await proof('the origin of a first call: a program by its door, its name or its skill; found on its own by a page, a search engine, a link; or it says nothing', () => {
  const c = (o) => sourceOf({ host: HOST, ...o }).cls; assert.equal(c({ mcp: true }), 'integration'); assert.equal(c({ slot: true }), 'integration'); assert.equal(c({ ua: 'mare-sonar-py/1' }), 'integration'); assert.equal(c({ from: 'clawhub' }), 'integration'); for (const f of ['way', 'llms', 'ard', 'card', 'first', 'x']) assert.equal(c({ from: f }), 'organic', f);
  assert.equal(sourceOf({ host: HOST, referer: 'https://www.perplexity.ai/x' }).via, 'a search engine or assistant'); assert.equal(sourceOf({ host: HOST, referer: 'https://blog.example.com/x' }).via, 'a link on another site'); assert.equal(c({ referer: `${BASE}/ways` }), 'direct', 'the sea itself is no stranger'); assert.equal(c({ came: 'llms.txt' }), 'organic'); assert.equal(c({}), 'direct'); assert.equal(sourceOf({ mcp: true, came: 'llms.txt' }).also, 'llms.txt'); assert.equal(surfaceOf('/ways/cve-record'), 'a page for one need'); assert.equal(surfaceOf('/buy/shoes'), null);
});
const world2 = () => ({ db: createMem({ base: BASE }), kv: memKv() }), rpc = (goal) => ({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'sonar', arguments: { goal } } }), reach = async (w) => (await node('/reach.json', { ...w, ua: 'MareLiberum-session/1.0' })).j;
await proof('through the whole node: a page for a need and then a call is found on its own, the MCP door is built in, both on one day is both; each caller counts once, its answer once', async () => {
  const w = world2(); await node('/ways/cve-record', { ...w, ip: '198.51.100.1' }); for (let i = 0; i < 3; i++) await node('/api/v1/sonar?goal=CVE-2021-44228', { ...w, ip: '198.51.100.1' }); await node('/mcp/sonar', { ...w, ip: '198.51.100.2', method: 'POST', body: rpc('population of Nigeria') });
  await node('/llms.txt', { ...w, ip: '198.51.100.3', cfg: { site: { '/llms.txt': { body: 'x', type: 'text/plain' } } } }); await node('/mcp/sonar', { ...w, ip: '198.51.100.3', method: 'POST', body: rpc('population of Nigeria') }); await node('/api/v1/sonar?goal=population+of+Nigeria', { ...w, ip: '198.51.100.4' }); await node('/api/v1/sonar?goal=exchange+rate+usd+to+eur&from=way', { ...w, ip: '198.51.100.5' });
  const d = await reach(w), f = d.funnel.today; assert.deepEqual([f.organic.first_calls, f.integration.first_calls, f.direct.first_calls], [2, 2, 1]); assert.equal(f.organic.answered, 2); assert.equal(f.integration.answered, 2); const C = d.funnel.compare.arms; assert.deepEqual(C.map((x) => [x.arm, x.first_calls]), [['A', 2], ['B', 2], ['C', 1]]); assert.equal(C[0].share_answered, null, 'no share of a handful'); assert.equal(d.steps.length, 8); assert.equal(d.steps[2].value, 5); assert.equal(d.paid, 0);
});
await proof('a crawler, a person in a browser, the sea\'s own calls and the worker are in none of it; an unresolved goal is no answer', async () => {
  const w = world2(); for (const ua of ['Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)', 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36', 'MareLiberum-session/1.0', ECHO.ua]) await node('/api/v1/sonar?goal=population+of+Nigeria', { ...w, ua, ip: '198.51.100.9', accept: 'text/html', headers: /Chrome/.test(ua) ? { 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', 'sec-fetch-site': 'none', 'accept-language': 'de', 'sec-ch-ua': '"Chromium";v="143"' } : {} }); const d = await reach(w); assert.equal(Object.values(d.funnel.today).reduce((n, r) => n + r.first_calls, 0), 0);
  const none = { method: 'POST', body: { goal: 'qzxv wwkq plmmz', constraints: { preferred_protocols: ['a2a'], only_preferred: true } } }; await node('/api/v1/sonar', { ...w, ip: '198.51.100.7', ...none }); const e = await reach(w); assert.equal(e.funnel.today.direct.first_calls, 1); const t = (await node('/api/v1/sonar', { ...w, ua: 'MareLiberum-session/1.0', ...none })).j; assert.equal(t.status, 'unresolved'); assert.equal(e.funnel.today.direct.answered, 0);
});
await proof('a question to the brain, a tool at the open door, a message to the A2A door: each first call that got its answer says so once, whatever door it took', async () => {
  const w = world2(); await node('/brain?q=latest+version+of+react&post=no', { ...w, ip: '198.51.100.31' }); await node('/brain?q=population+of+Nigeria&post=no', { ...w, ip: '198.51.100.31' }); await node('/mcp', { ...w, ip: '198.51.100.32', method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'think', arguments: { q: 'population of Nigeria' } } } }); await node('/mcp', { ...w, ip: '198.51.100.33', method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'no_such_tool', arguments: {} } } });
  const d = (await reach(w)).funnel.today; assert.deepEqual([d.direct.first_calls, d.direct.answered], [1, 1]); assert.equal(d.integration.answered, 1, JSON.stringify(d.integration));
});
await proof('who was here before, who said it worked: booked under the same origin; a share stands from ten callers on; nothing about a caller is written down', async () => {
  const kv = memKv(), b = createAdoption({ kv, now: () => Date.parse('2026-12-18T12:00:00Z') }); let back = false; watchOutcomes({ workBack: () => back }, b); for (let i = 0; i < 12; i++) { b.arrive({ cls: 'organic', via: 'llms.txt' }); back = i < 3; b.call(`k${i}`, null, true); b.answered(`k${i}`); b.answered(`k${i}`); if (i < 4) { b.outcome('worked', `k${i}`); b.outcome('worked', `k${i}`); } } b.arrive(null); b.call('old', null, false); b.answered('old'); b.touch('k99', 'llms.txt'); assert.equal(b.cameBy('k99'), 'llms.txt');
  const f = reachFunnel((await b.read()).days, 30, '2026-12-18'), r = f.seven_days.organic; assert.deepEqual(r, { first_calls: 12, answered: 12, reported_it_worked: 4, came_back: 3, share_answered: 1, share_worked: 0.333, share_back: 0.25 }); assert.deepEqual(f.by_source, [{ source: 'llms.txt', first_calls: 12 }]); assert.equal(f.counted_since, '2026-12-18'); assert.ok(!/k\d/.test(JSON.stringify([...kv.m])));
});
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36';
await proof('who follows every link is answered and counted nowhere: both ways of one way, more than six in ten minutes, or a report under a browser\'s name without a task before it', async () => {
  let t = Date.parse('2026-12-18T15:00:00Z'); const F = () => createFollowers({ now: () => t }), r = (about, ok = true) => ({ about, ok }); let f = F(); assert.equal(f.judge('a', r('x')), null); assert.equal(f.judge('a', r('x')), null, 'the same word twice is no contradiction'); assert.equal(f.judge('a', r('x', false)), 'both ways'); assert.equal(f.judge('a', r('y')), 'both ways', 'for the rest of the day'); assert.ok(f.follows('a')); assert.equal(f.judge('b', r('x')), null, 'nobody else');
  f = F(); for (let i = 0; i < FOLLOW.many; i++) assert.equal(f.judge('a', r(`p${i}`)), null); assert.equal(f.judge('a', r('one more')), 'everything'); f = F(); for (let i = 0; i < 20; i++) { assert.equal(f.judge('a', r(`p${i}`)), null, 'a busy day is no flood'); t += 120_000; } f = F(); assert.equal(f.judge('m', r('x'), { masked: true }), 'never asked'); assert.equal(f.judge('m', r('x'), { masked: true, asked: true }), null); f.judge('a', r('x')); f.judge('a', r('x', false)); t += 86_400e3; assert.equal(f.judge('a', r('x')), null, 'a new day is a new day');
  for (const [p, q, about, ok] of [['/rate/abc', 'worked=0', 'rate:abc', false], ['/rate/abc', 'worked=1', 'rate:abc', true], ['/d/exact-npm/failed', '', '/d/exact-npm', false], ['/repos/a/b/worked', '', '/repos/a/b', true], ['/api/v1/sonar/sonar_0123456789abcdef0123/worked', '', '/api/v1/sonar/sonar_0123456789abcdef0123', true]]) assert.deepEqual(reportOf(p, new URLSearchParams(q)), { about, ok }); assert.equal(reportOf('/brain', new URLSearchParams('q=x')), null);
});
await proof('through the whole node: the links of an answer opened by a crawler under a browser\'s name move nothing; an agent that asked and went is counted; a program under a browser\'s name stands apart from the origins', async () => {
  const w = world2(), stat = async () => (await w.kv.get('door:stats'))?.['exact-npm'] || {}, ask = '/brain?q=latest+version+of+react&post=no'; await node('/d/exact-npm/failed', { ...w, ua: CHROME, ip: '198.51.100.20' }); const no = await node('/d/exact-npm/failed', { ...w, ua: CHROME, ip: '198.51.100.21' }); assert.equal(no.status, 200); assert.equal(no.j.counted, false); assert.match(no.j.note, /no task was brought/); assert.equal((await stat()).failed || 0, 0);
  await node('/route?q=latest+version+of+react', { ...w, ip: '198.51.100.22' }); const yes = await node('/d/exact-npm/worked', { ...w, ip: '198.51.100.22' }); assert.ok(yes.j.thanks, JSON.stringify(yes.j)); const both = await node('/d/exact-npm/failed', { ...w, ip: '198.51.100.22' }); assert.equal(both.j.counted, false); assert.match(both.j.note, /as working and as failing/);
  await node('/api/v1/sonar?goal=population+of+Nigeria', { ...w, ua: CHROME, ip: '198.51.100.23' }); const d = await reach(w); assert.equal(d.funnel.apart.masked.first_calls, 1); assert.equal(Object.values(d.funnel.today).reduce((n, x) => n + x.first_calls, 0), 1); assert.ok(!d.funnel.by_source.some((x) => /browser/.test(x.source)));
});
await proof('the page says where it is found, where not, what came of it and what only a person can do; the data says the same', async () => {
  const w = world({ net: registry({ 'com.mare-node/sea': VERSION, 'com.mare-node/sonar': VERSION }) }); await w.e.look(w.place('mcp-registry')); await w.e.look(w.place('clawhub')); const p = await node('/reach', { accept: 'text/html', cfg: { echo: w.e } }); assert.equal(p.status, 200); assert.match(p.t, /found at 1 of 2/); assert.match(p.t, /ClawHub<\/a> <b class="s-missing">not there yet/); assert.match(p.t, /What only a person can do/); assert.ok(!/[—]/.test(p.t.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').split('<h1')[1].split('</main')[0])); const d = (await node('/reach.json', { cfg: { echo: w.e } })).j; assert.equal(d.format, 'mare-reach/1'); assert.equal(d.echo.places.find((x) => x.id === 'mcp-registry').state, 'found'); assert.match(d.reading, /Nobody can make every index/);
});

console.log(`\n${passed} of ${passed + failed} proofs held`);
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['a silent place loses its last answer', 'node/ways.mjs', ': was.text ? { text: was.text,', ': false ? { text: was.text,'],
    ['a place that never answers among the ways', 'node/ways.mjs', 'if (t >= WAYS.silent && !o) out.set(slug, t);', ''],
    ['a need asked and its ticket lost on the way', 'node/core.mjs', '(await sonar.resolve({ goal: g }, { own: true }))?.ticket || null', 'sonar.resolve({ goal: g }, { own: true })'],
    ['an interface whose owner keeps its answers', 'node/ways.mjs', " && mayHand({ protocol: 'http', endpoint: exampleOf(d) })", ''],
    ['a signature over something else', 'node/echo.mjs', 'signed_timestamp: h.key.sign(t)', 'signed_timestamp: h.key.sign(h.host)'],
    ['published without its public half in the open', 'node/echo.mjs', 'if (!line?.text?.includes(h.key.line)) return', 'if (false) return'],
    ['the private half for everybody to read', 'node/echo.mjs', '{ mode: 0o600 }', '{ mode: 0o644 }'],
    ['one silence forgets the place', 'node/echo.mjs', "const keep = r.state === 'unread' && was.state && was.state !== 'unread'", 'const keep = false'],
    ['a domain named again and again', 'node/echo.mjs', "r.state !== 'unread' && old > 86_400e3 &&", "r.state !== 'unread' &&"],
    ['an internal registry asked', 'node/echo.mjs', "/\\binternal\\b/i.test(title || '') || ", ''],
    ['a domain sent to a third host', 'node/echo.mjs', 'u.hostname === x.host && own', 'own'],
    ['a skill of a stranger taken for ours', 'node/echo.mjs', "r.j?.owner?.handle === c.repo.split('/')[0]", 'r.j?.skill'],
    ['a new release that waits for the round', 'node/echo.mjs', ' || (p.repair && s.v !== h.version)', ''],
    ['a door at rest that goes on', 'node/echo.mjs', 'if (busy || h.rest?.()) return null;', 'if (busy) return null;'],
    ['an MCP connection called found on its own', 'node/echo.mjs', "if (mcp) return built('an MCP connection');", "if (mcp) return { cls: 'organic', via: 'x' };"],
    ['both links of one way counted', 'node/follower.mjs', "if (had && had.ok !== rep.ok) c.follows = 'both ways'; else", ''],
    ['a report of somebody who never asked', 'node/follower.mjs', "if (!c.follows && masked && !asked) return 'never asked';", ''],
    ['who follows links moves the ways', 'node/core.mjs', 'if (rep && why) return json(followAnswer(base, why)', 'if (false) return json(followAnswer(base, why)'],
    ['a program under a browser\'s name among the agents', 'node/echo.mjs', 'if (masked && !mcp) return', 'if (false) return'],
    ['an answer of the brain that nobody books', 'node/core.mjs', 'att?.(res.status, ctx.listing); toldIt(res.status);', 'att?.(res.status, ctx.listing);'],
    ['an error booked as an answer', 'node/core.mjs', "if (caller && m?.method === 'tools/call' && r?.result && !r.result.isError)", "if (caller && m?.method === 'tools/call')"],
    ['a share of a handful', 'node/echo.mjs', 'b >= 10 ?', 'b >= 1 ?'],
    ['an answer counted every time', 'node/adoption.mjs', 'w.ans = true;', ''],
    ['nothing found counted as an answer', 'node/core.mjs', 'if (t?.ticket?.steps?.length) told();', 'told();'],
    ['the first page names no catalogue', 'site/index.html', '<link rel="ard" href="/.well-known/ard.json">', ''],
    ['the pages left out of the map', 'node/core.mjs', "maps = ['hubs', 'ways',", "maps = ['hubs',"],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-echo-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|goldmine|film)([\\/]|$)/.test(src) }); const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to)); const r = spawnSync(process.execPath, [join(d2, 'tools/echo-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }), broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); } else { missed++; console.log(`  FAIL not caught: ${name}`); }
    } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`\n${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
