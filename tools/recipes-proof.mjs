// Mare Liberum · proof of the recipe for template builders (3.154, Bauliste 42 "Das Rezept für Vorlagen-Bauer"): one page that
// other people's shopping templates (a Grok Bot template, a ChatGPT dot, a Gemini task, a Claude skill) copy as their source of
// prices, and the count of the deal checks they make by the template's name. It proves, with the same shops, catalog, DNS and
// facilitator as the deal check's proof (no network):
//   page     GET /recipes/gift-list answers in Markdown (an agent's */*, Markdown asked), with four sections in a fixed order
//            (When, Three calls, Pass on, Never), CC0; a caller that asks for HTML first gets the same parts as a page;
//            /recipes/gift-list.md is the same Markdown of its own (not the HTML turned into Markdown)
//   calls    every deal check the recipe names carries &via=<your-template-name>; it never names /list while /list is not live;
//            every route it names answers 200 on this node (the gift shelves through their redirects, the deal check, the page
//            of the check to pass on)
//   words    no price stands in the recipe; "arrives" only with "unless the store's own page states it"; no price history
//            claimed without seen.checks; Amazon never read; the person asked before paying
//   count    a deal check with via=<name> (1 to 32 characters from a-z, 0-9 and "-") counts once under that name in
//            today.via_templates of GET /deal (via=bot-template there too, beside via_bot_template); a name with a space, a capital
//            letter or over 32 characters, a crawler's check and a read-only check count nothing; only names and numbers are
//            kept; from the 25th name of a day on, a name counts under "other"
//   told     /for/bots (page and Markdown), llms.txt and both copies of the deal-check skill carry the same sentence; the sitemap
//            of hubs names the recipe; the guidance of /openapi.json stays under 4,000 characters and does not name it
//   final    after Christmas Eve the recipe says the gift shelves are final for 2026; before it, not
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/recipes-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'recipes-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-04T09:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 60_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: shops, the catalog, DNS, a facilitator
const FAC = 'https://facilitator.deal-proof.dev', CATALOG = 'https://catalog.shopify.com/api/ucp/mcp';
const productPage = ({ name = 'Trail Runner 3', brand = 'Example', price = '89.00', was = '129.00', cur = 'USD', avail = 'InStock', gtin = '0123456789012' } = {}) => `<!doctype html><html lang="en"><head><title>${name} · Shop</title><meta name="description" content="${name} by ${brand}">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name, brand: { '@type': 'Brand', name: brand }, ...(gtin ? { gtin13: gtin } : {}), offers: { '@type': 'Offer', price, priceCurrency: cur, availability: `https://schema.org/${avail}`, ...(was ? { priceSpecification: [{ '@type': 'UnitPriceSpecification', priceType: 'https://schema.org/StrikethroughPrice', price: was, priceCurrency: cur }] } : {}) } })}</script></head>
<body><main><h1>${name}</h1><p>The ${name} is a shoe for long trails, light and quick on rock and mud, made to last for many seasons of running.</p><p>Price: ${price} ${cur}</p></main></body></html>`;
let shopPrice = '89.00';
const PAGES = {
  'shop.deal-proof.dev/products/trail-runner-3': () => productPage({ price: shopPrice }),
  'shop.deal-proof.dev/products/pricey': () => productPage({ name: 'Summit Jacket 2', brand: 'Example', price: '199.00', was: null, gtin: '0999999999999' }),
  'shop.deal-proof.dev/products/sold-out': () => productPage({ name: 'Trail Runner 3', price: '79.00', was: null, avail: 'OutOfStock', gtin: null }),
  'shop.deal-proof.dev/about': () => '<!doctype html><html><head><title>About us</title></head><body><main><h1>About us</h1><p>We sell shoes for trails and mountains since 1990, from a small shop by the sea, and we answer every mail ourselves.</p></main></body></html>',
};
for (let i = 0; i < 110; i++) PAGES[`shop.deal-proof.dev/notes/${i}`] = () => `<!doctype html><html><head><title>Note ${i}</title></head><body><main><h1>Note ${i}</h1><p>A note about trail number ${i}: it climbs through the forest, crosses two rivers and ends at a hut where runners rest.</p></main></body></html>`;
const offer = (title, cents, cur, host, { available = true, name = null } = {}) => ({ title, price_range: { min: { amount: cents, currency: cur } }, variants: [{ price: { amount: cents, currency: cur }, availability: { available }, seller: { url: `https://${host}`, name: name || host }, url: `https://${host}/products/x`, checkout_url: `https://${host}/cart/c/1` }] });
const RUNNER = [
  offer('Example Trail Runner 3 Running Shoe', 7995, 'USD', 'another.deal-proof.dev', { name: 'Another Shop' }),
  offer('Example Trail Runner 3', 8500, 'USD', 'another.deal-proof.dev', { name: 'Another Shop' }),
  offer('Trail Runner 3', 8400, 'USD', 'third.deal-proof.dev', { name: 'Third Shop' }),
  offer('Example Trail Runner 3', 9900, 'USD', 'pricey.deal-proof.dev', { name: 'Pricey Shop' }),
  offer('Shoe bag for the Trail Runner 3', 900, 'USD', 'bags.deal-proof.dev'),
  offer('Example Trail Runner 2', 4900, 'USD', 'old.deal-proof.dev'),
  offer('Example Trail Runner 3', 6000, 'USD', 'empty.deal-proof.dev', { available: false }),
  offer('Example Trail Runner 3', 7000, 'EUR', 'euro.deal-proof.dev'),
  offer('Example Trail Runner 3', 7000, 'USD', 'shop.deal-proof.dev'),
  ...Array.from({ length: 12 }, (_, i) => offer('Example Trail Runner 3', 10000 + i * 100, 'USD', `s${i}.deal-proof.dev`, { name: `Store ${i}` })),
];
const catalogAsked = [];
const fac = []; let facilitator = null;
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s.startsWith(FAC)) { const kind = s.slice(FAC.length + 1), body = JSON.parse(o.body); fac.push({ kind, body }); if (!facilitator) throw new Error('the facilitator must not be asked'); return facilitator(kind, body); }
  if (s === CATALOG) {
    const q = String(JSON.parse(o.body)?.params?.arguments?.catalog?.query || ''); catalogAsked.push(q);
    const products = /trail runner 3/i.test(q) ? RUNNER : /summit jacket/i.test(q) ? [] : [];
    return answer({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products } } });
  }
  const url = new URL(s);
  if (!url.hostname.endsWith('.deal-proof.dev')) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
  if (url.pathname === '/robots.txt') return new Response(url.hostname.startsWith('closed.') ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n', { status: 200, headers: { 'content-type': 'text/plain' } });
  const f = PAGES[`${url.hostname}${url.pathname}`];
  if (f) return new Response(f(), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  return new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const PAYER = '0x2222222222222222222222222222222222222222';
const settles = () => (kind) => answer(kind === 'verify' ? { isValid: true, payer: PAYER } : { success: true, transaction: `0x${randomBytes(32).toString('hex')}`, network: 'eip155:8453', payer: PAYER });

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' }, '/deal-check.md': { body: readFileSync(join(ROOT, 'site/deal-check.md'), 'utf8'), type: 'text/markdown; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-recipes-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({}), waits = [];
const PAY = { ...payConfig({}), facilitator: FAC, settleWaitMs: 300, verifyMs: 800, settleMs: 4000 };
const cfg = { base: BASE, kv, ledger, pay: PAY, site: SITE, waitUntil: (p) => { waits.push(p); }, creditSweepMs: 0 };
const call = async (path, { method = 'GET', accept = 'application/json', ip, headers = {}, body } = {}) => {
  const h = { accept, 'user-agent': 'deal-proof-agent/1.0', 'x-forwarded-for': ip, ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers };
  const res = await core.handle(new Request(BASE + path, { method, headers: h, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const WALLET = PAY.payTo, USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
let net = 0; const fresh = () => `198.51.100.${++net}`;
const RUN = encodeURIComponent('https://shop.deal-proof.dev/products/trail-runner-3');
const payment = ({ value = '10000', to = WALLET, version = 2, nonce = `0x${randomBytes(32).toString('hex')}` } = {}) => {
  const authorization = { from: PAYER, to, value: String(value), validAfter: '0', validBefore: String(Math.floor(T0 / 1000) + 300), nonce };
  const inner = { signature: `0x${'ab'.repeat(65)}`, authorization };
  const p = version === 2 ? { x402Version: 2, accepted: { scheme: 'exact', network: 'eip155:8453', amount: String(value), asset: USDC, payTo: to }, payload: inner } : { x402Version: 1, scheme: 'exact', network: 'base', payload: inner };
  return { [version === 2 ? 'payment-signature' : 'x-payment']: Buffer.from(JSON.stringify(p)).toString('base64') };
};
const required = (r) => JSON.parse(Buffer.from(r.h['payment-required'], 'base64').toString('utf8'));
const funnel = async () => (await call('/funnel.json', { ip: '127.0.0.1' })).j;



const { BOTS } = await imp('pages.mjs');

const { RECIPES, recipeSentence } = await imp('recipes.mjs');
const P = RECIPES.path, T = RECIPES.via.placeholder;
const today = async () => (await call('/deal', { ip: fresh() })).j.today;
const md = async (path = P, accept = '*/*') => call(path, { ip: fresh(), accept });
const HTML = { accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8', headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' } };
// the calls the recipe names, as written (GET <address>)
const callsOf = (text) => [...text.matchAll(/GET (https:\/\/mare\.test\/[^\s`'<]*(?:<[^>]+>[^\s`'<]*)*)/g)].map((m) => m[1]);
const PRICE = /(?:[$€£]\s?\d)|(?:\b\d+(?:[.,]\d+)?\s?(?:USD|EUR|GBP|dollars?|euros?|pounds?)\b)/i;

console.log('page');
await proof('GET /recipes/gift-list answers in Markdown to an agent, with four sections in a fixed order and CC0', async () => {
  for (const accept of ['*/*', 'text/markdown', 'application/json']) {
    const r = await md(P, accept); assert.equal(r.status, 200, accept); assert.match(r.h['content-type'], /^text\/markdown/, accept);
    const at = ['## When\n', '## Three calls\n', '## Pass on\n', '## Never\n'].map((h) => r.text.indexOf(h));
    assert.ok(at.every((i) => i > 0) && at.every((i, k) => k === 0 || i > at[k - 1]), `${accept}: the four sections in order ${at}`);
    assert.ok(r.text.startsWith('# Recipe: a gift list that checks its prices\n\n'), r.text.slice(0, 80)); assert.ok(r.text.includes('CC0'), 'the license');
    assert.ok(r.text.includes(`Source: ${BASE}${P}`), 'its own address');
  }
});
await proof('/recipes/gift-list.md is the same Markdown of its own, not the HTML turned into Markdown', async () => {
  const a = await md(P), b = await md(`${P}.md`), c = await md(`${P}.md`, 'text/html');
  assert.equal(b.status, 200); assert.match(b.h['content-type'], /^text\/markdown/); assert.equal(b.text, a.text); assert.equal(c.text, a.text, '.md is Markdown even when HTML is asked');
});
await proof('a caller that asks for HTML first (a browser, a search engine) gets the same parts as a page, with its heading first', async () => {
  for (const o of [HTML, { accept: 'text/html' }]) {
    const r = await call(P, { ip: fresh(), ...o }); assert.equal(r.status, 200); assert.match(r.h['content-type'], /^text\/html/);
    assert.ok(r.text.includes('<h1>Recipe: a gift list that checks its prices</h1>'), 'the heading');
    for (const h of ['When', 'Three calls', 'Pass on', 'Never']) assert.ok(r.text.includes(`<h2>${h}</h2>`), h);
    assert.ok(r.text.includes('rel="license"'), 'the license as a link'); assert.match(r.h.vary || '', /accept/i);
  }
  assert.equal((await call('/recipes', { ip: fresh() })).status, 404); assert.equal((await call(`${P}x`, { ip: fresh() })).status, 404);
});
console.log('calls');
await proof('every deal check the recipe names carries &via=<your-template-name>; the first call is the gift shelves', async () => {
  const r = await md(), calls = callsOf(r.text), deals = calls.filter((c) => /\/deal\?/.test(c));
  assert.ok(calls.length >= 3, calls.join(' | ')); assert.ok(deals.length >= 2, 'a check per item and one before paying');
  for (const c of deals) assert.ok(c.includes(`&via=${T}`), c);
  assert.ok(callsOf(r.text.split('## Three calls')[1].split('## Pass on')[0])[0].startsWith(`${BASE}/seen/gifts.json?under=`), 'ideas first');
});
await proof('the recipe never names /list while /list is not live', async () => {
  assert.equal((await call('/list?u=https%3A%2F%2Fshop.deal-proof.dev%2Fproducts%2Ftrail-runner-3', { ip: fresh() })).status, 404, '/list is not live here');
  for (const p of [P, BOTS.path]) { const r = await call(p, { ip: fresh(), accept: p === P ? '*/*' : 'text/html' }); assert.ok(!/\/list\?/.test(r.text), p); }
});
await proof('every route the recipe names answers 200 on this node: the gift shelves (through their redirects), the deal check with the mark, the check as a page', async () => {
  const r = await md(), name = 'proof-route';
  for (const c of [...new Set(callsOf(r.text))]) {
    let path = c.slice(BASE.length).replaceAll('<product page>', RUN).replaceAll(T, name).replaceAll('<your assistant>', 'grok');
    let res = await call(path, { ip: fresh() });
    for (let hop = 0; hop < 3 && [301, 302].includes(res.status); hop++) { path = res.h.location.slice(BASE.length); res = await call(path, { ip: fresh() }); }
    assert.equal(res.status, 200, `${c} → ${path}: ${res.status} ${res.text.slice(0, 160)}`);
  }
  const share = /'Check this price yourself: (https:\/\/mare\.test\/deal\?[^']+)'/.exec(r.text)?.[1]; assert.ok(share, 'the line to pass on');
  const s = await call(share.slice(BASE.length).replace('<product page>', RUN).replace('<your assistant>', 'grok'), { ip: fresh(), ...HTML }); assert.equal(s.status, 200); assert.match(s.h['content-type'], /^text\/html/);
});
console.log('words');
await proof('no price stands in the recipe; "arrives" only with "unless the store\'s own page states it"; no history without seen.checks; Amazon never read; ask before paying', async () => {
  for (const p of [P, `${P}.md`]) {
    const t = (await md(p)).text;
    assert.ok(!PRICE.test(t), `${p}: a price: ${PRICE.exec(t)?.[0]}`);
    for (const m of t.matchAll(/arriv/gi)) assert.ok(t.slice(m.index, m.index + 80).includes("arrives in time unless the store's own page states it"), `${p}: ${t.slice(m.index - 20, m.index + 80)}`);
    assert.ok(/arrives in time unless the store's own page states it/.test(t), `${p}: the arrival rule`);
    assert.ok(t.includes('Never say a price history exists when seen.checks is 0.'), `${p}: history`);
    assert.ok(t.includes('Amazon is never read here'), `${p}: Amazon`); assert.ok(t.includes('Ask your person before paying.'), `${p}: the person`);
  }
});
console.log('count');
await proof('a deal check with via=<name> counts once under that name in today.via_templates; via=bot-template there too, beside via_bot_template', async () => {
  const t0 = await today(); assert.equal(typeof t0.via_templates, 'object');
  assert.equal((await call(`/deal?url=${RUN}&via=grok-gift-scout`, { ip: fresh() })).status, 200);
  assert.equal((await call(`/deal?url=${RUN}&via=grok-gift-scout`, { ip: fresh() })).status, 200);
  assert.equal((await call(`/deal?url=${RUN}&via=${BOTS.via}`, { ip: fresh() })).status, 200);
  const t1 = await today(); assert.equal(t1.checks, t0.checks + 3);
  assert.equal(t1.via_templates['grok-gift-scout'], (t0.via_templates['grok-gift-scout'] || 0) + 2); assert.equal(t1.via_templates[BOTS.via], (t0.via_templates[BOTS.via] || 0) + 1);
  assert.equal(t1.via_bot_template, t0.via_bot_template + 1, 'via_bot_template as before');
});
await proof('a name with a space, a capital letter, other signs or over 32 characters, a crawler\'s check and a read-only check count nothing', async () => {
  const t0 = await today();
  for (const q of ['', '&via=', '&via=gift%20scout', '&via=Gift-Scout', '&via=gift_scout', '&via=gift.scout', `&via=${'a'.repeat(33)}`, '&via=%3Cyour-template-name%3E']) assert.equal((await call(`/deal?url=${RUN}${q}`, { ip: fresh() })).status, 200, q);
  await db.flow.deal({ url: decodeURIComponent(RUN), base: BASE }, { ip: fresh(), uncounted: true, template: 'crawler-name' });
  await db.flow.deal({ url: decodeURIComponent(RUN), base: BASE }, { ip: fresh(), readOnly: true, template: 'read-only-name' });
  await call(`/deal?url=${RUN}&via=crawler-name`, { ip: fresh(), headers: { 'user-agent': 'Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)' } });
  const t1 = await today(); assert.deepEqual(t1.via_templates, t0.via_templates);
  assert.ok(`${'a'.repeat(32)}` in (await (async () => { await call(`/deal?url=${RUN}&via=${'a'.repeat(32)}`, { ip: fresh() }); return (await today()).via_templates; })()), '32 characters count');
});
await proof('only names and numbers are kept for the count, for 9 days; from the 25th name of a day on, a name counts under "other"', async () => {
  const day = new Date().toISOString().slice(0, 10), k = `deal:via:names:${day}`;
  const kept = await kv.get(k); assert.ok(kept && typeof kept === 'object');
  for (const [n, v] of Object.entries(kept)) { assert.match(n, /^[a-z0-9-]{1,32}$/, n); assert.equal(typeof v, 'number', n); }
  assert.ok(!JSON.stringify(kept).includes('deal-proof.dev') && !JSON.stringify(kept).includes('198.51.100'), 'no page, no address');
  const { viaTemplateCount } = await imp('recipes.mjs'); const k2 = memoryKv(), d2 = '2026-12-05';
  for (let i = 0; i < 26; i++) assert.equal(await viaTemplateCount(k2, `t${i}`, d2), true);
  assert.equal(await viaTemplateCount(k2, 't0', d2), true); const by = await k2.get(`deal:via:names:${d2}`);
  assert.equal(Object.keys(by).length, RECIPES.via.names + 1); assert.equal(by.other, 2); assert.equal(by.t0, 2);
  assert.equal(await viaTemplateCount(k2, 'Bad Name', d2), false); assert.equal(RECIPES.via.keepSeconds, 9 * 86400);
});
console.log('told');
await proof('/for/bots (page and Markdown), llms.txt and both copies of the deal-check skill carry the same sentence', async () => {
  const s = recipeSentence(BASE), real = recipeSentence('https://mareliberum.dev');
  const m = await call(`${BOTS.path}.md`, { ip: fresh(), accept: 'text/markdown' }); assert.ok(m.text.includes(`## Building a Grok Bot template, a Dot or a Gemini task?\n\n${s}\n`), 'Markdown');
  const h = await call(BOTS.path, { ip: fresh(), accept: 'text/html' }); assert.ok(h.text.includes('<h2>Building a Grok Bot template, a Dot or a Gemini task?</h2>')); assert.ok(h.text.includes(`<a href="${P}">`), 'the page links the recipe');
  assert.ok(h.text.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').includes(s), 'the page says the sentence');
  assert.ok(SITE['/llms.txt'].body.includes(`\nA recipe for template builders (since 3.154): ${real}`), 'llms.txt');
  const skill = readFileSync(join(ROOT, 'skills/deal-check/SKILL.md'), 'utf8'); assert.equal(skill, SITE['/deal-check.md'].body, 'both copies byte for byte'); assert.ok(skill.includes(real), 'the skill');
});
await proof('the sitemap of hubs names the recipe; the guidance of /openapi.json stays under 4,000 characters and does not name it', async () => {
  const s = await call('/sitemaps/hubs.xml', { ip: fresh(), accept: 'application/xml' }); assert.equal(s.status, 200); assert.ok(s.text.includes(`<loc>${BASE}${P}</loc>`), 'in the sitemap of hubs');
  const real = 'https://mareliberum.dev', g = JSON.parse(await (await core.handle(new Request(`${real}/openapi.json`, { headers: { 'user-agent': 'deal-proof-agent/1.0', 'x-forwarded-for': '127.0.0.1' } }), db, { ...cfg, base: real })).text()).info['x-guidance'];
  assert.ok(g.length < 4000, `${g.length} characters`); assert.ok(!g.includes('/recipes'));
});
console.log('final');
await proof('until Christmas Eve the recipe does not say final; after it, it says the gift shelves are final for 2026', async () => {
  assert.ok(!(await md()).text.includes('Final for 2026'), 'not before');
  const keep = T0; T0 = D.parse('2026-12-24T23:00:00.000Z'); assert.ok(!(await md()).text.includes('Final for 2026'), 'not on Christmas Eve');
  T0 = D.parse('2026-12-26T09:00:00.000Z'); const r = await md(); T0 = keep;
  assert.ok(r.text.includes('Final for 2026: the gift shelves stand as the record of what was measured until 24 December.'), r.text.slice(0, 400));
});
await Promise.allSettled(waits.splice(0));
console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['a deal check named without the mark', 'node/recipes.mjs', 'const check = `GET ${b}/deal?url=<product page>&via=${T}`;', 'const check = `GET ${b}/deal?url=<product page>`;'],
    ['an arrival promised without the store\'s page', 'node/recipes.mjs', "'Never say an item arrives in time unless the store\\'s own page states it; most do not.',", "'Say when an item arrives in time, most arrive in two days.',"],
    ['a price in the recipe', 'node/recipes.mjs', "It proves prices, not taste.'", "It proves prices, not taste: most start at 9.99 EUR.'"],
    ['a name with a space or over 32 characters counted', 'node/recipes.mjs', 'name: /^[a-z0-9-]{1,32}$/,', 'name: /^[a-zA-Z0-9 ._%<>-]{1,40}$/,'],
    ['/list named as live while 41 is missing', 'node/recipes.mjs', '  list: false,', '  list: true,'],
    ['more than names and numbers kept', 'node/recipes.mjs', '    await kv.set(key, by, RECIPES.via.keepSeconds);', '    await kv.set(key, { ...by, [`${n}:at`]: new Date().toISOString() }, RECIPES.via.keepSeconds);'],
    ['a crawler\'s check counted by name', 'node/lens.mjs', 'if (!ctx?.uncounted && ctx?.template)', 'if (ctx?.template)'],
    ['the free door forgetting the name', 'node/core.mjs', '...viaOf(url), ...templateMark(url.searchParams) }', '...viaOf(url) }'],
    ['an agent given the HTML', 'node/core.mjs', 'const asPage = path === RECIPES.path && ', 'const asPage = path !== `${RECIPES.path}.md` || '],
    ['the Markdown made from the HTML again', 'node/agentmd.mjs', '|^\\/recipes\\/gift-list\\.md$', ''],
    ['the sentence left out of /for/bots', 'node/pages.mjs', 'recipe: recipeSentence(base), ', "recipe: '', "],
    ['the recipe left out of the sitemap', 'node/hubs.mjs', " ['/recipes/gift-list', 'weekly', 0],", ''],
    ['final before Christmas', 'node/recipes.mjs', '&& day > RECIPES.giftsUntil;', '&& day >= RECIPES.giftsUntil;'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-recipes-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/recipes-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})\n${out.split('\n').slice(-8).join('\n')}`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
