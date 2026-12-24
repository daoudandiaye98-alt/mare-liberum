// Proof of the open index page by page (3.120.0, traffic order B2, node/indexhub.mjs and node/mem.mjs mare_pages_at, mare_page_near):
//   hubs      /index names every page of the open index; /index/<n> lists 100 entries with their own pages, prev/next;
//             a page past the end and /index/0 are 404 and noindex
//   whole     the pages of the index together hold every entry page exactly once (as many as mare_pages_count), thin ones not
//   open      /open links the index page by page (/ → /open → /index/<n> → an entry: three steps to every entry)
//   entry     an entry page says how AI agents read its (registrable) domain (not measured yet → /check/<domain>), offers the owner the
//             domain proof (1 €) and the owner report (39 €) for that domain (rel=nofollow), and its place in the index with
//             its neighbours
//   checked   after a check of the domain the entry page carries the result of that check (LESBAR or NICHT LESBAR, the date)
//   shards    /sitemaps/open-0001.xml lists the entry pages in index order; a shard past the end is 404
//   strong    (since 3.246) a sea larger than the map of search engines names its strongest entries there, one of each maker, every
//             kind in turn; /sitemap-all.xml names all of them, and a small sea is named whole as before
//   forsearch  the card of another website and a brief in another language are no result of Google's, and stay for everyone else
// Negative controls at the end. Runs without the network: node tools/indexhub-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'indexhub-proof-via-key, a test value';
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

const W = 'indexhub-proof.dev';
const PAGE = `<!doctype html><html><head><title>Tool</title></head><body><main>${Array.from({ length: 40 }, (_, i) => `<p>Line ${i} about tools number ${i * 3} and what they answer.</p>`).join('')}</main></body></html>`;
globalThis.fetch = async (u) => {
  const s = String(u?.url ?? u), url = new URL(s);
  if (url.hostname !== W && !url.hostname.endsWith(`.${W}`)) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
  if (url.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { headers: { 'content-type': 'text/plain' } });
  if (url.pathname === '/llms.txt') return new Response('not here', { status: 404 });
  return new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };

const BASE = 'https://mare.test';
const core = await imp('core.mjs'), { createMem, hayOf, metaOf } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const H = await imp('indexhub.mjs');

// a sea of 250 entries with a page each, and 7 thin ones (no endpoint, or a description too short for a page)
const pad = (i) => String(i).padStart(3, '0');
const rows = [
  ...Array.from({ length: 250 }, (_, i) => ({ id: `urn:air:${W}:mcp:tool-${pad(i)}`, display_name: `Proof tool ${pad(i)}`, type: 'application/mcp-server-card+json', url: `https://tool-${pad(i)}.${W}/mcp`, kind: 'mcp', source: 'mcp-registry', publisher: W, endpoints: [{ url: `https://tool-${pad(i)}.${W}/mcp`, transport: 'streamable-http' }], description: `Proof tool ${pad(i)} reads proof data for agents and answers questions about it in plain words.` })),
  ...Array.from({ length: 4 }, (_, i) => ({ id: `urn:air:${W}:mcp:bare-${i}`, display_name: `Bare ${i}`, type: 'application/mcp-server-card+json', url: `https://bare-${i}.${W}/`, kind: 'mcp', source: 'mcp-registry', publisher: W, description: 'An entry without an endpoint, so without a page of its own in the open index.' })),
  ...Array.from({ length: 3 }, (_, i) => ({ id: `urn:air:${W}:mcp:short-${i}`, display_name: `Short ${i}`, type: 'application/mcp-server-card+json', url: `https://short-${i}.${W}/mcp`, kind: 'mcp', source: 'mcp-registry', publisher: W, endpoints: [{ url: `https://short-${i}.${W}/mcp` }], description: 'Too short.' })),
];
const dir = mkdtempSync(join(tmpdir(), 'mare-indexhub-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, rows.map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}`).sort().join('\n') + '\n');
writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: rows.length, lakes: { 'mcp-registry': rows.length } }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: {}, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.${100 + Math.floor(net / 250)}.${(net++ % 250) + 1}`;
const call = async (path, { method = 'GET', headers = {}, ip = fresh(), ua = 'curl/8.5.0' } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { 'user-agent': ua, 'x-forwarded-for': ip, ...headers } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : '';
  return { status: res.status, h: Object.fromEntries(res.headers), text };
};
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const links = (html) => [...html.matchAll(/<li><a href="(\/e\/[^"]+)"/g)].map((m) => m[1]);

const { count } = await db('mare_pages_count', {});

await proof('hubs: /index names every page; /index/<n> lists 100 entry pages with prev and next; past the end is 404 and noindex', async () => {
  assert.equal(count, 250, `the sea has 250 entry pages, mare_pages_count says ${count}`);
  const all = await call('/index');
  assert.equal(all.status, 200);
  for (const n of [1, 2, 3]) assert.ok(all.text.includes(`<a href="/index/${n}">${n}</a>`), `/index links page ${n}`);
  assert.ok(!all.text.includes('href="/index/4"'), 'there is no fourth page for 250 entries');
  assert.match(all.text, /250 entries on 3 pages/);
  const p1 = await call('/index/1'), p2 = await call('/index/2'), p3 = await call('/index/3');
  assert.equal(links(p1.text).length, 100); assert.equal(links(p2.text).length, 100); assert.equal(links(p3.text).length, 50);
  assert.ok(p2.text.includes('href="/index/1" rel="prev"') && p2.text.includes('href="/index/3" rel="next"'), 'page 2 links its neighbours');
  assert.ok(!p1.text.includes('rel="prev"') && !p3.text.includes('rel="next"'), 'the first page has no previous one, the last no next');
  assert.match(p1.text, /<link rel="canonical" href="https:\/\/mare\.test\/index\/1">/);
  assert.match(p2.text, /<ol start="101">/);
  for (const bad of ['/index/4', '/index/0']) { const r = await call(bad); assert.equal(r.status, 404, `${bad} is not a page`); assert.equal(r.h['x-robots-tag'], 'noindex'); }
  const head = await call('/index/2', { method: 'HEAD' }); assert.equal(head.status, 200); assert.equal(head.text, '');
});

await proof('whole: the pages of the index hold every entry page exactly once, the thin entries none', async () => {
  const seen = [];
  for (const n of [1, 2, 3]) seen.push(...links((await call(`/index/${n}`)).text));
  assert.equal(seen.length, count); assert.equal(new Set(seen).size, count, 'no entry twice');
  for (const i of [0, 99, 100, 249]) assert.ok(seen.includes(`/e/${W}:mcp:tool-${pad(i)}`), `tool-${pad(i)} is on a page of the index`);
  assert.ok(!seen.some((p) => /bare-|short-/.test(p)), 'entries without a page of their own are not in the index');
  const r = await call(`/e/${W}:mcp:tool-${pad(7)}`); assert.equal(r.status, 200, 'every listed entry has its page');
});

await proof('open: /open links the open index page by page (/ → /open → /index/<n> → an entry)', async () => {
  const r = await call('/open');
  assert.equal(r.status, 200);
  assert.ok(r.text.includes('The open index, page by page'), 'the open page has the section');
  assert.ok(r.text.includes('href="/index"'), 'the open page links /index');
  assert.ok(r.text.includes('250 entries on 3 pages'), 'with the numbers of this sea');
});

await proof('entry: how agents read the domain (not measured yet), the owner offers, the place in the index with neighbours', async () => {
  const r = await call(`/e/${W}:mcp:tool-${pad(150)}`), d = W; // the registrable domain of the endpoint (attention.mjs providerHost)
  assert.equal(r.status, 200);
  assert.ok(r.text.includes(`How AI agents read ${d}`), 'the section names the domain');
  assert.ok(r.text.includes(`href="/check/${d}"`), 'not measured yet: it links the free check');
  assert.ok(r.text.includes(`/api/buy?sku=domain_proof_1&amp;target=${encodeURIComponent(d)}`) || r.text.includes(`/api/buy?sku=domain_proof_1&target=${encodeURIComponent(d)}`), 'the domain proof for this domain');
  assert.ok(/sku=owner_plus_report_39&(amp;)?target=/.test(r.text), 'the owner report for this domain');
  assert.ok(/sku=domain_proof_1[^"]*" rel="nofollow"/.test(r.text), 'buy links are nofollow');
  assert.ok(r.text.includes('In the open index') && r.text.includes('Entry 151 of 250') && r.text.includes('href="/index/2"'), 'its place and its page in the index');
  assert.ok(r.text.includes(`href="/e/${W}:mcp:tool-${pad(149)}"`) && r.text.includes(`href="/e/${W}:mcp:tool-${pad(151)}"`), 'its neighbours');
});

await proof('checked: after a check of the domain the entry page carries the result and its date', async () => {
  const d = W;
  const c = await call(`/check/${d}`); assert.equal(c.status, 200, 'the check runs');
  const last = await kv.get(`lastcheck:${d}`); assert.ok(last && typeof last.lesbar === 'boolean' && last.at, 'the check leaves its short line for a year');
  const r = await call(`/e/${W}:mcp:tool-${pad(42)}`);
  assert.ok(r.text.includes(last.lesbar ? '<b>LESBAR</b>' : '<b>NICHT LESBAR</b>'), 'the result of the check');
  assert.ok(r.text.includes(String(last.at).slice(0, 10)), 'with its date');
  assert.ok(!r.text.includes('Not measured yet'), 'no longer "not measured yet"');
});

await proof('shards: /sitemaps/open-0001.xml lists the entry pages in index order; past the end is 404', async () => {
  const r = await call('/sitemaps/open-0001.xml');
  assert.equal(r.status, 200); assert.match(r.h['content-type'], /xml/);
  const locs = [...r.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.length, count);
  assert.equal(locs[0], `${BASE}/e/${W}:mcp:tool-000`); assert.equal(locs[249], `${BASE}/e/${W}:mcp:tool-249`);
  assert.equal((await call('/sitemaps/open-0002.xml')).status, 404);
  assert.equal(H.hubCount(count), 3);
});

await proof('strong: a sea larger than the map of search engines names its strongest entries there, one of each maker, every kind in turn; all of them stay named by /sitemap-all.xml; a small sea is named whole (3.246)', async () => {
  const { SEARCHMAP } = core, was = SEARCHMAP.most, long = 'It reads public data for agents, answers questions on it and names the source of each answer. '.repeat(4);
  const R = (id, o = {}) => ({ id: `urn:air:${id}`, display_name: id, type: 'application/json', url: 'https://x.example/', kind: 'mcp', source: 'mcp-registry', publisher: id.split(':')[0], endpoints: [{ url: 'https://x.example/' }], updated_at: '2026-12-01T10:00:00Z', description: long, ...o });
  const short = long.slice(0, 120), G = 'registry.modelcontextprotocol.io', one = [
    ...Array.from({ length: 30 }, (_, i) => R(`${G}:io.github.many:tool-${pad(i)}`, { description: i === 7 ? long : short })), ...Array.from({ length: 10 }, (_, i) => R(`${G}:io.github.user${i}:tool`)), R(`${G}:org.maker:tool`),
    ...Array.from({ length: 20 }, (_, i) => R(`bazaar.example:x402:shop.example:${pad(i)}`, { kind: 'x402', source: 'x402-bazaar' })), R('bazaar.example:x402:other.example:1', { kind: 'x402', source: 'x402-bazaar' }) ];
  const f = join(dir, 'strong.tsv'); writeFileSync(f, one.map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}`).sort().join('\n') + '\n');
  const d2 = createMem({ file: f, base: BASE }), get = async (p) => { const r = await core.handle(new Request(BASE + p, { headers: { 'user-agent': 'curl/8.5.0', 'x-forwarded-for': fresh() } }), d2, { ...cfg, kv: memoryKv() }); return { status: r.status, text: await r.text() }; };
  const maps = (t) => [...t.matchAll(/\/sitemaps\/([\w-]+)\.xml/g)].map((m) => m[1]), locs = (t) => [...t.matchAll(/<loc>https:\/\/mare\.test\/e\/([^<]+)<\/loc>/g)].map((m) => decodeURIComponent(m[1]));
  try {
    assert.equal((await d2('mare_pages_count', {})).count, 62); assert.ok(maps((await get('/sitemap.xml')).text).includes('0')); assert.ok(!maps((await get('/sitemap.xml')).text).includes('entries'), 'a sea that fits is named whole');
    SEARCHMAP.most = 12; const top = maps((await get('/sitemap.xml')).text), all = maps((await get('/sitemap-all.xml')).text); assert.ok(top.includes('entries') && !top.some((m) => /^\d+$/.test(m)), top.join(' ')); assert.ok(all.includes('0') && !all.includes('entries')); const far = (m) => /^sites-|^briefs-i18n$/.test(m); assert.deepEqual(top.filter((m) => m !== 'entries'), all.filter((m) => !/^\d+$/.test(m) && !far(m)), 'every other map stands in both, but for the cards of websites and the briefs in other languages (3.261)'); assert.ok(all.includes('sites-live') && all.includes('briefs-i18n'), 'which stay named by the whole list');
    const r = await get('/sitemaps/entries.xml'), l = locs(r.text); assert.equal(r.status, 200); assert.equal(l.length, 12); assert.match(r.text, /<lastmod>2026-12-01<\/lastmod>/);
    assert.equal(l.filter((x) => x.includes('io.github.many')).length <= 1, true, 'one of each maker'); assert.equal(l.filter((x) => x.includes('shop.example')).length, 1); assert.ok(l.slice(0, 2).includes(`${G}:org.maker:tool`), 'a name space of its own domain first'); assert.ok(l.slice(0, 4).some((x) => x.includes(':x402:')) && l.slice(0, 4).filter((x) => x.includes(':x402:')).length === 2, 'the kinds in turn');
    SEARCHMAP.most = 50; const w = locs((await get('/sitemaps/entries.xml')).text); assert.equal(w.length, 14, 'twelve makers of servers, two of paid interfaces'); assert.ok(w.includes(`${G}:io.github.many:tool-007`), 'of a maker the entry that says the most'); assert.equal(locs((await get('/sitemaps/0.xml')).text).length, 62, 'the numbered map keeps them all');
  } finally { SEARCHMAP.most = was; }
});

await proof('forsearch: the card of another website and a brief in another language tell Googlebot, and nobody else, that they are no search result; a page of the sea itself says nothing of the kind; switched off all is as before (3.261)', async () => {
  const { FORSEARCH } = await imp('forsearch.mjs'), kv = memoryKv(), cards = createMem({ file: join(dir, 'strong.tsv'), base: BASE });
  await kv.set('atlas:good-shop.com', { d: 'good-shop.com', h: 'good-shop.com', s: 200, t: 'Good shop', w: 400, at: '2026-12-22' }, 864000);
  const get = async (p, ua) => { const r = await core.handle(new Request(BASE + p, { headers: { 'user-agent': ua, accept: 'text/html,application/xhtml+xml', 'x-forwarded-for': fresh() } }), cards, { ...cfg, kv }); return { status: r.status, tag: r.headers.get('x-robots-tag'), text: await r.text() }; };
  const G = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', B = 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)';
  const brief = ((await get('/sitemaps/briefs-i18n.xml', G)).text.match(/<loc>https:\/\/mare\.test([^<]+)<\/loc>/) || [])[1]; assert.match(brief, /^\/brief\/[a-z-]+\/[a-z]{2}\//);
  // whoever reads the header reads the same one: it is addressed to Googlebot by its name, so the others keep the page
  for (const p of ['/site/good-shop.com', brief]) for (const ua of [G, B]) { const r = await get(p, ua); assert.equal(r.status, 200, p); assert.equal(r.tag, 'googlebot: noindex, follow', p); assert.doesNotMatch(r.text, /<meta name="robots" content="noindex/, 'the page itself shuts nobody out'); }
  assert.ok((await get('/site/good-shop.com', G)).text.includes('good-shop.com'), 'and stands as it was');
  for (const p of ['/', '/earn', '/index', '/mcp-servers', '/shop-check', '/facts']) { const r = await get(p, G); assert.equal(r.status, 200, p); assert.ok(!/noindex/.test(r.tag || '') && !/<meta name="(?:robots|googlebot)" content="noindex/.test(r.text), `${p} is a result`); }
  const named = (await get('/sitemap.xml', G)).text; for (const m of ['hubs', 'ways', 'site', 'seen']) assert.ok(named.includes(`/sitemaps/${m}.xml`), m);
  // and the check reads such a header of others as it is meant: closed to the one it names, not to all
  const { shutsAll } = await imp('check.mjs');
  for (const t of ['noindex', 'NOINDEX, nofollow', 'none', 'max-snippet: 20, noindex', 'noindex, googlebot: nofollow', 'unavailable_after: 25 Jun 2030 15:00:00 PST, noindex']) assert.equal(shutsAll(t), true, t);
  for (const t of ['', null, 'googlebot: noindex, follow', 'googlebot: nofollow, noindex', 'googlebot: noindex, nofollow, otherbot: noindex', 'follow', 'max-snippet: -1', 'noindexing']) assert.equal(shutsAll(t), false, String(t));
  try {
    FORSEARCH.on = false; assert.equal((await get('/site/good-shop.com', G)).tag, null); assert.equal((await get(brief, G)).tag, null); assert.ok((await get('/sitemap.xml', G)).text.includes('/sitemaps/sites-live.xml'));
  } finally { FORSEARCH.on = true; }
});

if (!process.argv.includes('--no-controls')) {
  console.log('negative controls'); let caught = 0;
  const CONTROLS = [
    ['the map of search engines names every entry again', 'node/core.mjs', '(count > SEARCHMAP.most && path !== SEARCHMAP.all ? [SEARCHMAP.name]', '(false ? [SEARCHMAP.name]'],
    ['a small sea loses its numbered maps', 'node/core.mjs', '(count > SEARCHMAP.most && path', '(path'],
    ['the whole list is nowhere', 'node/core.mjs', 'count > SEARCHMAP.most && path !== SEARCHMAP.all ?', 'count > SEARCHMAP.most ?'],
    ['a maker of many fills the map', 'node/mem.mjs', 'k = `${p[2]}:${ns}`, o = of.get(k);', 'k = ids[i], o = of.get(k);'],
    ['the first entry of a maker, not the one that says the most', 'node/mem.mjs', 'if (!o || s > o.s) of.set(k, { i, s });', 'if (!o) of.set(k, { i, s });'],
    ['the name space of a server is taken for its name', 'node/mem.mjs', "ns = (/\\./.test(p[3] || '') ? p[3] : p[4]) || ''", "ns = p[4] || ''"],
    ['the card of a website is a result of Google again', 'node/core.mjs', "'noindex, follow' } : farHead()), vary", "'noindex, follow' } : {}), vary"],
    ['a brief in another language is one again', 'node/core.mjs', "s-maxage=86400', ...farHead(), ...CORS }", "s-maxage=86400', ...CORS }"],
    ['every search engine is shut out with Google', 'node/forsearch.mjs', "tag: 'googlebot: noindex, follow'", "tag: 'noindex, follow'"],
    ['the map of search engines names the cards again', 'node/forsearch.mjs', 'maps.filter((m) => !FAR.test(m))', 'maps'],
    ['the whole list loses them too', 'node/core.mjs', '(path === SEARCHMAP.all ? maps : nearMaps(maps))', 'nearMaps(maps)'],
    ['a header said to one bot shuts the page to all', 'node/check.mjs', 'if (named) bot = m[1];', ''],
    ['the switch does nothing', 'node/forsearch.mjs', "(FORSEARCH.on ? { 'x-robots-tag'", "(true ? { 'x-robots-tag'"],
    ['one kind after the other', 'node/mem.mjs', 'for (const l of ls) if (r < l.length) { out.push(l[r].i); more = true; }', 'for (const l of ls) if (r < 1) for (const x of l) out.push(x.i);'],
    ['a name space of its own domain counts nothing', 'node/mem.mjs', '(/^io\\.github\\./.test(ns) ? 0 : 1)', '0'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-indexhub-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|goldmine|film)([\\/]|$)/.test(src) }); const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { console.log(`  MISS ${name}: its line is gone`); failed++; continue; }
      writeFileSync(fp, txt.replace(from, () => to)); const r = spawnSync(process.execPath, [join(d2, 'tools/indexhub-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }), broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length;
      if (broke) { caught++; console.log(`  ok   caught: ${name} (${broke})`); } else { failed++; console.log(`  MISS ${name}`); }
    } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`\n${caught} of ${CONTROLS.length} controls caught`);
}

console.log(`\nindexhub proof: ${passed} ok, ${failed} failed`);
process.exit(failed ? 1 : 0);
