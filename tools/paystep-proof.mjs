#!/usr/bin/env node
// Mare Liberum · proof of the step before paying (order OMEGA-25, since 3.259; node/paystep.mjs). Between "yes, buy it" and the checkout a page can change; this holds what an agent is told then.
import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import { proof, finish, nodeOf } from './omega-kit.mjs';
const { agreedOf, payStep, beforePaying } = await import('../node/paystep.mjs');
const ans = (p = {}, page = {}) => ({ rules: [], page: { url: 'https://shop.example/p', read: true, ...page }, product: p === null ? null : { name: 'Trail Runner 3', price: 19.99, currency: 'EUR', in_stock: true, ...p } }), step = (p, was = '19.99 EUR', page) => payStep(ans(p, page), was, '2026-12-24T10:00:00.000Z');

await proof('a sum as people write it: point and comma, thousands, the sign or the letters, before or behind; two currencies or no number are none', () => {
  for (const [w, p, c] of [['19.99 EUR', 19.99, 'EUR'], ['EUR 19,99', 19.99, 'EUR'], ['€19', 19, 'EUR'], ['1.299,00 €', 1299, 'EUR'], ['1,299.00 usd', 1299, 'USD'], ['1,299', 1299, null], ['1 299,5 SEK', 1299.5, 'SEK'], ["1'299.90 CHF", 1299.9, 'CHF'], ['$20', 20, null], ['0.5 GBP', 0.5, 'GBP'], ['12.5', 12.5, null], ['1.000.000 IDR', 1000000, 'IDR']]) assert.deepEqual(agreedOf(w), { price: p, currency: c }, w);
  for (const w of ['', null, undefined, 'cheap', 'EUR 5 USD', '0', '-3 EUR', '19.99 EUR or less', '1e9 EUR', '💥']) assert.equal(agreedOf(w), null, String(w));
});
await proof('the same price or a lower one is go, a higher one asks with the difference, to the cent', () => {
  assert.deepEqual([step({}).word, step({}).lines], ['go', ['The page still states 19.99 EUR.']]); const low = step({ price: 17.5 }); assert.equal(low.word, 'go'); assert.match(low.lines[0], /17\.50 EUR now, 2\.49 EUR less/); const up = step({ price: 24.99 }); assert.equal(up.word, 'ask'); assert.match(up.lines[0], /24\.99 EUR now, 5\.00 EUR more than agreed/); assert.equal(step({ price: 20 }).word, 'ask', 'one cent more is more');
});
await proof('sold out and a page without a product stop it, whatever the price; nothing takes a stop back', () => {
  for (const x of [step({ in_stock: false }), step({ in_stock: false, price: 10 }), step({ in_stock: false, price: 99 }), step(null)]) assert.equal(x.word, 'stop', JSON.stringify(x.lines)); assert.match(step(null).lines[0], /leads to no product any more/);
});
await proof('what is not known is asked and never go: another currency, a "from" price, no price, an unread page, no sum agreed', () => {
  assert.equal(step({ currency: 'USD' }).word, 'ask'); assert.match(step({ currency: 'USD', price: 5 }).lines[0], /another currency/); assert.equal(step({ price: 9, price_is: 'from: the lowest of its variants' }).word, 'ask'); assert.equal(step({ price: null }).word, 'ask'); assert.equal(step(null, '19.99 EUR', { read: false, error: 'HTTP 503' }).word, 'ask'); assert.match(step(null, '19.99 EUR', { read: false, blocked: true }).lines[0], /robots\.txt/); assert.equal(step({}, 'cheap').word, 'ask'); assert.equal(payStep({ rules: [], product: { price: 5 }, page: null }, '5 EUR').word, 'ask');
  const quiet = step({ in_stock: null }); assert.equal(quiet.word, 'go'); assert.match(quiet.lines.join(' '), /does not say whether it is in stock/); const bare = step({}, '19.99'); assert.equal(bare.word, 'go'); assert.match(bare.lines.join(' '), /read as EUR, the page's own/);
});
await proof('the address for later is given only where one price stands', () => {
  assert.equal(beforePaying(ans(), 'https://mare.test/'), 'https://mare.test/deal?url=https%3A%2F%2Fshop.example%2Fp&was=19.99%20EUR'); for (const a of [ans({ price: null }), ans({ price_is: 'from' }), ans({ currency: null }), ans(null), ans({}, { read: false }), { product: null, page: null }]) assert.equal(beforePaying(a, ''), null);
});
await proof('at the door: the check names the address for later, and that address, asked after the price rose and after it was sold out, begins with ask and with stop, from a page read anew', async () => {
  let price = '19.99', stock = 'InStock', reads = 0; const html = () => `<!doctype html><html><head><title>Trail Runner 3</title><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: 'Trail Runner 3', offers: { '@type': 'Offer', price, priceCurrency: 'EUR', availability: `https://schema.org/${stock}` } })}</script></head><body><h1>Trail Runner 3</h1><p>${'A shoe for the trail. '.repeat(20)}</p></body></html>`;
  createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }]; globalThis.fetch = async (u) => { const s = String(u?.url ?? u), x = new URL(s); if (s === 'https://catalog.shopify.com/api/ucp/mcp') return Response.json({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products: [] } } }); if (x.hostname !== 'shop.paystep-proof.dev') throw new Error('no network in this proof'); if (x.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { headers: { 'content-type': 'text/plain' } }); reads++; return new Response(html(), { headers: { 'content-type': 'text/html; charset=utf-8' } }); };
  const { ask } = await nodeOf(), first = await ask(`/deal?url=${encodeURIComponent('https://shop.paystep-proof.dev/p/3')}`); assert.equal(first.s, 200, first.x.slice(0, 300)); assert.ok(!('pay_step' in first.j)); const later = first.j.before_paying; assert.match(later, /^https:\/\/mare\.test\/deal\?url=.+&was=19\.99%20EUR$/); const go = (ip) => ask(later.slice('https://mare.test'.length), { ip }), n = reads;
  const a = await go('203.0.113.51'); assert.equal(Object.keys(a.j)[0], 'pay_step', 'the first thing it says'); assert.equal(a.j.pay_step.word, 'go'); assert.ok(reads > n, 'read anew'); price = '24.99'; const b = await go('203.0.113.52'); assert.equal(b.j.pay_step.word, 'ask'); assert.deepEqual(b.j.pay_step.now, { price: 24.99, currency: 'EUR', in_stock: true }); stock = 'OutOfStock'; const c = await go('203.0.113.53'); assert.equal(c.j.pay_step.word, 'stop');
  const post = await ask('/deal', { method: 'POST', ip: '203.0.113.54', body: { url: 'https://shop.paystep-proof.dev/p/3', was: '19.99 EUR' } }); assert.equal(post.j.pay_step.word, 'stop'); const spec = (await ask('/openapi.json')).j.paths['/deal'].get.parameters.map((x) => x.name); assert.ok(spec.includes('was'));
});

const P = 'node/paystep.mjs';
await finish('paystep-proof.mjs', [
  ['a rise let through', P, 'else if (now.price > agreed.price) to(', 'else if (now.price > agreed.price * 2) to('],
  ['sold out let through', P, "if (now.in_stock === false) to('stop'", "if (now.in_stock === 'no') to('stop'"],
  ['another currency compared as a number', P, 'if (agreed.currency && now.currency && agreed.currency !== now.currency)', 'if (false)'],
  ['a stop taken back', P, "if (w === 'stop' || (w === 'ask' && word === 'go')) word = w;", 'word = w;'],
  ['a "from" price taken for the price', P, 'if (p.price_is) to(', 'if (false) to('],
  ['thousands read as cents', P, '(marks === 1 && after !== 3)', '(marks === 1)'],
  ['a page that was not read counts as sold out', P, "if (!page.read) to('ask'", "if (!page.read) to('stop'"],
  ['the step left out of the answer', 'node/core.mjs', 'if (was !== undefined) return { pay_step: payStep(r, was), ...r };', ''],
]);
