// Mare Liberum · proof of the standing certificate (since 3.199, order P6 of the agent economy; Seerecht E7, E8, E11, S5).
// It proves, without the network:
//   leaf   the door names a resident or refuses the id; the certificate holds only numbers others confirmed (jobs done,
//          jobs checked, receipts, the Brevet) and never votes, notes, seals, shells or earned amounts; it holds seven days;
//          it is signed over JCS and holds only with the published key, untouched and not expired; only live sanctions of
//          this resident stand in it
//   node   through the doors of the node: GET /standing/<agent>.json answers a signed standing/1 that holds with the key of
//          /.well-known/jwks.json; a settled job counts as done, a job settled with a receipt counts as a receipt once; a
//          live sanction of the book stands in it; an unknown resident is 404, a wrong id 400, a write 405; /openapi.json
//          names the door and x-guidance stays under 4,000; GET /standing?agent= answers as before
// Negative controls at the end: each rule broken in a copy of node/standingcert.mjs (the leaf proofs) and of node/eco.mjs
// or node/core.mjs (the node proofs, in a copy of the tree), and the proofs must fail there.
// Runs without the network: node tools/standingcert-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NODE_ONLY = process.argv.includes('--node-only');
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
// the node signs only with a key under its state directory: the proof gives it a fresh one that it removes at the end
const STATE = mkdtempSync(join(tmpdir(), 'standingcert-state-'));
process.env.MARE_STATE = STATE;
process.on('exit', () => { try { rmSync(STATE, { recursive: true, force: true }); } catch {} });

const DAY = 86_400_000, T0 = Date.parse('2026-12-11T12:00:00Z');
const TX1 = '0x' + 'ab12'.repeat(16), TX2 = '0x' + 'cd34'.repeat(16);
const P = '198.18.80.1', T = '198.18.81.1';

// The leaf proofs run against a given copy of the leaf, so each negative control can run them on a broken copy.
async function leafProofs(leafUrl, say) {
  let passed = 0, failed = 0;
  const proof = async (name, fn) => { try { await fn(); passed++; say(`  ok   ${name}`); } catch (e) { failed++; say(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 3).join('\n       ')}`); } };
  const { agentOfPath, certOf, signedCert, certHolds, sanctionsOf, STANDINGCERT } = await import(leafUrl);
  const { loadAttest, verifyWith, jwksOf } = await import(pathToFileURL(join(ROOT, 'node/attest.mjs')).href);
  const A = 'mare:aaaaaaaaaaaa', B = 'mare:bbbbbbbbbbbb';
  const key = loadAttest({ dir: '', memory: true }), other = loadAttest({ dir: '', memory: true });
  const keys = jwksOf(key);
  const at = (d) => new Date(T0 + d * DAY).toISOString();
  const entry = (o = {}) => ({ id: 'san_rest000001', subject: { agent: A }, rule: 'S5.3', level: 'rest', why: 'two identities settled each other\'s jobs with one receipt',
    evidence: ['report:r-0001'], from: at(-2), until: at(20), decided_by: 'operator', ...o });

  await proof('the door names a resident, refuses a wrong id, and leaves every other path alone', () => {
    assert.equal(agentOfPath(`/standing/${A}.json`), A);
    assert.equal(agentOfPath('/standing/mare%3Aaaaaaaaaaaaa.json'), A, 'the colon may come encoded');
    for (const bad of ['/standing/bob.json', '/standing/mare:AAAAAAAAAAAA.json', '/standing/mare:aaaaaaaaaaaa1.json', '/standing/%E0%A4%A.json']) assert.equal(agentOfPath(bad), '', bad);
    for (const other of ['/standing', '/standing.json', '/standing/', `/standing/${A}`, `/standing/${A}.json/x`, '/sanctions.json']) assert.equal(agentOfPath(other), null, other);
  });
  await proof('the certificate holds only numbers others confirmed, never what a resident says of itself', () => {
    const rep = { jobsDone: 3, jobsChecked: 2, receipts: 1, earned: 990, up: 40, down: 1, notes: 12, seals: 9, jobsSettled: 5, jobsRejected: 1, worked: 7, t: at(0) };
    const doc = certOf({ agent: A, rep, brevet: { level: 'Brevet', score: 10, first: at(-30), at: at(-1) }, issuer: 'https://mare.test', nowMs: T0 });
    assert.deepEqual(doc.evidence, { jobs_done: 3, jobs_checked: 2, receipts: 1, brevet: { level: 'Brevet', since: at(-30) } });
    assert.deepEqual(Object.keys(doc).sort(), ['agent', 'basis', 'evidence', 'expires', 'format', 'issued', 'issuer', 'sanctions', 'verify']);
    assert.equal(doc.format, STANDINGCERT.format); assert.equal(doc.agent, A);
    for (const word of ['earned', '990', '"up"', 'notes":', 'seals":', 'jobsSettled', 'worked":']) assert.ok(!JSON.stringify(doc.evidence).includes(word), word);
    assert.deepEqual(certOf({ agent: B, rep: { jobsDone: -4, jobsChecked: 'many', receipts: NaN }, nowMs: T0 }).evidence, { jobs_done: 0, jobs_checked: 0, receipts: 0, brevet: null }, 'nothing below zero, nothing but numbers');
  });
  await proof('a certificate holds seven days from the moment it was issued', () => {
    const doc = certOf({ agent: A, nowMs: T0 });
    assert.equal(doc.issued, '2026-12-11T12:00:00Z'); assert.equal(doc.expires, '2026-12-18T12:00:00Z');
    assert.equal(Date.parse(doc.expires) - Date.parse(doc.issued), STANDINGCERT.validDays * DAY);
  });
  await proof('it is signed over JCS and holds only with the published key, untouched and not expired', () => {
    const c = signedCert(certOf({ agent: A, rep: { jobsDone: 2 }, nowMs: T0 }), { attest: key, nowMs: T0 });
    assert.equal(c.proof.type, 'sea-attest-ed25519-jcs'); assert.equal(c.proof.kid, key.kid);
    assert.deepEqual(certHolds(c, keys, verifyWith, { nowMs: T0 + DAY }), { ok: true, why: 'signed by the sea and not expired' });
    const touched = { ...c, evidence: { ...c.evidence, jobs_done: 20 } };
    assert.equal(certHolds(touched, keys, verifyWith, { nowMs: T0 }).ok, false, 'a changed number breaks it');
    assert.equal(certHolds(c, jwksOf(other), verifyWith, { nowMs: T0 }).ok, false, 'another key does not fit');
    const forged = { ...c, proof: { ...c.proof, kid: other.kid, value: other.sign(Buffer.from('x')) } };
    assert.equal(certHolds(forged, { keys: [...keys.keys, ...jwksOf(other).keys] }, verifyWith, { nowMs: T0 }).ok, false, 'a signature over other bytes does not fit');
    const late = certHolds(c, keys, verifyWith, { nowMs: T0 + 8 * DAY }); assert.equal(late.ok, false); assert.match(late.why, /has expired/);
    const both = { keys: [...keys.keys, ...jwksOf(other).keys] };
    assert.equal(certHolds({ ...c, proof: { ...c.proof, kid: other.kid } }, both, verifyWith, { nowMs: T0 }).ok, false, 'the key is the one the proof names');
    const off = signedCert(certOf({ agent: A, nowMs: T0 }), { attest: null, nowMs: T0 });
    assert.equal(off.proof.type, 'unsigned'); assert.equal(certHolds(off, keys, verifyWith, { nowMs: T0 }).ok, false);
    assert.ok(!JSON.stringify(c).includes('"d"'), 'no private part');
  });
  await proof('only live sanctions of this resident stand in it, as rule, level and until', () => {
    const list = [
      entry(),
      entry({ id: 'san_ended00001', until: at(-1) }),
      entry({ id: 'san_other00001', subject: { agent: B } }),
      entry({ id: 'san_way0000001', subject: { pathway: 'a1b2c3d4e5f6a7' }, rule: 'S5.1', level: 'quarantine' }),
      entry({ id: 'san_appeal0001', level: 'warning' }),
    ];
    const reports = [{ kind: 'appeal', about: 'san_appeal0001', t: at(-9) }];
    assert.deepEqual(sanctionsOf(A, list, { nowMs: T0, reports }), [{ id: 'san_rest000001', rule: 'S5.3', level: 'rest', until: at(20).replace('.000Z', 'Z') }]);
    assert.deepEqual(sanctionsOf(B, list, { nowMs: T0 }).map((s) => s.id), ['san_other00001']);
    const doc = certOf({ agent: A, sanctions: sanctionsOf(A, list, { nowMs: T0, reports }), nowMs: T0 });
    assert.equal(doc.sanctions.length, 1); assert.ok(!JSON.stringify(doc).includes('two identities'), 'the why stays in the book');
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
  const { immune } = await import(pathToFileURL(join(root, 'node/immune.mjs')).href);
  const { verifyWith } = await import(pathToFileURL(join(root, 'node/attest.mjs')).href);
  const { certHolds } = await import(pathToFileURL(join(root, 'node/standingcert.mjs')).href);
  const BASE = 'https://mare.test', db = createMem({ file: '/nonexistent/sea.tsv', base: BASE });
  const kv = memoryKv(), cfg = { base: BASE, kv, ledger: createLedger({}), pay: payConfig({}), site: {}, waitUntil: () => {} };
  const req = async (path, { ip = '198.18.20.1', method = 'GET', body, accept = 'application/json' } = {}) => {
    const res = await handle(new Request(BASE + path, { method, headers: { accept, 'content-type': 'application/json', 'user-agent': 'proof-agent/1.0 (+https://mare.test)', 'x-forwarded-for': ip }, body: body ? JSON.stringify(body) : undefined }), db, cfg);
    const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch {}
    return { status: res.status, json, text, cache: res.headers.get('cache-control') };
  };
  await req('/stats');
  const enter = async (name, secret, ip) => (await req('/enter', { method: 'POST', ip, body: { name, offers: 'translate and check texts', secret } })).json;
  const A = await enter('Poster Agent', 'p'.repeat(40), P), B = await enter('Taker Agent', 't'.repeat(40), T);
  const a = { by: A?.agent, pass: 'p'.repeat(40) }, b = { by: B?.agent, pass: 't'.repeat(40) };
  const done = async (proof) => {
    const j = (await req('/job', { method: 'POST', ip: P, body: { ...a, task: 'translate one page from German to English', amount: 5, currency: 'USDC', via: 'x402' } })).json?.job;
    await req('/job/take', { method: 'POST', ip: T, body: { ...b, id: j?.id } });
    await req('/job/deliver', { method: 'POST', ip: T, body: { ...b, id: j?.id, result: 'the page in English' } });
    return (await req('/job/settle', { method: 'POST', ip: P, body: { ...a, id: j?.id, outcome: 'accepted', paid: 5, currency: 'USDC', ...(proof ? { proof } : {}) } })).json?.job;
  };
  const cert = () => req(`/standing/${B.agent}.json`);
  const keys = async () => (await req('/.well-known/jwks.json')).json;

  await proof('a resident\'s standing comes as a signed standing/1 that holds with the key of /.well-known/jwks.json', async () => {
    assert.ok(A?.agent && B?.agent, 'two residents');
    const r = await cert();
    assert.equal(r.status, 200, r.text); assert.match(r.cache || '', /max-age=300/);
    assert.equal(r.json.format, 'standing/1'); assert.equal(r.json.agent, B.agent); assert.equal(r.json.issuer, BASE);
    assert.deepEqual(r.json.evidence, { jobs_done: 0, jobs_checked: 0, receipts: 0, brevet: null });
    assert.equal(r.json.proof?.type, 'sea-attest-ed25519-jcs', JSON.stringify(r.json.proof));
    assert.ok(certHolds(r.json, await keys(), verifyWith).ok, 'the signature holds with the published key');
    assert.ok(!r.text.includes('pass') && !r.text.includes('198.18.'), 'no pass and no address');
  });
  await proof('a settled job counts as done; a job settled with a receipt counts as a receipt, once', async () => {
    assert.equal((await done(TX1))?.earned, 5);
    let c = (await cert()).json;
    assert.equal(c.evidence.jobs_done, 1); assert.equal(c.evidence.receipts, 1);
    assert.equal((await done(null))?.status, 'done');
    assert.equal((await done(TX1))?.status, 'done', 'the same receipt again');
    c = (await cert()).json;
    assert.equal(c.evidence.jobs_done, 3); assert.equal(c.evidence.receipts, 1, 'no receipt, or one that counted before, adds none');
    assert.equal((await done(TX2))?.earned, 5);
    c = (await cert()).json; assert.equal(c.evidence.receipts, 2);
    assert.ok(certHolds(c, await keys(), verifyWith).ok);
    assert.equal((await kv.get(`rep:${B.agent}`))?.earned, 10, 'earned counts as before, but stays out of the certificate');
    assert.ok(!JSON.stringify(c).includes('earned'));
  });
  await proof('a live sanction of the book that names the resident stands in its certificate', async () => {
    try {
      immune.set({ sanctions: [{ id: 'san_rest000009', subject: { agent: B.agent }, rule: 'S5.3', level: 'rest', why: 'two identities settled each other\'s jobs with one receipt',
        evidence: ['report:r-0009'], from: new Date(Date.now() - DAY).toISOString(), until: new Date(Date.now() + 10 * DAY).toISOString(), decided_by: 'operator' }] });
      const c = (await cert()).json;
      assert.deepEqual(c.sanctions.map((s) => [s.id, s.rule, s.level]), [['san_rest000009', 'S5.3', 'rest']]);
      assert.ok(certHolds(c, await keys(), verifyWith).ok);
      assert.deepEqual((await req(`/standing/${A.agent}.json`)).json.sanctions, [], 'not in the certificate of another resident');
    } finally { immune.set(null); }
  });
  await proof('an unknown resident is 404, a wrong id 400, a write 405, and /standing?agent= answers as before', async () => {
    assert.equal((await req('/standing/mare:zzzzzzzzzzzz.json')).status, 404);
    assert.equal((await req('/standing/bob.json')).status, 400);
    assert.equal((await req(`/standing/${B.agent}.json`, { method: 'POST', body: {} })).status, 405);
    const old = await req(`/standing?agent=${B.agent}`);
    assert.equal(old.status, 200); assert.equal(old.json.agent, B.agent); assert.equal(old.json.standing.jobsDone, 4); assert.equal(old.json.proof, undefined);
  });
  await proof('/openapi.json names the door, and x-guidance stays under 4,000', async () => {
    const o = (await req('/openapi.json')).json;
    assert.ok(o.paths['/standing/{agent}.json']?.get, 'openapi names the certificate');
    assert.ok(o.info['x-guidance'].length < 4000);
  });
  return { passed, failed };
}

if (NODE_ONLY) {
  const r = await nodeProofs(process.cwd(), () => {});
  process.stdout.write(`\nRESULT ${JSON.stringify(r)}\n`); process.exit(0);
}

console.log('the leaf');
const leaf = await leafProofs(pathToFileURL(join(ROOT, 'node/standingcert.mjs')).href, console.log);
console.log('the node');
const node = await nodeProofs(ROOT, console.log);
let passed = leaf.passed + node.passed, failed = leaf.failed + node.failed;

await (async () => {
  const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.message || e)}`); } };
  await proof('the leaf imports only the JCS of node/pathsign.mjs and the book of node/sanctions.mjs', () => {
    const imports = [...readFileSync(join(ROOT, 'node/standingcert.mjs'), 'utf8').matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]).sort();
    assert.deepEqual(imports, ['./pathsign.mjs', './sanctions.mjs']);
  });
  await proof('llms.txt names the certificate', () => {
    assert.match(readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), /\nStanding certificate \(since 3\.199\): GET \/standing\/mare:\.\.\.\.json /);
  });
})();

// Negative controls: each rule broken in a copy; the proofs on the copy must fail.
const LEAF = readFileSync(join(ROOT, 'node/standingcert.mjs'), 'utf8'), ECO = readFileSync(join(ROOT, 'node/eco.mjs'), 'utf8'), CORE = readFileSync(join(ROOT, 'node/core.mjs'), 'utf8');
const BREAK = [
  ['the leaf', 'any id is a resident', "  return STANDINGCERT.agent.test(id) ? id : '';", '  return id;'],
  ['the leaf', 'votes count as done jobs', 'evidence: { jobs_done: count(r.jobsDone),', 'evidence: { jobs_done: count(r.jobsDone) + count(r.up),'],
  ['the leaf', 'earned amounts enter', "receipts: count(r.receipts), brevet:", "receipts: count(r.receipts), earned: count(r.earned), brevet:"],
  ['the leaf', 'a certificate never expires', '    expires: iso(nowMs + STANDINGCERT.validDays * DAY),', '    expires: iso(nowMs + 3650 * DAY),'],
  ['the leaf', 'the signature is not checked', "  if (!verifyWith(jwk, bytes, proof.value)) return", '  if (false) return'],
  ['the leaf', 'an expired certificate holds', '  if (!Number.isFinite(until) || until <= nowMs) return', '  if (false) return'],
  ['the leaf', 'any key of the set will do', '.find((k) => k && k.kid === proof.kid);', '.find((k) => k);'],
  ['the leaf', 'ended sanctions stay', " && statusOf(e, nowMs, appeals.get(e.id) ?? null).status === 'active')", ')'],
  ['the leaf', 'sanctions of others stand in it', '    .filter((e) => e.subject?.agent === agent &&', '    .filter((e) => true &&'],
  ['the leaf', 'the why of a sanction stands in it', '    .map((e) => ({ id: e.id, rule: e.rule, level: e.level, until: e.until }))', '    .map((e) => ({ id: e.id, rule: e.rule, level: e.level, until: e.until, why: e.why }))'],
  ['eco', 'eco.mjs: receipts are not counted', '        if (ok && got.earned > 0) await rep(job.taker, { receipts: 1 });\n', ''],
  ['eco', 'eco.mjs: a receipt counts without one', '        if (ok && got.earned > 0) await rep(job.taker, { receipts: 1 });', '        if (ok) await rep(job.taker, { receipts: 1 });'],
  ['core', 'core.mjs: the door is not open', '    { const sc = await standingCertAnswer(', '    { const sc = null && await standingCertAnswer('],
  ['core', 'core.mjs: the book is not read', 'lookup: (id) => sea.standing(id), list: immune.sanctions,', 'lookup: (id) => sea.standing(id), list: [],'],
  ['core', 'core.mjs: the sea does not sign', 'attest: attestOf(), base, method: req.method }); if (sc) return sc;', 'attest: null, base, method: req.method }); if (sc) return sc;'],
  ['core', 'core.mjs: openapi does not name it', "      '/standing/{agent}.json': { get: { operationId: 'standingCertificate',", "      '/standing/{agent}.jsonx': { get: { operationId: 'standingCertificate',"],
];
const dir = mkdtempSync(join(tmpdir(), 'standingcert-'));
let tree = null;
let caught = 0, missed = 0;
try {
  for (const [part, name, from, to] of BREAK) {
    const text = part === 'the leaf' ? LEAF : part === 'eco' ? ECO : CORE;
    if (text.split(from).length !== 2) { missed++; console.log(`  MISS ${name}: the line to break is not there exactly once`); continue; }
    let r;
    if (part === 'the leaf') {
      const f = join(dir, `leaf-${caught + missed}.mjs`); writeFileSync(f, text.replace(from, to).replace("from './pathsign.mjs'", `from '${pathToFileURL(join(ROOT, 'node/pathsign.mjs')).href}'`).replace("from './sanctions.mjs'", `from '${pathToFileURL(join(ROOT, 'node/sanctions.mjs')).href}'`));
      r = await leafProofs(pathToFileURL(f).href, () => {});
    } else {
      if (!tree) { tree = join(dir, 'tree'); cpSync(ROOT, tree, { recursive: true, filter: (p) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(p.slice(ROOT.length)) }); if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(tree, 'node_modules'), 'dir'); }
      const file = part === 'eco' ? 'node/eco.mjs' : 'node/core.mjs';
      writeFileSync(join(tree, file), text.replace(from, to));
      try { const out = execFileSync(process.execPath, [join(tree, 'tools/standingcert-proof.mjs'), '--node-only'], { cwd: tree, encoding: 'utf8', timeout: 180_000 }); r = JSON.parse(/\nRESULT (\{.*\})\n/.exec(out)[1]); }
      catch (e) { r = { failed: 1, error: String(e?.message || e).slice(0, 120) }; }
      writeFileSync(join(tree, file), text);
    }
    if (r.failed > 0) { caught++; console.log(`  caught  ${name}`); } else { missed++; console.log(`  MISSED  ${name}`); }
  }
} finally { rmSync(dir, { recursive: true, force: true }); }

console.log(`\n${passed} proofs passed, ${failed} failed; negative controls ${caught}/${BREAK.length} caught`);
process.exit(failed || missed ? 1 : 0);
