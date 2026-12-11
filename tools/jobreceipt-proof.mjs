// Mare Liberum · proof of what a settled job earns (since 3.198, order P5 part A of the agent economy; Seerecht S8, E11).
// It proves, without the network:
//   receipt  a Base transfer hash and a Stripe payment id are receipts; anything else is not, and a key is never one
//   kept     a text that looks like a key or a secret is never kept as the proof of a public job
//   earned   earned grows only for an accepted job with an amount and a receipt that has not counted before
//   node     through the doors of the node: a settle without a receipt earns 0 and says why; with a receipt it earns the
//            amount; the same receipt on a second job earns 0; a rejected job earns 0; a secret in proof is not shown
//   self     the poster never takes its own job and the taker never settles it
// Negative controls at the end: each rule broken in a copy of node/jobreceipt.mjs (the leaf proofs) and of node/eco.mjs (the
// node proofs, in a copy of the tree), and the proofs must fail there.
// Runs without the network: node tools/jobreceipt-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NODE_ONLY = process.argv.includes('--node-only');
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };

const TX = '0x' + 'ab12'.repeat(16), TX2 = '0x' + 'cd34'.repeat(16), PI = 'pi_3MtwBwLkdIwHu7ix28a3tqPa';

// The leaf proofs run against a given copy of the leaf, so each negative control can run them on a broken copy.
async function leafProofs(leafUrl, say) {
  let passed = 0, failed = 0;
  const proof = async (name, fn) => { try { await fn(); passed++; say(`  ok   ${name}`); } catch (e) { failed++; say(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 3).join('\n       ')}`); } };
  const { receiptOf, receiptKey, keptProof, earnedOf, JOBRECEIPT } = await import(leafUrl);

  await proof('a Base transfer hash and a Stripe payment id are receipts', () => {
    assert.deepEqual(receiptOf(TX), { kind: 'base_tx', ref: TX });
    assert.deepEqual(receiptOf(`base:${TX.toUpperCase().replace('0X', '0x')}`), { kind: 'base_tx', ref: TX }, 'the hash is kept in small letters');
    assert.deepEqual(receiptOf(` ${PI} `), { kind: 'stripe', ref: PI });
    for (const id of ['ch_1Abcdefghij', 'py_1Abcdefghij', 'in_1Abcdefghij', `stripe:${PI}`]) assert.equal(receiptOf(id)?.kind, 'stripe', id);
    assert.equal(receiptKey(receiptOf(TX)), `jobrcpt:base_tx:${TX}`);
  });
  await proof('anything else is not a receipt, and a key or a client secret never is', () => {
    for (const bad of ['', 'paid', 'https://basescan.org/tx/' + TX, TX.slice(0, 65), TX + 'a', '0x' + 'g'.repeat(64), 'pi_short', 'sk_live_' + 'a'.repeat(24), 'rk_live_' + 'a'.repeat(24), `${PI}_secret_abcdef`, 'cs_live_' + 'a'.repeat(24), `paid with ${TX}`, null, undefined, 42])
      assert.equal(receiptOf(bad), null, String(bad));
  });
  await proof('a text that looks like a key or a secret is never kept as proof; a receipt and plain words are', () => {
    assert.equal(keptProof(TX), TX); assert.equal(keptProof(PI), PI); assert.equal(keptProof('paid by bank transfer'), 'paid by bank transfer'); assert.equal(keptProof(''), '');
    for (const bad of ['sk_live_' + 'a'.repeat(24), 'here: rk_test_' + 'b'.repeat(20), 'whsec_' + 'c'.repeat(32), `${PI}_secret_abcdef`, 'ab'.repeat(32), `key ${'9f'.repeat(32)} end`, `paid with ${TX}`])
      assert.equal(keptProof(bad), '', bad);
  });
  await proof('earned grows only for an accepted job with an amount and a receipt that has not counted before', () => {
    const r = receiptOf(TX);
    assert.deepEqual(earnedOf({ ok: true, paid: 5, receipt: r, used: null }), { earned: 5, why: null });
    assert.equal(earnedOf({ ok: false, paid: 5, receipt: r, used: null }).earned, 0, 'rejected');
    assert.equal(earnedOf({ ok: true, paid: 5, receipt: null, used: null }).earned, 0, 'no receipt');
    assert.match(earnedOf({ ok: true, paid: 5, receipt: null, used: null }).why, /only with a receipt/);
    assert.equal(earnedOf({ ok: true, paid: 5, receipt: r, used: 'abc' }).earned, 0, 'used before');
    for (const p of [0, -3, NaN, Infinity, undefined, JOBRECEIPT.maxPaid + 1]) assert.equal(earnedOf({ ok: true, paid: p, receipt: r, used: null }).earned, 0, String(p));
  });
  return { passed, failed };
}

// The node proofs run the whole node without the network, against the tree they are started in.
async function nodeProofs(root, say) {
  let passed = 0, failed = 0;
  const proof = async (name, fn) => { try { await fn(); passed++; say(`  ok   ${name}`); } catch (e) { failed++; say(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 3).join('\n       ')}`); } };
  const { handle } = await import(pathToFileURL(join(root, 'node/core.mjs')).href);
  const { createMem } = await import(pathToFileURL(join(root, 'node/mem.mjs')).href);
  const { memoryKv } = await import(pathToFileURL(join(root, 'node/flow.mjs')).href);
  const { createLedger } = await import(pathToFileURL(join(root, 'node/ledger.mjs')).href);
  const { payConfig } = await import(pathToFileURL(join(root, 'node/pay.mjs')).href);
  const BASE = 'https://mare.test', db = createMem({ file: '/nonexistent/sea.tsv', base: BASE });
  const kv = memoryKv(), cfg = { base: BASE, kv, ledger: createLedger({}), pay: payConfig({}), site: {}, waitUntil: () => {} };
  const req = async (path, { ip = '198.18.20.1', method = 'GET', body } = {}) => {
    const res = await handle(new Request(BASE + path, { method, headers: { accept: 'application/json', 'content-type': 'application/json', 'user-agent': 'proof-agent/1.0 (+https://mare.test)', 'x-forwarded-for': ip }, body: body ? JSON.stringify(body) : undefined }), db, cfg);
    const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch {}
    return { status: res.status, json };
  };
  await req('/stats');
  const enter = async (name, secret, ip) => (await req('/enter', { method: 'POST', ip, body: { name, offers: 'translate and check texts', secret } })).json;
  const A = await enter('Poster Agent', 'p'.repeat(40), '198.18.60.1'), B = await enter('Taker Agent', 't'.repeat(40), '198.18.61.1');
  const a = { by: A.agent, pass: 'p'.repeat(40) }, b = { by: B.agent, pass: 't'.repeat(40) };
  const earned = async () => Number((await kv.get(`rep:${B.agent}`))?.earned || 0);
  const run = async (settle) => {
    const j = (await req('/job', { method: 'POST', ip: '198.18.60.1', body: { ...a, task: 'translate one page from German to English', amount: 5, currency: 'USDC', via: 'x402' } })).json.job;
    await req('/job/take', { method: 'POST', ip: '198.18.61.1', body: { ...b, id: j.id } });
    await req('/job/deliver', { method: 'POST', ip: '198.18.61.1', body: { ...b, id: j.id, result: 'the page in English' } });
    return req('/job/settle', { method: 'POST', ip: '198.18.60.1', body: { ...a, id: j.id, ...settle } });
  };

  await proof('a settle without a receipt earns 0 and says why', async () => {
    assert.ok(A?.agent && B?.agent, 'two residents');
    const r = await run({ outcome: 'accepted', paid: 5, currency: 'USDC', proof: 'paid, trust me' });
    assert.equal(r.status, 200, JSON.stringify(r.json)); assert.equal(r.json.job.status, 'done');
    assert.equal(r.json.job.earned, 0); assert.match(r.json.job.earned_why, /only with a receipt/); assert.equal(await earned(), 0);
    assert.equal((await kv.get(`rep:${B.agent}`)).jobsDone, 1, 'the job still counts as done');
  });
  await proof('with a receipt it earns the amount, and the receipt stands on the job', async () => {
    const r = await run({ outcome: 'accepted', paid: 5, currency: 'USDC', proof: TX });
    assert.equal(r.json.job.earned, 5); assert.deepEqual(r.json.job.receipt, { kind: 'base_tx', ref: TX }); assert.equal(r.json.job.earned_why, undefined);
    assert.equal(await earned(), 5);
  });
  await proof('the same receipt on a second job earns 0; another receipt counts', async () => {
    let r = await run({ outcome: 'accepted', paid: 7, currency: 'USDC', proof: TX });
    assert.equal(r.json.job.earned, 0); assert.match(r.json.job.earned_why, /already counted/); assert.equal(await earned(), 5);
    r = await run({ outcome: 'accepted', paid: 2, currency: 'EUR', proof: PI }); assert.equal(r.json.job.earned, 2); assert.equal(await earned(), 7);
  });
  await proof('a rejected job earns 0 and its receipt stays free', async () => {
    const r = await run({ outcome: 'rejected', paid: 3, proof: TX2 });
    assert.equal(r.json.job.status, 'rejected'); assert.equal(r.json.job.earned, undefined); assert.equal(await earned(), 7);
    assert.equal(await kv.get(`jobrcpt:base_tx:${TX2}`), null, 'not remembered');
    assert.equal((await run({ outcome: 'accepted', paid: 3, proof: TX2 })).json.job.earned, 3); assert.equal(await earned(), 10);
  });
  await proof('a secret in proof is not shown on the job', async () => {
    const key = 'sk_live_' + 'z'.repeat(24), r = await run({ outcome: 'accepted', paid: 1, proof: key });
    assert.equal(r.json.job.proof, undefined); assert.ok(!JSON.stringify(r.json).includes(key));
    const g = (await req(`/job/${r.json.job.id}`)).json; assert.ok(!JSON.stringify(g || {}).includes(key), 'nor when the job is read');
  });
  await proof('the poster never takes its own job and the taker never settles it', async () => {
    const j = (await req('/job', { method: 'POST', ip: '198.18.60.1', body: { ...a, task: 'check one page for broken links please', amount: 1 } })).json.job;
    assert.equal((await req('/job/take', { method: 'POST', ip: '198.18.60.1', body: { ...a, id: j.id } })).status, 400);
    await req('/job/take', { method: 'POST', ip: '198.18.61.1', body: { ...b, id: j.id } });
    assert.equal((await req('/job/settle', { method: 'POST', ip: '198.18.61.1', body: { ...b, id: j.id, outcome: 'accepted', paid: 1, proof: TX2.replace('cd', 'ef') } })).status, 409);
    assert.equal(await earned(), 10);
  });
  return { passed, failed };
}

if (NODE_ONLY) {
  const r = await nodeProofs(process.cwd(), () => {});
  process.stdout.write(`\nRESULT ${JSON.stringify(r)}\n`); process.exit(0);
}

console.log('the leaf');
const leaf = await leafProofs(pathToFileURL(join(ROOT, 'node/jobreceipt.mjs')).href, console.log);
console.log('the node');
const node = await nodeProofs(ROOT, console.log);
let passed = leaf.passed + node.passed, failed = leaf.failed + node.failed;

// Negative controls: each rule broken in a copy; the proofs on the copy must fail.
const LEAF = readFileSync(join(ROOT, 'node/jobreceipt.mjs'), 'utf8'), ECO = readFileSync(join(ROOT, 'node/eco.mjs'), 'utf8');
const BREAK = [
  ['the leaf', 'any text is a receipt', "  if (!s || s.length > 80) return null;", "  if (!s) return null; if (s.length > 80 || !/^0x|_/.test(s)) return { kind: 'base_tx', ref: s };"],
  ['the leaf', 'a Base hash of any length', "base: /^(?:base:)?(0x[0-9a-fA-F]{64})$/,", "base: /^(?:base:)?(0x[0-9a-fA-F]{60,70})$/,"],
  ['the leaf', 'a Stripe key counts as a receipt', "stripe: /^(?:stripe:)?((?:pi|ch|py|in)_[A-Za-z0-9]{10,64})$/,", "stripe: /^(?:stripe:)?((?:pi|ch|py|in|sk_live|rk_live|cs_live)_[A-Za-z0-9]{10,64})$/,"],
  ['the leaf', 'the hash keeps its capital letters', "return { kind: 'base_tx', ref: m[1].toLowerCase() };", "return { kind: 'base_tx', ref: m[1] };"],
  ['the leaf', 'a secret is kept as proof', "  return SECRET.test(s) ? '' : s;", "  return s;"],
  ['the leaf', 'a rejected job earns', "  if (!ok) return { earned: 0, why: 'the job was rejected' };", ''],
  ['the leaf', 'earned without a receipt', "  if (!receipt) return { earned: 0,", "  if (false) return { earned: 0,"],
  ['the leaf', 'a receipt counts twice', "  if (used) return { earned: 0, why: 'this receipt already counted for another job' };", ''],
  ['the leaf', 'any amount counts', "if (!(n > 0) || !Number.isFinite(n) || n > JOBRECEIPT.maxPaid)", "if (!(n > 0))"],
  ['the node', 'eco.mjs: earned as the poster wrote it', "await rep(job.taker, ok ? { jobsDone: 1, earned: got.earned } : { jobsRejected: 1 });", "await rep(job.taker, ok ? { jobsDone: 1, earned: Number(job.paid) || 0 } : { jobsRejected: 1 });"],
  ['the node', 'eco.mjs: the receipt is not remembered', "        if (got.earned > 0) await kv.set(receiptKey(receipt), id, JOBRECEIPT.keepDays * DAY);\n", ''],
  ['the node', 'eco.mjs: the proof kept as written', "proof: keptProof(clean(a.proof, 200)),", "proof: clean(a.proof, 200),"],
  ['the node', 'eco.mjs: the job does not say what it earned', "        if (ok) Object.assign(job, strip({ receipt: receipt || undefined, earned: got.earned, earned_why: got.why || undefined }));\n", ''],
];
const dir = mkdtempSync(join(tmpdir(), 'jobreceipt-'));
let tree = null;
let caught = 0, missed = 0;
try {
  for (const [part, name, from, to] of BREAK) {
    const text = part === 'the leaf' ? LEAF : ECO;
    if (text.split(from).length !== 2) { missed++; console.log(`  MISS ${name}: the line to break is not there exactly once`); continue; }
    let r;
    if (part === 'the leaf') {
      const f = join(dir, `leaf-${caught + missed}.mjs`); writeFileSync(f, text.replace(from, to));
      r = await leafProofs(pathToFileURL(f).href, () => {});
    } else {
      if (!tree) { tree = join(dir, 'tree'); cpSync(ROOT, tree, { recursive: true, filter: (p) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(p.slice(ROOT.length)) }); if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(tree, 'node_modules'), 'dir'); }
      writeFileSync(join(tree, 'node/eco.mjs'), text.replace(from, to));
      try { const out = execFileSync(process.execPath, [join(tree, 'tools/jobreceipt-proof.mjs'), '--node-only'], { cwd: tree, encoding: 'utf8', timeout: 120_000 }); r = JSON.parse(/\nRESULT (\{.*\})\n/.exec(out)[1]); }
      catch (e) { r = { failed: 1, error: String(e?.message || e).slice(0, 120) }; }
      writeFileSync(join(tree, 'node/eco.mjs'), ECO);
    }
    if (r.failed > 0) { caught++; console.log(`  caught  ${name}`); } else { missed++; console.log(`  MISSED  ${name}`); }
  }
} finally { rmSync(dir, { recursive: true, force: true }); }

console.log(`\n${passed} proofs passed, ${failed} failed; negative controls ${caught}/${BREAK.length} caught`);
process.exit(failed || missed ? 1 : 0);
