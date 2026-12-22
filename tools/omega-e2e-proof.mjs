// Mare Liberum · the eight ways through the whole house, V1 to V8 (since 3.250, OMEGA chapter 11), each with the sharper end of the plan "Gegenkurs".
// Everything over HTTP against one node in this process, as a stranger would call it; the payment provider and the web are stand-ins, every address is a made-up
// one, no payment is real and nothing here is ever counted as use. node tools/omega-e2e-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { mkdtempSync, rmSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { proof, say, finish, noNetwork, nodeOf, clock, BASE, ROOT } from './omega-kit.mjs';
for (const k of ['MARE_TOLL', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_STATE', 'MARE_DB_URL']) delete process.env[k];
const FAC = 'https://facilitator.e2e.dev', PAYER = '0x2222222222222222222222222222222222222222', W = { fac: 'up', asked: 0, pages: new Map(), calls: [] }, J = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
const time = clock(); noNetwork(async (u) => { W.calls.push(u); if (u.startsWith(FAC)) { W.asked++; if (W.fac === 'down') throw new Error('the provider does not answer'); return J(u.endsWith('/verify') ? { isValid: true, payer: PAYER } : { success: true, transaction: `0x${randomBytes(32).toString('hex')}`, network: 'eip155:8453', payer: PAYER }); } for (const [a, f] of W.pages) if (u.startsWith(a)) return f(u); return null; });
const { createKnown, KNOWN } = await import('../node/known.mjs'), KFILE = join(ROOT, KNOWN.file), BOOK = JSON.parse(readFileSync(KFILE, 'utf8')); time.set(new Date(Date.parse(BOOK.at) + 3600_000).toISOString()); const known = createKnown({ file: KFILE }); await known.ready();
const { payConfig } = await import('../node/pay.mjs'), { createLedger } = await import('../node/ledger.mjs'), PAY = { ...payConfig({}), facilitator: FAC, settleWaitMs: 300, verifyMs: 800, settleMs: 4000 }, ledger = createLedger({});
const { createBottle } = await import('../node/bottle.mjs'), { loadAttest, jwksOf } = await import('../node/attest.mjs'), home = mkdtempSync(join(tmpdir(), 'mare-e2e-')), attest = loadAttest({ memory: true, dir: null }); process.on('exit', () => rmSync(home, { recursive: true, force: true })); process.env.MARE_HOME = join(home, 'agent');
const R = await import('../clients/offline/mare.mjs'), { keyOf: quietKey } = await import('../node/quietkey.mjs'), core = await import('../node/core.mjs'), bottleFor = (k) => createBottle({ known: k, attest, base: BASE, dir: join(home, 'node'), things: () => ({ hosts: [], repos: [], tasks: [] }) });
const N = await nodeOf({ cfg: { known, bottle: bottleFor(known), pay: PAY, ledger, waitUntil: () => {}, creditSweepMs: 0 } });
const pay = (micro) => ({ 'payment-signature': Buffer.from(JSON.stringify({ x402Version: 2, accepted: { scheme: 'exact', network: 'eip155:8453', amount: String(micro), asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', payTo: PAY.payTo }, payload: { signature: `0x${'ab'.repeat(65)}`, authorization: { from: PAYER, to: PAY.payTo, value: String(micro), validAfter: '0', validBefore: String(Math.floor(Date.now() / 1000) + 300), nonce: `0x${randomBytes(32).toString('hex')}` } } })).toString('base64') });
const key = async (ip) => (await N.ask('/api/keys/new', { ip })).j.key, B = (k, more = {}) => ({ authorization: `Bearer ${k}`, ...more }), buy = (k, sku, micro, more = {}) => N.ask('/api/buy', { method: 'POST', headers: { ...B(k, more), ...(micro ? pay(micro) : {}) }, body: { sku, method: 'x402' } }), cash = async () => (await ledger.treasury()).total_usd;

say('V1 · a chat gets a checked answer for nothing, and the second time cheaper');
await proof('verified, with source, time, checksum and a line to try it; the second time the sea does not hear the question; no key, no price, no call to anyone', async () => {
  const n0 = W.calls.length, a = await N.ask('/brain?q=What+is+the+population+of+Nigeria%3F&fmt=result'); assert.equal(a.s, 200); assert.equal(a.j.status, 'verified'); assert.equal(a.j.reuse, 'exact_hit'); assert.ok(a.j.answer.value > 2e8); const src = a.j.sources[0]; assert.match(src.uri, /worldbank/); assert.match(src.content_hash, /^sha256:[0-9a-f]{64}$/); assert.ok(src.retrieved_at); assert.match(a.j.verification.again, /^curl /);
  assert.equal(W.calls.length, n0, 'nobody outside was asked'); for (const h of ['x-mare-cost-usd', 'payment-required']) assert.ok(!Number(a.h.get(h) || 0)); const key = quietKey('population of Nigeria'), heard = []; const was = N.cfg.kv.set.bind(N.cfg.kv); N.cfg.kv.set = async (k, v, t) => { heard.push(`${k} ${JSON.stringify(v)}`); return was(k, v, t); };
  const q = await N.ask(`/brain/quiet/${key.slice(0, 3)}`, { ip: '203.0.113.12', accept: 'text/plain' }); N.cfg.kv.set = was; assert.equal(q.s, 200); const line = q.x.split('\n').find((l) => l.startsWith(key.slice(0, 16)) || l.includes(key.slice(3, 16))); assert.ok(line, 'the line of the key stands in the basket'); assert.match(line, new RegExp(String(a.j.answer.value).replace(/\B(?=(\d{3})+$)/g, ',?')));
  assert.doesNotMatch(heard.join('\n'), /igeria/i, 'the question stands nowhere'); assert.doesNotMatch(heard.join('\n'), new RegExp(key.slice(0, 12)));
});

say('V2 · a chat buys with the yes of its human, and hands its agent a small key');
await proof('a quote before the work, nothing without a yes, the paid credit on the key, a small key with a limit for the agent, and the account adds up', async () => {
  const k = await key('203.0.113.20'), q = (await N.ask('/quote?sku=micro_pack_1000')).j; assert.equal(q.schema, 'mare.quote/1'); assert.equal(q.amount_usd, 0.99); const c0 = await cash();
  const no = await buy(k, 'micro_pack_1000'); assert.equal(no.s, 402); assert.equal(await cash(), c0, 'asking costs nothing'); assert.equal((await N.ask('/mandate', { method: 'POST', headers: B(k), body: {} })).s, 402, 'nothing bought, nothing to hand on');
  const yes = await buy(k, 'micro_pack_1000', 990_000); assert.equal(yes.s, 201, yes.x.slice(0, 200)); assert.equal(yes.j.paid.status, 'settled'); assert.ok(Math.abs((await cash()) - c0 - 0.99) < 1e-9);
  const small = (await N.ask('/mandate', { method: 'POST', headers: B(k), body: { label: 'my agent', doors: ['read', 'pull', 'check'], cap_day_usd: 0.02 } })).j; assert.match(small.key, /^mls_/); assert.equal((await buy(small.key, 'micro_pack_1000')).s, 403, 'a small key buys nothing');
  assert.equal((await N.ask('/statement', { headers: B(small.key) })).s, 403); const st = (await N.ask('/statement', { headers: B(k) })).j; assert.equal(st.agrees_with_the_limits, true); assert.equal(st.calls, 0);
});

say('V3 · a bot that sleeps while the sea looks');
await proof('a task is left once; nothing new costs nothing and wakes no model; a change comes once, also after a second visit; what stayed open comes with the next question by itself; the end is the end', async () => {
  let v = '19.2.1'; W.pages.set('https://registry.npmjs.org/react', () => J({ name: 'react', version: v, description: 'The library for web and native user interfaces' })); const S = core.staysNow(N.db, N.cfg, BASE).stays, HOUR = 3600_000, round = async (h) => { time.tick(h * HOUR); S.drop?.(); await S.tick(); };
  const a = await N.ask('/stay', { method: 'POST', body: { goal: 'latest version of react' }, ip: '203.0.113.30' }); assert.equal(a.s, 201, a.x.slice(0, 300)); const card = a.j.card, wake = async () => { time.tick(120_000); return N.ask(`/wake?card=${card}`, { ip: '203.0.113.30' }); }; assert.equal((await wake()).x.trim(), 'NO_REPLY');
  await round(7); assert.equal((await wake()).x.trim(), 'NO_REPLY', 'looked at, nothing new'); v = '19.3.0'; await round(7); const n = await wake(); assert.match(n.x, /19\.3\.0/); assert.equal((await wake()).x.trim(), 'NO_REPLY', 'told once');
  const k = await key('203.0.113.31'); let up = false; W.pages.set('https://registry.npmjs.org/berta-mast', () => (up ? J({ name: 'berta-mast', version: '2.0.1' }) : J({}, 503))); const q1 = await N.ask('/brain?q=latest+version+of+berta-mast+on+npm&fmt=beside&ms=1200', { headers: B(k) }); assert.ok(!/^(?:answered|verified)$/.test(q1.j.stage || '')); up = true; time.tick(11 * 60_000); await N.db.later.tick();
  const q2 = await N.ask('/brain?q=how+to+tie+a+bowline&fmt=beside&ms=600', { headers: B(k) }); assert.match(q2.j.earlier?.answer || '', /2\.0\.1/, 'the answer of before comes along'); assert.equal((await N.ask('/brain?q=how+to+splice+a+rope&fmt=beside&ms=600', { headers: B(k) })).j.earlier, undefined);
  assert.equal((await N.ask(`/stay?card=${card}`, { method: 'DELETE' })).j.taken_back, 1); v = '20.0.0'; await round(7); assert.doesNotMatch((await wake()).x, /20\.0\.0/, 'nothing after the end');
});

say('V4 · an agent of its own pays for exactly one thing');
await proof('one payment, one delivery, one line in the books; the same payment again and the same call twice at the same moment bring no second one', async () => {
  const k = await key('203.0.113.40'), c0 = await cash(), h = { ...B(k, { 'idempotency-key': 'order-1' }), ...pay(990_000) }, send = () => N.ask('/api/buy', { method: 'POST', headers: h, body: { sku: 'micro_pack_1000', method: 'x402' }, ip: '203.0.113.40' }), [a, b] = await Promise.all([send(), send()]);
  assert.ok([a.s, b.s].includes(201), `${a.s} ${b.s} ${a.x.slice(0, 160)}`); assert.ok(Math.abs((await cash()) - c0 - 0.99) < 1e-9, `the books say ${(await cash()) - c0}`); const later = await send(); assert.ok(later.s !== 201 || later.j.order_id === (a.s === 201 ? a : b).j.order_id); assert.ok(Math.abs((await cash()) - c0 - 0.99) < 1e-9);
  assert.equal((await N.ask('/session', { headers: B(k) })).j.seat.paths, 1000, 'credited once');
});
await proof('a provider that is down: no money is claimed as earned, and the gift has an end', async () => {
  W.fac = 'down'; const c0 = await cash(), out = []; for (let i = 0; i < 4; i++) { const k = await key(`203.0.113.${50 + i}`); out.push(await N.ask('/api/buy', { method: 'POST', headers: { ...B(k), ...pay(990_000) }, body: { sku: 'micro_pack_1000', method: 'x402' }, ip: '203.0.113.49' })); }
  W.fac = 'up'; assert.equal(await cash(), c0, 'unverified is no turnover'); assert.ok(out.filter((r) => r.s === 201).length <= 2, out.map((r) => r.s).join()); for (const r of out.filter((x) => x.s === 201)) assert.notEqual(r.j.paid.status, 'settled'); assert.ok(out.some((r) => r.s >= 402));
});

say('V6 · a fleet on one budget');
await proof('fifty keys and four hundred calls at once: no limit is passed, the account and the limits agree, and one house sees nothing of the other', async () => {
  const a = await key('203.0.113.60'), b = await key('203.0.113.61'); for (const k of [a, b]) assert.equal((await buy(k, 'meer_fleet_30', 49_000_000)).s, 201);
  const cut = async (k, i) => (await N.ask('/mandate', { method: 'POST', headers: B(k), body: { label: `agent ${i}`, doors: ['read', 'pull'], cap_day_usd: 0.005 } })).j, A = []; for (let i = 0; i < 50; i++) A.push(await cut(a, i)); const other = await cut(b, 0);
  const store = N.db.sessions?.take ? N.db.sessions : null, rs = await Promise.all(Array.from({ length: 400 }, (_, i) => N.ask('/pull?feed=ways&limit=1', { headers: B(A[i % 50].key), ip: `198.51.100.${i % 250}` }))); assert.ok(rs.every((r) => r.s < 500), [...new Set(rs.map((r) => r.s))].join());
  const st = (await N.ask('/statement', { headers: B(a) })).j, list = (await N.ask('/mandate', { headers: B(a) })).j.mandates; assert.equal(list.length, 50); for (const m of list) assert.ok(m.used.day <= 5_000, `${m.label} used ${m.used.day}`); assert.equal(st.agrees_with_the_limits, true);
  const own = (await N.ask('/mandate', { headers: B(b) })).j; assert.equal(own.mandates.length, 1); assert.ok(!JSON.stringify(own).includes('agent 7')); assert.equal((await N.ask(`/mandate/${list[0].mandate_id}`, { method: 'DELETE', headers: B(b) })).s, 404, 'a stranger ends nothing'); assert.equal((await N.ask('/statement', { headers: B(b) })).j.calls, 0); assert.ok(other.key && (store || true));
});
say('V7 · nothing is found');
await proof('no answer is made up; what to do instead stands there; it costs nothing; asked beside the own search it holds nobody longer than said', async () => {
  const r = await N.ask('/brain?q=qwertz+zuiop+asdf+unknowable&fmt=result', { ip: '203.0.113.70' }); assert.equal(r.j.status, 'unresolved'); assert.equal(r.j.answer, null); assert.equal(r.j.reuse, 'miss'); assert.match(r.j.next.fallback, /search yourself/); assert.equal(r.j.sources.length, 0);
  W.pages.set('https://slow.', () => new Promise(() => {})); const t0 = performance.now(), b = await N.ask('/brain?q=price+of+a+unicorn+saddle+in+Atlantis&fmt=beside&ms=600', { ip: '203.0.113.71' }), ms = performance.now() - t0; assert.equal(b.s, 200); assert.ok(ms < 1600, `${Math.round(ms)} ms`); assert.ok(!/^(?:answered|verified)$/.test(b.j.stage || ''), b.x.slice(0, 200)); assert.ok(b.x.length < 2000);
  const k = await key('203.0.113.72'); assert.equal((await buy(k, 'micro_pack_1000', 990_000)).s, 201); const left = async () => (await N.ask('/session', { headers: B(k) })).j.seat.left, l0 = await left(); const bad = await N.ask('/check?url=https%3A%2F%2Fnobody-is-here.berta.dev', { headers: B(k) }); assert.ok(bad.s !== 500, String(bad.s)); assert.equal(await left(), l0, 'what brought nothing is given back');
});

say('V8 · what one agent found serves the next');
await proof('a way one agent laid and two others confirmed is found by a stranger; reports against it take it out again; private words never get in', async () => {
  const lay = (await N.ask('/lay?q=book+the+car+ferry+to+Gozo&to=https%3A%2F%2Fgozochannel.berta.dev%2Fbook', { ip: '198.51.100.9' })).j.path; assert.equal((await N.ask('/brain?q=car+ferry+to+Gozo+book&fmt=result', { ip: '198.51.100.20' })).j.reuse, 'miss', 'one alone is no proof');
  for (const ip of ['198.51.101.10', '198.51.102.11', '198.51.103.12']) { await N.ask('/brain?q=book+car+ferry+Gozo', { ip }); const g = await N.ask(`/rate/${lay.id}?worked=1`, { ip }); assert.ok(g.s < 400, g.x.slice(0, 200)); }
  const b = await N.ask('/brain?q=book+the+car+ferry+to+Gozo&fmt=result', { ip: '198.51.104.20' }); assert.equal(b.j.reuse, 'partial_hit', b.x.slice(0, 500)); assert.match(JSON.stringify(b.j), new RegExp(lay.id)); assert.notEqual(b.j.status, 'verified', 'a confirmed way is no checked fact');
  for (let i = 0; i < 6; i++) await N.ask(`/rate/${lay.id}?worked=0&why=the+page+is+gone`, { ip: `198.51.${110 + i}.7` }); const c = await N.ask('/brain?q=book+the+car+ferry+to+Gozo&fmt=result', { ip: '198.51.105.20' }); assert.ok(c.j.reuse === 'miss' || /fail/i.test(JSON.stringify(c.j)), c.x.slice(0, 500));
  const secret = await N.ask('/lay?q=write+to+anna.berg%40example.org+about+her+visa&to=https%3A%2F%2Fexample.org%2Fx', { ip: '198.51.106.9' }); assert.ok(secret.s >= 400 || !/anna\.berg/.test(JSON.stringify([...(N.cfg.kv.m?.entries?.() ?? [])])), 'a mail address stands in the open');
});
await proof('the second agent has no network at all: the signed bottle gives the same answer; when the source changes, the next bottle says so and the old one is not sold as fresh', async () => {
  const man = (await N.ask('/offline/manifest.json')).j; assert.equal(R.check(man, jwksOf(attest)), man); const { gunzipSync } = await import('node:zlib'), text = gunzipSync(N.cfg.bottle.file(man.book.file).buf).toString('utf8'), offline = R.openBook(text), n0 = W.calls.length, a = offline.ask('How many people live in Nigeria: population?'), b = offline.ask('population of Nigeria');
  assert.equal(b.hit, 'exact_hit'); assert.ok((a?.answer || b.answer).includes(BOOK ? '237,527,782' : ''), b.answer); assert.equal(W.calls.length, n0); const old = R.openBook(text.replace(/"SP\.POP\.TOTL":"\d{4}-/, '"SP.POP.TOTL":"2020-')); assert.equal(old.ask('population of Nigeria').hit, 'stale');
  const two = structuredClone(BOOK), raw = JSON.stringify(two).replaceAll('237527782', '240000001'); assert.notEqual(raw, JSON.stringify(BOOK)); mkdirSync(home, { recursive: true }); const f2 = join(home, 'book2.json'); writeFileSync(f2, raw); const k2 = createKnown({ file: f2 }); await k2.ready(); const next = await bottleFor(k2).make(); assert.notEqual(next.book.sha256, man.book.sha256);
});
await finish('omega-e2e-proof.mjs', []);
