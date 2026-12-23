// Mare Liberum · proof of what the deal check knows about a thing and its cost (order OMEGA-25, since 3.250; node/itemcode.mjs,
// node/totalcost.mjs, used by node/deal.mjs and node/lens.mjs). It proves:
//   item     the maker's code, the amount, the colour and the wearer decide only where both titles speak; a part, a case or a set that names the
//            item's code is not the item; what the titles do not say changes nothing
//   cost     price and shipping of exactly the offer compared, for the country named; free from a sum on; a range; "does not ship there";
//            nothing unsaid is counted as zero; the sum is exact in hundredths over 20,000 random prices
//   lowest   the lowest price is not the lowest sum, and "sure" stands only where nothing unknown could change it
//   door     GET /deal?url=…&country=DE&total=1 reads the page and two other stores; without total=1 the answer has no such field
// The precision and recall against labelled pairs are measured apart (tools/matching-bench.mjs with the public gold standard).
// Runs without the network: node tools/goods-proof.mjs [--no-controls]
import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import { proof, say, finish, nodeOf } from './omega-kit.mjs';
const { titlesSay, codesOf } = await import('../node/itemcode.mjs'), { likeness, DEAL } = await import('../node/deal.mjs'), { costOf, cheapestTotal } = await import('../node/totalcost.mjs');

say('item');
await proof('one maker\'s code in both titles is one item however few words they share, also with a gap for the hyphen', () => {
  for (const [a, b] of [['HP 417772-B21 146GB 10K SAS drive', 'Hewlett Packard Enterprise 417772 B21 hot plug hard disk'], ['Seagate ST31000340AS', 'Barracuda 7200.11 internal drive ST31000340AS'], ['GoPro Hero 4 CHDHX-401', 'CHDHX401 camera black edition']]) { assert.equal(titlesSay(a, b), 'same', `${a} / ${b}: ${[...codesOf(a)]} ${[...codesOf(b)]}`); assert.ok(likeness(a, b) >= DEAL.match, `${a} / ${b}`); }
});
await proof('another code, amount, lens, colour, wearer or sole is another item under the same words', () => {
  for (const [a, b] of [['Seagate Barracuda ST31000340AS', 'Seagate Barracuda ST31000528AS'], ['Kingston DataTraveler 64GB', 'Kingston DataTraveler 16GB'], ['Nikon D5300 with 18-55mm lens', 'Nikon D5300 with 18-140mm lens'], ['Nike Air Zoom Structure 19 black', 'Nike Air Zoom Structure 19 white'], ['Asics GT 2000 5 mens running shoe', 'Asics GT 2000 5 womens running shoe'], ['Puma Esito Classico FG', 'Puma Esito Classico SG']]) { assert.equal(titlesSay(a, b), 'other', `${a} / ${b}`); assert.ok(likeness(a, b) < DEAL.match); assert.equal(titlesSay(b, a), 'other', 'both ways'); }
});
await proof('what only one title says decides nothing; a socket, a processor or a year is no code', () => {
  for (const [a, b] of [['Trail Runner 3', 'Trail Runner 3 Black'], ['Kingston DataTraveler', 'Kingston DataTraveler 64GB'], ['Asics GT 2000 5', 'Asics GT 2000 5 womens'], ['Sony WH-1000XM5', 'Sony headphones']]) assert.equal(titlesSay(a, b), null, `${a} / ${b}`);
  for (const t of ['board LGA1150', 'laptop i7 6700HQ', 'edition 2017', '1920x1080 monitor', 'DDR4 memory 16GB', 'IP68']) assert.deepEqual([...codesOf(t)], [], t);
});
await proof('a case, a set, a used one or a part that names the item\'s code is not the item', () => {
  for (const t of ['Case for Canon CB1234XY', 'Canon CB1234XY refurbished', 'Canon CB1234XY bundle', 'Canon CB1234XY replacement battery']) assert.ok(likeness('Canon camera CB1234XY', t) < DEAL.match, `${t}: ${likeness('Canon camera CB1234XY', t)}`);
  assert.ok(likeness('Canon camera CB1234XY', 'Canon CB1234XY') >= DEAL.match);
});

say('cost');
const page = (offer, more = []) => `<!doctype html><html><head><title>Trail Runner 3</title><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [{ '@type': 'Product', name: 'Trail Runner 3', brand: { '@type': 'Brand', name: 'Example' }, offers: offer }, ...more] })}</script></head><body><main><h1>Trail Runner 3</h1><p>A shoe for long trails, light and quick on rock and mud, made to last for many seasons of running.</p></main></body></html>`;
const ship = (to, value, currency = 'EUR', more = {}) => ({ '@type': 'OfferShippingDetails', shippingRate: { '@type': 'MonetaryAmount', ...(value && typeof value === 'object' ? value : { value }), currency }, shippingDestination: [].concat(to || []).map((x) => ({ '@type': 'DefinedRegion', addressCountry: x })), ...more });
const offer = (price, more = {}, cur = 'EUR') => ({ '@type': 'Offer', price: String(price), priceCurrency: cur, availability: 'https://schema.org/InStock', ...more });
const cost = (o, a = {}, more) => costOf(page(o, more), { price: 19.9, currency: 'EUR', country: 'DE', ...a });
await proof('the rate of the country named, its days, and the tax the page speaks of; the rate of another country is never taken', () => {
  const o = offer('19.90', { shippingDetails: [ship('AT', 9.9), ship('DE', '4.90', 'EUR', { deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: { minValue: 0, maxValue: 1, unitCode: 'DAY' }, transitTime: { minValue: 24, maxValue: 72, unitCode: 'HUR' } } })], priceSpecification: { '@type': 'UnitPriceSpecification', price: 19.9, priceCurrency: 'EUR', valueAddedTaxIncluded: true } });
  const de = cost(o); assert.deepEqual([de.delivered, de.total, de.tax, de.shipping.to, de.shipping.days], [24.8, 24.8, 'included', 'DE', { min: 1, max: 4 }]); assert.deepEqual(de.unknown, ['returns']); assert.equal(cost(o, { country: 'at' }).delivered, 29.8);
  const fr = cost(o, { country: 'FR' }); assert.equal(fr.delivered, null); assert.equal(fr.at_least, 19.9); assert.match(fr.shipping.why, /no rate for FR/); const none = cost(o, { country: null }); assert.equal(none.delivered, null); assert.match(none.shipping.why, /name the country/);
});
await proof('nothing unsaid is zero: no shipping, no tax, another currency, a rate for a part of the country, a rate left open', () => {
  const a = cost(offer('19.90')); assert.deepEqual([a.delivered, a.total, a.at_least, a.tax, a.unknown], [null, null, 19.9, 'not stated', ['shipping', 'tax', 'returns']]);
  const usd = cost(offer('19.90', { shippingDetails: ship('DE', 5, 'USD') })); assert.equal(usd.delivered, null); assert.match(usd.shipping.why, /in USD, not in EUR/); assert.equal(cost(offer('19.90', { shippingDetails: { ...ship('DE', 5), shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'DE', postalCode: ['25980'] } } })).delivered, null);
  assert.equal(cost(offer('19.90', { shippingDetails: ship('DE', { minValue: 4 }) })).delivered, null, 'from 4.00 is no rate'); const till = cost(offer('19.90', { shippingDetails: ship('DE', 5), valueAddedTaxIncluded: false })); assert.deepEqual([till.delivered, till.total, till.tax], [24.9, null, 'added at the till']); assert.equal(cost(offer('19.90', { shippingDetails: ship('DE', '-3') })).delivered, null, 'no rate below zero');
});
await proof('the shipping is that of the offer compared, not of another thing on the page; free from a sum on; dearer ways; "does not ship"; returns', () => {
  const two = costOf(page([offer('49.00', { shippingDetails: ship('DE', 0) }), offer('19.90', { shippingDetails: ship('DE', 3.5) })]), { price: 19.9, currency: 'EUR', country: 'DE' }); assert.equal(two.delivered, 23.4);
  const shop = [{ '@type': 'OnlineStore', name: 'S', hasShippingService: { '@id': '#std' }, hasMerchantReturnPolicy: { '@type': 'MerchantReturnPolicy', applicableCountry: 'DE', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: 30, returnFees: 'https://schema.org/FreeReturn' } }, { '@id': '#std', '@type': 'ShippingService', shippingConditions: [{ shippingDestination: { addressCountry: 'DE' }, orderValue: { minValue: 0, maxValue: 49.99, currency: 'EUR' }, shippingRate: { value: 4.5, currency: 'EUR' } }, { shippingDestination: { addressCountry: 'DE' }, orderValue: { minValue: 50, currency: 'EUR' }, shippingRate: { value: 0, currency: 'EUR' } }, { shippingDestination: { addressCountry: 'CH' }, doesNotShip: true }] }];
  const low = cost(offer('19.90'), {}, shop); assert.deepEqual([low.delivered, low.returns], [24.4, { accepted: true, days: 30, fees: 'free' }]); assert.equal(cost(offer('60.00'), { price: 60 }, shop).delivered, 60); const ch = cost(offer('19.90'), { country: 'CH' }, shop); assert.deepEqual([ch.shipping.ships, ch.delivered], [false, null]);
  const moved = cost(offer('29.90'), {}, shop); assert.deepEqual([moved.delivered, moved.unknown.slice(0, 2)], [null, ['price', 'shipping']]); assert.match(moved.shipping.why, /another price/);
  const range = cost(offer('19.90', { shippingDetails: [ship('DE', 4), ship('DE', 12)] })); assert.deepEqual([range.delivered, range.up_to], [23.9, 31.9]); const any = cost(offer('19.90', { shippingDetails: ship(null, 4) })); assert.equal(any.delivered, 23.9); assert.match(any.shipping.for_every_country, /no country/);
});
await proof('20,000 random prices and rates: the sum is exact in hundredths; broken, deep and endless data gives an answer and no error', () => {
  let seed = 7; const rnd = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n; for (let i = 0; i < 20000; i++) { const p = rnd(1000000) + 1, r = rnd(10000), x = costOf(i % 40 ? HEAD(p, r) : page(offer((p / 100).toFixed(2), { shippingDetails: ship('DE', (r / 100).toFixed(2)) })), { price: p / 100, currency: 'EUR', country: 'DE' }); assert.equal(Math.round(x.delivered * 100), p + r); assert.equal(x.delivered, Number(((p + r) / 100).toFixed(2))); }
  let deep = { '@type': 'Offer', price: 19.9 }; for (let i = 0; i < 900; i++) deep = { a: deep }; const loop = [{ '@id': '#a', '@type': 'Product', offers: { '@id': '#a' } }];
  for (const h of ['', null, '<script type="application/ld+json">{', page([null, 3, 'x', { '@type': 'Offer', shippingDetails: [null, 7, { shippingRate: 'x', shippingDestination: 9 }], price: '19.90' }], loop), page({ '@type': 'Offer', price: 19.9, shippingDetails: { '@id': '#nowhere' } }), page(deep)]) { const x = costOf(h, { price: 19.9, currency: 'EUR', country: 'DE' }); assert.equal(x.delivered, null); assert.equal(x.at_least, 19.9); }
});
function HEAD(p, r) { return `<script type="application/ld+json">{"@type":"Product","offers":{"@type":"Offer","price":${(p / 100).toFixed(2)},"priceCurrency":"EUR","shippingDetails":{"@type":"OfferShippingDetails","shippingRate":{"value":${(r / 100).toFixed(2)},"currency":"EUR"},"shippingDestination":{"addressCountry":"DE"}}}}</script>`; }

say('lowest');
const row = (store, price, rate, more = {}) => ({ store, url: `https://${store}.example/`, cost: costOf(page(offer(price, { ...(rate == null ? {} : { shippingDetails: ship('DE', rate) }), valueAddedTaxIncluded: true, ...more })), { price, currency: 'EUR', country: 'DE' }) });
await proof('the lowest price is not the lowest sum; sure only when nothing unknown could change it', () => {
  const a = cheapestTotal([row('a', 19.9, 12), row('b', 24.9, 0)]); assert.deepEqual([a.store, a.delivered, a.sure], ['b', 24.9, true]); const open = cheapestTotal([row('a', 19.9, null), row('b', 24.9, 0)]); assert.deepEqual([open.store, open.sure], ['b', false]); assert.match(open.because, /a: a lower price, and its shipping is not stated/);
  assert.equal(cheapestTotal([row('a', 30, null), row('b', 24.9, 0)]).sure, true, 'a higher price cannot become the lowest'); assert.match(cheapestTotal([row('a', 19.9, 12), row('b', 24.9, 0, { valueAddedTaxIncluded: undefined })]).because, /b: does not state whether tax/); assert.equal(cheapestTotal([row('a', 1, null)]).store, null); assert.equal(cheapestTotal([]).sure, false);
});

say('door');
await proof('asked for with total=1 the check reads the page and two other stores; without it the answer is the one it was', async () => {
  const H = (h) => `${h}.goods-proof.dev`, PAGES = { [`${H('shop')}/products/trail-runner-3`]: page(offer('89.00', { shippingDetails: ship('DE', 0), valueAddedTaxIncluded: true })), [`${H('low')}/products/x`]: page(offer('80.00', { shippingDetails: ship('DE', 12), valueAddedTaxIncluded: true })), [`${H('mid')}/products/x`]: page(offer('84.00', { valueAddedTaxIncluded: true })) }, asked = [];
  const cat = (host, cents) => ({ title: 'Example Trail Runner 3', price_range: { min: { amount: cents, currency: 'EUR' } }, variants: [{ price: { amount: cents, currency: 'EUR' }, availability: { available: true }, seller: { url: `https://${H(host)}`, name: host }, url: `https://${H(host)}/products/x`, checkout_url: `https://${H(host)}/cart` }] });
  createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }]; globalThis.fetch = async (u, o) => { const s = String(u?.url ?? u); if (s === 'https://catalog.shopify.com/api/ucp/mcp') return Response.json({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products: [cat('low', 8000), cat('mid', 8400), cat('far', 9900)] } } }); const x = new URL(s); if (!x.hostname.endsWith('.goods-proof.dev')) throw new Error(`no network in this proof: ${s.slice(0, 80)}`); if (x.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { headers: { 'content-type': 'text/plain' } }); asked.push(x.hostname); const p = PAGES[x.hostname + x.pathname]; return new Response(p || 'no', { status: p ? 200 : 404, headers: { 'content-type': 'text/html' } }); };
  const sea = await nodeOf(), q = `/deal?url=${encodeURIComponent(`https://${H('shop')}/products/trail-runner-3`)}&country=DE`, plain = await sea.ask(q); assert.equal(plain.s, 200, plain.x.slice(0, 300)); assert.ok(!('total' in plain.j)); assert.deepEqual([...new Set(asked)], [H('shop')], 'no other store was read');
  const t = (await sea.ask(`${q}&total=1`, { ip: '203.0.113.44' })).j; assert.equal(t.total?.country, 'DE', JSON.stringify(t).slice(0, 400)); assert.deepEqual(t.total.rows.map((x) => [x.store, x.cost.delivered]), [[H('shop'), 89], ['low', 92], ['mid', null]]); assert.deepEqual([t.total.cheapest.store, t.total.cheapest.sure], [H('shop'), false]); assert.match(t.total.cheapest.because, /mid: a lower price/);
  assert.ok(!asked.includes(H('far')), 'at most two other stores'); delete t.total; assert.deepEqual(Object.keys(t), Object.keys(plain.j), 'nothing else changed');
});

await finish('goods-proof.mjs', [
  ['another code is not heard', 'node/itemcode.mjs', "return family ? null : 'other';", 'return null;'],
  ['another amount is not heard', 'node/itemcode.mjs', "if (x.size && y.size && apart(x, y)) return 'other';", ''],
  ['the same code is not heard', 'node/deal.mjs', "if (says === 'same' && !forIt(name, title)) return Math.max(s, 0.9);", ''],
  ['colour and wearer are not heard', 'node/itemcode.mjs', "return c === 'other' || colourSays(a, b) || madeFor(a, b) ? 'other' : c;", 'return c;'],
  ['a case for the item is the item', 'node/deal.mjs', "if (says === 'same' && !forIt(name, title)) return", "if (says === 'same') return"],
  ['shipping nobody states is free', 'node/totalcost.mjs', "else { unknown.push('shipping'); shipping = { known: false,", "else { shipping = { known: true, ships: true, cost: 0,"],
  ['the rate of any country will do', 'node/totalcost.mjs', "if (!country || !lands.includes(country)) continue;", "if (!country) continue;"],
  ['the shipping of the first offer on the page', 'node/totalcost.mjs', "const offer = mine.find((o) => o.shippingDetails) || mine[0] || null", 'const offer = offers[0] || null'],
  ['a tax not stated counts as included', 'node/totalcost.mjs', "total: known && tax === 'included' ? delivered : null", 'total: known ? delivered : null'],
  ['a lower price with unknown shipping is not told', 'node/totalcost.mjs', 'under = open.filter((x) => x.cost.currency === cur && x.cost.at_least < best.cost.delivered)', 'under = []'],
  ['the total comes unasked', 'node/lens.mjs', "if (/^(?:1|true|yes)$/i.test(String(a.total ?? '')))", 'if (true)'],
]);
