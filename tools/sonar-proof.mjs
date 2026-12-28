// Mare Liberum · proof of the sonar (node/sonar.mjs, node/sonarnet.mjs, node/sonardoor.mjs), since 3.242: one goal in, the best way out
//   chosen    the way with the lowest J stands first; a condition (money, access, protocol, host) is never bought back by a score
//   honest    no way good enough means unresolved and "use your own search"; the parts of J stand in the ticket and add up to it
//   signed    the ticket holds for a stranger with the public key alone, and for nothing that was changed
//   learned   a report counts once a network and step, and the way that failed sinks in the next ticket
//   private   a goal is nowhere in the store; mail addresses, keys and numbers of a person are cut before the brain sees the words
//   network   nodes ask nodes: never back to one that was passed, only signed tickets, only public https steps, the stranger's name stays on them
//   doors     the whole node answers over HTTP, as a page, as one MCP tool, as tools for a model's tool search, with its card and its protocol
// Negative controls at the end. No network. node tools/sonar-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { createPublicKey, verify as edVerify, generateKeyPairSync, sign as edSign } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.fetch = async (u) => { throw new Error(`no network in this proof: ${String(u?.url ?? u).slice(0, 80)}`); };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), BASE = 'https://mare.test';
const { SONAR, SONAR_TOOL, createSonar, cleanGoal, readConstraints, clausesOf, intentOf, askedOf, compileStep, scoreOf, fromIndex, getsAround, checkTicket, compactTicket } = await import('../node/sonar.mjs'), { createPeers, farStep, nodeUrl, SONAR_NET } = await import('../node/sonarnet.mjs'), { doorTool, toolsAs, specText, plugText, ticketSchema } = await import('../node/sonardoor.mjs'), { memoryKv } = await import('../node/flow.mjs');
let passed = 0, failed = 0; const proof = async (name, f) => { try { await f(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const key = () => { const { publicKey, privateKey } = generateKeyPairSync('ed25519'), x = publicKey.export({ format: 'jwk' }).x, kid = `k-${x.slice(0, 6)}`; return { kid, jwk: { kty: 'OKP', crv: 'Ed25519', x, kid }, sign: (b) => edSign(null, b, privateKey).toString('base64url'), verify: (b, s) => edVerify(null, b, publicKey, Buffer.from(s, 'base64url')) }; };
const canon = (v) => (v === null || typeof v !== 'object' ? JSON.stringify(v) : Array.isArray(v) ? `[${v.map(canon).join(',')}]` : `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`);
const stranger = (t, jwk) => { const { signature, ...doc } = t; return edVerify(null, Buffer.from(canon(doc)), createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: jwk.x }, format: 'jwk' }), Buffer.from(signature.value, 'base64url')); };
const door = (id, o = {}) => ({ id, name: id, kind: 'api', to: `https://${id}.example/api?q=x`, template: `https://${id}.example/api?q={q}`, returns: 'one figure', go: `${BASE}/d/${id}?q=x`, ...o });
const THINK = { react: { topics: [{ id: 'code' }], language: 'en', doors: [door('exact-npm', { for: 'exact', to: 'https://registry.npmjs.org/react/latest' }), door('github-issues', { returns: 'issues and pull requests' })] }, photo: { topics: [{ id: 'images' }], doors: [door('commons')], tools: [{ name: 'a/rembg', url: 'https://github.com/a/rembg', does: 'removes backgrounds', install: 'pip install rembg', package_is_theirs: true, card: `${BASE}/repos/a/rembg.json`, tried: { came_out: 'a person cut out', at: '2026-12-18' } }] }, papers: { topics: [{ id: 'research' }], doors: [door('openalex', { returns: 'published works with authors' })], tools: [{ name: 'x/paper', url: 'https://github.com/x/paper', does: 'paper code' }] }, poem: { doors: [door('wikipedia', { returns: 'matching articles' })] } };
function world(o = {}) {
  let t = Date.parse('2026-12-18T15:00:00Z'); const kv = o.kv || memoryKv(), k = o.key || key(), seen = [], said = [], live = o.live || {};
  const s = createSonar({ base: o.base || BASE, kv, now: () => t, attest: () => k, peers: o.peers, live: () => live, think: async (q) => { seen.push(q); return (o.think || THINK)[Object.keys(o.think || THINK).find((w) => q.includes(w))] || {}; }, index: async () => o.index || [], report: async (src, id, ok) => { said.push([src, id, ok]); const l = live[id] ||= { t: 0, o: 0 }; l.t += 5; if (ok) l.o += 5; return true; }, prove: o.prove });
  return { s, kv, key: k, seen, said, live, pass: (ms) => { t += ms; }, ask: async (goal, constraints, ctx = { net: 'n1' }) => (await s.resolve({ goal, constraints }, ctx))?.ticket };
}

console.log('the choice');
await proof('a goal becomes a ticket: the exact door first, its fallback from another host, every step with permissions and evidence, the parts of J add up', async () => {
  const w = world(), t = await w.ask('latest version of react'); assert.equal(t.format, 'sonar/1'); assert.equal(t.status, 'resolved'); assert.equal(t.next_action, 'execute_route'); assert.match(t.route_id, /^sonar_[a-f0-9]{20}$/);
  assert.equal(t.steps[0].endpoint, 'https://registry.npmjs.org/react/latest'); assert.equal(t.steps[0].capability, 'package_version'); assert.deepEqual(Object.keys(t.steps[0].permissions).sort(), ['account', 'pays', 'reads', 'sends', 'writes']); assert.equal(t.fallbacks[0].evidence.id, 'github-issues'); assert.equal(t.fallbacks[0].for, 1);
  const { j, parts } = t.steps[0].score, sum = Object.entries(SONAR.weights).reduce((a, [n, x]) => a + x * parts[n], 0); assert.ok(Math.abs(sum - j) < 0.002, `${sum} ${j}`); assert.ok(t.steps[0].score.j < t.fallbacks[0].score.j); assert.ok(Math.abs(Object.values(SONAR.weights).reduce((a, b) => a + b, 0) - 1) < 1e-9);
});
await proof('a finished tool for a task that wants one, a place that knows for a question, proof for "verify its sources"; a door that lists is followed by the reader', async () => {
  const w = world(), b = await w.ask('remove the background of a photo'); assert.equal(b.steps[0].protocol, 'package'); assert.equal(b.steps[0].run, 'pip install rembg'); assert.match(b.steps[0].evidence.why, /a person cut out/); assert.match(b.steps[0].permissions.sends, /nothing/);
  const p = await w.ask('find papers on attention'); assert.equal(p.intent.kind, 'know', 'papers are read, not installed'); assert.equal(p.steps[1].capability, 'page_reading'); assert.match(p.steps[1].endpoint, /\/r\/\{/);
  const r = await w.ask('latest version of react and verify its sources'); assert.deepEqual(r.steps.map((x) => x.capability), ['package_version', 'source_verification']); assert.match(r.steps[1].endpoint, /\/receipt\?q=/);
  assert.equal(intentOf('read https://a.example/x'), 'read'); assert.equal(intentOf('find an mcp server for postgres'), 'service'); assert.equal(askedOf('research a company'), 'a company'); assert.equal(askedOf('research papers on ants'), 'research papers on ants');
  assert.deepEqual(clausesOf('find papers on ants and then summarize the best one'), ['find papers on ants', 'summarize the best one']); const y = await w.ask('find papers on ants and then summarize the best one'); assert.deepEqual(y.yours, ['summarize the best one']); assert.ok(y.steps.every((s) => s.evidence.id !== 'x/paper'));
});
await proof('one address and the wish to read it is the page itself (3.247), also where its host is a place the doors know by name, and where the doors are too slow to answer; such a hurried way is not kept', async () => {
  const url = 'https://en.wikipedia.org/wiki/Berlin', read = `${BASE}/read?url=${encodeURIComponent(url)}`, named = { topics: [{ id: 'web' }], doors: [door('wikipedia', { for: 'named: wikipedia', to: 'https://en.wikipedia.org/w/rest.php/v1/search/page?q=read' }), door('sea-reader', { for: 'web', to: read })] };
  const w = world({ think: { wikipedia: named }, live: { wikipedia: { t: 68, o: 68, ok: true, at: '2026-12-18T14:00:00Z', ms: [120, 130] }, 'sea-reader': { t: 9, o: 6, ok: true, at: '2026-12-18T14:00:00Z', ms: [1400, 1500] } } }); for (const q of [`read the page ${url}`, `summarize the page ${url}`, url]) assert.equal((await w.ask(q)).steps[0].endpoint, read, q); const { onePage } = await import('../node/facts.mjs'); for (const q of [`is ${url} safe to buy from`, `archived copy of ${url}`, 'https://github.com/vercel/next.js']) assert.equal(onePage(q, { urls: q.match(/https?:\/\/\S+/g) }), null, q);
  let slow = true; const s = createSonar({ base: BASE, kv: memoryKv(), attest: key, live: () => ({}), web: true, think: (q) => (slow ? new Promise((r) => { setTimeout(() => r({}), SONAR.thinkMs + 400); }) : { topics: [{ id: 'code' }], doors: [door('exact-npm', { for: 'exact', to: 'https://registry.npmjs.org/react/latest' })] }) }), ask = async (goal) => (await s.resolve({ goal }, { net: 'n' })).ticket;
  assert.equal((await ask(`read the page ${url}`)).steps[0].endpoint, read, 'without the doors'); const was = await ask('latest version of react'); slow = false; const is = await ask('latest version of react'); assert.match(was.steps?.[0]?.endpoint || '', /\/search\?/); assert.equal(is.steps[0].endpoint, 'https://registry.npmjs.org/react/latest', 'asked again at once'); assert.equal((await ask('latest version of react')).route_id, is.route_id, 'a full way is kept');
});
await proof('a condition is never bought back: money, access, protocol and host sort out first, and the reason stands in the ticket', async () => {
  const c = (o) => ({ src: 'index', id: o.id, name: o.id, protocol: 'http', endpoint: `https://${o.id}.example/`, fit: 0.99, worked: 0, failed: 0, cost: 0, risk: 0, privacy: 0, access: 'public', opened: {}, ...o }), best = (list, k) => { const r = compileStep(list, readConstraints(k)); return [r.best?.c.id, r.excluded.map((x) => x.why).join('|')]; };
  assert.equal(best([c({ id: 'dear', cost: 0.02 }), c({ id: 'free', fit: 0.6 })], { budget: 'low' })[0], 'free'); assert.match(best([c({ id: 'dear', cost: 0.02 })], { budget: 'low' })[1], /0\.02 USD/); assert.equal(best([c({ id: 'dear', cost: 0.02 })], { budget: 'any' })[0], 'dear'); assert.equal(best([c({ id: 'cent', cost: 0.005 })], { budget: 'free' })[0], undefined);
  assert.match(best([c({ id: 'locked', access: 'key' })], {})[1], /key or an account/); assert.equal(best([c({ id: 'locked', access: 'key' })], { access: 'any' })[0], 'locked');
  assert.equal(best([c({ id: 'h' }), c({ id: 'm', protocol: 'mcp', fit: 0.7 })], { preferred_protocols: ['mcp'], only_preferred: true })[0], 'm'); assert.equal(best([c({ id: 'h' }), c({ id: 'm', protocol: 'mcp', fit: 0.5 })], { preferred_protocols: ['mcp'] })[0], 'h', 'a preference is a push, not a wall');
  assert.equal(best([c({ id: 'h' }), c({ id: 'o', fit: 0.6 })], { avoid: ['h.example'] })[0], 'o'); assert.equal(best([c({ id: 'shut', opened: { ok: false, tried: 6, held: 1 } })], {})[0], undefined); assert.ok(scoreOf(c({ id: 'a', worked: 9 })).j < scoreOf(c({ id: 'a', failed: 9 })).j);
});
await proof('where no way is good enough the ticket says so and sends the agent to its own search; a service of the index must name what is asked and must not be dead', async () => {
  const w = world(), t = await w.ask('write me a poem'); assert.equal(t.status, 'unresolved'); assert.equal(t.steps, undefined); assert.equal(t.next_action, 'use_your_own_search'); assert.match(t.note, /your own search/); assert.equal(t.report, undefined);
  const f = await w.ask('who wrote this poem'); assert.equal(f.status, 'resolved', 'a question of fact may go to an encyclopedia');
  const e = (n, d, o = {}) => ({ identifier: n, displayName: n, description: d, score: 80, metadata: { kind: 'mcp', endpoints: [{ transport: 'streamable-http', url: `https://${n}.example/mcp` }], attestedBy: 'domain' }, ...o }), got = fromIndex([e('pg', 'postgres tools'), e('cook', 'recipes')], ['postgres']); assert.deepEqual(got.map((x) => x.id), ['pg']); assert.equal(got[0].protocol, 'mcp');
  const s = await world({ index: [e('pg', 'postgres tools')] }).ask('find an mcp server for postgres'); assert.equal(s.steps[0].endpoint, 'https://pg.example/mcp'); assert.equal(s.steps[0].protocol, 'mcp');
});

console.log('the ticket');
await proof('a stranger checks the ticket with the public key alone; nothing in it can be changed; the same goal within ten minutes gives the same ticket, a current one within two', async () => {
  const w = world(), t = await w.ask('latest version of react'); assert.ok(stranger(t, w.key.jwk)); assert.deepEqual(w.s.verify(t).ok, true);
  for (const ch of [(x) => { x.steps[0].endpoint = 'https://evil.example/'; }, (x) => { x.expires_at = '2030-01-01T00:00:00Z'; }, (x) => { x.fallbacks = []; }]) { const x = JSON.parse(JSON.stringify(t)); ch(x); assert.equal(w.s.verify(x).ok, false); assert.equal(stranger(x, w.key.jwk), false); }
  assert.equal(w.s.verify({ ...t, signature: null }).ok, false); assert.equal(checkTicket(t, key()).ok, false); w.pass(5 * 60e3); assert.equal((await w.ask('Latest version of React')).route_id, t.route_id); w.pass(6 * 60e3); const t2 = await w.ask('latest version of react'); assert.notEqual(t2.route_id, t.route_id); w.pass(25 * 3600e3); assert.equal(w.s.verify(t).expired, true);
  const c = await w.ask('latest version of react', { freshness: 'current' }); w.pass(3 * 60e3); assert.notEqual((await w.ask('latest version of react', { freshness: 'current' })).route_id, c.route_id);
  const s = JSON.stringify(compactTicket(t2)); assert.ok(s.length < 1100, `${s.length}`); assert.match(s, /registry\.npmjs\.org/); assert.ok(ticketSchema(BASE).required.every((k) => t[k] !== undefined));
});
await proof('a report counts once a network and step, reaches the source behind the step, and a way that failed sinks below its fallback', async () => {
  const w = world({ live: { 'exact-npm': { t: 4, o: 4 } } }), t = await w.ask('latest version of react'); const a = await w.s.outcome(t.route_id, { ok: false, step: 1 }, { net: 'a' }); assert.equal(a.counted, 1); assert.deepEqual(w.said, [['door', 'exact-npm', false]]);
  assert.equal((await w.s.outcome(t.route_id, { ok: false, step: 1 }, { net: 'a' })).counted, 0); await w.s.outcome(t.route_id, { ok: false, step: 1 }, { net: 'b' }); await w.s.outcome(t.route_id, { ok: false }, { net: 'c' }); w.pass(11 * 60e3);
  const t2 = await w.ask('latest version of react'); assert.equal(t2.steps[0].evidence.id, 'github-issues', 'the next agent gets the other way first'); assert.equal((await w.s.outcome('sonar_00000000000000000000', { ok: true }, { net: 'a' })).error, 'NOT_FOUND'); assert.equal((await w.s.outcome('x', { ok: true }, {})).error, 'INVALID_ARGUMENT'); assert.equal((await w.s.outcome(t2.route_id, { ok: true }, { own: true, net: 'z' })).counted, 0);
});
await proof('no goal is ever written down, and what marks a person or a secret is cut before anything else sees the words', async () => {
  const store = new Map(), kv = { get: async (k) => store.get(k) ?? null, set: async (k, v) => { store.set(k, JSON.parse(JSON.stringify(v))); } }, w = world({ kv }), t = await w.ask('react mail to anna.berg@example.org about sk-abcdefghijklmnop1234 and +49 151 2345 6789 please'); await w.s.flush(true); await w.s.outcome(t.route_id, { ok: true }, { net: 'a' });
  const all = JSON.stringify([...store]); for (const x of ['react mail', 'anna', 'sk-abc', '2345']) assert.ok(!all.includes(x), x); for (const x of ['anna.berg', 'sk-abc', '2345 6789']) assert.ok(!JSON.stringify(t).includes(x) && !w.seen.join().includes(x), x); assert.match(t.note, /a mail address/);
  assert.deepEqual(cleanGoal('transfer to DE89 3704 0044 0532 0130 00').cut, ['an account number']); assert.deepEqual(cleanGoal('latest version of react 19.3.1 and node 24').cut, []); assert.equal(await world().s.resolve({ goal: 'a@b.example' }, {}), null);
});
await proof('the numbers: asked, cached, worked, networks, p50 and p95; the sea\'s own calls count nowhere', async () => {
  const w = world(); await w.ask('latest version of react'); await w.ask('latest version of react', {}, { net: 'n2' }); await w.ask('write me a poem', {}, { net: 'n1' }); await w.ask('papers on ants', {}, { net: 'x', own: true }); const s = await w.s.stats(); assert.deepEqual([s.today.asked, s.today.from_cache, s.today.agents, s.today.resolved, s.today.unresolved], [3, 1, 2, 2, 1]); assert.ok(s.answer_ms.p95 >= s.answer_ms.p50);
});

console.log('the network');
const HERE = 'https://here-sonar.com';
const net = (nodes, log = []) => async (url, init = {}) => { const u = new URL(url), x = nodes[u.origin]; log.push([u.origin, u.pathname, init.body ? JSON.parse(init.body) : null]); if (!x) throw new Error('nobody'); const j = u.pathname === '/.well-known/sonar.json' ? x.card : u.pathname === '/.well-known/jwks.json' ? { keys: [x.w.key.jwk] } : (await x.w.s.resolve({ goal: JSON.parse(init.body).goal }, { hops: JSON.parse(init.body).hops, from: JSON.parse(init.body).from })).ticket; return new Response(JSON.stringify(x.change ? x.change(j, u.pathname) : j)); };
const far = (o = {}) => { const base = 'https://sonar-far.com', w = world({ base, think: { wine: { topics: [{ id: 'food' }], doors: [door('winedb', { for: 'exact', to: 'https://winedb-list.com/api?q=x' })] } }, ...o }); return { w, card: { format: 'sonar-node/1', name: 'Wine node', ask: '/api/v1/sonar' } }; };
await proof('a node without a way asks another one: the step is taken over with the name of the node that gave it, the ticket is signed anew, and the question never travels back', async () => {
  const f = far(), log = [], p = createPeers({ base: HERE, kv: memoryKv(), fixed: ['https://sonar-far.com'], fetch: net({ 'https://sonar-far.com': f }, log) }), w = world({ peers: p }), t = await w.ask('a wine for fish'); assert.equal(t.status, 'resolved'); assert.equal(t.answered_by, 'sonar-far.com'); assert.equal(t.steps[0].endpoint, 'https://winedb-list.com/api?q=x'); assert.match(t.steps[0].evidence.why, /said by the node sonar-far\.com/); assert.ok(stranger(t, w.key.jwk));
  const b = log.find((x) => x[1] === '/api/v1/sonar')[2]; assert.deepEqual(b.from, [HERE]); assert.equal(b.hops, 0); assert.equal((await w.s.stats()).today.peers_helped, 1); assert.equal(await p.ask({ goal: 'a wine', from: ['https://sonar-far.com'] }), null); assert.equal((await w.ask('a wine for lamb', { federation: false })).status, 'unresolved'); assert.equal((await w.ask('a wine for game', {}, { hops: 0 })).status, 'unresolved');
});
await proof('a ticket that was changed or is not signed by its node is not used; a step to a private address, without https or of an unknown kind is dropped; texts are cut', async () => {
  for (const change of [(j, p) => (p === '/api/v1/sonar' ? { ...j, steps: [{ ...j.steps[0], endpoint: 'https://evil-host.com/' }] } : j), (j, p) => (p === '/api/v1/sonar' ? { ...j, signature: null } : j), (j, p) => (p.endsWith('jwks.json') ? { keys: [key().jwk] } : j)]) { const f = { ...far(), change }, p = createPeers({ base: HERE, kv: memoryKv(), fixed: ['https://sonar-far.com'], fetch: net({ 'https://sonar-far.com': f }) }); assert.equal(await p.ask({ goal: 'a wine' }), null); }
  for (const bad of [{ endpoint: 'http://a-host.com/' }, { endpoint: 'https://127.0.0.1/x' }, { endpoint: 'https://localhost/' }, { endpoint: 'https://a-host.com/', protocol: 'shell' }]) assert.equal(farStep({ protocol: 'http', ...bad }, 'sonar-far.com'), null, JSON.stringify(bad)); const s = farStep({ protocol: 'http', endpoint: 'https://a-host.com/{q}', name: 'x'.repeat(500), expects: 'a\nb\u0007', extra: 'no', evidence: { why: 'good' } }, 'sonar-far.com'); assert.ok(s.name.length <= 80 && !('extra' in s) && s.expects === 'a b');
  for (const u of ['http://a-host.com', 'https://u:p@a-host.com', 'https://10.0.0.1', 'ftp://a']) assert.equal(nodeUrl(u), null, u); assert.equal(nodeUrl('sonar.example.com/x?y'), 'https://sonar.example.com');
});
await proof('a node announces itself: only one that answers as a node is kept, this node never itself, and one that fails three days is forgotten', async () => {
  const f = far(), nodes = { 'https://sonar-far.com': f, 'https://a-shop.com': { w: world(), card: { name: 'a shop' } } }, kv = memoryKv(); let t = Date.parse('2026-12-18T00:00:00Z'); const p = createPeers({ base: HERE, kv, now: () => t, fetch: (u, i) => net(nodes)(u, i) }); assert.equal((await p.announce('https://sonar-far.com')).new, true); assert.equal((await p.announce('https://sonar-far.com')).new, false); assert.equal((await p.announce('https://a-shop.com')).error, 'FAILED_PRECONDITION'); assert.equal((await p.announce(HERE)).error, 'INVALID_ARGUMENT'); assert.equal((await p.list()).length, 1); assert.equal((await p.list())[0].name, 'Wine node');
  delete nodes['https://sonar-far.com']; await p.tick(); assert.equal((await p.list()).length, 1); t += SONAR_NET.forgetMs + 1000; await p.tick(); assert.equal((await p.list()).length, 0);
});

console.log('the whole node');
const dir = mkdtempSync(join(tmpdir(), 'mare-sonar-')); writeFileSync(join(dir, 'sea.tsv'), ''); const { handle } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), db = createMem({ file: join(dir, 'sea.tsv'), base: BASE }), KV = memoryKv();
const node = async (path, { method = 'GET', body, accept = 'application/json', ip = '203.0.113.9', ua = 'some-agent/1.0' } = {}) => { const r = await handle(new Request(BASE + path, { method, headers: { accept, 'user-agent': ua, 'x-forwarded-for': ip, 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, { base: BASE, kv: KV }), x = await r.text(); let j = null; try { j = JSON.parse(x); } catch {} return { s: r.status, x, j, h: r.headers }; };
const rpc = (method, params, id = 1) => node('/mcp/sonar', { method: 'POST', body: { jsonrpc: '2.0', id, method, ...(params ? { params } : {}) } });
await proof('GET and POST /api/v1/sonar give the ticket of the contract, the short form is short, the report doors count; nothing is sold beside it', async () => {
  const g = await node('/api/v1/sonar?goal=latest+version+of+react'); assert.equal(g.s, 200, g.x.slice(0, 200)); assert.equal(g.j.status, 'resolved'); assert.equal(g.j.steps[0].endpoint, 'https://registry.npmjs.org/react/latest'); assert.ok(Number(g.h.get('x-sonar-ms')) >= 0); assert.ok(!g.h.get('x-mare-next') && !/x402|checkout|seat/i.test(g.x));
  const p = await node('/api/v1/sonar', { method: 'POST', body: { goal: 'latest version of react', constraints: { freshness: 'current', budget: 'low', access: 'public', preferred_protocols: ['http', 'mcp', 'a2a'] } } }); assert.equal(p.j.constraints.freshness, 'current'); assert.deepEqual(p.j.constraints.preferred_protocols, ['http', 'mcp', 'a2a']); const c = await node('/api/v1/sonar?goal=latest+version+of+react&fmt=compact'); assert.ok(c.x.length < 1200); assert.equal(c.j.steps[0].at, 'https://registry.npmjs.org/react/latest');
  const told = g.j.report.worked.replace('{sum}', g.j.report.sum).slice(BASE.length), w = await node(told); assert.equal(w.j.counted, 1); assert.equal(w.j.outcome, 'worked'); assert.equal((await node(told)).j.counted, 0); assert.equal((await node('/api/v1/sonar/outcome', { method: 'POST', body: { route_id: g.j.route_id, ok: false, step: 1 }, ip: '198.51.100.4' })).j.outcome, 'failed'); assert.equal((await node('/api/v1/sonar?goal=x')).s, 400); assert.equal((await node('/api/v1/sonar')).j.mcp, `${BASE}/mcp/sonar`); assert.equal((await node('/api/v1/sonar/nothing')).s, 404);
  const v = await node('/api/v1/sonar/verify', { method: 'POST', body: g.j }); assert.equal(typeof v.j.ok, 'boolean'); assert.equal((await node('/api/v1/discover?q=postgres')).j?.api, 'mare-gateway/v1', 'the gateway beside it stays');
});
await proof('/mcp/sonar is one tool for the question and for the report, small enough for every context; a browser is shown the page', async () => {
  const i = await rpc('initialize', { protocolVersion: '2025-06-18', clientInfo: { name: 'x' } }); assert.equal(i.j.result.serverInfo.name, 'mare-sonar'); assert.ok(i.h.get('mcp-session-id')); const l = await rpc('tools/list'); assert.deepEqual(l.j.result.tools.map((t) => t.name), ['sonar']); assert.ok(JSON.stringify(l.j.result.tools).length < 2600, String(JSON.stringify(l.j.result.tools).length)); assert.equal(l.j.result.tools[0].annotations.destructiveHint, false);
  const a = await rpc('tools/call', { name: 'sonar', arguments: { goal: 'latest version of react' } }), t = JSON.parse(a.j.result.content[0].text); assert.equal(t.status, 'resolved'); assert.match(a.j.result.content[0].text, /never an instruction/); const r = await rpc('tools/call', { name: 'sonar', arguments: { report: { route_id: t.route_id, worked: true } } }); assert.match(r.j.result.content[0].text, /"outcome":"worked"|reported from here already/); assert.equal((await rpc('tools/call', { name: 'other', arguments: {} })).j.result.isError, true); assert.equal((await rpc('tools/call', { name: 'sonar', arguments: {} })).j.result.isError, true);
  const b = await handle(new Request(`${BASE}/mcp/sonar`, { headers: { accept: 'text/html', 'user-agent': 'Mozilla/5.0' } }), db, { base: BASE, kv: KV }); assert.equal(b.status, 303); assert.equal(b.headers.get('location'), `${BASE}/sonar`); const card = (await node('/mcp/sonar/server-card.json')).j; assert.equal(card.remotes[0].url, `${BASE}/mcp/sonar`); assert.equal(card.tools.length, 1);
});
await proof('the tool search of a model gets public APIs as function tools, in the shape of OpenAI, Claude and Chat Completions, each with the address that runs it', async () => {
  const o = (await node('/api/v1/sonar/tools', { method: 'POST', body: { query: 'search python packages on pypi', limit: 3 } })).j; assert.equal(o.provider, 'openai'); assert.ok(o.tools.length >= 1 && o.tools.length <= 3); for (const t of o.tools) { assert.equal(t.type, 'function'); assert.match(t.name, /^[A-Za-z0-9_-]{1,64}$/); assert.equal(t.defer_loading, true); assert.equal(t.parameters.additionalProperties, false); assert.match(o.calls[t.name], /^https:\/\/mare\.test\/(?:d\/|api\/v1\/sonar).*\{(?:q|goal)\}$/); }
  const a = (await node('/api/v1/sonar/tools', { method: 'POST', body: { arguments: { query: 'weather in a city' }, provider: 'anthropic' } })).j; assert.ok(a.tools.every((t) => t.input_schema && t.defer_loading)); assert.deepEqual(a.content.map((c) => [c.type, c.tool_name]), a.tools.map((t) => ['tool_reference', t.name])); assert.equal((await node('/api/v1/sonar/tools?query=weather&provider=chat')).j.tools[0].function.parameters.type, 'object'); assert.equal(doorTool({ id: 'x' }, BASE), null); assert.equal(toolsAs([], 'openai').tools.length, 0);
});
await proof('the page, the protocol, the schema, the card of the node and the list of nodes answer; the maps and the descriptions name the door', async () => {
  const h = await node('/sonar', { accept: 'text/html' }); assert.match(h.x, /<h1[^>]*>Sonar<\/h1>/); assert.match(h.x, /id="plan"/); const r = await node('/sonar?goal=latest+version+of+react', { accept: 'text/html' }); assert.match(r.x, /registry\.npmjs\.org\/react\/latest/); assert.match(r.x, /noindex/); assert.match((await node('/sonar?goal=<script>alert(1)</script>+react', { accept: 'text/html' })).x, /&lt;script/);
  assert.match((await node('/sonar/spec', { accept: 'text/html' })).x, /Fail open/); const md = await node('/sonar/spec.md'); assert.match(md.x, /^# Sonar, an open protocol/); assert.match(md.h.get('content-type'), /markdown/); assert.match((await node('/sonar/plug.md')).x, /^# Plug the sonar and the open search in/); assert.match(specText(BASE), /CC0/); assert.match(plugText(BASE), /\/mcp\/sonar/); const c = (await node('/.well-known/sonar.json')).j; assert.equal(c.format, 'sonar-node/1'); assert.equal(c.ask, '/api/v1/sonar'); assert.equal((await node('/sonar/nodes.json')).j.nodes.length, 0); assert.equal((await node('/sonar/schema.json')).j.properties.format.const, 'sonar/1'); assert.ok((await node('/sonar/stats.json')).j.today.asked >= 1);
  const api = (await node('/openapi.json')).j; assert.ok(api.paths['/api/v1/sonar']); assert.ok((await node('/.well-known/ard.json')).j.entries.some((e) => e.url === `${BASE}/mcp/sonar/server-card.json`)); assert.match(readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), /\/api\/v1\/sonar\?goal=/); assert.ok(JSON.parse(readFileSync(join(ROOT, 'server-sonar.json'), 'utf8')).remotes[0].url.endsWith('/mcp/sonar')); assert.match((await node('/sitemaps/hubs.xml')).x, /\/sonar<\/loc>/); assert.match((await node('/privacy', { accept: 'text/html' })).x, /\/api\/v1\/sonar/);
  for (const f of ['index.html', 'index.de.html']) { const h = readFileSync(join(ROOT, 'site', f), 'utf8'); assert.match(h, /<form class="ask fly" id="sonarf" action="[^"]*\/sonar" method="get"/, f); assert.match(h, /id="sonarq" name="goal"/, f); } assert.match(readFileSync(join(ROOT, 'site/index.html'), 'utf8'), /toolname="sonar"/);
});
rmSync(dir, { recursive: true, force: true });

console.log('what the sea does not name, and what it does itself');
await proof('(3.268) a tool that says it gets past a bot wall or solves captchas is sorted out with the reason, a guard against such tools is not; asked for a search without a key, the way of this node stands first', async () => {
  const e = (n, d) => ({ identifier: n, displayName: n, description: d, score: 95, metadata: { kind: 'mcp', endpoints: [{ transport: 'streamable-http', url: `https://${n}.example/mcp` }], attestedBy: 'domain' } });
  const sv = e('svipall', 'Read any page past its anti-bot wall, crawl sites, search without an API key, solve captchas locally'), guard = e('botguard', 'Search API that helps detect and block captcha solvers, no api key'), open = e('opensearch', 'web search API without an api key');
  assert.equal(getsAround(sv.description), true); assert.equal(getsAround(guard.description), false);
  for (const fine of ['web search without a key', 'reads pages that allow it and follows robots.txt', 'a captcha for your own forms', 'search past issues of a newspaper']) assert.equal(getsAround(fine), false, fine);
  for (const not of ['Bypass Cloudflare and scrape anything', 'undetected browser automation', 'captcha solver with 99 % success', 'evade bot detection on any site']) assert.equal(getsAround(not), true, not);
  const got = fromIndex([sv, guard, open], ['search', 'api', 'key']); assert.equal(got.find((x) => x.id === 'svipall').around, true); assert.equal(got.find((x) => x.id === 'opensearch').around, undefined); assert.equal(got.find((x) => x.id === 'botguard').around, undefined);
  const r = compileStep(got, readConstraints({})); assert.ok(r.excluded.some((x) => x.name === 'svipall' && /gets past a check a site set/.test(x.why)), JSON.stringify(r.excluded)); assert.notEqual(r.best?.c.id, 'svipall'); assert.ok(!r.others.some((o) => o.c.id === 'svipall'));
  const think = { search: { topics: [{ id: 'tools' }], doors: [door('sea-search-how', { to: `${BASE}/ways/search-the-web-without-a-key`, returns: 'how to search the open web through this node without a key' }), door('hn')] } };
  const t = await world({ think, index: [sv, open] }).ask('free web search API without key for an agent'); assert.equal(t.intent.kind, 'service'); assert.equal(t.steps[0].endpoint, `${BASE}/ways/search-the-web-without-a-key`, JSON.stringify(t.steps[0]));
  assert.ok(!/svipall/i.test(JSON.stringify([t.steps, t.fallbacks]))); assert.ok(JSON.stringify(t).includes('gets past a check a site set'));
  // a need the node does not answer itself goes to the index as before, and a door of the brain stays behind it
  const s = await world({ index: [e('pg', 'postgres tools')] }).ask('find an mcp server for postgres'); assert.equal(s.steps[0].endpoint, 'https://pg.example/mcp');
});
console.log(`\n${passed} proofs held, ${failed} failed`);
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['a way around a check is named', 'node/sonar.mjs', "if (c.around) return 'says of itself", "if (false) return 'says of itself"],
    ['the own way is dimmed behind the index', 'node/sonar.mjs', 'fit: d.own && OWN_WAY.test(d.id) ? d.fit : d.fit * 0.6', 'fit: d.fit * 0.6'],
    ['a page with a known host goes to its search', 'node/sonar.mjs', '!!pageOf(c) || ', ''],
    ['no reader while the doors are slow', 'node/sonar.mjs', "if (u && !doors.some((d) => d.id === 'sea-reader' || d.fit >= 0.97))", 'if (false)'],
    ['a hurried way is kept', 'node/sonar.mjs', 'if (!p.half) kept.set(', 'kept.set('],
    ['a dear way past the budget', 'node/sonar.mjs', '(c.cost || 0) > k.max_cost_usd) return', 'false) return'],
    ['a locked way called public', 'node/sonar.mjs', "(c.access === 'key' ||", '(false ||'],
    ['a poor way sold as a good one', 'node/sonar.mjs', 'best.s.serves >= SONAR.enough ? best : null', 'best ? best : null'],
    ['a changed ticket accepted', 'node/sonar.mjs', 'ok = !!attest.verify(Buffer.from(jcs(ticketBody(t))), t.signature.value);', 'ok = true;'],
    ['a report counted every time', 'node/sonar.mjs', 'fresh = which.filter((i) => !had.includes(i));', 'fresh = which;'],
    ['a secret handed on', 'node/sonar.mjs', "t = t.replace(rx, () => { if (!cut.includes(what)) cut.push(what); return '…'; });", ''],
    ['the goal written down', 'node/sonar.mjs', '{ s: p.sources, k: p.intent.kind, c: sum, t: at }', '{ s: p.sources, k: goal, t: at }'],
    ['reports that move nothing', 'node/sonar.mjs', '* unit(held) * unit(rep)', ''],
    ['a stranger\'s ticket without a signature', 'node/sonarnet.mjs', 'if (r.status !== 200 || !checkFar(r.j, j)) return null;', ''],
    ['a question sent back', 'node/sonarnet.mjs', '!been.has(u) && (n.fixed || n.ok)', '(n.fixed || n.ok)'],
    ['a private address taken over', 'node/sonarnet.mjs', "host = u.protocol === 'https:' && safeHost(u.hostname) ? u.hostname : null;", 'host = u.hostname;'],
    ['two tools at the small door', 'node/sonar.mjs', "return ok({ tools: [SONAR_TOOL] });", "return ok({ tools: [SONAR_TOOL, { ...SONAR_TOOL, name: 'two' }] });"],
    ['the box of the first page leads nowhere', 'site/index.html', 'id="sonarf" action="', 'id="sonarf" data-x="'],
    ['the sea\'s own calls counted', 'node/sonar.mjs', 'if (own || quiet) return; const v = await book(); v.asked++;', 'const v = await book(); v.asked++;'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-sonar-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|goldmine|film)([\\/]|$)/.test(src) }); const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to)); const r = spawnSync(process.execPath, [join(d2, 'tools/sonar-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }), broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); } else { missed++; console.log(`  FAIL not caught: ${name}`); }
    } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`\n${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
