// Mare Liberum · proof of the listings (since 3.287): a program that buys sends the example a door names in its own listing, word for word. So that example has to lead somewhere.
// Read on 31 December 2026, by sending every listed door its own example over its free way: the pack asked docs.example.com, which does not exist (422); the ten customers asked for example.com/pricing (404);
// the price check, the seller look and the task look asked for a shop, a seller and a task that nobody has; and the site check promised a list of fixes that the paid answer did not hold.
//   places   no example names a place that is made up: a name under example.com, a page of it that is not there, an id of zeros
//   fields   what the example of the site check shows is what the paid answer holds
//   knocks   a door that a catalogue names with POST is opened with POST; one that no catalogue names is only ever asked with GET
// Runs without the network: node tools/listing-proof.mjs   (exit code 1 when a proof fails). The same against the living sea: node tools/as-a-buyer.mjs
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { SMALL_DOORS } from '../node/smallroutes.mjs';
import { doorBazaar, centRun, SHELF } from '../node/cents.mjs';
import { packBazaar } from '../node/packpay.mjs';
import { dealBazaar } from '../node/deal.mjs';
import { checkBazaar, fixesIn } from '../node/checkpay.mjs';
import { readBazaar } from '../node/readpay.mjs';
import { grab } from '../node/check.mjs';

let passed = 0, failed = 0; const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const BASE = 'https://mareliberum.dev', LISTED = [...SMALL_DOORS.map((d) => [d.path, doorBazaar(d)]), ['/x402/pack', packBazaar(BASE)], ['/x402/deal', dealBazaar(BASE)], ['/x402/check', checkBazaar(BASE)], ['/x402/read', readBazaar(BASE)]];
const inputOf = (b) => JSON.stringify(b.info.input.queryParams || b.info.input.body);
// example.com and example.org answer with one page each; everything else that carries the word is made up
const madeUp = (s) => /\b[\w-]+\.example\.(?:com|org|net)\b/i.test(s) || /\bexample\.(?:com|org|net)\/[\w-]/i.test(s) || /\.example\b/i.test(s) || /0x0{40,}/.test(s) || /"site":"example\.com","match"/.test(s);

await proof(`no example of the ${LISTED.length} listed doors names a made-up place`, () => { assert.ok(LISTED.length >= 28); for (const [path, b] of LISTED) assert.ok(!madeUp(inputOf(b)), `${path}: ${inputOf(b)}`); });
await proof('the examples that stood here until 3.286 are all caught by that rule', () => {
  for (const s of ['{"url":"https://docs.example.com/api/"}', '{"url":"https://shop.example.com/products/trail-runner-3"}', '{"host":"api.example.com"}', '{"url":"https://example.com/pricing"}', '{"site":"example.com","match":"/products/"}', `{"task":"https://taskmarket.dev/tasks/0x${'0'.repeat(64)}"}`]) assert.ok(madeUp(s), s);
  for (const s of ['{"url":"https://example.com/"}', '{"urls":["https://example.com/","https://example.org/"]}', '{"site":"example.com"}']) assert.ok(!madeUp(s), s);
});
await proof('the site check: the fixes stand under the name the listing promises, the most points first, and the example is made the same way', () => {
  const parts = [{ key: 'a', max: 10, got: 5, ok: false, fix: 'second' }, { key: 'b', max: 25, got: 25, ok: true, fix: null }, { key: 'c', max: 20, got: 0, ok: false, fix: 'first' }, { key: 'd', max: 5, got: 0, ok: false, fix: null }];
  assert.deepEqual(fixesIn(parts), ['first', 'second']); assert.deepEqual(fixesIn(null), []); const x = checkBazaar(BASE).info.output.example; assert.ok(Array.isArray(x.parts)); assert.deepEqual(x.fixes, fixesIn(x.parts));
});
await proof('a seller: a door the catalogue names with POST is opened with POST, one it names with GET or not at all with GET', async () => {
  const seller = SHELF.find((d) => d.id === 'seller'), terms = Buffer.from(JSON.stringify({ x402Version: 2, accepts: [{ scheme: 'exact', network: 'eip155:8453', amount: '7000', payTo: `0x${'1'.repeat(40)}` }] })).toString('base64'), at = 'https://api.example.org/search'; let asked = [];
  const hands = (doors) => ({ base: BASE, sellers: () => null, who: async () => null, doors: async () => ({ doors }), open: async (u, o = {}) => { asked.push([u, o.method || 'GET']); return o.method === 'POST' ? { status: 402, required: terms } : { status: 405, text: '' }; } });
  const a = await centRun(seller, { host: 'api.example.org' }, hands([{ address: at, method: 'POST', price_usd: 0.007 }])); assert.deepEqual(asked, [[at, 'POST']]); assert.equal(a.door.opens, true); assert.equal(a.door.method, 'POST'); assert.equal(a.door.price_usd, 0.007); assert.match(a.says, /opens and asks \$0\.007/);
  for (const doors of [[{ address: at, method: 'GET' }], [{ address: at }], [{ address: at, method: 'DELETE' }]]) { asked = []; const b = await centRun(seller, { host: 'api.example.org' }, hands(doors)); assert.deepEqual(asked, [[at, 'GET']]); assert.equal(b.door.opens, false); assert.match(b.says, /another method than GET/); }
  asked = []; await centRun(seller, { host: 'https://api.example.org/other' }, hands([{ address: at, method: 'POST' }])); assert.deepEqual(asked, [['https://api.example.org/other', 'GET']], 'an address no catalogue names is never sent a POST');
});
await proof('the knock itself: an empty JSON body, no redirect followed, the terms read out of the header; without a body it stays a GET', async () => {
  const was = globalThis.fetch, seen = []; try {
    globalThis.fetch = async (u, o) => { seen.push([String(u), o.method || 'GET', o.body ?? null, o.headers['content-type'] || null]); return /moved/.test(u) ? new Response('', { status: 307, headers: { location: 'https://elsewhere.example.org/' } }) : new Response('{}', { status: 402, headers: { 'payment-required': 'dGVybXM=' } }); };
    const r = await grab('https://api.example.org/search', { accept: '*/*', body: '{}' }); assert.deepEqual([r.status, r.required], [402, 'dGVybXM=']); const m = await grab('https://api.example.org/moved', { accept: '*/*', body: '{}' }); assert.equal(m.status, 307); await grab('https://api.example.org/search', { accept: '*/*' });
    assert.deepEqual(seen, [['https://api.example.org/search', 'POST', '{}', 'application/json'], ['https://api.example.org/moved', 'POST', '{}', 'application/json'], ['https://api.example.org/search', 'GET', null, null]]);
  } finally { globalThis.fetch = was; }
});
console.log(failed ? `${failed} of ${passed + failed} proofs failed` : `all ${passed} proofs hold`); process.exit(failed ? 1 : 0);
