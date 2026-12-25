#!/usr/bin/env node
// Mare Liberum · proof of the step before paying (order OMEGA-25, since 3.259; node/paystep.mjs). Between "yes, buy it" and the checkout a page can change; this holds what an agent is told then.
import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import { proof, finish, nodeOf } from './omega-kit.mjs';
const { agreedOf, sumOf, placesOf, payStep, beforePaying } = await import('../node/paystep.mjs');
const ans = (p = {}, page = {}) => ({ rules: [], page: { url: 'https://shop.example/p', read: true, ...page }, product: p === null ? null : { name: 'Trail Runner 3', price: 19.99, currency: 'EUR', in_stock: true, ...p } }), AT = '2026-12-24T10:00:00.000Z', step = (p, was = '19.99 EUR', page, opts) => payStep(ans(p, page), was, AT, opts);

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
  const quiet = step({ in_stock: null }); assert.equal(quiet.word, 'ask', 'silent about the stock is not in stock'); assert.equal(quiet.page_price, 'same'); assert.match(quiet.lines.join(' '), /does not say whether it is in stock/); const bare = step({}, '19.99'); assert.equal(bare.word, 'ask'); assert.match(bare.lines[0], /names no certain currency/);
});
await proof('the four cases an outside audit found on 24 December, and their kin: no currency on the page or a bare $, a price below nothing or of nothing, a stock nobody states', () => {
  for (const [p, was, price] of [[{ currency: null }, undefined, 'no_currency'], [{ currency: 'EURO' }, undefined, 'no_currency'], [{ currency: 'USD' }, '$19.99', 'not_compared'], [{ price: -5 }, undefined, 'not_valid'], [{ price: 0 }, undefined, 'free'], [{ price: NaN }, undefined, 'not_stated'], [{ price: Infinity }, undefined, 'not_stated'], [{ price: 19.995 }, undefined, 'not_valid'], [{ in_stock: undefined }, undefined, 'same']]) { const x = step(p, was); assert.equal(x.word, 'ask', JSON.stringify([p, was])); assert.equal(x.page_price, price, JSON.stringify([p, was])); assert.equal(x.checkout.authorized, false); }
  assert.equal(step({ currency: null, price: 1 }).word, 'ask', 'a lower number in no currency is no lower price'); assert.equal(step({ currency: 'eur' }).word, 'go', 'small letters are the same currency');
});
await proof('sums are held in whole smallest units: currencies without cents and with three places, and what can be read two ways is not guessed', () => {
  assert.deepEqual([placesOf('EUR'), placesOf('JPY'), placesOf('KWD'), placesOf('XXX')], [2, 0, 3, null]); for (const [t, m] of [['19.99 EUR', 1999], ['500 JPY', 500], ['1.25 KWD', 1250], ['1.299,00 EUR', 129900], ['1.000.000 IDR', 100000000], ['0.1 CHF', 10]]) assert.equal(sumOf(t).minor, m, t);
  // (since 3.264) the digits make the sum: three places stay three, large sums stay whole, and nothing is rounded on the way
  for (const [t, m] of [['1,250.125 KWD', 1250125], ['1.250,125 KWD', 1250125], ['1250.125 KWD', 1250125], ['0.125 BHD', 125], ['999,999,999.99 EUR', 99999999999], ['12,345,678 JPY', 12345678], ['1,29,900.50 INR', 12990050], ['019.99 EUR', 1999], ['8.29 EUR', 829], ['1 250,5 SEK', 125050]]) assert.equal(sumOf(t).minor, m, t);
  for (const t of ['1,234.567 EUR', '1250.125 EUR', '1,250.1255 KWD', '1,250.5 JPY', '1.29.9 EUR', '1,2345,678 EUR', '1,299.000,50 EUR']) assert.ok(sumOf(t).why, t); assert.equal(agreedOf('1,250.125 KWD').price, 1250.125); assert.equal(step({ price: 1250.13, currency: 'KWD' }, '1,250.125 KWD').word, 'ask', 'five thousandths more are more'); assert.equal(step({ price: 1250.125, currency: 'KWD' }, '1,250.125 KWD').word, 'go');
  for (const t of ['19.999 EUR', '1,299 USD', '1.250 KWD', '10.5 JPY', '19.9999 EUR', '-3 EUR', '20 XXX', '$20', '20', '', null, 'free']) assert.ok(sumOf(t).why, String(t)); assert.equal(step({ price: 19.99 }, '19.999 EUR').word, 'ask', 'not read as nineteen thousand'); assert.equal(step({ price: 500, currency: 'JPY' }, '500 JPY').word, 'go'); assert.equal(step({ price: 0.3 }, '0.30 EUR').word, 'go'); assert.match(step({ price: 600, currency: 'JPY' }, '500 JPY').lines[0], /600 JPY now, 100 JPY more/);
});
await proof('another article is no go: another GTIN stops, one the page does not name asks, and an address that leads elsewhere asks', () => {
  assert.equal(step({ gtin: '0123456789012' }, undefined, undefined, { gtin: '123456789012' }).word, 'go', 'a leading nought is the same number'); assert.equal(step({ gtin: '4006381333931' }, undefined, undefined, { gtin: '0123456789012' }).word, 'stop'); assert.equal(step({}, undefined, undefined, { gtin: '0123456789012' }).word, 'ask');
  assert.equal(step({}, undefined, { url: 'https://shop.example/' }, { asked: 'https://shop.example/products/a' }).word, 'ask'); assert.equal(step({}, undefined, { url: 'https://www.shop.example/products/a?x=1' }, { asked: 'https://shop.example/collections/y/products/a' }).word, 'go');
});
await proof('the page is no checkout: its go authorizes nothing, and the last sum is held against what the person allowed', () => {
  const w = (o, p, was) => step(p, was, undefined, o), c = (o) => w(o).checkout; assert.equal(c({}).state, 'needs_checkout'); assert.equal(w({}).word, 'go'); assert.deepEqual([c({ checkout: '19.99 EUR' }).state, c({ checkout: '20.00 EUR' }).state, c({ checkout: '20.00 EUR' }).over_by], ['within_limit', 'over_limit', '0.01 EUR'], 'without a limit the agreed sum is the limit');
  assert.equal(w({ checkout: '24.94 EUR', limit: '25 EUR' }).word, 'go'); assert.equal(w({ checkout: '25.01 EUR', limit: '25 EUR' }).word, 'ask'); assert.equal(c({ checkout: '20 USD', limit: '25 EUR' }).state, 'other_currency'); assert.equal(c({ checkout: '$20', limit: '25 EUR' }).state, 'not_readable'); assert.equal(c({ checkout: '20 EUR', limit: 'much' }).state, 'no_limit');
  assert.equal(c({ checkout: '19 EUR', until: '2026-12-24T09:59:59Z' }).state, 'expired'); assert.equal(c({ checkout: '19 EUR', until: 'soon' }).state, 'expired'); assert.equal(c({ checkout: '19 EUR', until: '2026-12-24T10:05:00Z' }).state, 'within_limit'); assert.equal(w({ checkout: '19 EUR' }, { in_stock: false }).word, 'stop', 'a good sum takes no stop back');
  for (const o of [{}, { checkout: '1 EUR', limit: '9 EUR' }, { checkout: '99 EUR' }, { checkout: 'x' }]) assert.equal(c(o).authorized, false); assert.match(step({}).note, /no permission to pay/);
});
await proof('the address for later is given only where one price stands', () => {
  assert.equal(beforePaying(ans(), 'https://mare.test/'), 'https://mare.test/deal?url=https%3A%2F%2Fshop.example%2Fp&was=19.99%20EUR'); for (const a of [ans({ price: null }), ans({ price_is: 'from' }), ans({ currency: null }), ans({ currency: 'EURO' }), ans({ price: -1 }), ans(null), ans({}, { read: false }), { product: null, page: null }]) assert.equal(beforePaying(a, ''), null);
});
await proof('at the door: the check names the address for later, and that address, asked after the price rose and after it was sold out, begins with ask and with stop, from a page read anew', async () => {
  let price = '19.99', stock = 'InStock', reads = 0; const html = () => `<!doctype html><html><head><title>Trail Runner 3</title><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: 'Trail Runner 3', offers: { '@type': 'Offer', price, priceCurrency: 'EUR', availability: `https://schema.org/${stock}` } })}</script></head><body><h1>Trail Runner 3</h1><p>${'A shoe for the trail. '.repeat(20)}</p></body></html>`;
  createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }]; globalThis.fetch = async (u) => { const s = String(u?.url ?? u), x = new URL(s); if (s === 'https://catalog.shopify.com/api/ucp/mcp') return Response.json({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products: [] } } }); if (x.hostname !== 'shop.paystep-proof.dev') throw new Error('no network in this proof'); if (x.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { headers: { 'content-type': 'text/plain' } }); reads++; return new Response(html(), { headers: { 'content-type': 'text/html; charset=utf-8' } }); };
  const { ask } = await nodeOf(), bare = await ask('/deal?was=1250.12%20KWD&checkout=1250.125%20KWD'); assert.equal(bare.s, 200); assert.equal(bare.j.pay_step.checkout.state, 'over_limit'); assert.equal(bare.j.pay_step.checkout.over_by, '0.005 KWD'); assert.notEqual(bare.j.pay_step.word, 'go', 'no page was read'); assert.equal(reads, 0, 'no shop is asked for a sum'); const first = await ask(`/deal?url=${encodeURIComponent('https://shop.paystep-proof.dev/p/3')}`); assert.equal(first.s, 200, first.x.slice(0, 300)); assert.ok(!('pay_step' in first.j)); const later = first.j.before_paying; assert.match(later, /^https:\/\/mare\.test\/deal\?url=.+&was=19\.99%20EUR$/); const go = (ip) => ask(later.slice('https://mare.test'.length), { ip }), n = reads;
  const a = await go('203.0.113.51'); assert.equal(Object.keys(a.j)[0], 'pay_step', 'the first thing it says'); assert.equal(a.j.pay_step.word, 'go'); assert.ok(reads > n, 'read anew'); price = '24.99'; const b = await go('203.0.113.52'); assert.equal(b.j.pay_step.word, 'ask'); assert.deepEqual(b.j.pay_step.now, { price: 24.99, currency: 'EUR', in_stock: true }); stock = 'OutOfStock'; const c = await go('203.0.113.53'); assert.equal(c.j.pay_step.word, 'stop');
  const post = await ask('/deal', { method: 'POST', ip: '203.0.113.54', body: { url: 'https://shop.paystep-proof.dev/p/3', was: '19.99 EUR' } }); assert.equal(post.j.pay_step.word, 'stop'); const spec = (await ask('/openapi.json')).j.paths['/deal'].get.parameters.map((x) => x.name); for (const k of ['was', 'checkout', 'limit', 'gtin', 'until']) assert.ok(spec.includes(k), k); price = '19.99'; stock = 'InStock'; const till = await ask(`${later.slice('https://mare.test'.length)}&checkout=24.94%20EUR&limit=25%20EUR`, { ip: '203.0.113.55' }); assert.equal(till.j.pay_step.word, 'go'); assert.deepEqual([till.j.pay_step.checkout.state, till.j.pay_step.checkout.authorized], ['within_limit', false]);
});

const P = 'node/paystep.mjs';
await finish('paystep-proof.mjs', [
  ['a rise let through', P, 'else if (minor > agreed.minor) {', 'else if (minor > agreed.minor * 2) {'],
  ['sold out let through', P, "if (now.in_stock === false) to('stop'", "if (now.in_stock === 'no') to('stop'"],
  ['another currency compared as a number', P, 'else if (agreed.currency !== cur) {', 'else if (false) {'],
  ['a stop taken back', P, "if (w === 'stop' || (w === 'ask' && word === 'go')) word = w;", 'word = w;'],
  ['a "from" price taken for the price', P, 'else if (p.price_is) {', 'else if (false) {'],
  ['thousands read as cents', P, '(marks === 1 && !three)', '(marks === 1)'],
  ['a sum is rounded to two places on the way', P, "const minor = Number(`${x.int}${x.frac.slice(0, e).padEnd(e, '0')}`)", "const minor = Math.round(Math.round(a.price * 100) / 100 * 10 ** e)"],
  ['places the currency does not have are dropped', P, 'return x.frac.length > e ? {', 'return false ? {'],
  ['marks in no certain order are read anyway', P, 'if (!x.even) return', 'if (false) return'],
  ['a page that was not read counts as sold out', P, "price = 'not_read'; to('ask'", "price = 'not_read'; to('stop'"],
  ['a page without a currency is taken in the agreed one', P, 'else if (!cur || placesOf(cur) === null) {', 'else if (false) {'],
  ['a price below nothing is a lower price', P, 'else if (now.price < 0) {', 'else if (false) {'],
  ['a price of nothing is a lower price', P, 'else if (now.price === 0) {', 'else if (false) {'],
  ['a stock nobody states is there', P, "if (now.in_stock === null) to('ask',", "if (false) to('ask',"],
  ['a mark that can be read two ways is guessed', P, 'if (x.one) return', 'if (false) return'],
  ['another article goes through', P, 'else if (g !== h) to(', 'else if (false) to('],
  ['the page alone authorizes the payment', P, 'const base = { authorized: false }', "const base = { authorized: o.checkout === undefined }"],
  ['a cent over the limit is within it', P, 'return last.minor <= cap.minor ?', 'return last.minor <= cap.minor + 1 ?'],
  ['an offer that has run out still counts', P, 't <= Date.parse(at)', 'false'],
  ['two sums ask a shop', 'node/core.mjs', "if (!paidDoor && was !== undefined && !a.url", "if (false && was !== undefined && !a.url"],
  ['the step left out of the answer', 'node/core.mjs', 'if (was !== undefined) return { pay_step: payStep(', 'if (false) return { pay_step: payStep('],
]);
