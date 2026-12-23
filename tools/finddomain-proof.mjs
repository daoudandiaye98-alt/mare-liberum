// Mare Liberum · proof of a question that is a domain (since 3.227; node/finddomain.mjs): /search and the search tool of /mcp put
// the entries of an asked domain first, the ending of a domain is no word of its own, a domain without an entry is named as such,
// every other question answers as before, and the app door answers as before too. The negative controls break the leaf in a copy
// and the doors in a copy of the node, and show that the checks catch every break.
// Runs without the network: node tools/finddomain-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u).slice(0, 80)}`); };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), BASE = 'https://mare.test';
const E = (identifier, score = 10, url = null, transport = 'streamable-http', kind = 'mcp') => ({ identifier, score, metadata: { kind, endpoints: url ? [{ transport, url }] : [] } });
const ids = (r) => r.results.map((e) => e.identifier);

// a small index for the leaf: the usual search finds `pool`, the list reads `all` in the order of the identifiers
const index = (pool, all = []) => ({ words: async (limit, offset) => pool.slice(offset, offset + limit),
  list: async (after, limit) => all.filter((e) => e.identifier > after).sort((a, b) => (a.identifier < b.identifier ? -1 : 1)).slice(0, limit) });
const LEAF = [
  ['a whole domain is a domain, with a scheme, www. and a closing slash too; a sentence, a page, a file, a number and a mail are not', (L) => {
    for (const [t, d] of [['crosbynews.com', 'crosbynews.com'], [' https://www.Notion.com/ ', 'notion.com'], ['api.stripe.com', 'api.stripe.com'], ['münchen.de', 'xn--mnchen-3ya.de'], ['shop.co.uk', 'shop.co.uk']]) assert.equal(L.askedDomain(t), d, t);
    for (const t of ['kettle', 'weather crosbynews.com', 'notion.com/pricing', 'node.js', 'data.json', '1.2.3.4', 'a@mail.com', 'kettle.', 'e.g.', '', null, '.com', `${'a'.repeat(64)}.com`, 'notion.com\r\nx: 1']) assert.equal(L.askedDomain(t), null, String(t));
  }],
  ['the ending of a domain is no word, inside a sentence too; a short name, a file and a longer ending keep all they have', (L) => {
    for (const [t, w] of [['crosbynews.com', 'crosbynews'], ['weather at www.crosbynews.com today', 'weather at crosbynews today'], ['socket.io client', 'socket client'], ['kettle.de', 'kettle']]) assert.equal(L.wordsFor(t).trim(), w, t);
    for (const t of ['x.com', 'hp.com', 'asp.net mvc', 'node.js', 'notion.com.br shops', 'company news', 'kettle', 'made.de kettles']) assert.equal(L.wordsFor(t), t, t);
  }],
  ['an entry belongs to a domain by its maker, its identifier or its endpoint, never by its repository or a name that only looks alike', (L) => {
    const is = (id, url, tr) => L.belongs(E(id, 1, url, tr), 'notion.com');
    assert.deepEqual([is('urn:air:notion.com:mcp:x'), is('urn:air:www.notion.com:ucp:store')], ['own', 'own']);
    for (const id of ['urn:air:mcp.notion.com:mcp:x', 'urn:air:apis.guru:openapi:notion.com', 'urn:air:r.example:mcp:com.notion/docs', 'urn:air:r.example:mcp:com.notion', 'urn:air:r.example:com.notion:mcp', 'urn:air:r.example:mcp:com.notion.mcp:x']) assert.equal(is(id), 'names', id);
    assert.equal(is('urn:air:r.example:mcp:x', 'https://mcp.notion.com/mcp'), 'names');
    for (const id of ['urn:air:mynotion.com:ucp:store', 'urn:air:notion.com.evil.example:mcp:x', 'urn:air:r.example:mcp:com.notionary']) assert.equal(is(id), null, id);
    assert.equal(is('urn:air:r.example:mcp:x', 'https://notion.com/repo', 'repository'), null); assert.equal(is('urn:air:r.example:mcp:x', 'not a url'), null);
  }],
  ['the entries of the domain come first, the points fall from first to last, and nothing the search found is lost', async (L) => {
    const pool = [E('urn:air:lindas.com:ucp:store', 99), E('urn:air:apis.guru:openapi:notion.com', 60), E('urn:air:b.example:mcp:notions', 50)], own = E('urn:air:notion.com:mcp:docs');
    const r = await L.searchDomain({ domain: 'notion.com', ...index(pool, [own, ...pool, E('urn:air:notion.computer:mcp:z')]) });
    assert.deepEqual(ids(r), [own.identifier, pool[1].identifier, pool[0].identifier, pool[2].identifier]); assert.deepEqual(r.front, [own.identifier, pool[1].identifier]);
    assert.deepEqual(r.results.map((e) => e.score), [100, 95, 94, 50]); assert.equal(r.next, null);
  }],
  ['the filter of the caller holds for the entries read from the list', async (L) => {
    const all = [E('urn:air:notion.com:mcp:docs'), E('urn:air:notion.com:ucp:store', 1, null, '', 'merchant')];
    assert.deepEqual(ids(await L.searchDomain({ domain: 'notion.com', ...index([], all), keep: (e) => e.metadata.kind === 'merchant' })), [all[1].identifier]);
  }],
  ['page after page, every entry comes once, past the pool too', async (L) => {
    const pool = Array.from({ length: 137 }, (_, i) => E(`urn:air:s${String(i).padStart(3, '0')}.example:mcp:x`, 90)), own = [1, 2, 3].map((i) => E(`urn:air:notion.com:mcp:t${i}`)), ix = index([...pool.slice(0, 120), own[0], ...pool.slice(120)], [...own, ...pool]);
    const got = []; let at = 0, turns = 0;
    while (at != null && turns++ < 40) { const r = await L.searchDomain({ domain: 'notion.com', ...ix, pageSize: 10, offset: at }); got.push(...ids(r)); assert.ok(r.next == null || r.next > at, 'the token moves on'); at = r.next; }
    assert.equal(got.length, 140); assert.equal(new Set(got).size, 140); assert.deepEqual(got.slice(0, 3), own.map((e) => e.identifier));
  }],
  ['the line says how many entries there are, and with none it names the page of the site', (L) => {
    assert.deepEqual(L.domainLine('a.example', 2, BASE), { asked: 'a.example', entries: 2 });
    const n = L.domainLine('a.example', 0, BASE); assert.equal(n.entries, 0); assert.equal(n.site, `${BASE}/site/a.example.json`); assert.match(n.say, /^no entry of a\.example /);
  }],
];
console.log('the leaf');
const SRC = readFileSync(join(ROOT, 'node/finddomain.mjs'), 'utf8'), leaf = await import('../node/finddomain.mjs');
for (const [name, fn] of LEAF) await proof(name, () => fn(leaf));
await proof('the leaf imports nothing', () => assert.ok(!/^\s*import\b/m.test(SRC)));

const dir = mkdtempSync(join(tmpdir(), 'mare-finddomain-'));
// the doors, over a tree of the node and a small sea: 24 stores named "….com", the entry of crosbynews.com and one in a registry
const R = (id, name, kind, o = {}) => ({ id, display_name: name, type: kind === 'merchant' ? 'application/ucp+json' : 'application/mcp-server-card+json', url: `https://${id.split(':')[2]}/`, kind, source: kind === 'merchant' ? 'ucp' : 'join', publisher: id.split(':')[2], endpoints: [{ transport: 'streamable-http', url: `https://${id.split(':')[2]}/mcp` }], description: 'An entry of the proof, long enough to carry a page of its own.', quality: 3, ...o });
const ROWS = [...Array.from({ length: 24 }, (_, i) => R(`urn:air:store${String.fromCharCode(97 + i)}.com:ucp:store`, `Store${String.fromCharCode(97 + i)}.com`, 'merchant')), R('urn:air:crosbynews.com:mcp:weather', 'Crosby, TX Weather', 'mcp'),
  R('urn:air:registry.example:com.crosbynews:weather', 'Crosby Weather listed', 'mcp', { source: 'mcp-registry', source_ref: 'com.crosbynews/weather' }), R('urn:air:tools.example:mcp:kettle', 'Kettle finder', 'mcp')].sort((a, b) => (a.id < b.id ? -1 : 1));
const doors = async (root, tag) => {
  globalThis.fetch = async () => { throw new Error('no network in this proof'); }; // (since 3.257) a domain without an entry is read where it lies (tools/maker-proof.mjs)
  const at = (f) => import(pathToFileURL(join(root, f)).href), [{ handle }, { createMem, hayOf, metaOf }, { createLedger }, { payConfig }] = await Promise.all(['node/core.mjs', 'node/mem.mjs', 'node/ledger.mjs', 'node/pay.mjs'].map(at));
  const file = join(dir, `${tag}.tsv`); writeFileSync(file, ROWS.map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}\n`).join('')); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: ROWS.length, lakes: {} }));
  const db = createMem({ file, base: BASE }), ledger = createLedger({}); let ip = 1;
  const call = async (path, post) => { const res = await handle(new Request(new URL(path, BASE), { method: post ? 'POST' : 'GET', headers: { accept: 'application/json, text/event-stream', 'content-type': 'application/json', 'user-agent': 'proof-agent/1.0', 'x-forwarded-for': `198.18.7.${ip++}` }, ...(post ? { body: JSON.stringify(post) } : {}) }), db, { base: BASE, pay: payConfig({}), ledger }), t = await res.text(); return { status: res.status, j: JSON.parse(t.startsWith('{') ? t : t.split('\n').find((l) => l.startsWith('data:')).slice(5)) }; };
  const tool = async (door, query) => (await call(door, { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'search', arguments: { query, federated: false } } })).j.result;
  const own = 'urn:air:crosbynews.com:mcp:weather', of = (r) => r.results.map((e) => e.identifier);
  const a = await call('/search?q=crosbynews.com'); assert.equal(a.status, 200); assert.equal(of(a.j)[0], own, 'its own entry stands first'); assert.deepEqual(a.j.domain, { asked: 'crosbynews.com', entries: 2, mirror: `${BASE}/maker/crosbynews.com.json` }); assert.ok(!of(a.j).some((i) => i.includes(':ucp:')), 'no store comes in by its ending');
  const p = await call('/search', { query: { text: 'https://crosbynews.com/' }, federation: 'none' }); assert.equal(of(p.j)[0], own, 'POST reads the same');
  const k = await call('/search?q=crosbynews.com&kind=merchant'); assert.deepEqual([k.j.results.length, k.j.domain.entries, k.j.domain.other_kinds], [0, 0, { mcp: 2 }], 'the kind asked for holds, and what there is of another kind is said (since 3.257)');
  const n = await call('/search?q=nothing-here.com'); assert.equal(n.j.domain.entries, 0); assert.equal(n.j.domain.site, `${BASE}/site/nothing-here.com.json`); assert.equal(n.j.results.length, 0, 'no store is offered in its place');
  const w = await call('/search?q=kettle'); assert.equal(of(w.j)[0], 'urn:air:tools.example:mcp:kettle'); assert.ok(!('domain' in w.j), 'another question carries no such line');
  const s = await call(`/search?q=${encodeURIComponent('crosbynews.com nonexist')}`); assert.ok(!of(s.j).some((i) => i.includes(':ucp:')), 'in a sentence the ending is no word either'); assert.ok(!('domain' in s.j));
  const m = await tool('/mcp', 'crosbynews.com'); assert.equal(m.structuredContent.results[0].identifier, own, 'the search tool of /mcp reads the same');
  const ap = await tool('/mcp/app', 'crosbynews.com'); assert.ok(!('domain' in ap.structuredContent), 'the app door carries no such line, as before'); const an = ap.structuredContent.results.map((e) => e.identifier); assert.ok(an.includes('urn:air:registry.example:com.crosbynews:weather') && !an.some((i) => i.includes(':ucp:')), 'and since 3.252 no store comes along that shares only the ending with the question');
};
console.log('the doors');
await proof('GET and POST /search and the search tool of /mcp find the entry of a domain; every other question and the app door answer as before', () => doors(ROOT, 'live'));
await proof('llms.txt says it once', () => assert.equal(readFileSync(join(ROOT, 'site/llms.txt'), 'utf8').split('puts the entries of that domain first').length, 2));

console.log('negative controls');
const BREAK = [
  ['the name of a file is a domain', '|| FILE.test(m[1])', ''], ['www. stays on the domain', ".replace(/^www\\./, '')", ''], ['the ending stays a word', ".replace(ENDING, '$1')", ''],
  ['a short name loses its ending', '([\\p{L}\\p{N}-]{4,})\\.(?:com', '([\\p{L}\\p{N}-]{1,})\\.(?:com'], ['a longer ending is cut in the middle', '|\\.[\\p{L}\\p{N}])/giu', ')/giu'], ['the ending of a country stays', 'return d ? s.trim()', 'return false ? s.trim()'],
  ['a name that ends alike is the domain', 'h.endsWith(`.${d}`)', 'h.endsWith(d)'], ['a repository is a home', "x?.transport !== 'repository' &&", ''], ['the endpoint is not read', "? 'names' : null;\n}", "? null : null;\n}"],
  ['the order of the search stays', "belongs(e, domain) || 'rest'", "'rest'"], ['the entries of the list are not read', 'lists.flat()', '[]'], ['the list runs on into the next maker', "belongs(e, domain) === 'own' && !held", '!held'],
  ['the filter of the caller is dropped', '&& keep(e)', ''], ['an entry comes twice past the pool', 'page.filter((e) => !held.has(e.identifier))', 'page'], ['the pages end with the pool', '|| pool.length >= POOL', ''], ['past the pool the added entries shift the count', 'offset - added', 'offset'],
  ['points of the rest above the domain', 'Math.min(Number(e.score) || 1, POINTS.rest)', 'e.score'], ['an empty answer does not say so', '...(n ? {} :', '...(true ? {} :'],
];
const NODE = [
  ['GET and POST /search do not ask by domain', 'const r = await search(db, body, base, { byDomain: true }); if (!r.domain) return r;', 'const r = await search(db, body, base); if (!r.domain) return r;'], ['the search tool does not ask by domain', 'r = app ? await search(db, b0, base) : await searchAsked(db, uncounted ? null : db.maker, b0, base)', 'r = await search(db, b0, base)'], ['the app door asks by domain', 'r = app ? await search(db, b0, base) : ', 'r = '],
  ['the filter of the caller does not reach the list', 'wanted.has(e.metadata?.kind)', 'true'], ['the ending is a word again', 'toTsq(byDomain ? wordsFor(text) : text)', 'toTsq(text)'],
];
let caught = 0;
try {
  for (const [i, [name, from, to]] of BREAK.entries()) await proof(`control: ${name}`, async () => {
    assert.equal(SRC.split(from).length, 2, `stands once in the leaf: ${from}`); const f = join(dir, `leaf-${i}.mjs`); writeFileSync(f, SRC.replace(from, () => to)); const L = await import(pathToFileURL(f).href);
    let fails = 0; for (const [, fn] of LEAF) { try { await fn(L); } catch { fails++; } } assert.ok(fails > 0, 'no check caught this break'); caught++;
  });
  const core = readFileSync(join(ROOT, 'node/core.mjs'), 'utf8');
  for (const [i, [name, from, to]] of NODE.entries()) await proof(`control: ${name}`, async () => {
    assert.equal(core.split(from).length, 2, `stands once in the node: ${from}`);
    const copy = join(dir, `tree-${i}`); cpSync(ROOT, copy, { recursive: true, filter: (s) => !/\/(?:node_modules|\.git)(?:\/|$)/.test(s.slice(ROOT.length)) }); if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(copy, 'node_modules'));
    writeFileSync(join(copy, 'node/core.mjs'), core.replace(from, () => to)); await assert.rejects(doors(copy, `tree-${i}`), 'no check caught this break'); caught++;
  });
  console.log(`  negative controls caught ${caught}/${BREAK.length + NODE.length}`);
} finally { rmSync(dir, { recursive: true, force: true }); }
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
