// Proof of the store card (since 3.100, "Die Ladenkarte"). Meta's AI crawler reads the store entries of the index by the ten
// thousand a day, and a store page held a name, a line of what it sells and its UCP capabilities, but no price, no record and
// no price check. Now every store entry carries a card. It proves, with a memory store and no network:
//   records  the card counts only the open price records of this store (www. aside), names the newest day, says in how many
//            of those that compared other stores the store's page was the cheapest, and links the newest three; a store
//            without a record says so; every price on the card is a price of one of its records
//   check    the price check is filled in with the product page of the newest record, else it is the store's own product
//            address as a placeholder
//   buy      /buy/<need> only when the line "Sells …" names a need the sea watches, never guessed from the store's name
//   checkout the checkout sentence only when the capabilities hold checkout over UCP, with the version and the ways to pay
//   where    the card stands under the table and before "For agents" on /e/<entry>, as store_card in /entry, in the
//            Markdown twin; an entry that is not a store, and Amazon, get no card
//   same     a crawler, an assistant and a browser get the same card
// Then negative controls: each rule broken in a copy of the code, the proof must fail there.
// Run: node tools/storecard-proof.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: nothing answers, the proof uses no network
globalThis.fetch = async () => new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the sea: two stores, Amazon, and an MCP server
const BASE = 'https://mare.test';
const core = await imp('core.mjs'), { createMem, hayOf, metaOf } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { storeCard } = await imp('storecard.mjs');
const UCP = { protocol: 'ucp', handlers: ['com.google.pay', 'dev.shopify.shop_pay'] };
const ROWS = [
  { id: 'urn:air:shop.example:ucp:store', display_name: 'Trail Shop', type: 'application/ucp-profile+json', url: 'https://shop.example/.well-known/ucp', kind: 'merchant', source: 'ucp-stores', publisher: 'shop.example',
    description: 'Sells waterproof hiking boots. · Online store open to shopping agents over UCP 2026-08-25: checkout, cart.', capabilities: ['checkout', 'cart', 'permalink'], version: '2026-08-25', pay: UCP, endpoints: [{ url: 'https://shop.myshopify.example/api/ucp/mcp', transport: 'mcp' }] },
  { id: 'urn:air:jam.example:ucp:store', display_name: 'Pillow Barn', type: 'application/ucp-profile+json', url: 'https://jam.example/.well-known/ucp', kind: 'merchant', source: 'ucp-stores', publisher: 'jam.example',
    description: 'Sells smoked chilli jam. · Online store open to shopping agents over UCP 2026-08-25: cart.', capabilities: ['cart'], version: '2026-08-25', pay: UCP, endpoints: [{ url: 'https://jam.myshopify.example/api/ucp/mcp', transport: 'mcp' }] },
  { id: 'urn:air:amazon.com:ucp:store', display_name: 'Amazon', type: 'application/ucp-profile+json', url: 'https://amazon.com/', kind: 'merchant', source: 'ucp-stores', publisher: 'amazon.com',
    description: 'Sells waterproof hiking boots.', capabilities: ['checkout'], version: '2026-08-25', pay: UCP, endpoints: [] },
  { id: 'urn:air:tools.example:mcp:rope', display_name: 'Rope MCP', type: 'application/mcp-server-card+json', url: 'https://tools.example/mcp', kind: 'mcp', source: 'mcp-registry', publisher: 'tools.example',
    description: 'Sells waterproof hiking boots, says its description.', endpoints: [{ url: 'https://tools.example/mcp', transport: 'streamable-http' }] },
];
const dir = mkdtempSync(join(tmpdir(), 'mare-storecard-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ROWS.map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}`).sort().join('\n') + '\n');
writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: ROWS.length, lakes: { 'ucp-stores': 3, 'mcp-registry': 1 } }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } }, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0;
const UA = { browser: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', meta: 'meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)',
  chatgpt: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot' };
const call = async (path, { accept = 'text/html', ua = UA.browser } = {}) => {
  const res = await core.handle(new Request(BASE + path, { headers: { accept, 'user-agent': ua, 'x-forwarded-for': `198.51.100.${++net % 250}` } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, text, j, type: res.headers.get('content-type') || '' };
};
await call('/stats');
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const cardOf = (h) => /<section id="store-card">([\s\S]*?)<\/section>/.exec(h)?.[1] ?? null;

// the newest record lines of /seen, as node/lens.mjs keeps them (newest first): four of shop.example (one with www.), one of
// another store; and the newest record of shop.example as it was kept, for its product page
const L = (id, at, store, price, fs, name) => ({ id, at, name, store, price, currency: 'USD', word: fs == null ? 'no-comparison' : fs === 0 ? 'lowest-seen' : 'cheaper-elsewhere', n: fs == null ? 0 : 3, ix: fs != null, save: null, lp: false, fs });
const LINES = [
  L('a000000000000001', '2026-11-29T10:00:00.000Z', 'shop.example', 129, 0, 'Ridge GTX boot'),
  L('b000000000000002', '2026-11-28T09:00:00.000Z', 'other.example', 7, 0, 'Other thing'),
  L('a000000000000002', '2026-11-28T08:00:00.000Z', 'www.shop.example', 149.5, 12.5, 'Summit boot'),
  L('a000000000000003', '2026-11-27T07:00:00.000Z', 'shop.example', 99, 0, 'Trail runner'),
  L('a000000000000004', '2026-11-26T06:00:00.000Z', 'shop.example', 59, null, 'Gaiter'),
];
const NEWEST = { id: 'a000000000000001', store: 'shop.example', product: { name: 'Ridge GTX boot', price: 129, currency: 'USD', url: 'https://shop.example/products/ridge-gtx?variant=42' } };
await kv.set('seen:recent', LINES, 86400);
await kv.set('seen:rec:a000000000000001', NEWEST, 86400);
const FILLED = `${BASE}/deal?url=${encodeURIComponent('https://shop.example/products/ridge-gtx?variant=42')}`;

console.log('the card');
await proof('records: only this store (www. aside), the newest day, cheapest in 2 of the 3 that compared, the newest three', () => {
  const c = storeCard({ ...ROWS[0], metadata: { kind: 'merchant', publisher: 'shop.example', pay: UCP }, capabilities: ROWS[0].capabilities, version: '2026-08-25', description: ROWS[0].description }, BASE, LINES, NEWEST);
  assert.equal(c.store, 'shop.example'); assert.equal(c.records, 4); assert.equal(c.compared, 3); assert.equal(c.cheapest_in, 2); assert.equal(c.newest, '2026-11-29T10:00:00.000Z');
  assert.equal(c.line, 'Open price records from this store: 4, newest 2026-11-29. In 2 of the 3 that compared other stores, it was the cheapest of them (same item, same currency).');
  assert.deepEqual(c.recent.map((r) => r.id), ['a000000000000001', 'a000000000000002', 'a000000000000003']);
  assert.equal(c.check_price.example, FILLED); assert.equal(c.buy.page, `${BASE}/buy/waterproof-hiking-boots`);
  assert.equal(c.checkout.line, 'Agents can check out at this store over UCP 2026-08-25 (Google Pay, Shop Pay); ask your person before every order.');
});
await proof('a newest record that is not this store\'s newest fills in nothing: the placeholder stays', () => {
  const c = storeCard({ metadata: { kind: 'merchant', publisher: 'shop.example' }, description: 'Sells boots.' }, BASE, LINES, { ...NEWEST, id: 'ffffffffffffffff' });
  assert.equal(c.check_price.example, undefined); assert.equal(c.check_price.call, `GET ${BASE}/deal?url=https://shop.example/products/<handle>`);
});
// node/core.mjs asks for a card only for a store, and every store above has a line of what it sells; the module keeps both
// rules on its own, so they are proven here directly, where the page could not reach them
await proof('the module alone: no card for another kind, and no need read from the name when there is no line of what it sells', () => {
  assert.equal(storeCard({ metadata: { kind: 'mcp', publisher: 'tools.example' }, description: 'Sells waterproof hiking boots.' }, BASE, LINES, null), null, 'an MCP server gets no card');
  const c = storeCard({ metadata: { kind: 'merchant', publisher: 'barn.example' }, displayName: 'Pillow Barn', description: 'Online store open to shopping agents over UCP.' }, BASE, LINES, null);
  assert.ok(c, 'a store gets its card'); assert.equal(c.buy, undefined, 'the name "Pillow Barn" names a need, and it is never read for one');
});

console.log('the page');
await proof('/e/<store>: the card under the table and before "For agents", with the records, the filled price check, /buy and the checkout sentence', async () => {
  const r = await call('/e/shop.example:ucp:store'); assert.equal(r.status, 200); const h = r.text;
  const table = h.indexOf('</table>'), card = h.indexOf('<section id="store-card">'), agents = h.indexOf('<h2>For agents</h2>');
  assert.ok(table > 0 && table < card && card < agents, `order table ${table} < card ${card} < agents ${agents}`);
  const c = unesc(cardOf(h));
  assert.ok(c.includes('Open price records from this store: 4, newest 2026-11-29. In 2 of the 3 that compared other stores, it was the cheapest of them'));
  for (const id of ['a000000000000001', 'a000000000000002', 'a000000000000003']) assert.ok(c.includes(`href="/seen/${id}"`), id);
  assert.ok(!c.includes('a000000000000004') && !c.includes('b000000000000002'), 'only the newest three of this store');
  assert.ok(c.includes(`href="${FILLED}"`), 'the price check filled in with the newest record\'s product page');
  assert.ok(c.includes('href="/buy/waterproof-hiking-boots"'), 'the same kind of item at other stores');
  assert.ok(c.includes('Agents can check out at this store over UCP 2026-08-25 (Google Pay, Shop Pay); ask your person before every order.'));
  assert.ok(c.includes('Open the store\'s own product page and check out there'));
  const prices = [...c.matchAll(/(\d+(?:\.\d+)?) USD/g)].map((m) => Number(m[1])), held = new Set(LINES.map((x) => x.price));
  assert.ok(prices.length === 3 && prices.every((p) => held.has(p)), `every price on the card is a record's price: ${prices}`);
  assert.ok(!/\/mcp\/app|\/x402\//.test(c), 'no paid door, no app door');
});
await proof('a store without a record says so, with the placeholder check; no /buy from its name, no checkout sentence without checkout', async () => {
  const c = unesc(cardOf((await call('/e/jam.example:ucp:store')).text) || '');
  assert.ok(c.includes('No price record from this store yet.'));
  assert.ok(c.includes(`GET ${BASE}/deal?url=https://jam.example/products/<handle>`));
  assert.ok(!c.includes('/buy/'), 'no need in "smoked chilli jam", and the name "Pillow Barn" is never read for one');
  assert.ok(!c.includes('check out at this store over UCP'), 'cart only: no checkout sentence');
  assert.ok(!/\d+ USD/.test(c), 'no price without a record');
});
await proof('an entry that is not a store, and Amazon, get no card: neither on the page nor in /entry', async () => {
  for (const id of ['tools.example:mcp:rope', 'amazon.com:ucp:store']) {
    const r = await call(`/e/${id}`); assert.equal(r.status, 200, id); assert.equal(cardOf(r.text), null, id);
    const j = (await call(`/entry?id=${encodeURIComponent(`urn:air:${id}`)}`, { accept: 'application/json' })).j; assert.ok(j?.identifier, id); assert.equal(j.store_card, undefined, id);
  }
});
await proof('/entry carries the same card as store_card', async () => {
  const j = (await call(`/entry?id=${encodeURIComponent('urn:air:shop.example:ucp:store')}`, { accept: 'application/json' })).j;
  assert.equal(j.store_card.records, 4); assert.equal(j.store_card.cheapest_in, 2); assert.equal(j.store_card.check_price.example, FILLED);
  assert.equal(j.store_card.buy.need, 'waterproof hiking boots'); assert.deepEqual(j.store_card.checkout.pays_with, ['Google Pay', 'Shop Pay']);
  assert.ok(j.listing, 'the listing stays');
});
await proof('Meta\'s crawler, ChatGPT-User and a browser get the same card; the Markdown twin carries it', async () => {
  const page = cardOf((await call('/e/shop.example:ucp:store', { ua: UA.browser })).text), meta = cardOf((await call('/e/shop.example:ucp:store', { ua: UA.meta })).text);
  assert.ok(page); assert.equal(meta, page, 'the crawler gets the same card as a browser');
  // an assistant fetching for a person gets the page as its Markdown twin (node/agentmd.mjs), with the same card in it
  const words = (t) => unesc(t.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim(), line = words(page).slice(0, 240);
  for (const md of [await call('/e/shop.example:ucp:store', { ua: UA.chatgpt }), await call('/e/shop.example:ucp:store', { accept: 'text/markdown, text/html, */*' })]) {
    assert.match(md.type, /^text\/markdown/); const flat = md.text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^#+ /gm, '').replace(/\s+/g, ' ');
    assert.ok(flat.includes(line), `the card in the Markdown twin: ${line}`); assert.ok(md.text.includes(FILLED), 'with the filled price check');
  }
});

console.log(`\n${passed} of ${passed + failed} proofs passed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['records of other stores counted', 'node/storecard.mjs', 'filter((x) => x?.id && hostOf(x.store) === host)', 'filter((x) => x?.id)'],
    ['cheapest counted without a comparison', 'node/storecard.mjs', 'compared.filter((x) => x.fs === 0).length', 'mine.filter((x) => !x.fs).length'],
    ['Amazon gets a card', 'node/storecard.mjs', '&& !AMAZON.test(h) ?', '?'],
    ['an entry of another kind gets a card', 'node/storecard.mjs', "if (m.kind !== 'merchant') return null;", ''],
    ['a checkout sentence without checkout', 'node/storecard.mjs', "caps.includes('checkout') && pay.protocol === 'ucp'", "pay.protocol === 'ucp'"],
    ['the need guessed from the store\'s name', 'node/storecard.mjs', 'const sells = sellsOf(e), need', 'const sells = sellsOf(e) || e.displayName, need'],
    ['the check filled from another record', 'node/storecard.mjs', 'newest?.id === mine[0]?.id ? newest?.product?.url : null', 'newest?.product?.url'],
    ['the card missing from the page', 'node/core.mjs', "${card ? `${storeCardHtml(card, esc)}\\n` : ''}", ''],
    ['a different card for crawlers', 'node/core.mjs', 'sea.atlasKnown?.(e).catch(() => null), storeCardFor(sea, e, base)]', "sea.atlasKnown?.(e).catch(() => null), /meta-external/i.test(req.headers.get('user-agent') || '') ? null : storeCardFor(sea, e, base)]"],
    ['no card in /entry', 'node/core.mjs', '...(card ? { store_card: card } : {})', ''],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-storecard-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/storecard-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000, env: { ...process.env, NODE_PATH: join(ROOT, 'node_modules') } });
      if (r.status !== 0 || /FAIL/.test(r.stdout)) { caught++; console.log(`  ok   control "${name}" is caught`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught`); }
    } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`\n${caught} of ${caught + missed} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
