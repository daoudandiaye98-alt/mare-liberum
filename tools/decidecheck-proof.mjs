// Mare Liberum · proof of the decision checked (3.95, "Die Entscheidung, die ChatGPT-Suche liest"): the answer of /decide,
// which OpenAI's search reads most among the buying doors, carries its free price check, the other offers it holds, whether the
// pick is the kind of item asked for, its condition when the offer says it, and one sentence whose every number it holds. It
// proves, without the network:
//   check    check_price is GET /deal?url=<the pick's product page>: https and /products/<handle> only, a numeric ?variant= kept,
//            utm_*, _gsid and every other parameter gone; a cart, a checkout, Amazon or http give null
//   match    the last main word of the need stands in the title as a word: a sound book for "e-reader" is weak, an e-reader
//            strong; a case for "bluetooth speaker" is weak; plural, hyphen and the stated synonyms aside, nothing is guessed
//   gives    asked for real (not the fast lane): a weak pick gives way to an offer of the asked kind among the same products;
//            with none of that kind the pick stays, weak, and the sentence opens with "No clear match"
//   cond     refurbished, used and open box only from words the title or the link carries; never new by guess
//   backed   the fast lane whose reasons name a lower price: with that offer kept by the current it stands in elsewhere and the
//            sentence names it; without it the reason stays byte for byte, unbacked is true and the sentence says the price
//            belongs to an item not listed; every number in say.text belongs to an offer of the answer, at most 280 characters
//   whole    (3.96.1) a store name of 60 characters, a weak pick and an unbacked price: the sentence fits in 280 characters and
//            ends with "Nobody pays for a place."; even an absurdly long answer is cut before its last words, never after
//   same     every field of the decision that was there before stays as it was (pick, why, rule, asOf, steps)
//   door     through the node: GET /decide carries check_price and say; a person who opens /decide from ChatGPT's answer counts
//            as an arrival at the door decide
//   whole    (3.99.1) a stale weak pick with an unbacked price says the lower price whole: without the time of the reading
//            and, when there is no room, with the short lead "No clear match; the closest item:"
//   fresh    (3.97) a fast answer read more than two hours ago carries stale: true and its sentence begins with "Read <n> hours
//            ago; prices may have moved. Check now, free: check_price.", at most 280 characters and whole, its reasons byte for
//            byte as before; 30 minutes and exactly 120 minutes old say nothing; each stale answer is counted for the day; a
//            need /decide was asked for goes to the front of the hot list by the current's own words, and on a stated clock
//            the tide asks the two oldest hot needs older than 90 minutes first, never with 800 MB of free memory or less, never
//            after 30 Nov 2026
//   told     llms.txt says what the decision carries; proof:decidecheck in package.json
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/decidecheck-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

const { DECIDE_CHECK, kernOf, matchOf, conditionOf, productPage, checkPrice, checkedDecision, sayOf } = await imp('decidecheck.mjs');
const { createFlow, memoryKv } = await imp('flow.mjs'), { slugOf } = await imp('needs.mjs'), { FRESH, staleOf, hotPick, aheadOn } = await imp('freshlane.mjs');
const BASE = 'https://mare.test', ago = (min) => new Date(Date.now() - min * 60e3).toISOString();

// every number the sentence names, the time of day and the link aside, must be a price an offer of the answer carries
const numbersOf = (text) => String(text).replace(/https?:\/\/\S+/g, ' ').replace(/The lowest of \d+ offers/g, ' ').replace(/\b\d{2}:\d{2} UTC\b/g, ' ').match(/\d+(?:\.\d+)?/g) || [];
const pricesOf = (d) => [d.pick?.price, ...(d.elsewhere || []).map((o) => o.price), ...(d.unbacked ? (d.why || []).map((w) => Number((/lowest price seen then: (\d+(?:\.\d+)?)/.exec(w) || [])[1])) : [])].filter(Number.isFinite);
// the titles of the offers are taken out first: a model name (Q7, 6 inch) is no price
const withoutTitles = (text, d) => { let t = String(text); for (const o of [d.pick, ...(d.elsewhere || [])]) { const title = String(o?.title || ''); for (let n = title.length; n >= 8; n--) { const p = title.slice(0, n).trimEnd(); if (t.includes(p)) { t = t.replace(p, ' '); break; } } } return t; };
const backedText = (d, extra = []) => { const ok = [...pricesOf(d), ...extra].flatMap((p) => [String(p), Number(p).toFixed(2)]); for (const n of numbersOf(withoutTitles(d.say.text, d))) assert.ok(ok.includes(n), `the number ${n} in say.text belongs to no offer: ${d.say.text}`); };

// a sea without the network: the global catalog answers from a small shelf
const shelf = {
  'e-reader': [
    { title: 'Peter Rabbit Me Reader Jr. Electronic Reader and 8-Sound Book Library', price: 39.98, currency: 'USD', store: 'ATX Books', storeHost: 'atx.example', url: 'https://atx.example/products/me-reader-jr?utm_source=shopify&_gsid=abc', inStock: true, rating: 5 },
    { title: 'Clara Colour E-Reader 6 inch', price: 149.99, currency: 'USD', store: 'Ink Shop', storeHost: 'ink.example', url: 'https://ink.example/products/clara-colour', inStock: true },
  ],
  'bluetooth speaker': [
    { title: 'Hard Travel Case for Bluetooth Speaker', price: 12.99, currency: 'USD', store: 'Case Co', storeHost: 'case.example', url: 'https://case.example/products/speaker-case', inStock: true, rating: 5 },
    { title: 'Waterproof Bluetooth Speaker, certified refurbished', price: 24.97, currency: 'USD', store: 'Second Life', storeHost: 'second.example', url: 'https://second.example/products/speaker-certified-refurbished', inStock: true },
    { title: 'Waterproof Bluetooth Speaker', price: 48.17, currency: 'USD', store: 'Sound House', storeHost: 'sound.example', url: 'https://sound.example/products/waterproof-speaker', inStock: true },
  ],
  'sound book': [],
  'wifi router': [
    { title: 'Mesh WiFi Router AX3000 (Renewed)', price: 59.99, currency: 'USD', store: 'Again Tech', storeHost: 'again.example', url: 'https://again.example/products/ax3000-renewed', inStock: true, rating: 5 },
    { title: 'Mesh WiFi Router AX3000', price: 89.99, currency: 'USD', store: 'Net Store', storeHost: 'net.example', url: 'https://net.example/products/ax3000', inStock: true },
  ],
};
const shopAll = async (topic) => (shelf[topic] || shelf[Object.keys(shelf).find((k) => k.endsWith(topic))] || []).map((p) => ({ ...p }));
const seaWith = () => { const kv = memoryKv(); return { kv, sea: createFlow({ kv, route: async () => [], entryOf: async () => null, log: () => {}, shop: null, shopAll, profile: `${BASE}/ucp/agent.json` }) }; };

console.log('check');
await proof('check_price is the free check of the pick\'s own product page, with nothing a link carries for a campaign', async () => {
  assert.equal(productPage('https://www.randys.example/products/hoka-clifton-9?variant=4296&utm_source=shopify&_gsid=x'), 'https://www.randys.example/products/hoka-clifton-9?variant=4296');
  assert.equal(productPage('https://shop.example/collections/sale/products/boot?ref=abc'), 'https://shop.example/collections/sale/products/boot');
  assert.equal(checkPrice(BASE, 'https://shop.example/products/boot?utm_medium=x'), `${BASE}/deal?url=${encodeURIComponent('https://shop.example/products/boot')}`);
  for (const bad of ['http://shop.example/products/boot', 'https://shop.example/cart/42966567452732:1', 'https://shop.example/checkouts/abc', 'https://shop.example/buy/42966567452732:1?ucp/version=2026-08-25', 'https://www.amazon.com/products/x', 'https://amazon.de/dp/B0CL5ZQ3Q1', 'https://shop.example/', 'not a link', '', null])
    assert.equal(productPage(bad), null, String(bad));
});

console.log('match');
await proof('the last main word of the need must stand in the title as a word, and no word of another kind of item', async () => {
  assert.equal(kernOf('e-reader'), 'e-reader'); assert.equal(kernOf('best running shoes for men size 10'), 'shoe'); assert.equal(kernOf('robot vacuum under 300 usd'), 'vacuum');
  assert.equal(matchOf('e-reader', 'Peter Rabbit Me Reader Jr. Electronic Reader and 8-Sound Book Library').strength, 'weak');
  assert.equal(matchOf('e-reader', 'Clara Colour E-Reader 6 inch').strength, 'strong');
  assert.equal(matchOf('ereader', 'Kindle Paperwhite e-reader').strength, 'strong', 'the same name with and without the hyphen');
  assert.equal(matchOf('e-reader', 'Kobo eBook Reader Libra').strength, 'strong', 'a stated synonym');
  assert.equal(matchOf('bluetooth speaker', 'Hard Travel Case for Bluetooth Speaker').strength, 'weak', 'a case is another kind of item');
  assert.equal(matchOf('speaker case', 'Hard Travel Case for Bluetooth Speaker').strength, 'strong', 'unless the need names it');
  assert.equal(matchOf('running shoes', 'Clifton 9 Running Shoe').strength, 'strong');
  assert.equal(matchOf('earbuds', 'True Wireless Earphones').strength, 'strong');
  // (since 3.219) headphones are looked for by their own word; "in-ear headphones" said whole still means earbuds
  for (const n of ['headphones', 'noise cancelling headphones']) { assert.equal(matchOf(n, 'E7 Active Noise Cancelling Headphones').strength, 'strong', n); assert.equal(matchOf(n, 'JBL Vibe Earbuds').strength, 'weak', n); }
  assert.equal(matchOf('in-ear headphones', 'JBL Vibe Earbuds').strength, 'strong'); assert.equal(matchOf('ebook reader', 'Kobo Ereader').strength, 'strong'); assert.equal(matchOf('card reader', 'Kindle Ereader').strength, 'weak');
  // (since 3.227) names read off live buy pages; a name of two words is meant as a whole and only as the thing asked for
  for (const [n, t] of [['perfume', 'Her Eau De Parfum'], ['perfume', 'Yara For Women EDP 100ML'], ['fragrance', 'Aventus EDP - Travel Spray XL'], ['cologne', 'Versace Pour Homme for Men EDT'], ['vinyl record', 'Daft Punk - Discovery (Vinyl LP)'], ['vinyl record', 'Rumours LP Record'], ['coffee maker', '14 Cup Programmable Coffeemaker'], ['ceiling light', 'Velora Ceiling Lamp'], ['plant pot', 'Distressed Planter'], ['plant pot', 'BWH Eco Pot'], ['tarot cards', 'Rider Waite Tarot Deck']]) assert.equal(matchOf(n, t).strength, 'strong', `${n}: ${t}`);
  for (const [n, t] of [['vinyl record cleaner', 'Daft Punk - Discovery (Vinyl LP)'], ['floor light', 'Velora Ceiling Lamp'], ['cooking pot', 'Distressed Planter'], ['business cards', 'Rider Waite Tarot Deck'], ['perfume', 'Love in Rome'], ['cologne', 'Valentino Donna Intense for Women EDP']]) assert.equal(matchOf(n, t).strength, 'weak', `${n}: ${t}`);
  assert.equal(matchOf('air fryer', 'Air Fryer Liners, 100 pack').strength, 'strong', 'no guess beyond the stated words');
  assert.equal(matchOf('vacuum', 'Vacuumed storage bags').strength, 'weak', 'a word, not a part of one');
  assert.ok(DECIDE_CHECK.rule.includes('never guessed'));
});
await proof('asked for real, a pick of another kind gives way to one of the asked kind among the same offers', async () => {
  const { sea } = seaWith(), r = await sea.ask({ need: 'e-reader', kind: 'merchant', compact: true, fresh: 1 }, { ip: '203.0.113.5' });
  assert.equal(r.decision.pick.title, 'Clara Colour E-Reader 6 inch'); assert.equal(r.decision.match.strength, 'strong');
  assert.equal(r.decision.check_price, `${BASE}/deal?url=${encodeURIComponent('https://ink.example/products/clara-colour')}`);
  assert.ok(!r.decision.say.text.startsWith('No clear match'));
  assert.equal(r.steps.pay.checkout, r.decision.pick.checkout, 'the steps belong to the pick');
  backedText(r.decision);
});
await proof('with no offer of the asked kind the pick stays, weak, and the sentence says so first', async () => {
  const flat = await createFlow({ kv: memoryKv(), route: async () => [], entryOf: async () => null, log: () => {}, shop: null, shopAll: async () => [{ ...shelf['e-reader'][0] }], profile: `${BASE}/ucp/agent.json` });
  const r = await flat.ask({ need: 'e-reader', kind: 'merchant', compact: true, fresh: 1 }, { ip: '203.0.113.6' });
  assert.match(r.decision.pick.title, /Me Reader Jr/); assert.equal(r.decision.match.strength, 'weak');
  assert.match(r.decision.say.text, /^No clear match for 'e-reader'/);
  assert.equal(r.decision.check_price, `${BASE}/deal?url=${encodeURIComponent('https://atx.example/products/me-reader-jr')}`, 'no utm_ and no _gsid in the check');
});

console.log('cond');
await proof('the condition is read from the title or the link, never new by guess', async () => {
  assert.equal(conditionOf({ title: 'Speaker', url: 'https://s.example/products/speaker-certified-refurbished' }), 'refurbished');
  assert.equal(conditionOf({ title: 'Pre-Owned Camera' }), 'used'); assert.equal(conditionOf({ title: 'Open-Box Headphones' }), 'open_box');
  assert.equal(conditionOf({ title: 'Renewed Phone' }), 'refurbished');
  assert.equal(conditionOf({ title: 'Waterproof Bluetooth Speaker', url: 'https://s.example/products/waterproof' }), 'unknown');
  const { sea } = seaWith(), r = await sea.ask({ need: 'bluetooth speaker', kind: 'merchant', compact: true, fresh: 1 }, { ip: '203.0.113.7' });
  assert.notEqual(r.decision.pick.title, 'Hard Travel Case for Bluetooth Speaker', 'the case gave way');
  assert.equal(r.decision.pick.title, 'Waterproof Bluetooth Speaker', 'a refurbished offer never stands before a new-looking one of the same kind the need did not ask refurbished');
  const refurb = r.decision.elsewhere.find((o) => /refurbished/.test(o.title));
  assert.equal(refurb?.condition, 'refurbished'); assert.match(r.decision.say.text, /Cheaper at Second Life: 24\.97 USD \(refurbished\)/);
  const router = await seaWith().sea.ask({ need: 'wifi router', kind: 'merchant', compact: true, fresh: 1 }, { ip: '203.0.113.18' });
  assert.equal(router.decision.pick.title, 'Mesh WiFi Router AX3000', 'a renewed pick of the asked kind gives way to a new-looking one');
  assert.equal(router.decision.elsewhere[0]?.condition, 'refurbished'); backedText(router.decision);
  const renewed = await seaWith().sea.ask({ need: 'renewed wifi router', kind: 'merchant', compact: true, fresh: 1 }, { ip: '203.0.113.19' });
  if (renewed.decision?.pick) assert.equal(renewed.decision.pick.title, 'Mesh WiFi Router AX3000 (Renewed)', 'unless the need asks for it');
  const asked = await seaWith().sea.ask({ need: 'refurbished bluetooth speaker', kind: 'merchant', compact: true, fresh: 1 }, { ip: '203.0.113.17' });
  if (asked.decision?.pick) assert.notEqual(asked.decision.pick.title, 'Hard Travel Case for Bluetooth Speaker');
  const only = checkedDecision({ decision: { pick: { title: 'Speaker, certified refurbished', price: 20, currency: 'USD', store: 'S', url: 'https://s.example/products/sp-certified-refurbished' }, why: [] } }, { base: BASE, need: 'speaker' }).decision;
  assert.equal(only.condition, 'refurbished'); assert.match(only.say.text, /^Speaker, certified refurbished at S: 20 USD/, 'the condition is said once when the title says it');
  const plain = checkedDecision({ decision: { pick: { title: 'Speaker', price: 20, currency: 'USD', store: 'S', url: 'https://s.example/products/sp-renewed' }, why: [] } }, { base: BASE, need: 'speaker' }).decision;
  assert.match(plain.say.text, /^Speaker, refurbished at S: 20 USD/, 'and named when only the link says it');
  assert.ok(r.decision.elsewhere.every((o) => o.condition !== 'new'), 'new is never written without a word for it');
  backedText(r.decision);
});

console.log('backed');
const fastSnap = (need, extra = {}) => ({ t: ago(30), need, title: 'Roborock Q7 M5+ Robot Vacuum', store: 'Roborock US', price: 199.99, currency: 'USD', url: 'https://us.roborock.example/products/q7m5?utm_source=shopify&_gsid=z', min: 119.99, offers: 4, ...extra });
await proof('a lower price in the fast reasons whose offer was kept stands in elsewhere, and the sentence names it', async () => {
  const { kv, sea } = seaWith(), need = 'robot vacuum';
  await kv.set(`tide:${slugOf(need)}`, fastSnap(need, { cheap: { title: 'Roborock Q5 Robot Vacuum', store: 'Vac Outlet', price: 119.99, currency: 'USD', url: 'https://vac.example/products/q5' } }), 86400);
  const r = await sea.ask({ need, compact: true }, { ip: '203.0.113.8' });
  assert.equal(r.fast, true); assert.equal(r.decision.unbacked, undefined);
  assert.equal(r.decision.elsewhere.length, 1); assert.equal(r.decision.elsewhere[0].price, 119.99); assert.equal(r.decision.elsewhere[0].check_price, `${BASE}/deal?url=${encodeURIComponent('https://vac.example/products/q5')}`);
  assert.match(r.decision.say.text, /Cheaper at Vac Outlet: 119\.99 USD/); assert.equal(r.decision.compared.stores, 1);
  assert.ok(r.decision.say.text.length <= DECIDE_CHECK.sayMax); backedText(r.decision);
});
await proof('without that offer the reason stays as it was, unbacked is true and the sentence says the price is of an item not listed', async () => {
  const { kv, sea } = seaWith(), need = 'robot vacuum';
  await kv.set(`tide:${slugOf(need)}`, fastSnap(need), 86400);
  const r = await sea.ask({ need, compact: true }, { ip: '203.0.113.9' });
  assert.equal(r.decision.unbacked, true); assert.deepEqual(r.decision.elsewhere, []);
  assert.ok(r.decision.why.includes('lowest price seen then: 119.99 USD'), 'the old reason is kept byte for byte');
  assert.match(r.decision.say.text, /A lower price \(119\.99 USD\) was seen for an item not listed here\./);
  assert.doesNotMatch(r.decision.say.text, /Cheaper at/); assert.ok(r.decision.say.text.length <= DECIDE_CHECK.sayMax);
  assert.equal(r.decision.check_price, `${BASE}/deal?url=${encodeURIComponent('https://us.roborock.example/products/q7m5')}`);
  assert.equal(r.decision.compared.how, 'fast lane: one reading of the store catalogs'); backedText(r.decision);
});
await proof('a kept offer at another price than the reason names does not back it', async () => {
  const out = { decision: { pick: { title: 'Robot Vacuum X', price: 199.99, currency: 'USD', store: 'A', url: 'https://a.example/products/x' }, why: ['lowest price seen then: 119.99 USD'], asOf: ago(5) } };
  const d = checkedDecision(out, { base: BASE, need: 'robot vacuum', fast: true, cheap: { title: 'Robot Vacuum Y', price: 150, currency: 'USD', store: 'B', url: 'https://b.example/products/y' } }).decision;
  assert.equal(d.unbacked, true); assert.deepEqual(d.elsewhere, []);
});

console.log('whole');
// 3.96.1: a store's name as long as a page title made the sentence of 29 Nov 2026 end in the middle of a word
const LONG_STORE = 'Buy Books Online | Online Bookstore for Kids, Teens and Adults';
await proof('a long store name, a weak pick and an unbacked price: the sentence fits and ends with its last words', async () => {
  const out = { decision: { pick: { title: shelf['e-reader'][0].title, price: 39.98, currency: 'USD', store: LONG_STORE, url: 'https://atx.example/products/me-reader-jr?utm_source=shopify' }, why: ['lowest price seen then: 19.99 USD'], asOf: ago(30) } };
  const d = checkedDecision(out, { base: BASE, need: 'e-reader', fast: true }).decision, t = d.say.text;
  assert.ok(LONG_STORE.length >= 60); assert.ok(t.length <= DECIDE_CHECK.sayMax, `${t.length}: ${t}`);
  assert.ok(t.endsWith(' Nobody pays for a place.'), t);
  assert.match(t, /^No clear match for 'e-reader'/); assert.match(t, /A lower price \(19\.99 USD\) was seen for an item not listed here\./);
  assert.match(t, / at Buy Books Online \| Onli…: 39\.98 USD/, 'the store\'s name shortened to 24 characters');
  assert.doesNotMatch(t, /No other store was compared/, 'the spare sentence gave way first');
  assert.ok(d.check_price, 'the free check stays in the answer when its pointer gives way'); backedText(d);
});
await proof('a short answer keeps every sentence, and even an absurdly long one never ends in the middle of a word', async () => {
  const short = checkedDecision({ decision: { pick: { title: 'Robot Vacuum X', price: 199.99, currency: 'USD', store: 'A', url: 'https://a.example/products/x' }, why: [], asOf: ago(5) } }, { base: BASE, need: 'robot vacuum' }).decision.say.text;
  assert.match(short, /No other store was compared in this answer\. Compare free before you buy: https:\/\/mare\.test\/deal\?url=/); assert.ok(short.endsWith(' Nobody pays for a place.'));
  const big = checkedDecision({ decision: { pick: { title: 'X'.repeat(300), price: 123456.78, currency: 'USD', store: 'S'.repeat(200), url: 'https://a.example/products/x' },
    cheapest: { title: 'Y'.repeat(200), price: 1.5, currency: 'USD', store: 'T'.repeat(200), url: 'https://b.example/products/y-renewed' }, why: [], asOf: ago(5) } }, { base: BASE, need: `${'n'.repeat(60)} gadget` }).decision.say.text;
  assert.ok(big.length <= DECIDE_CHECK.sayMax, String(big.length)); assert.ok(big.endsWith(' Nobody pays for a place.'), big);
  for (const store of ['S', 'S'.repeat(30), LONG_STORE, 'S'.repeat(90)]) for (const need of ['e-reader', 'robot vacuum', `${'w'.repeat(50)} item`]) {
    const t = checkedDecision({ decision: { pick: { title: `${'Title '.repeat(20)}`, price: 49.5, currency: 'EUR', store, url: 'https://s.example/products/t-open-box' }, why: ['lowest price seen then: 9.5 EUR'], asOf: ago(5) } }, { base: BASE, need, fast: true }).decision.say.text;
    assert.ok(t.length <= DECIDE_CHECK.sayMax && t.endsWith(' Nobody pays for a place.'), `${store.length}/${need}: ${t}`);
  }
});

console.log('same');
await proof('every field the decision had stays as it was; the check only adds', async () => {
  const out = { ask: { id: 'x' }, decision: { pick: { title: 'Robot Vacuum X', price: 199.99, currency: 'USD', store: 'A', url: 'https://a.example/products/x' }, rule: 'r', why: ['w1', 'lowest price seen then: 119.99 USD'], asOf: ago(5), minutes: 5 }, steps: { pay: { checkout: 'c' } } };
  const before = JSON.stringify(out), r = checkedDecision(out, { base: BASE, need: 'robot vacuum', fast: true });
  assert.equal(JSON.stringify(out), before, 'the answer given in is not changed');
  for (const k of Object.keys(out.decision)) assert.deepEqual(r.decision[k], out.decision[k], k);
  assert.deepEqual(r.steps, out.steps); assert.deepEqual(r.ask, out.ask);
  for (const k of ['check_price', 'compared', 'elsewhere', 'match', 'condition', 'say', 'check_rule']) assert.ok(k in r.decision, k);
  assert.equal(checkedDecision({ decision: { pick: null } }, { base: BASE }).decision.pick, null, 'no pick, nothing added');
});

console.log('door');
await proof('through the node: GET /decide carries the check, and a person from ChatGPT\'s answer arrives at the door decide', async () => {
  const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { immune } = await imp('immune.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'mare-decidecheck-')), file = join(dir, 'sea.tsv');
  try {
    writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
    const db = createMem({ file, base: BASE }), kv = memoryKv(), cfg = { base: BASE, kv, ledger: createLedger({}), pay: payConfig({}), site: { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } }, openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
    const call = async (path, headers = {}, ip = '198.51.100.20') => { const res = await core.handle(new Request(BASE + path, { headers: { 'x-forwarded-for': ip, ...headers } }), db, cfg); const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {} return { status: res.status, text, j }; };
    await call('/stats', { 'user-agent': 'curl/8.5.0' }); immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
    await kv.set(`tide:${slugOf('robot vacuum')}`, fastSnap('robot vacuum'), 86400);
    const r = await call('/decide?need=robot%20vacuum', { 'user-agent': 'curl/8.5.0', accept: 'application/json' });
    assert.equal(r.status, 200); assert.equal(r.j.fast, true);
    assert.match(r.j.decision.check_price, /\/deal\?url=https%3A%2F%2Fus\.roborock\.example%2Fproducts%2Fq7m5$/); assert.ok(r.j.decision.say?.text); assert.equal(r.j.decision.unbacked, true);
    const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
    await call('/decide?need=robot%20vacuum&utm_source=chatgpt.com', { accept: 'text/html,application/xhtml+xml', 'user-agent': CHROME, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', 'sec-fetch-site': 'cross-site', 'upgrade-insecure-requests': '1' }, '198.51.100.21');
    const f = (await call('/funnel.json', { accept: 'application/json', 'user-agent': 'curl/8.5.0' }, '127.0.0.1')).j;
    assert.equal(Number(f?.arrivals?.today?.chatgpt?.decide) || 0, 1, JSON.stringify(f?.arrivals?.today));
  } finally { try { rmSync(dir, { recursive: true, force: true }); } catch {} }
});

console.log('fresh');
// 3.97: on 29 Nov 2026 the fast lane answered from readings five to six hours old and did not say so
const LEAD3 = 'Read 3 hours ago; prices may have moved. Check now, free: check_price. ';
await proof('a fast answer read three hours ago says so first, ends whole, and its reasons stay as they were', async () => {
  const { kv, sea } = seaWith(), need = 'robot vacuum';
  await kv.set(`tide:${slugOf(need)}`, fastSnap(need, { t: ago(180) }), 86400);
  const r = await sea.ask({ need, compact: true }, { ip: '203.0.113.30' }), d = r.decision, t = d.say.text;
  assert.equal(r.fast, true); assert.equal(d.stale, true); assert.equal(d.stale_rule, FRESH.rule);
  assert.ok(t.startsWith(LEAD3), t); assert.ok(t.length <= DECIDE_CHECK.sayMax && t.endsWith(' Nobody pays for a place.'), t);
  assert.doesNotMatch(t, /Compare free before you buy/, 'the free check is said once, at the start');
  assert.deepEqual(d.why, ['read 180 minutes ago at the store\'s own catalog', 'lowest price seen then: 119.99 USD'], 'the reasons byte for byte');
  assert.equal(d.minutes, 180); assert.ok(d.check_price); backedText(d, [3]);
  assert.equal(Number(await kv.get(`decide:stale:${new Date().toISOString().slice(0, 10)}`)), 1, 'the stale answer is counted for the day');
  const t2 = (await sea.tides({})).fast_lane; assert.equal(t2.stale_served_today, 1); assert.equal(t2.hot, 1); assert.equal(t2.ahead_until, FRESH.until);
});
await proof('30 minutes and exactly 120 minutes old say nothing; 121 minutes say two hours; a live answer is never stale', async () => {
  for (const [min, word] of [[30, null], [120, null], [121, 'Read 2 hours ago'], [479, 'Read 8 hours ago']]) {
    const out = { decision: { pick: { title: 'Robot Vacuum X', price: 199.99, currency: 'USD', store: 'A', url: 'https://a.example/products/x' }, why: [`read ${min} minutes ago at the store's own catalog`], asOf: ago(min) } };
    const d = checkedDecision(out, { base: BASE, need: 'robot vacuum', fast: true, checkedAt: ago(min), minutes: min }).decision;
    if (word) { assert.equal(d.stale, true, String(min)); assert.ok(d.say.text.startsWith(`${word}; prices may have moved.`), d.say.text); }
    else { assert.equal(d.stale, undefined, String(min)); assert.doesNotMatch(d.say.text, /^Read /); assert.match(d.say.text, /Compare free before you buy/); }
  }
  const live = checkedDecision({ decision: { pick: { title: 'Robot Vacuum X', price: 199.99, currency: 'USD', store: 'A', url: 'https://a.example/products/x' }, why: [] } }, { base: BASE, need: 'robot vacuum', minutes: 600 }).decision;
  assert.equal(live.stale, undefined, 'asked the stores now: never stale'); assert.equal(staleOf(undefined), null);
});
await proof('a stale reading with a long store name, a weak pick and an unbacked price still fits and ends whole', async () => {
  for (const store of ['S', LONG_STORE, 'S'.repeat(90)]) for (const min of [121, 300, 470]) {
    const out = { decision: { pick: { title: shelf['e-reader'][0].title, price: 39.98, currency: 'USD', store, url: 'https://atx.example/products/me-reader-jr' }, why: ['lowest price seen then: 19.99 USD'], asOf: ago(min) } };
    const d = checkedDecision(out, { base: BASE, need: 'e-reader', fast: true, minutes: min }).decision, t = d.say.text;
    assert.ok(t.length <= DECIDE_CHECK.sayMax && t.endsWith(' Nobody pays for a place.'), `${store.length}/${min}: ${t}`);
    assert.ok(t.startsWith(`Read ${Math.round(min / 60)} hours ago; prices may have moved. Check now, free: check_price. No clear match`), t);
  }
});
await proof('a stale weak pick with an unbacked price says the lower price whole, without the time of the reading (3.99.1)', async () => {
  for (const store of ['S', LONG_STORE, 'S'.repeat(90)]) for (const min of [121, 300, 440, 470]) {
    const out = { decision: { pick: { title: shelf['e-reader'][0].title, price: 39.98, currency: 'USD', store, url: 'https://atx.example/products/me-reader-jr' }, why: ['lowest price seen then: 19.99 USD'], asOf: ago(min) } };
    const d = checkedDecision(out, { base: BASE, need: 'e-reader', fast: true, minutes: min }).decision, t = d.say.text;
    assert.ok(t.length <= DECIDE_CHECK.sayMax && t.endsWith(' Nobody pays for a place.'), `${store.length}/${min}: ${t}`);
    assert.ok(t.includes('A lower price (19.99 USD) was seen for an item not listed here.'), `${store.length}/${min}: ${t}`);
    assert.doesNotMatch(t, / UTC\./, 'the age is said at the start, the time of the reading not again');
    assert.match(t, /check_price\. No clear match(;| for 'e-reader')/); assert.ok(d.say.checked_at, 'the time stays in the answer');
  }
  // when no step is short enough, what is too long is cut before the last words, never after (the rule of 3.96.1)
  const over = sayOf({ need: 'e-reader', pick: { title: 'T', price: 1, currency: 'USD', store: 'S' }, match: { strength: 'weak' }, condition: 'unknown', elsewhere: [],
    unbacked: null, check: null, checkedAt: null, fast: true, stale: { lead: `${'w'.repeat(300)} ` } });
  assert.ok(over.length <= DECIDE_CHECK.sayMax && over.endsWith(' Nobody pays for a place.'), over);
  const fresh = checkedDecision({ decision: { pick: { title: shelf['e-reader'][0].title, price: 39.98, currency: 'USD', store: 'S', url: 'https://atx.example/products/me-reader-jr' }, why: ['lowest price seen then: 19.99 USD'], asOf: ago(30) } }, { base: BASE, need: 'e-reader', fast: true, minutes: 30 }).decision;
  assert.match(fresh.say.text, /, read \d\d:\d\d UTC\./, 'a fresh answer still says when it was read'); assert.match(fresh.say.text, /^No clear match for 'e-reader'/);
});
await proof('a need /decide was asked for goes to the front of the hot list, in the current\'s own words; a need without a reading does not', async () => {
  const { kv, sea } = seaWith();
  await kv.set(`tide:${slugOf('robot vacuum')}`, fastSnap('robot vacuum'), 86400); await kv.set(`tide:${slugOf('e-reader')}`, fastSnap('e-reader', { title: 'Kobo Clara e-Reader' }), 86400);
  await sea.ask({ need: 'Robot Vacuum', compact: true }, { ip: '203.0.113.31' }); await sea.ask({ need: 'e-reader', compact: true }, { ip: '203.0.113.31' });
  await sea.ask({ need: 'Robot Vacuum', compact: true }, { ip: '203.0.113.31' }); await sea.ask({ need: 'flux capacitor deluxe', compact: true }, { ip: '203.0.113.31' });
  assert.deepEqual(await kv.get('tide:hot'), ['robot vacuum', 'e-reader']);
});
// a stated clock: Date and Date.now say 29 Nov 2026, 12:00 UTC (or the given time) while `fn` runs
const atClock = async (iso, fn) => { const Real = Date, at = Real.parse(iso); globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [at])); } static now() { return at; } };
  try { return await fn(); } finally { globalThis.Date = Real; } };
await proof('on a stated clock the tide asks the two oldest hot needs older than 90 minutes first; not with too little memory, not after 30 Nov', async () => {
  const NOW = '2026-11-29T12:00:00.000Z', minus = (m) => new Date(Date.parse(NOW) - m * 60e3).toISOString();
  const run = async (iso, mb) => atClock(iso, async () => {
    const kv = memoryKv(), sea = createFlow({ kv, route: async () => [], entryOf: async () => null, log: () => {}, shop: null, shopAll, profile: `${BASE}/ucp/agent.json`, freeMB: () => mb });
    for (const [need, m] of [['robot vacuum', 200], ['e-reader', 300], ['bluetooth speaker', 100], ['wireless earbuds', 30]]) await kv.set(`tide:${slugOf(need)}`, { ...fastSnap(need), t: minus(m) }, 86400);
    await kv.set('tide:hot', ['wireless earbuds', 'bluetooth speaker', 'robot vacuum', 'e-reader'], 86400);
    return (await sea.tide({}, { ip: 'tide' })).refreshed.map((x) => x.slug);
  });
  const first = await run(NOW, 2000);
  assert.deepEqual(first.slice(0, 2), [slugOf('e-reader'), slugOf('robot vacuum')], first.join(','));
  assert.ok(!first.includes(slugOf('wireless earbuds')) || first.indexOf(slugOf('wireless earbuds')) > 1, 'a fresh hot need does not ride ahead');
  const tight = await run(NOW, 500); assert.ok(!tight.slice(0, 2).includes(slugOf('e-reader')), `800 MB or less: nothing ahead (${tight.join(',')})`);
  const later = await run('2026-12-01T12:00:00.000Z', 2000); assert.ok(!later.slice(0, 2).includes(slugOf('e-reader')), `after 30 Nov: nothing ahead (${later.join(',')})`);
  assert.equal(aheadOn('2026-11-30', 801), true); assert.equal(aheadOn('2026-12-01', 4000), false); assert.equal(aheadOn('2026-11-29', NaN), false);
  assert.deepEqual(hotPick(['a', 'b'], { a: { t: minus(91) }, b: { t: minus(89) } }, Date.parse(NOW)), ['a']);
});

console.log('told');
await proof('llms.txt says what the decision carries; package.json runs this proof', async () => {
  const llms = readFileSync(join(ROOT, 'site/llms.txt'), 'utf8');
  for (const w of ['The decision checks itself (since 3.95)', 'check_price', 'unbacked: true', 'say.text', 'Nobody pays for a place.', 'The fast lane says its age (since 3.97)', 'stale: true']) assert.ok(llms.includes(w), w);
  assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:decidecheck'], 'node tools/decidecheck-proof.mjs');
});

console.log(`\n${passed} passed, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['the words of another kind of item not read', 'node/decidecheck.mjs', "const strength = found.length && !other.length ? 'strong' : 'weak';", "const strength = found.length ? 'strong' : 'weak';"],
    ['headphones looked for by the names of earbuds', 'node/decidecheck.mjs', '(/\\s/.test(x) ? pattern(x).test(n) : kernOf(x) === kern)', 'kernOf(x) === kern'],
    ['no name for a vinyl record but the word itself', 'node/decidecheck.mjs', "'vinyl record': ['vinyl', 'lp']", "'vinyl record': ['gramophone record']"],
    ['a name of two words read for another thing that carries it', 'node/decidecheck.mjs', 'is = (x) => kernOf(x) === kern && says(x);', 'is = says;'],
    ['the main word no longer counted under a name of two words', 'node/decidecheck.mjs', '(/\\s/.test(s[0]) && is(s[0]) ? [kern] : [])', '[]'],
    ['the need matched as a part of a word', 'node/decidecheck.mjs', "return parts.length ? new RegExp(` ${parts.join(' ?')}(s|es)? `) : null;", "return parts.length ? new RegExp(parts.join(' ?')) : null;"],
    ['the link kept with what it carries for a campaign', 'node/decidecheck.mjs', "return `https://${host}${x.pathname}${/^\\d{1,20}$/.test(v || '') ? `?variant=${v}` : ''}`;", 'return `https://${host}${x.pathname}${x.search}`;'],
    ['a cart or checkout link taken as a product page', 'node/decidecheck.mjs', "if (!/^\\/(?:[a-z]{2}(?:-[a-z]{2})?\\/)?(?:collections\\/[^/]+\\/)?products\\/[^/]+\\/?$/i.test(x.pathname)) return null;", ''],
    ['new guessed when nothing says it', 'node/decidecheck.mjs', "  return 'unknown';\n}", "  return 'new';\n}"],
    ['a lower price without its offer not said', 'node/decidecheck.mjs', 'const unbacked = low && !backed ? low : null;', 'const unbacked = null;'],
    ['any kept offer taken as backing the reason', 'node/decidecheck.mjs', '(!low || cheap.price === low.price)', 'true'],
    ['a weak pick never giving way', 'node/flow.mjs', 'if (strong) { const again', 'if (false) { const again'],
    ['a refurbished pick kept before a new-looking one', 'node/decidecheck.mjs', "const condOk = asksUsed || conditionOf(pick) === 'unknown';", 'const condOk = true;'],
    ['the fast lane without its check', 'node/flow.mjs', 'decision: checked.decision, steps, live:', 'decision: fastOut.decision, steps, live:'],
    ['the door decide not counted', 'node/arrivals.mjs', "  if (p === '/decide') return 'decide';\n", ''],
    ['the sentence left out of llms.txt', 'site/llms.txt', 'The decision checks itself (since 3.95)', 'The decision'],
    ['the sentence cut after its last words again (before 3.96.1)', 'node/decidecheck.mjs', 'return `${clip(body(steps[steps.length - 1]), DECIDE_CHECK.sayMax - END.length)}${END}`;', 'return `${body(steps[steps.length - 1])}${END}`.slice(0, DECIDE_CHECK.sayMax);'],
    ['the store\'s name never shortened', 'node/decidecheck.mjs', "at ${clip(pick.store || 'the store', s)}:", "at ${clip(pick.store || 'the store', 40)}:"],
    ['the spare sentence never giving way', 'node/decidecheck.mjs', "const spare = !cheaper && !elsewhere.length && (Boolean(unbacked) || match.strength === 'weak');", 'const spare = false;'],
    ['an old reading not said (before 3.97)', 'node/decidecheck.mjs', 'const stale = fast ? staleOf(minutes) : null;', 'const stale = null;'],
    ['stale only past eight hours', 'node/freshlane.mjs', 'Number(minutes) <= FRESH.staleMin) return null;', 'Number(minutes) <= 480) return null;'],
    ['the reasons changed by the hint', 'node/decidecheck.mjs', '...(stale ? { stale: true, stale_rule: FRESH.rule } : {})', '...(stale ? { stale: true, stale_rule: FRESH.rule, why: [stale.lead] } : {})'],
    ['the stale answer not counted', 'node/flow.mjs', "if (checked.decision?.stale) await update(`decide:stale:", "if (false) await update(`decide:stale:"],
    ['the hot list never written', 'node/flow.mjs', "if (hot[0] !== snap.need) await kv.set('tide:hot', hotAdd(hot, snap.need), 2 * DAY);", ''],
    ['the caller\'s own words in the hot list', 'node/flow.mjs', 'hotAdd(hot, snap.need)', 'hotAdd(hot, need)'],
    ['hot needs never ahead in the tide', 'node/eco.mjs', 'for (const n of hotPick(hot, snaps, Date.now())) if (!pick.includes(n)) pick.push(n);', ''],
    ['the tide ahead with too little memory', 'node/freshlane.mjs', ' && Number.isFinite(freeMB) && freeMB > FRESH.freeMB;', ';'],
    ['a fresh hot need ahead too', 'node/freshlane.mjs', '.filter(({ s }) => s?.t && age(s) > FRESH.hotMin)', '.filter(({ s }) => s?.t)'],
    ['the time of a stale reading said again (before 3.99.1)', 'node/decidecheck.mjs', "const readAt = at && !stale ? `, read ${at}` : '';", "const readAt = at ? `, read ${at}` : '';"],
    ['the need never given way in the lead (before 3.99.1)', 'node/decidecheck.mjs', "{ n: 16, s: 24, said: !spare, compare: false, k: 0 }];", "{ n: 16, s: 24, said: !spare, compare: false, k: 20 }];"],
    ['the age left out of llms.txt', 'site/llms.txt', 'The fast lane says its age (since 3.97)', 'The fast lane'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-decidecheck-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/decidecheck-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
