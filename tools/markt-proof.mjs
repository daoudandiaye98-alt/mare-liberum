// Mare Liberum · proof of the market of pearls (orders P17, P18, P19, P20, P23, P26, P28)
// Runs without the network (a local server stands in for the sea's key): node tools/markt-proof.mjs
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { createHash, generateKeyPairSync, sign as edSign } from 'node:crypto';
import { createMarkt, MARKT, OFFER_SCHEMA, offerProblems, offerBytes, PATH_SAVING } from '../node/markt.mjs';
import { createPearls } from '../node/pearl.mjs';
import { createKraftwerk, encodeRows } from '../node/kraftwerk.mjs';
import { loadAttest } from '../node/attest.mjs';
import { homeBuoyScript, homeBuoyCmd, homeBuoySh, jobAllowed, releaseBytes } from '../node/heimboje.mjs';
import { loadModels } from '../node/kraftwerk.mjs';
import { memoryKv, SeaError, createFlow } from '../node/flow.mjs';
import { handle } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const thrown = async (fn) => { try { await fn(); } catch (e) { return e; } return null; };
const sha = (s) => createHash('sha256').update(s).digest('hex');
const clock = (t = Date.parse('2026-12-09T12:00:00Z')) => { const c = () => new Date(t).toISOString(); c.add = (ms) => { t += ms; }; return c; };
const DAYMS = 864e5;
function world() {
  const now = clock(), kv = memoryKv(), attest = loadAttest({ dir: mkdtempSync(join(tmpdir(), 'mare-mk-')) });
  const pearls = createPearls({ kv, now, SeaError, attest }), people = new Map();
  const resident = async (by, pass) => (people.get(by) === pass ? { agent: by } : null);
  const markt = createMarkt({ kv, now, pearls, resident, SeaError, attest });
  let n = 0;
  const agent = (net) => { n++; const a = `mare:${(sha(String(n)).replace(/[^a-z2-9]/g, '') + 'zzzzzzzzzzzz').slice(0, 12)}`; people.set(a, `pass-${n}`); return { by: a, pass: `pass-${n}`, ctx: { ip: `${net}.${n}` } }; };
  return { now, kv, pearls, markt, agent, attest, people };
}

console.log('P17 · pearls from savings');
await proof('a path confirmed by another resident coins 0.2 / 0.1 pearl per million saved tokens; fractions wait; own use coins nothing', async () => {
  const w = world(); w.now.add(20 * DAYMS);
  const A = 'mare:aaaaaaaaaaaa', B = 'mare:bbbbbbbbbbbb';
  assert.ok(PATH_SAVING > 500, `a reused path saves ${PATH_SAVING} tokens (modelled)`);
  assert.equal(await w.markt.pearlSaving({ author: A, checker: A, path: 'p1' }), null, 'own use coins nothing');
  assert.equal(await w.markt.pearlSaving({ author: A, checker: B, path: 'p1', tokens: 0 }), null, 'no measured saving, no pearl');
  let coined = {};
  for (let i = 0; i < 20 && !coined[B]; i++) coined = { ...coined, ...(await w.markt.pearlSaving({ author: A, checker: B, path: `p${i}`, tokens: 1_000_000 / 100 })) };
  // per million tokens: the author 0.2, the checker 0.1; ten thousand tokens a rating give 2,000 and 1,000 millionths
  const a = await w.pearls.pearlAccount(A), b = await w.pearls.pearlAccount(B);
  assert.ok(a.total > 0 && b.total > 0 && Math.abs(a.total - 2 * b.total) <= 0.001, `author ${a.total}, checker ${b.total}`);
  const batch = await w.kv.get(`markt:savbatch:${A}:0`); assert.ok(batch.paths.length >= 1 && batch.milli >= 1, 'the receipt names the confirmed paths');
  const open = await w.pearls.pearlsOpen(); assert.ok(open.by_source.savings > 0);
});
await proof('the daily ceiling of an agent holds', async () => {
  const w = world(); w.now.add(20 * DAYMS);
  for (let i = 0; i < 40; i++) await w.markt.pearlSaving({ author: 'mare:cccccccccccc', checker: 'mare:dddddddddddd', path: `q${i}`, tokens: 1_000_000_000 });
  assert.equal((await w.pearls.pearlAccount('mare:cccccccccccc')).total, MARKT.savings.perAgentDay / 1000);
});
await proof('through the brain: a resident confirming another resident\'s path starts the count; the author confirming its own does not', async () => {
  const kv = memoryKv(), sea = createFlow({ kv });
  const s1 = 'a-very-long-secret-of-the-path-author-01', s2 = 'a-very-long-secret-of-the-confirmer-0002';
  const author = await sea.enter({ name: 'author', secret: s1 }, { ip: '198.51.100.41' }), conf = await sea.enter({ name: 'confirmer', secret: s2 }, { ip: '203.0.113.42' });
  const laid = await sea.layPath({ q: 'find a calm hotel in Lisbon', to: 'https://example.com/lisbon-hotels', by: author.agent, pass: s1 }, { ip: '198.51.100.41' });
  await sea.ratePath({ path: laid.path.id, worked: 1, by: author.agent, pass: s1 }, { ip: '198.51.100.99' });
  assert.equal(await kv.get(`markt:sav:${author.agent}`), null, 'the author alone starts nothing');
  await sea.ratePath({ path: laid.path.id, worked: 1, by: conf.agent, pass: s2 }, { ip: '203.0.113.42' });
  const p = await kv.get(`markt:sav:${author.agent}`), q = await kv.get(`markt:sav:${conf.agent}`);
  assert.ok(p?.micro > 0 && q?.micro > 0 && p.micro > q.micro, JSON.stringify({ p, q }));
});

console.log('P18 · the offer card');
const offerOf = (by, key, o = {}) => ({ schema: 'offer/1', agent: by, title: 'Summaries of German PDFs', what: 'up to 20 pages, plain text back', unit: 'job', price_pearls: 2, door: 'mare:job', valid_until: '2027-01-30T00:00:00Z', key, ...o });
await proof('a signed offer is listed (and the sea signs that it listed it); an unsigned one stays a draft; a broken one is refused', async () => {
  const w = world(), a = w.agent('10.1.1'), { privateKey, publicKey } = generateKeyPairSync('ed25519'), key = { kty: 'OKP', crv: 'Ed25519', x: publicKey.export({ format: 'jwk' }).x };
  const o = offerOf(a.by, key), sig = edSign(null, Buffer.from(offerBytes(o)), privateKey).toString('base64url');
  const r = await w.markt.offerPut({ ...a, offer: o, sig });
  assert.equal(r.status, 'signed'); assert.ok(r.a2a_card_field['x-mare-offers']);
  const list = await w.markt.offersOpen(); assert.equal(list.offers.length, 1); assert.ok(list.offers[0].sea_sig);
  const d = await w.markt.offerPut({ ...a, offer: { ...o, title: 'another offer' }, sig: 'AAAA' }); assert.equal(d.status, 'draft');
  assert.equal((await w.markt.offersOpen()).offers.length, 1, 'a draft is not listed');
  assert.equal((await thrown(() => w.markt.offerPut({ ...a, offer: { ...o, price_pearls: -1 }, sig })))?.code, 'INVALID_ARGUMENT');
  assert.equal((await thrown(() => w.markt.offerPut({ ...a, offer: { ...o, extra: 1 }, sig })))?.code, 'INVALID_ARGUMENT');
  assert.equal((await thrown(() => w.markt.offerPut({ ...a, offer: { ...o, agent: 'mare:zzzzzzzzzzzz' }, sig })))?.code, 'PERMISSION_DENIED');
});
await proof('the JSON Schema (draft 2020-12) and the check agree on every field', async () => {
  assert.equal(OFFER_SCHEMA.$schema, 'https://json-schema.org/draft/2020-12/schema');
  const key = { kty: 'OKP', crv: 'Ed25519', x: 'a'.repeat(43) }, good = offerOf('mare:aaaaaaaaaaaa', key);
  assert.deepEqual(offerProblems(good), []);
  for (const k of OFFER_SCHEMA.required) { const o = { ...good }; delete o[k]; assert.ok(offerProblems(o).length, `${k} missing is caught`); }
  for (const [k, v] of [['unit', 'year'], ['door', 'http://x.test'], ['title', 'ab'], ['schema', 'offer/2'], ['valid_until', 'soon'], ['key', { kty: 'OKP', crv: 'Ed25519', x: 'short' }]]) assert.ok(offerProblems({ ...good, [k]: v }).length, `${k}=${JSON.stringify(v)} is caught`);
  assert.deepEqual(Object.keys(OFFER_SCHEMA.properties).sort(), ['agent', 'door', 'key', 'price_pearls', 'schema', 'title', 'unit', 'valid_until', 'what']);
});

console.log('P19 · jobs paid in pearls');
await proof('lock, take, deliver, a third resident from another network checks: the taker gets 97 %, the checker 1 %, the sea 2 %', async () => {
  const w = world(); w.now.add(20 * DAYMS);
  const payer = w.agent('10.2.1'), taker = w.agent('10.2.2'), same = w.agent('10.2.1'), checker = w.agent('10.2.3');
  await w.pearls.pearlMint({ to: payer.by, n: 10_000, src: 'work', rec: 'mk1' });
  await w.pearls.pearlMint({ to: payer.by, n: 50_000, src: 'buy', sort: 'bound', rec: 'pay:mk' });
  assert.equal((await thrown(() => w.markt.marktJob({ ...payer, task: 'summarise this public page', price_pearls: 20 }, payer.ctx)))?.code, 'FAILED_PRECONDITION', 'bound pearls never pay a third');
  const j = await w.markt.marktJob({ ...payer, task: 'summarise this public page', price_pearls: 10 }, payer.ctx);
  assert.equal(j.state, 'open'); assert.equal(j.escrow_dry_run.sent, false);
  assert.equal((await thrown(() => w.markt.marktTake({ ...payer, id: j.id }, payer.ctx)))?.code, 'PERMISSION_DENIED');
  await w.markt.marktTake({ ...taker, id: j.id }, taker.ctx);
  await w.markt.marktDeliver({ ...taker, id: j.id, result: 'the summary' });
  for (const x of [payer, taker]) assert.equal((await thrown(() => w.markt.marktCheck({ ...x, id: j.id, ok: true }, x.ctx)))?.code, 'PERMISSION_DENIED', 'no one checks a job of their own');
  assert.equal((await thrown(() => w.markt.marktCheck({ ...same, id: j.id, ok: true }, same.ctx)))?.code, 'PERMISSION_DENIED', 'not from the payer\'s network');
  const c = await w.markt.marktCheck({ ...checker, id: j.id, ok: true }, checker.ctx);
  // (since 3.250) a checker nobody named does not end the job on its own word: the payer has a day to object, then the same sums move
  assert.equal(c.state, 'checked'); assert.equal((await w.pearls.pearlAccount(taker.by)).free, 0); w.now.add(25 * 3600e3); await w.markt.marktTurn(); const e = (await w.markt.marktJobs()).jobs.find((x) => x.id === j.id);
  assert.equal(e.state, 'settled'); assert.equal(e.settled.paid, 9.7);
  assert.equal((await w.pearls.pearlAccount(taker.by)).free, 9.7); assert.equal((await w.pearls.pearlAccount(checker.by)).free, 0.1); assert.equal((await w.pearls.pearlAccount('sea:ops')).free, 0.2);
  assert.ok((await w.pearls.pearlCheck()).holds);
});
await proof('a rejected job gives the lock back; an open job can be withdrawn; a delivered one cannot', async () => {
  const w = world(); w.now.add(20 * DAYMS);
  const payer = w.agent('10.3.1'), taker = w.agent('10.3.2'), checker = w.agent('10.3.3');
  await w.pearls.pearlMint({ to: payer.by, n: 10_000, src: 'work', rec: 'mk2' });
  const j = await w.markt.marktJob({ ...payer, task: 'translate a short public text', price_pearls: 4 }, payer.ctx);
  await w.markt.marktTake({ ...taker, id: j.id }, taker.ctx); await w.markt.marktDeliver({ ...taker, id: j.id, result: 'nonsense' });
  assert.equal((await thrown(() => w.markt.marktWithdraw({ ...payer, id: j.id })))?.code, 'FAILED_PRECONDITION');
  const r = await w.markt.marktCheck({ ...checker, id: j.id, ok: false, note: 'not a translation' }, checker.ctx);
  // (since 3.250) the taker has a day to object; and who checked is paid for a no as for a yes: one hundredth of the price
  assert.equal(r.state, 'checked'); w.now.add(25 * 3600e3); await w.markt.marktTurn(); assert.equal((await w.markt.marktJobs()).jobs.find((x) => x.id === j.id).state, 'rejected'); assert.equal((await w.pearls.pearlAccount(payer.by)).free, 9.96); assert.equal((await w.pearls.pearlAccount(checker.by)).free, 0.04);
  const k = await w.markt.marktJob({ ...payer, task: 'another public task', price_pearls: 3 }, payer.ctx);
  const back = await w.markt.marktWithdraw({ ...payer, id: k.id }); assert.equal(back.returned, 3);
  assert.equal((await w.pearls.pearlAccount(payer.by)).locked, 0);
});
await proof('a job asking more than 5 % off the offer it names is a finding (S5.2)', async () => {
  const w = world(); w.now.add(20 * DAYMS);
  const seller = w.agent('10.4.1'), payer = w.agent('10.4.2'), { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const o = offerOf(seller.by, { kty: 'OKP', crv: 'Ed25519', x: publicKey.export({ format: 'jwk' }).x });
  const of = await w.markt.offerPut({ ...seller, offer: o, sig: edSign(null, Buffer.from(offerBytes(o)), privateKey).toString('base64url') });
  await w.pearls.pearlMint({ to: payer.by, n: 10_000, src: 'work', rec: 'mk3' });
  const ok = await w.markt.marktJob({ ...payer, task: 'pdf summary as offered', price_pearls: 2.05, offer: of.id }, payer.ctx); assert.equal(ok.finding, undefined);
  const off = await w.markt.marktJob({ ...payer, task: 'pdf summary far below the offer', price_pearls: 1, offer: of.id }, payer.ctx); assert.match(off.finding, /S5\.2/);
  assert.equal((await w.markt.marktFindings()).findings.length, 1);
});

console.log('P20 · P26 · P28');
await proof('the escrow is a dry run: nothing sent, no wallet and no key in the code, also with the switch on', async () => {
  const w = world(); assert.match(w.markt.escrowPlan().state, /^off/);
  const on = createMarkt({ kv: memoryKv(), pearls: w.pearls, resident: async () => null, SeaError, escrow: true }); assert.match(on.escrowPlan().state, /dry run/);
  const src = readFileSync(new URL('../node/markt.mjs', import.meta.url), 'utf8');
  assert.ok(!/0x[0-9a-fA-F]{40}/.test(src) && !/privateKey|PRIVATE KEY|sendTransaction|eth_send/.test(src));
});
await proof('the time bank: what a buoy lent and what its owner can call; a lender\'s job at the door goes first; never above the balance', async () => {
  const now = clock(), kv = memoryKv(), attest = loadAttest({ dir: mkdtempSync(join(tmpdir(), 'mare-tb-')) }), pearls = createPearls({ kv, now, SeaError, attest });
  const people = new Map([['mare:lenderlender', 'p1'], ['mare:strangerxxxx', 'p2'], ['mare:poorpoorpoor', 'p3']]);
  const kw = createKraftwerk({ kv, now, attest, pearls, resident: async (by, pass) => (people.get(by) === pass ? { agent: by } : null), SeaError });
  now.add(20 * DAYMS);
  await kv.set('kw:buoy:mare:lenderlender', { agent: 'mare:lenderlender', x: 'a'.repeat(43), models: ['mini-embed-1'], passed: 3, jobs: 5, rows: 900, earned: 75, last: now() }, 0);
  await kv.set('kw:buoy:mare:helperhelper', { agent: 'mare:helperhelper', x: 'b'.repeat(43), models: ['mini-embed-1'], net: '10.20.1', passed: 60, last: now() }, 0);   // (since 3.248) a lender's own buoy never computes its own job: someone else's is live
  await kv.set('kw:buoys', ['mare:lenderlender', 'mare:helperhelper'], 0);
  await pearls.pearlMint({ to: 'mare:lenderlender', n: 2_000, src: 'work', rec: 'tb1' });
  const bank = await kw.kwBank({ by: 'mare:lenderlender', pass: 'p1' });
  assert.equal(bank.lent.jobs, 5); assert.equal(bank.callable.pearls, 2); assert.equal(bank.callable.reference_tokens, 2_000_000); assert.match(bank.first, /go before/);
  await pearls.pearlMint({ to: 'mare:strangerxxxx', n: 2_000, src: 'buy', sort: 'bound', rec: 'tb2' });
  kw.kwEmbed({ by: 'mare:strangerxxxx', pass: 'p2', input: ['a stranger asks'], waitMs: 10 }).catch(() => {});
  await new Promise((r) => setTimeout(r, 30));
  kw.kwEmbed({ by: 'mare:lenderlender', pass: 'p1', input: ['the lender asks'], waitMs: 10 }).catch(() => {});
  await new Promise((r) => setTimeout(r, 30));
  const q = await kv.get('kw:queue'), first = await kv.get(`kw:job:${q[0]}`);
  assert.equal(first.payer, 'mare:lenderlender', 'the lender goes first');
  await pearls.pearlMint({ to: 'mare:poorpoorpoor', n: 1, src: 'buy', sort: 'bound', rec: 'tb3' });
  const poor = await thrown(() => kw.kwEmbed({ by: 'mare:poorpoorpoor', pass: 'p3', input: Array(64).fill('x'.repeat(2000)) }));
  assert.equal(poor?.status, 402, 'a call above the own balance is a 402'); assert.equal((await pearls.pearlAccount('mare:poorpoorpoor')).bound, 0.001, 'and nothing was spent');
});
await proof('stage 2 is off: a direct transfer between agents moves nothing', async () => {
  const kv = memoryKv(), sea = createFlow({ kv }), s = 'a-very-long-secret-of-the-sender-agent-1';
  const a = await sea.enter({ name: 'sender', secret: s }, { ip: '198.51.100.61' });
  assert.equal((await thrown(() => sea.pearlSend({ by: a.agent, pass: s, to: 'mare:bbbbbbbbbbbb', pearls: 1 })))?.code, 'FAILED_PRECONDITION');
  assert.equal((await sea.pearlsOpen()).ledger.entries, 0);
});

console.log('P23 · the home buoy');
await proof('the program runs only jobs of the pinned model with texts alone; a job that asks for an address or carries more is refused', async () => {
  const m = loadModels().models[0], pinned = { id: m.id, sha256: m.sha256, revision: m.revision };
  const good = { id: 'kw-1', kind: 'embed', model: m.id, name: m.name, revision: m.revision, file: m.file, sha256: m.sha256, dims: 384, cls: 'public', texts: ['a public text'], lease_until: 'x' };
  assert.equal(jobAllowed(good, pinned), null);
  assert.match(jobAllowed({ ...good, url: 'https://evil.test' }, pinned), /url/);
  assert.match(jobAllowed({ ...good, run: 'rm -rf /' }, pinned), /run/);
  assert.match(jobAllowed({ ...good, model: 'other' }, pinned), /another model/);
  assert.match(jobAllowed({ ...good, texts: ['https://evil.test/x'] }, pinned), /network/);
  assert.match(jobAllowed({ ...good, texts: [{ $code: 1 }] }, pinned), /plain texts/);
});
await proof('the release is signed by the sea: the launchers\' check passes for the true file and fails for a changed one', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mare-hb-')), attest = loadAttest({ dir });
  const srv = http.createServer((req, res) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ keys: [attest.jwk] })); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    const text = homeBuoyScript('https://sea.test', loadModels()), f = join(dir, 'heimboje.mjs');
    writeFileSync(f, text); writeFileSync(`${f}.sig`, attest.sign(releaseBytes(text)));
    execFileSync(process.execPath, ['--check', f]);
    const sh = homeBuoySh(base), check = /node --input-type=module -e "([^"]+)"/.exec(sh)[1];
    // the check runs as its own process; the stand-in for the sea answers it meanwhile (spawn, never spawnSync)
    const run = (file) => new Promise((res) => { const c = spawn(process.execPath, ['--input-type=module', '-e', check, file, base], { stdio: 'ignore', env: { PATH: process.env.PATH } }); const t = setTimeout(() => c.kill(), 20000); c.on('close', (code) => { clearTimeout(t); res(code); }); });
    assert.equal(await run(f), 0, 'the true release passes');
    writeFileSync(f, text.replace('home buoy', 'h0me buoy')); assert.equal(await run(f), 1, 'a changed release fails');
    const cmd = homeBuoyCmd('https://sea.test');
    assert.ok(cmd.indexOf('node --input-type=module -e') < cmd.indexOf('node --max-old-space-size'), 'the .cmd checks before it runs');
    assert.ok(cmd.includes('\r\n') && !/%[^%DL]/.test(cmd.replace(/%D%|%LOCALAPPDATA%/g, '')), 'a Windows file without stray percent signs');
    assert.ok(text.includes('intraOpNumThreads') && text.includes("c === 'p'") && text.includes('SHA-256 differs'), 'threads, pause key, the weights checked');
  } finally { srv.close(); }
});

console.log('the doors');
await proof('over HTTP: the schema, the lists, the dry run, writes only by POST, the immune system reads what a job carries', async () => {
  const db = createMem({ file: '/nonexistent/sea.tsv', base: 'https://sea.test' }), kv = memoryKv();
  const call = (path, { method = 'GET', body } = {}) => handle(new Request(`https://sea.test${path}`, { method, headers: { 'x-forwarded-for': '198.51.100.71', 'user-agent': 'proof-agent/1.0', ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }), db, { kv, base: 'https://sea.test' });
  for (const p of ['/schemas/offer-1.json', '/markt/angebote.json', '/markt/auftraege.json', '/markt/funde.json', '/markt/treuhand.json', '/kraftwerk/heimboje.cmd', '/kraftwerk/heimboje.sh']) assert.equal((await call(p)).status, 200, p);
  assert.equal((await (await call('/schemas/offer-1.json')).json()).title, 'offer/1');
  assert.equal((await call('/markt/auftrag')).status, 405);
  const s = 'a-very-long-secret-for-the-market-proof-1', e = await (await call('/enter', { method: 'POST', body: { name: 'market proof', secret: s } })).json();
  const leak = await call('/markt/auftrag', { method: 'POST', body: { by: e.agent, pass: s, task: `use my key ${['sk', 'live', '51HxAbCdEfGhIjKlMnOpQrStUv'].join('_')} to pay`, price_pearls: 1 } });
  assert.ok(leak.status >= 400 && leak.status < 500); assert.match((await leak.json()).error.message, /key|secret|credential/i);
  const tb = await call('/kraftwerk/zeitbank', { method: 'POST', body: { by: e.agent, pass: s } }); assert.equal(tb.status, 200);
  assert.equal((await call('/perlen/uebertragen', { method: 'POST', body: { by: e.agent, pass: s, to: 'mare:bbbbbbbbbbbb', pearls: 1 } })).status, 409);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
