// Mare Liberum · proof of the check link to pass on (3.129, Bauliste 45). An assistant that recommends a product puts one line
// under it: GET /deal?url=<product page>&as=page&from=<its name>. It proves, with shops, a catalog and DNS of its own (no network):
//   page     &as=page answers with the page for people even where nothing says it navigates (a chat's link preview), with an
//            Open Graph title and description built from the fields of the answer only (the number of stores, the price, the
//            verdict's lines); format=json still answers JSON, and without as=page a preview or an agent gets JSON as before
//   share    the JSON of the free check carries share {link, line}: the check of the product page as a page, built from that
//            page alone (nothing of the caller's query: no from, no utm_source, no country)
//   from     &from=<assistant> counts as an arrival from that assistant like utm_source, once per network and day, shown in
//            GET /deal today.people.from_assistant and in /funnel.json arrivals; an unknown name, an agent or a preview
//            counts nowhere; from never reaches a store link, the record or anything kept
//   words    llms.txt, /for/bots (+ .md) and both copies of the deal-check skill carry the same line
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/dealshare-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'dealshare-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-03T06:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 60_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: a cap shop, the catalog, DNS
const CATALOG = 'https://catalog.shopify.com/api/ucp/mcp', SHOP = 'cap.dealbuy-proof.dev';
const productHtml = (name, price, cur = 'USD') => `<!doctype html><html lang="en"><head><title>${name} · Cap Shop</title>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name, brand: { '@type': 'Brand', name: 'Cap Shop' }, offers: { '@type': 'Offer', price, priceCurrency: cur, availability: 'https://schema.org/InStock' } })}</script></head>
<body><main><h1>${name}</h1><p>A cap of washed cotton with a curved brim and a strap at the back, made to be worn every day for years.</p><p>Price: ${price} ${cur}</p></main></body></html>`;
const PAGES = {
  [`${SHOP}/products/jimmy`]: () => productHtml('JIMMY BASEBALL CAP', '25.00'),
  [`${SHOP}/products/classic`]: () => productHtml('Classic Baseball Cap', '40.00'),
  [`${SHOP}/products/field`]: () => productHtml('Field Cap Olive', '50.00'),
  [`${SHOP}/products/harbour`]: () => productHtml('Harbour Cap Navy', '20.00'),
};
const offer = (title, cents, cur, host, name) => ({ title, price_range: { min: { amount: cents, currency: cur } }, variants: [{ price: { amount: cents, currency: cur }, availability: { available: true }, seller: { url: `https://${host}`, name }, url: `https://${host}/products/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, checkout_url: `https://${host}/cart/c/1` }] });
const CATALOGS = [
  [/classic baseball cap/i, [offer('Classic Baseball Cap', 3500, 'USD', 'second.dealbuy-proof.dev', 'Second Shop'), offer('Classic Baseball Cap', 3000, 'USD', 'first.dealbuy-proof.dev', 'First Shop')]],
  // a cheaper offer far below the others (a caution), two plain ones
  [/field cap olive/i, [offer('Field Cap Olive', 4800, 'USD', 'beta.dealbuy-proof.dev', 'Beta Caps'), offer('Field Cap Olive', 1000, 'USD', 'cheap.dealbuy-proof.dev', 'Cheap Caps'), offer('Field Cap Olive', 4500, 'USD', 'alpha.dealbuy-proof.dev', 'Alpha Caps')]],
  // only dearer stores: the page itself is the cheapest
  [/harbour cap navy/i, [offer('Harbour Cap Navy', 2600, 'USD', 'dear.dealbuy-proof.dev', 'Dear Caps')]],
];
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s === CATALOG) {
    const q = String(JSON.parse(o.body)?.params?.arguments?.catalog?.query || '');
    return answer({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products: CATALOGS.find(([re]) => re.test(q))?.[1] || [] } } });
  }
  const url = new URL(s);
  if (!url.hostname.endsWith('.dealbuy-proof.dev')) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
  if (url.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { status: 200, headers: { 'content-type': 'text/plain' } });
  const f = PAGES[`${url.hostname}${url.pathname}`];
  if (f) return new Response(f(), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  return new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { dealFrom, shareOf, shareSentence, fromAssistant } = await imp('dealshare.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-dealshare-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net % 250 + 1}`;
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const nav = (extra = {}) => ({ accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'user-agent': CHROME, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-origin', 'upgrade-insecure-requests': '1', referer: `${BASE}/buy/baseball-cap`, ...extra });
const agent = (accept = 'application/json') => ({ accept, 'user-agent': 'dealshare-proof-agent/1.0' });
const call = async (path, { headers = {}, method = 'GET', ip = fresh(), body } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { 'x-forwarded-for': ip, ...headers }, ...(body != null ? { body } : {}) }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const q = (p) => `/deal?url=${encodeURIComponent(`https://${SHOP}/products/${p}`)}`;
const JIMMY = q('jimmy'), CLASSIC = q('classic'), FIELD = q('field'), HARBOUR = q('harbour');
// two link previews of chats: a messenger's (no sec-fetch, not a crawler) and Slack's (a crawler: it gets no check, only a card)
const PREVIEW = { accept: '*/*', 'user-agent': 'WhatsApp/2.23.20.0 A' }, CRAWLER = { accept: '*/*', 'user-agent': 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)' };
const meta = (html, k) => { const m = new RegExp(`<meta (?:property|name)="${k.replace(/[.:]/g, (c) => `\\${c}`)}" content="([^"]*)">`).exec(html); return m ? unesc(m[1]) : null; };
const unesc = (s) => String(s).replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const people = async () => (await call('/deal', { ip: '127.0.0.1', headers: agent() })).j?.today?.people ?? null;
const chatNav = (extra = {}) => nav({ 'sec-fetch-site': 'cross-site', referer: '', ...extra });

console.log('page');
const json = {};
await proof('as=page: a chat\'s link preview (no sec-fetch) gets the page, with a title from the fields of the answer', async () => {
  json.classic = (await call(CLASSIC, { headers: agent() })).j; assert.equal(json.classic?.verdict?.word, 'cheaper-elsewhere');
  const r = await call(`${CLASSIC}&as=page`, { headers: PREVIEW }); assert.equal(r.status, 200); assert.match(r.h['content-type'], /^text\/html/);
  const n = json.classic.compared.stores; assert.ok(n >= 1, 'stores compared');
  assert.equal(meta(r.text, 'og:title'), `${json.classic.product.name} at ${json.classic.page.host}: 40 USD – cheaper at another store, ${n + 1} stores checked`);
  assert.match(r.h['cache-control'] || '', /no-store/); assert.ok(r.text.includes('<meta name="robots" content="noindex,nofollow">'), 'noindex');
  assert.equal(meta(r.text, 'og:url'), `${BASE}/deal?url=${encodeURIComponent(`https://${SHOP}/products/classic`)}&as=page`);
});
await proof('the description: the verdict\'s first line, the minute of the check and that nobody paid for a place', async () => {
  const r = await call(`${CLASSIC}&as=page`, { headers: PREVIEW }), d = meta(r.text, 'og:description'); assert.ok(d, 'a description');
  assert.ok(d.startsWith(json.classic.verdict.lines[0]), d);
  assert.match(d, /Checked 2026-12-03 \d\d:\d\d UTC; nobody paid for a place\.$/);
});
await proof('the page checked is the cheapest: lowest of the stores checked; nothing matched: no other store found', async () => {
  const h = (await call(HARBOUR, { headers: agent() })).j, rh = await call(`${HARBOUR}&as=page`, { headers: PREVIEW });
  assert.equal(h.verdict.word, 'lowest-found'); assert.equal(meta(rh.text, 'og:title'), `${h.product.name} at ${h.page.host}: 20 USD – lowest of ${h.compared.stores + 1} stores checked`);
  const j = (await call(JIMMY, { headers: agent() })).j, rj = await call(`${JIMMY}&as=page`, { headers: PREVIEW });
  assert.ok(['no-comparison', 'nothing-to-compare'].includes(j.verdict.word), j.verdict.word); assert.equal(meta(rj.text, 'og:title'), `${j.product.name} at ${j.page.host}: 25 USD – no other store found`);
});
await proof('a crawler\'s preview gets a card without a check: the store\'s host, what the link does, no price, no minute', async () => {
  const r = await call(`${CLASSIC}&as=page`, { headers: CRAWLER }); assert.match(r.h['content-type'], /^text\/html/);
  assert.equal(meta(r.text, 'og:title'), `Free price check of a product at ${SHOP}`);
  const d = meta(r.text, 'og:description'); assert.ok(!/\d/.test(d) && !/Checked/.test(d), d);
  assert.equal(meta(r.text, 'og:url'), `${BASE}/deal?url=${encodeURIComponent(`https://${SHOP}/products/classic`)}&as=page`);
});
await proof('without as=page a preview and an agent get JSON as before; format=json wins over as=page', async () => {
  for (const [what, path, headers] of [['a preview', CLASSIC, PREVIEW], ['an agent', CLASSIC, agent()], ['format=json', `${CLASSIC}&as=page&format=json`, PREVIEW]]) {
    const r = await call(path, { headers }); assert.match(r.h['content-type'], /^application\/json/, what); assert.equal(r.j?.verdict?.word, 'cheaper-elsewhere', what);
  }
  const c = await call(CLASSIC, { headers: CRAWLER }); assert.match(c.h['content-type'], /^application\/json/, 'a crawler');
});

console.log('share');
await proof('the JSON carries share: the check of the product page as a page, and the line to put under a recommendation', async () => {
  const link = `${BASE}/deal?url=${encodeURIComponent(`https://${SHOP}/products/classic`)}&as=page`;
  assert.equal(json.classic.share?.link, link); assert.equal(json.classic.share?.line, `Check this price yourself: ${link}`);
  assert.ok(Object.keys(json.classic).indexOf('share') > Object.keys(json.classic).indexOf('verdict'), 'after the answer, not before it');
});
await proof('share is built from the product page alone: nothing of the caller\'s query', async () => {
  const r = await call(`${CLASSIC}&from=chatgpt&utm_source=chatgpt.com&country=US`, { headers: agent() });
  assert.equal(r.j?.share?.link, json.classic.share.link);
  for (const w of ['from=', 'utm_source', 'country=']) assert.ok(!r.j.share.link.includes(w) && !r.j.share.line.includes(w), w);
});
await proof('at the module: the fixed names, "other" for anything else, no share without a product page', async () => {
  assert.equal(dealFrom(' ChatGPT '), 'chatgpt'); assert.equal(dealFrom('gemini'), 'gemini'); assert.equal(dealFrom('<script>'), 'other'); assert.equal(dealFrom('chatgpt.com.evil'), 'other'); assert.equal(dealFrom(''), null); assert.equal(dealFrom(null), null);
  assert.equal(shareOf({ found: false, q: 'cap' }, BASE), null); assert.equal(shareOf({ page: { url: 'javascript:alert(1)' } }, BASE), null);
  assert.deepEqual(fromAssistant({ chatgpt: { deal: 2, buy: 1 }, grok: { buy: 3 }, evil: { deal: 9 } }), { chatgpt: 2 });
});

console.log('from');
await proof('from=<assistant> on a person\'s navigation counts once per network and day, in GET /deal and in /funnel.json arrivals', async () => {
  const before = (await people())?.from_assistant?.chatgpt ?? 0, ip = fresh();
  const r = await call(`${CLASSIC}&as=page&from=ChatGPT`, { headers: chatNav(), ip }); assert.match(r.h['content-type'], /^text\/html/);
  await call(`${CLASSIC}&as=page&from=chatgpt`, { headers: chatNav(), ip });
  const p = await people(); assert.equal(p?.from_assistant?.chatgpt, before + 1, JSON.stringify(p?.from_assistant));
  const f = (await call('/funnel.json', { ip: '127.0.0.1', headers: agent() })).j; assert.equal(f?.arrivals?.today?.chatgpt?.deal, before + 1, JSON.stringify(f?.arrivals?.today));
});
await proof('an unknown name, an agent and a preview count nowhere', async () => {
  const before = JSON.stringify((await people())?.from_assistant ?? {});
  await call(`${CLASSIC}&as=page&from=%3Cscript%3E`, { headers: chatNav() });
  await call(`${CLASSIC}&from=gemini`, { headers: agent() });
  await call(`${CLASSIC}&as=page&from=grok`, { headers: PREVIEW }); await call(`${CLASSIC}&as=page&from=claude`, { headers: CRAWLER });
  assert.equal(JSON.stringify((await people())?.from_assistant ?? {}), before);
});
await proof('from never reaches a store link, the record or anything kept', async () => {
  const r = await call(`${CLASSIC}&as=page&from=perplexity`, { headers: chatNav() });
  const hrefs = [...r.text.matchAll(/href="([^"]*)"/g)].map((m) => unesc(m[1]));
  assert.ok(hrefs.length > 3, 'links'); for (const h of hrefs) assert.ok(!h.includes('from=') && !h.includes('perplexity'), h);
  const j = (await call(`${CLASSIC}&from=perplexity`, { headers: agent() })).j;
  for (const k of ['product', 'page', 'elsewhere', 'cheapest', 'record', 'next', 'seen']) assert.ok(!JSON.stringify(j[k] ?? null).includes('from='), k);
  assert.ok(!j.share.link.includes('from=') && !j.share.line.includes('from='), 'the link to pass on names no assistant of its own');
  const kept = JSON.stringify(await Promise.all(kv.keys('').map(async (k) => [k, await kv.get(k)]))) + readFileSync(file, 'utf8');
  assert.ok(!kept.includes('from=') && !kept.includes('as=page'), 'nothing kept names from or as=page');
});

console.log('words');
const LINE = `'Check this price yourself: https://mareliberum.dev/deal?url=<product page>&as=page&from=<your name>'`;
await proof('llms.txt, /for/bots, /for/bots.md and both copies of the deal-check skill carry the same line', async () => {
  assert.ok(readFileSync(join(ROOT, 'site/llms.txt'), 'utf8').includes(LINE), 'llms.txt');
  const a = readFileSync(join(ROOT, 'skills/deal-check/SKILL.md'), 'utf8'), b = readFileSync(join(ROOT, 'site/deal-check.md'), 'utf8');
  assert.equal(a, b, 'both copies byte-equal'); assert.ok(a.includes(LINE), 'the skill');
  const md = (await call('/for/bots.md', { headers: agent('text/markdown') })).text; assert.ok(md.includes(shareSentence(BASE)), '/for/bots.md');
  const pg = (await call('/for/bots', { headers: nav() })).text; assert.ok(unesc(pg).includes(shareSentence(BASE)), '/for/bots');
  assert.ok(shareSentence('https://mareliberum.dev').includes(LINE), 'the module says the same');
});
console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['as=page ignored', 'node/dealpage.mjs', '  if (asPage(params)) return true;\n', ''],
    ['an invented number of stores in the title', 'node/dealpage.mjs', 'n > 0 ? n + 1 : 0', 'n > 0 ? n + 2 : 0'],
    ['the title lowest where another store is cheaper', 'node/dealpage.mjs', "word === 'lowest-found' ? `lowest of", "word !== 'no-comparison' ? `lowest of"],
    ['the description without the minute of the check', 'node/dealpage.mjs', 'Checked ${String(at).slice(0, 10)} ${String(at).slice(11, 16)} UTC; ', ''],
    ['any word as an assistant', 'node/dealshare.mjs', 'return DEAL_SHARE.names.includes(s) ? s : DEAL_SHARE.other;', 'return s;'],
    ['share with the caller\'s query', 'node/core.mjs', 'const share = shareOf(r, base); if (share) r = { ...r, share };', 'const share = shareOf(r, base); if (share) r = { ...r, share: { ...share, link: `${base}${DEAL.free}${url.search}` } };'],
    ['from not counted', 'node/core.mjs', "(path === DEAL.free ? dealFrom(url.searchParams.get('from')) : null)", 'null'],
    ['from_assistant left out of GET /deal', 'node/core.mjs', '  if (people) people.from_assistant = fromAssistant(', '  if (false) people.from_assistant = fromAssistant('],
    ['the line missing on /for/bots.md', 'node/pages.mjs', '## A line under every product you recommend\n\n${p.share}\n', ''],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-dealshare-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/dealshare-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
