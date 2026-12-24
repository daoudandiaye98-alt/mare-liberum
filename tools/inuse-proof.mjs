#!/usr/bin/env node
// Mare Liberum · proof of the order by what others use (order OMEGA-06, since 3.259; node/inuse.mjs, node/mem.mjs, table made by tools/goldmine/10-use.py)
import assert from 'node:assert/strict'; import { mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { proof, finish, noNetwork, ROOT } from './omega-kit.mjs';
const { openUse, useFrom, repoIn, USE } = await import('../node/inuse.mjs'), { createMem, hayOf, metaOf } = await import('../node/mem.mjs'), { handle } = await import('../node/core.mjs'), { memoryKv } = await import('../node/flow.mjs'); noNetwork();
const NOW = Date.parse('2026-12-24T00:00:00Z'), T = { at: '2026-12-24', repos: { 'ann/known': [2000, '2026-12-01', 0], 'ann/asleep': [20000, '2026-12-01', 1], 'ann/old': [2000, '2023-01-01', 0], 'big/famous': [90000, '2026-12-20', 0] }, npm: { 'used-mcp': 20000, 'constructor-mcp': 300 }, pypi: { 'py-mcp': 2000 } }, U = openUse(T, NOW);
const repo = (u, id = 'urn:air:registry.modelcontextprotocol.io:io.github.ann:x', source = 'mcp-registry') => ({ id, source, endpoints: [{ transport: 'repository', url: `https://github.com/${u}` }] }), pack = (registry, identifier) => ({ id: 'a', source: 'mcp-registry', endpoints: [{ transport: 'package', registry, identifier }] });

await proof('points grow by the tens: 200 of the stars is 3, 2,000 is 5, never above eight; what the table does not hold has no line at all', () => {
  assert.equal(U.of(repo('ann/known')).points, 5); assert.equal(U.of(repo('ANN/Known.git')).points, 5, 'one repository however it is written'); assert.equal(U.of(pack('npm', 'used-mcp')).points, 5); assert.equal(U.of(pack('pypi', 'Py-MCP')).points, 3); assert.equal(U.of(repo('big/famous', 'urn:air:x:io.github.big:y')).points, USE.most);
  for (const r of [repo('nobody/nothing'), pack('npm', 'unknown'), pack('oci', 'used-mcp'), pack('npm', 'constructor'), { id: 'a' }, null]) assert.equal(U.of(r), null, JSON.stringify(r)); assert.equal(repoIn('https://gitlab.com/a/b'), null);
});
await proof('a famous repository written into a stranger\'s entry counts as sixty stars, and the answer says that it is not shown to be his', () => {
  const x = U.of(repo('big/famous', 'urn:air:registry.modelcontextprotocol.io:com.shop:tool')); assert.equal(x.points, 1.95); assert.match(x.repository, /not shown to be its own/); assert.equal(x.stars, 90000); const list = U.of(repo('big/famous', 'urn:air:github.com:big:famous', 'open-lists')); assert.equal(list.points, USE.most); assert.ok(!('repository' in list));
});
await proof('an archived repository brings nothing, one without a change for two years half; downloads still speak for a package', () => {
  assert.equal(U.of(repo('ann/asleep')).points, 0); assert.equal(U.of(repo('ann/asleep')).archived, true); assert.equal(U.of(repo('ann/old')).points, 2.5); assert.equal(U.of({ ...repo('ann/asleep'), endpoints: [...repo('ann/asleep').endpoints, ...pack('npm', 'used-mcp').endpoints] }).points, 5);
});
const dir = mkdtempSync(join(tmpdir(), 'mare-use-')), rows = [['aaa', 'ann/unknown', 'Web Search MCP'], ['bbb', 'ann/known', 'Web Search'], ['ccc', 'ann/asleep', 'web search tool'], ['ddd', 'ann/known', 'Mail search for the web']].map(([n, r, name], i) => ({ id: `urn:air:registry.modelcontextprotocol.io:io.github.ann:${n}`, display_name: name, type: 'application/mcp-server-card+json', url: `https://example.com/${n}`, description: i === 3 ? 'Reads mail.' : 'Searches the web.', tags: ['mcp'], kind: 'mcp', publisher: 'registry.modelcontextprotocol.io', source: 'mcp-registry', endpoints: [{ transport: 'repository', url: `https://github.com/${r}` }] }));
writeFileSync(join(dir, 'sea.tsv'), rows.map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}\n`).join('')); const file = join(dir, 'sea.tsv'), base = 'https://mare.test';
const asked = async (q, use) => (await (await handle(new Request(`${base}/api/search?q=${encodeURIComponent(q)}&kind=mcp&limit=5`, { headers: { 'user-agent': 'some-agent/1.0', 'x-forwarded-for': '203.0.113.5' } }), createMem({ file, base, use }), { base, kv: memoryKv() })).json()).results.map((e) => [e.identifier.split(':').pop(), e.metadata.use]);
await proof('among entries whose words fit alike the used one goes first; without the table the order is the one it was; better words still win', async () => {
  assert.deepEqual((await asked('web search', openUse(null))).map((x) => x[0]).slice(0, 2), ['aaa', 'bbb']); const l = await asked('web search', U); assert.equal(l[0][0], 'bbb'); assert.deepEqual(l[0][1], { repo: 'ann/known', stars: 2000, last_change: '2026-12-01', as_of: '2026-12-24' }); assert.equal(l.find((x) => x[0] === 'aaa')[1], undefined, 'unknown is not zero'); assert.equal((await asked('web search', openUse(null)))[1][1], undefined);
  const m = await asked('reads mail', U); assert.equal(m[0][0], 'ddd');
});
await proof('the table in the repository opens, says its day and its sources, and holds no count below its line', () => {
  const u = useFrom(join(ROOT, USE.file)); assert.match(u.at, /^20\d\d-\d\d-\d\d$/); assert.ok(u.size > 5000, `${u.size}`); const x = u.of(repo('github/github-mcp-server', 'urn:air:registry.modelcontextprotocol.io:io.github.github:github-mcp-server')); assert.ok(x.stars > 10000 && x.points > 6); assert.equal(useFrom('/no/such/file').size, 0); assert.equal(openUse('x').of(repo('ann/known')), null);
});

await proof('real use lifts a server whose text fits over an unknown one whose name fits, and never one that does not answer the need', async () => {
  const at = (x) => asked('issue tracker', x), more = [['eee', 'ann/unknown', 'Issue Tracker', 'Tracks.'], ['fff', 'big/famous', 'Famous', 'An issue tracker for teams.'], ['ggg', 'big/famous', 'Famous Mail', 'Sends mail.']].map(([n, r, name, d]) => ({ ...rows[0], id: `urn:air:registry.modelcontextprotocol.io:io.github.big:${n}`, display_name: name, description: d, url: `https://example.com/${n}`, endpoints: [{ transport: 'repository', url: `https://github.com/${r}` }] }));
  writeFileSync(join(dir, 'sea.tsv'), [...rows, ...more].map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}\n`).join('')); assert.equal((await at(openUse(null)))[0][0], 'eee'); const l = (await at(U)).map((x) => x[0]); assert.equal(l[0], 'fff'); assert.ok(!l.includes('ggg'));
});

await proof('words that stand side by side in a short need count as one thing; a plural meets its singular, and a word whose s is its own stays', async () => {
  const { pairsIn, singular } = await import('../node/mem.mjs'), hay = 'live stock prices\u0001mcp\u0001prices and stock of a shop'; assert.equal(pairsIn(hay, ['stock', 'prices']), 1); assert.equal(pairsIn('shop\u0001mcp\u0001prices and stock', ['stock', 'prices']), 0); assert.equal(pairsIn('web-search tools', ['web', 'search', 'news']), 0.5); assert.equal(pairsIn('name ends web\u0001search tag', ['web', 'search']), 0, 'the end of a name and the first tag are no neighbours'); assert.equal(pairsIn('x', ['a']), 0);
  const holds = (w) => ({ price: 900, prices: 700, statu: 0, status: 300, company: 500, companies: 90, new: 5000, news: 400, box: 40, boxes: 9, gla: 1, glas: 1000, sale: 900, sales: 300 })[w] ?? 0; for (const [a, b] of [['prices', 'price'], ['companies', 'company'], ['boxes', 'box'], ['news', 'news'], ['status', 'status'], ['price', 'price'], ['dns', 'dns'], ['sales', 'sales'], ['unknowns', 'unknowns']]) assert.equal(singular(a, holds), b, a);
  const shop = { ...rows[0], id: 'urn:air:registry.modelcontextprotocol.io:io.github.ann:shop', display_name: 'Shop prices and stock', description: 'Prices, stock.', url: 'https://example.com/shop' }, fin = { ...rows[0], id: 'urn:air:registry.modelcontextprotocol.io:io.github.ann:zfin', display_name: 'Finance', description: 'Gives the stock price of a company.', url: 'https://example.com/zfin' }; writeFileSync(join(dir, 'sea.tsv'), [shop, fin].map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}\n`).join('')); const l = await asked('stock prices', openUse(null)); assert.equal(l.length, 2); assert.ok(l.some((x) => x[0] === 'zfin'), 'the singular is found by the plural');
});

await finish('inuse-proof.mjs', [
  ['a stranger\'s fame counts in full', 'node/inuse.mjs', 'his ? stars : Math.min(stars, USE.notShown)', 'stars'],
  ['an archived repository goes first', 'node/inuse.mjs', 'archived ? 0 : step(', 'step('],
  ['use forgotten in the order', 'node/mem.mjs', 'score(w, qual[i] + used[i] + PAIRS', 'score(w, qual[i] + PAIRS'],
  ['neighbours forgotten', 'node/mem.mjs', 'return got / (toks.length - 1);', 'return 0;'],
  ['the plural never meets the singular', 'node/mem.mjs', 'if (n && m !== null && n * 5 >= m) return s;', ''],
  ['every s cut off', 'node/mem.mjs', "|| OWN_S.test(t)) return t;", ') return t;'],
  ['a repository without a change for years as good as a living one', 'node/inuse.mjs', '/ (old ? 2 : 1)', '/ 1'],
  ['use not shown beside the entry', 'node/mem.mjs', 'if (u) { const { points, ...x } = u;', 'if (false) { const { points, ...x } = u;'],
]);
