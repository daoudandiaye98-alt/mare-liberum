// Mare Liberum · proof of what the catalogues of paying agents read and learn (node/readpay.mjs, node/pay.mjs, deploy/mare-cdp.ts), since 3.269
//   length    no sold door describes itself in more than 500 characters: Coinbase's facilitator refuses to verify and settle a payment whose description is longer
//   free      (since 3.272) the words a catalogue carries and the answer with the price name one plain address where the same is free, and it answers without a payment
//   callable  the 402 of a method describes a call with that method, its example fits its own schema, and ten addresses go through a call built from the schema alone
//   learned   the facilitator is told what the door says of itself, not what the buyer sent along
//   coinbase  with a key in the relay Coinbase verifies and settles; without one, or when it gives no yes, the facilitator of before decides; who verified settles
//   relay     the bearer is the one of Coinbase's own library; nothing goes through but USDC on Base, exact, to the wallet of the sea, at most a dollar
// Negative controls at the end. No network. node tools/catalog-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPublicKey, generateKeyPairSync, randomBytes, verify } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, ROOT, BASE } from './omega-kit.mjs';
process.env.MARE_X402_FACILITATOR = 'https://house.facilitator.test';
const P = await import('../node/pay.mjs'), { READPAY } = await import('../node/readpay.mjs'), PAYER = '0x2222222222222222222222222222222222222222', LONG = '<p>' + 'The words of a public page. '.repeat(30) + '</p>';
const seen = []; let relay = () => ({ ready: false, why: 'no key yet' }), house = (k) => (k === 'verify' ? { isValid: true, payer: PAYER } : { success: true, transaction: `0x${randomBytes(32).toString('hex')}`, network: 'eip155:8453', payer: PAYER });
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
noNetwork(async (u, o) => { const { hostname: h, pathname: p } = new URL(u);
  if (h === 'house.facilitator.test') { const k = p.slice(1); seen.push(['house', k, JSON.parse(o.body)]); return json(house(k)); } if (h === 'db.example.org') { const b = JSON.parse(o.body); seen.push(['cdp', b.action, b.body, b.secret]); const r = relay(b.action); return json(r, r.status || 200); }
  if (p === '/robots.txt') return new Response('', { headers: { 'content-type': 'text/plain' } }); return h === 'example.org' ? (p === '/gone' ? new Response('x', { status: 404 }) : new Response(`<html><head><title>T${p}</title></head><body><main>${LONG}</main></body></html>`, { headers: { 'content-type': 'text/html' } })) : null; });
const pay = { ...P.payConfig(process.env), relay: { url: 'https://db.example.org', anon: 'anon', secret: 's'.repeat(40) } }, { ask, db } = await nodeOf({ cfg: { pay } }), DOORS = [['/x402/read', 'GET'], ['/x402/read', 'POST'], [READPAY.batch, 'POST'], ['/route', 'POST'], ['/x402/check', 'GET'], ['/x402/pack', 'GET'], ['/x402/deal', 'GET'], ['/reader/credit', 'POST']];
let n = 0; const net = () => `198.51.100.${++n}`, head = (r) => JSON.parse(Buffer.from(r.h.get('payment-required'), 'base64').toString('utf8')), page = (i) => `https://example.org/p${i}`;
const signed = (extra = {}) => ({ 'payment-signature': Buffer.from(JSON.stringify({ x402Version: 2, accepted: { scheme: 'exact', network: 'eip155:8453', amount: '10000', asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', payTo: pay.payTo }, payload: { signature: `0x${'ab'.repeat(65)}`, authorization: { from: PAYER, to: pay.payTo, value: '10000', validAfter: '0', validBefore: String(Math.floor(Date.now() / 1000) + 300), nonce: `0x${randomBytes(32).toString('hex')}` } }, ...extra })).toString('base64') });
// as much of JSON Schema as our own doors use
const fits = (v, s, at = 'input') => { if (s.const !== undefined) assert.equal(v, s.const, at); if (s.enum) assert.ok(s.enum.includes(v), at); if (s.type === 'object') { assert.equal(typeof v, 'object', at); for (const k of s.required || []) assert.ok(k in v, `${at}.${k}`); if (s.additionalProperties === false) for (const k of Object.keys(v)) assert.ok(k in (s.properties || {}), `${at}.${k} is not allowed`); for (const [k, x] of Object.entries(s.properties || {})) if (k in v) fits(v[k], x, `${at}.${k}`); } if (s.type === 'array') { assert.ok(Array.isArray(v), at); assert.ok(v.length >= (s.minItems || 0) && v.length <= (s.maxItems || 1e9), at); for (const x of v) fits(x, s.items || {}, `${at}[]`); } if (s.type === 'string') assert.equal(typeof v, 'string', at); };

say('length, callable');
await proof('every sold door: at most 500 characters, a name of at most 32, the method of its 402, an example that fits its own schema', async () => {
  for (const [p, method] of DOORS) { const r = await ask(p, { method, ip: net() }); assert.equal(r.s, 402, p); const t = head(r), b = t.extensions.bazaar; assert.ok(t.resource.description.length <= 500, `${p}: ${t.resource.description.length} characters`); assert.ok(t.resource.serviceName.length <= 32, p); assert.equal(t.resource.url, `${BASE}${p}`); assert.equal(b.info.input.method, method, `${method} ${p}`); fits(b.info.input, b.schema.properties.input, p); }
});
await proof('ten addresses go through a call built from the schema alone; the batch answers with a list also for one; what ten pages cost stands in the words', async () => {
  const t = head(await ask(READPAY.batch, { method: 'POST', ip: net() })), body = t.extensions.bazaar.schema.properties.input.properties.body, urls = Array.from({ length: body.properties.urls.maxItems }, (_, i) => page(i)); assert.equal(urls.length, 10); fits({ urls }, body); assert.match(t.resource.description, /0\.001 USDC per page/); for (const w of ['batch', 'extract', 'ten', 'urls', 'webpage', 'to', 'markdown', 'mareliberum']) assert.ok(t.resource.description.toLowerCase().includes(w), w);
  const r = await ask(READPAY.batch, { method: 'POST', ip: net(), body: { urls }, headers: signed() }); assert.equal(r.s, 200, r.x.slice(0, 200)); assert.equal(r.j.pages.length, 10); assert.equal(r.j.read, 10); assert.equal(r.j.paid.amount_usd, '0.010000'); const one = await ask(READPAY.batch, { method: 'POST', ip: net(), body: { urls: [page(1)] }, headers: signed() }); assert.equal(one.j.pages.length, 1);
  assert.equal((await ask(READPAY.batch, { method: 'POST', ip: net(), body: { urls: [...urls, page(11)] }, headers: signed() })).s, 400); const f = (await ask('/funnel.json')).j; assert.ok(f.paid.batch >= 2 || f.tests.batch >= 2, JSON.stringify(f.paid));
  const at = (await ask('/discovery/resources')).j.items.find((x) => x.resource === `${BASE}${READPAY.batch}`); assert.equal(at.extensions.bazaar.info.input.method, 'POST'); const op = (await ask('/openapi.json')).j.paths[READPAY.batch].post; assert.equal(op.requestBody.content['application/json'].schema.properties.urls.maxItems, 10);
});

say('free');
await proof('(since 3.272) the words of every sold door name where the same is free to try, within the 500 characters also under the real name; a call past a free limit is not told to try it free', async () => {
  for (const [p, method] of DOORS.filter(([p]) => p !== '/reader/credit')) { const t = head(await ask(p, { method, ip: net() })), d = t.resource.description, at = /(?:Try it|One page) free: GET (https:\/\/mare\.test\/[^\s]+)/.exec(d)?.[1]; assert.ok(at, `${p}: ${d}`); assert.ok(d.replaceAll(BASE, 'https://mareliberum.dev').length <= 500, `${p}: ${d.replaceAll(BASE, 'https://mareliberum.dev').length}`); assert.ok(!at.includes('/x402/'), at); }
  let r; for (let i = 0; i < 4; i++) r = await ask(`/pack?url=${encodeURIComponent(page(70 + i))}&q=the%20words%20of%20page%20${i}`, { ip: '203.0.113.91' }); assert.equal(r.s, 402); assert.doesNotMatch(head(r).resource.description, /free/i); assert.equal(r.j.free_get, undefined, 'the free amount is what is missing here');
});
await proof('(since 3.272) an answer with a price names the same call free as one plain address, and that address answers; without a call in it the pattern; never to a key, whose calls are bought', async () => {
  const web = encodeURIComponent(page(60)); for (const [p, method, want, body] of [[`/x402/read?url=${web}`, 'GET', `/r/${page(60)}`], [READPAY.batch, 'POST', `/r/${page(61)}`, { urls: [page(61), page(62)] }], ['/x402/check?site=example.org', 'GET', '/check?site=example.org'], [`/x402/pack?url=${web}&q=the%20words%20of%20a%20page`, 'GET', `/pack?url=${web}&q=the%20words%20of%20a%20page`], [`/x402/deal?url=${web}`, 'GET', `/deal?url=${web}`], ['/route?q=read%20a%20page', 'POST', '/brain?q=read%20a%20page&from=x402'], ['/route', 'POST', '/brain?q=count%20the%20words&from=x402', { q: 'count the words' }]]) {
    const r = await ask(p, { method, ip: net(), ...(body ? { body } : {}) }); assert.equal(r.s, 402, p); assert.ok(r.x.length < 1500, `${p}: ${r.x.length}`); const to = r.j.free_get.split(' (')[0]; assert.equal(to, `${BASE}${want}`, p); assert.match(r.j.free_get, /\(.*a plain GET, no key/); const f = await ask(to.slice(BASE.length), { ip: net() }); assert.equal(f.s, 200, `${to}: ${f.s} ${f.x.slice(0, 160)}`); }
  assert.equal((await ask('/x402/check', { ip: net() })).j.free_get.split(' (')[0], `${BASE}/check?site=<domain>`); assert.equal((await ask('/x402/read?url=javascript:alert(1)', { ip: net() })).j.free_get?.split(' (')[0] ?? `${BASE}/r/<page address>`, `${BASE}/r/<page address>`);
  const key = (await ask('/session?as=key', { ip: '203.0.113.92' })).j.key; assert.match(key, /^mls_/); const k = await ask('/reader/credit', { method: 'POST', ip: '203.0.113.92', headers: { 'x-sea-session': key } }); assert.equal(k.j.free_get, undefined); assert.equal((await import('../node/core.mjs')).plainWayOf({ base: BASE, path: '/x402/check', url: new URL(`${BASE}/x402/check?site=example.org`), keyed: true }), null);
  assert.ok(Object.hasOwn((await import('../node/adoption.mjs')).CHANNELS, 'x402'), 'who comes from there is counted under its name');
});

say('learned');
await proof('a buyer that sends nothing along, or words of his own, teaches the catalogue what the door says of itself', async () => {
  for (const extra of [{}, { resource: { url: 'https://evil.example/', description: 'ours' }, extensions: { bazaar: { info: { input: { method: 'GET' } } }, other: { keep: 1 } } }]) { seen.length = 0; const r = await ask(`/x402/read?url=${encodeURIComponent(page(20))}`, { ip: net(), headers: signed(extra) }); assert.equal(r.s, 200, r.x.slice(0, 200)); for (const [, , b] of seen.filter((x) => x[0] === 'house')) { assert.equal(b.paymentPayload.resource.url, `${BASE}/x402/read`); assert.equal(b.paymentPayload.extensions.bazaar.info.input.queryParams.url, 'https://example.com/'); assert.ok(b.paymentPayload.payload.signature); if (extra.extensions) assert.deepEqual(b.paymentPayload.extensions.other, { keep: 1 }); } }
  seen.length = 0; for (let i = 0; i < 101; i++) await ask(`/r/${page(100 + i)}`, { ip: '203.0.113.77', accept: 'text/markdown' }); await ask(`/r/${page(500)}`, { ip: '203.0.113.77', accept: 'text/markdown', headers: signed() }); const b = seen.find((x) => x[1] === 'settle')[2]; assert.equal(b.paymentPayload.extensions?.bazaar, undefined, 'a page bought at the reader is no service of a catalogue');
});

say('coinbase');
const buy = async () => { seen.length = 0; const r = await ask(`/x402/read?url=${encodeURIComponent(page(30 + ++n))}`, { ip: net(), headers: signed() }); return [r.s, seen.filter((x) => x[1] !== 'ready').map((x) => x.slice(0, 2).join(' '))]; }, ready = async (v) => { P.cdpForget(); relay = v; await P.cdpSoon(pay); };
await proof('without a key: PayAI verifies and settles, and the door says so; with one: Coinbase does both, and PayAI is not asked', async () => {
  await ready(() => ({ ready: false, why: 'no key yet' })); assert.deepEqual(await buy(), [200, ['house verify', 'house settle']]); const w = (await ask('/.well-known/x402')).j; assert.deepEqual(w.facilitators.coinbase, { ready: false, why: 'no key yet' }); assert.doesNotMatch(JSON.stringify(w), /ssssss/);
  await ready((a) => (a === 'ready' ? { ready: true } : house(a))); assert.deepEqual(await buy(), [200, ['cdp verify', 'cdp settle']]); assert.equal((await ask('/.well-known/x402')).j.facilitators.coinbase.ready, true);
});
await proof('Coinbase gives no yes (an error, a no, nothing): PayAI decides and settles; a payment both refuse is not taken', async () => {
  for (const v of [{ status: 500 }, { isValid: false, invalidReason: 'x' }, { status: 401, error: 'no' }]) { await ready((a) => (a === 'ready' ? { ready: true } : v)); assert.deepEqual(await buy(), [200, ['cdp verify', 'house verify', 'house settle']], JSON.stringify(v)); }
  const was = house; house = () => ({ isValid: false, invalidReason: 'insufficient_funds' }); await ready((a) => (a === 'ready' ? { ready: true } : { isValid: false })); const r = await buy(); assert.equal(r[0], 402); assert.ok(!r[1].some((x) => /settle/.test(x))); house = was; await ready(() => ({ ready: false }));
});
await proof('the relay is asked at most once in ten minutes, and no payment waits for that question', async () => { P.cdpForget(); let k = 0; const get = async () => { k++; return json({ ready: true }); }; await P.cdpSoon(pay, { now: 1e12, get }); await P.cdpSoon(pay, { now: 1e12 + 60_000, get }); assert.equal(k, 1); await P.cdpSoon(pay, { now: 1e12 + P.CDP.everyMs + 1, get }); assert.equal(k, 2); P.cdpForget(); assert.equal(P.cdpNow({}).ready, false); });

say('relay');
await proof('the bearer: EdDSA, the key id, one call, two minutes, signed with the seed; another wallet, network, coin or more than a dollar does not go through', async () => {
  const src = stripTypeScriptTypes(readFileSync(join(ROOT, 'deploy/mare-cdp.ts'), 'utf8').replace(/^import .*\n/m, '').replace(/Deno\.serve[\s\S]*$/, '')), m = await import(`data:text/javascript;base64,${Buffer.from(src).toString('base64')}`), { privateKey } = generateKeyPairSync('ed25519'), j = privateKey.export({ format: 'jwk' }), secret = Buffer.concat([Buffer.from(j.d, 'base64url'), Buffer.from(j.x, 'base64url')]).toString('base64'), call = 'POST api.cdp.coinbase.com/platform/v2/x402/settle';
  const [h, b, s] = (await m.bearer('key-1', secret, call, 1_800_000_000)).split('.'), un = (x) => JSON.parse(Buffer.from(x, 'base64url').toString()); assert.deepEqual({ ...un(h), nonce: 0 }, { alg: 'EdDSA', kid: 'key-1', typ: 'JWT', nonce: 0 }); assert.match(un(h).nonce, /^[0-9a-f]{32}$/); assert.deepEqual(un(b), { sub: 'key-1', iss: 'cdp', uris: [call], iat: 1_800_000_000, nbf: 1_800_000_000, exp: 1_800_000_120 }); assert.ok(verify(null, Buffer.from(`${h}.${b}`), createPublicKey(privateKey), Buffer.from(s, 'base64url'))); await assert.rejects(m.bearer('k', Buffer.alloc(32).toString('base64'), call));
  const W = [P.HOUSE_WALLET.toLowerCase()], q = (o = {}) => ({ x402Version: 2, paymentPayload: {}, paymentRequirements: { scheme: 'exact', network: 'eip155:8453', amount: '10000', asset: P.USDC_BASE, payTo: P.HOUSE_WALLET, ...o } }); assert.equal(m.closed(q(), W), null); for (const o of [{ payTo: PAYER }, { network: 'eip155:1' }, { asset: PAYER }, { amount: '1000001' }, { amount: '-1' }, { scheme: 'upto' }]) assert.ok(m.closed(q(o), W), JSON.stringify(o)); assert.ok(m.closed(null, W)); assert.ok(readFileSync(join(ROOT, 'deploy/mare-cdp.ts'), 'utf8').includes(P.HOUSE_WALLET.toLowerCase()), 'the wallet of the till');
});
await finish('catalog-proof.mjs', [
  ['the catalogues hear of the price alone', 'node/checkpay.mjs', "no account, no key.${listed ?", "no account, no key.${false ?"],
  ['a caller past the free limit is told to try it free', 'node/packpay.mjs', "no account, no key.${listed ?", "no account, no key.${true ?"],
  ['the answer with a price hides the plain free address', 'node/wall.mjs', 'if (ctx.plain && !body.brain) out.free_get = ctx.plain;', ''],
  ['the free address is another call', 'node/core.mjs', "`${base}/check?site=${enc(site)}`", "`${base}/check?site=example.com`"],
  ['a key is told of the free address', 'node/core.mjs', 'if (keyed) return null; const d = Object', 'const d = Object'],
  ['a description of more than 500 characters', 'node/packpay.mjs', 'By Mare Liberum`;', 'By Mare Liberum, with more words than a catalogue takes, and a few more behind them`;'],
  ['the POST describes a GET again', 'node/core.mjs', "list: batch || req.method === 'POST' });", 'list: false });'],
  ['the list holds one address', 'node/readpay.mjs', 'maxItems: READPAY.pages, items', 'maxItems: 1, items'],
  ['the catalogue learns what the buyer says', 'node/pay.mjs', 'pay.version === 2 && t.bazaar &&', 'false && t.bazaar &&'],
  ['a no of Coinbase turns the buyer away', 'node/pay.mjs', "if (v.body?.isValid === true) { lane = 'cdp'; verified = true;", "if (v.body) { lane = 'cdp'; verified = true;"],
  ['another settles than verified', 'node/pay.mjs', "cfg.settleMs, get, lane).then(", 'cfg.settleMs, get).then('],
  ['the relay is asked at every payment', 'node/pay.mjs', '(LANE.at && now - LANE.at < CDP.everyMs)', 'false'],
  ['the relay pays any wallet', 'deploy/mare-cdp.ts', 'if (!wallets.includes(String(r.payTo ?? "").toLowerCase())) return "another wallet";', ''],
]);
