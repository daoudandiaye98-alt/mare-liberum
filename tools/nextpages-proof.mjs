#!/usr/bin/env node
// Mare Liberum · proof of where the page of an entry leads (since 3.279, node/nextpages.mjs). Bing and Perplexity spent 90 of 100 visits on the pages of single entries, which led to each other: now each names a few
// of the pages people ask about, first by its own words, then by lot. Without the network: node tools/nextpages-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, BASE } from './omega-kit.mjs';
noNetwork();
const { FAMILIES, nextPages, nextPagesHtml } = await import('../node/nextpages.mjs'), { entryPage, INDEX_LISTS } = await import('../node/core.mjs'), { HUB_PATHS } = await import('../node/hubs.mjs');
const E = (i, kind = 'mcp', o = {}) => ({ identifier: `urn:air:registry.example:com.maker${i}:tool`, displayName: `Tool ${i}`, description: 'Does one thing for an agent', tags: [], url: `https://maker${i}.example/`, metadata: { kind, lake: 'mcp-registry', publisher: `maker${i}.example`, endpoints: [{ url: `https://maker${i}.example/mcp`, transport: 'streamable-http' }] }, ...o }), esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inPage = (h) => { const m = /<h2>Also here<\/h2><ul>(.*?)<\/ul>/s.exec(h); return m ? [...m[1].matchAll(/<li><a href="([^"]+)">(.*?)<\/a><\/li>/g)].map((x) => x[1]) : null; };

say('where to');
await proof('every page it can name is one the maps and the search engines are told of, each once, with a title of its own', () => {
  const F = FAMILIES(), told = new Set([...HUB_PATHS, ...INDEX_LISTS()]), all = Object.entries(F).filter(([k]) => !['store', 'buyers'].includes(k)).flatMap(([, l]) => l); assert.ok(all.length > 700, String(all.length));
  assert.deepEqual(all.filter((p) => !told.has(p.path)).map((p) => p.path), []); assert.equal(new Set(all.map((p) => p.path)).size, all.length); for (const p of all) { assert.match(p.path, /^\/[a-z0-9][a-z0-9/_.-]+$/); assert.ok(p.title.length >= 6 && p.title.length <= 130, p.title); assert.ok(!/\[object|\(undefined\)|: undefined$/.test(p.title), p.title); } for (const p of [...F.store, ...F.buyers]) assert.ok(told.has(p.path), p.path);
});
await proof('an entry leads first to what its own words name, then to an error, a thing done in code and a page about paid work', () => {
  const w = nextPages(E(1, 'mcp', { displayName: 'Weather', description: 'Weather forecast for any city' })); assert.equal(w[0].path, '/x402-apis/weather-and-travel'); assert.match(w[1].path, /^\/ways\//); assert.match(w[2].path, /^\/reef\//); assert.match(w[3].path, /^\/code\//); assert.match(w[4].path, /^\/(?:(?:earn|x402-apis)\/|(?:swarm|cents|customers)\b)/); assert.equal(w.length, 5);
  const x = nextPages(E(2, 'x402', { description: 'On-chain token prices' })); assert.equal(x[0].path, '/x402-apis/crypto-data'); assert.ok(!x.some((p) => p.path.startsWith('/reef/')), 'who sells a call needs no list of errors'); const a = nextPages(E(3, 'agent')); assert.equal(a.length, 3); assert.match(a[0].path, /^\/(?:(?:earn|x402-apis)\/|(?:swarm|cents|customers)\b)/);
  assert.deepEqual(nextPages(E(4, 'merchant', { displayName: 'Shoes and bags', description: 'Stocks and football boots' })).map((p) => p.path), ['/x402-apis/product-search', '/earn/what-agents-buy'], 'beside a shop stands what a shop can use');
});
say('by lot');
await proof('the same entry always leads to the same pages, and over many entries every page has its turn, none of them far more often than the others', () => {
  for (const i of [5, 6, 7]) assert.deepEqual(nextPages(E(i)), nextPages(E(i))); const F = FAMILIES(), n = new Map(); for (let i = 0; i < 12_000; i++) for (const p of nextPages(E(i))) n.set(p.path, (n.get(p.path) || 0) + 1);
  for (const f of ['errors', 'code', 'work']) { const c = F[f].map((p) => n.get(p.path) || 0), even = 12_000 / c.length; assert.ok(c.every((x) => x > 0), `${f}: ${c.filter((x) => !x).length} never`); assert.ok(Math.max(...c) < even * 2.2, `${f}: ${Math.max(...c)} against ${even}`); }
});
say('on the page');
await proof('the page of an entry carries them as plain links before its last line; words of a stranger never become a title; nothing is named where nothing is known', () => {
  const h = entryPage(E(8), BASE, null, () => false, null, ''), l = inPage(h); assert.deepEqual(l, nextPages(E(8)).map((p) => esc(p.path))); assert.ok(l.length >= 3); assert.ok(h.indexOf('<h2>Also here</h2>') < h.indexOf('Text on this page comes from the publisher')); assert.ok(!/Also here[\s\S]*nofollow[\s\S]*Text on this page/.test(h));
  const bad = E(9, 'mcp', { displayName: '<b>Buy now</b>', description: 'weather "><script>alert(1)</script>' }), b = nextPagesHtml(bad, esc); assert.ok(!/Buy now|script/.test(b)); assert.ok(nextPagesHtml({}, esc).includes('<li>'), 'an entry without words gets its lot'); for (const p of nextPages(null)) assert.ok(p.path);
});

await finish('nextpages-proof.mjs', [
  ['an entry leads to other entries alone', 'node/core.mjs', '${nextPagesHtml(e, esc)}${entryLinks(e)}', '${entryLinks(e)}'],
  ['every entry leads to the same pages', 'node/nextpages.mjs', 'l[lot(id, salt) % l.length]', 'l[0]'],
  ['the lot is drawn anew at every visit', 'node/nextpages.mjs', 'l[lot(id, salt) % l.length]', 'l[Math.floor(Math.random() * l.length)]'],
  ['what an entry says about itself counts for nothing', 'node/nextpages.mjs', 'const fits = row ?', 'const fits = false ?'],
  ['a shop is sent to errors and code', 'node/nextpages.mjs', "merchant: ['store', 'buyers'],", ''],
  ['a page nobody is told of', 'node/nextpages.mjs', "['/earn/odds', 'Which paid tasks", "['/earn/oddz', 'Which paid tasks"],
]);
