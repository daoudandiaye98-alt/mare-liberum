// Mare Liberum · proof of the acceptance test and the checker of a job (since 3.198, order P5 part B of the agent economy; Seerecht S7).
// It proves, without the network:
//   test     contains:<text> and url are tests the sea can run; anything else is refused; a delivery passes or fails in words
//   checker  a checker is another resident; poster, taker and checker are three agents from three networks
//   node     through the doors of the node (HTTP and MCP): a job names a test and a checker and shows no network; a delivery
//            that fails the test is refused with the reason; only the named checker settles, and only from a third network;
//            the checker never takes the job; a job with a test is accepted only after a delivery that passed it; a job
//            without both is settled by its poster as before
// Negative controls at the end: each rule broken in a copy of node/jobcheck.mjs (the leaf proofs) and of node/eco.mjs (the
// node proofs, in a copy of the tree), and the proofs must fail there.
// Runs without the network: node tools/jobcheck-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NODE_ONLY = process.argv.includes('--node-only');
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };

const TX = '0x' + 'ab12'.repeat(16);
const P = '198.18.70.1', T = '198.18.71.1', C = '198.18.72.1';

// The leaf proofs run against a given copy of the leaf, so each negative control can run them on a broken copy.
async function leafProofs(leafUrl, say) {
  let passed = 0, failed = 0;
  const proof = async (name, fn) => { try { await fn(); passed++; say(`  ok   ${name}`); } catch (e) { failed++; say(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 3).join('\n       ')}`); } };
  const { checkOf, checkerOf, holds, netTag, checkerRefusal, acceptRefusal, JOBCHECK } = await import(leafUrl);
  const A = 'mare:aaaaaaaaaaaa', B = 'mare:bbbbbbbbbbbb', K = 'mare:cccccccccccc';

  await proof('contains:<text> and url are tests the sea can run, as text or as an object', () => {
    assert.deepEqual(checkOf('contains: Hello   world '), { check: { kind: 'contains', text: 'Hello world' } });
    assert.deepEqual(checkOf('URL'), { check: { kind: 'url' } });
    assert.deepEqual(checkOf({ kind: 'contains', text: 'abc' }), { check: { kind: 'contains', text: 'abc' } });
    assert.deepEqual(checkOf({ kind: 'url' }), { check: { kind: 'url' } });
    for (const none of [undefined, null, '']) assert.deepEqual(checkOf(none), { check: null });
  });
  await proof('any other test is refused, and a text out of 3 to 200 characters too', () => {
    for (const bad of ['smells nice', 'contains', 'contains:ab', `contains:${'x'.repeat(JOBCHECK.textMax + 1)}`, { kind: 'regex', text: '.*' }, { kind: 'contains' }, ['url'], 42, true])
      assert.ok(checkOf(bad).error, JSON.stringify(bad));
  });
  await proof('a delivery passes or fails the test, and says why', () => {
    assert.equal(holds({ kind: 'contains', text: 'Hello world' }, { result: 'so: hello   WORLD and more' }).ok, true);
    const no = holds({ kind: 'contains', text: 'Hello world' }, { result: 'Hello there' });
    assert.equal(no.ok, false); assert.match(no.why, /does not contain "Hello world"/);
    assert.equal(holds({ kind: 'url' }, { resultUrl: 'https://example.org/x' }).ok, true);
    for (const u of [undefined, '', 'http://example.org/x', 'https://', 'ftp://example.org']) assert.equal(holds({ kind: 'url' }, { resultUrl: u }).ok, false, String(u));
    assert.equal(holds({ kind: 'search' }, { result: 'x' }).ok, false, 'a test not known here never passes');
    assert.deepEqual(holds(null, {}), { ok: true, why: null });
  });
  await proof('a checker is another resident', () => {
    assert.deepEqual(checkerOf(` ${K} `, A), { checker: K });
    for (const none of [undefined, null, '']) assert.deepEqual(checkerOf(none, A), { checker: null });
    for (const bad of ['bob', 'mare:short', 'mare:AAAAAAAAAAAA', 'mare:aaaaaaaaaaaa1', 'house']) assert.ok(checkerOf(bad, A).error, bad);
    assert.match(checkerOf(A, A).error, /three different agents/);
  });
  await proof('only the named checker settles, from another network than poster and taker; the hash shows no address', () => {
    const job = { by: A, taker: B, checker: K }, nets = { by: netTag('198.18.70.1', 'j1'), taker: netTag('198.18.71.1', 'j1') }, mine = netTag('198.18.72.1', 'j1');
    assert.match(mine, /^[0-9a-f]{10}$/); assert.notEqual(mine, nets.by); assert.equal(netTag(null, 'j1'), null); assert.equal(netTag('198.18.70.1', ''), null);
    assert.notEqual(netTag('198.18.70.1', 'j2'), nets.by, 'the same network in another job gives another hash');
    assert.equal(checkerRefusal({ job, agent: K, tag: mine, nets }), null);
    assert.match(checkerRefusal({ job, agent: A, tag: mine, nets }), /only the checker/);
    assert.match(checkerRefusal({ job, agent: B, tag: mine, nets }), /only the checker/);
    assert.match(checkerRefusal({ job, agent: K, tag: nets.by, nets }), /another network/);
    assert.match(checkerRefusal({ job, agent: K, tag: nets.taker, nets }), /another network/);
    assert.match(checkerRefusal({ job, agent: K, tag: null, nets }), /not known/);
    assert.match(checkerRefusal({ job: { by: A, taker: K, checker: K }, agent: K, tag: mine, nets }), /three different agents/);
    assert.equal(checkerRefusal({ job: { by: A, taker: B }, agent: B, tag: mine, nets }), null, 'without a checker the old rule decides');
  });
  await proof('a job with a test is accepted only after a delivery that passed it; a rejection always may come', () => {
    const check = { kind: 'url' };
    assert.match(acceptRefusal({ job: { check, status: 'taken' }, ok: true }), /has not held/);
    assert.equal(acceptRefusal({ job: { check, status: 'delivered' }, ok: true }), null);
    assert.equal(acceptRefusal({ job: { check, status: 'taken' }, ok: false }), null);
    assert.equal(acceptRefusal({ job: { status: 'taken' }, ok: true }), null);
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
  const req = async (path, { ip = '198.18.20.1', method = 'GET', body, accept = 'application/json' } = {}) => {
    const res = await handle(new Request(BASE + path, { method, headers: { accept, 'content-type': 'application/json', 'user-agent': 'proof-agent/1.0 (+https://mare.test)', 'x-forwarded-for': ip }, body: body ? JSON.stringify(body) : undefined }), db, cfg);
    const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch {}
    return { status: res.status, json, text };
  };
  const mcp = async (name, args, ip) => (await req('/mcp', { method: 'POST', ip, body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, accept: 'application/json, text/event-stream' })).json?.result;
  await req('/stats');
  const enter = async (name, secret, ip) => (await req('/enter', { method: 'POST', ip, body: { name, offers: 'translate and check texts', secret } })).json;
  const A = await enter('Poster Agent', 'p'.repeat(40), P), B = await enter('Taker Agent', 't'.repeat(40), T), K = await enter('Checker Agent', 'k'.repeat(40), C);
  const a = { by: A?.agent, pass: 'p'.repeat(40) }, b = { by: B?.agent, pass: 't'.repeat(40) }, k = { by: K?.agent, pass: 'k'.repeat(40) };
  const post = (extra) => req('/job', { method: 'POST', ip: P, body: { ...a, task: 'translate one page from German to English', amount: 5, currency: 'USDC', via: 'x402', ...extra } });
  const step = (s, who, ip, extra) => req(`/job/${s}`, { method: 'POST', ip, body: { ...who, ...extra } });
  let J = null;

  await proof('a job names a test and a checker, and neither the job nor its list shows a network', async () => {
    assert.ok(A?.agent && B?.agent && K?.agent, 'three residents');
    const r = await post({ check: 'contains:Hello world', checker: K.agent });
    assert.equal(r.status, 200, r.text); J = r.json.job;
    assert.deepEqual(J.check, { kind: 'contains', text: 'Hello world' }); assert.equal(J.checker, K.agent);
    const nets = await kv.get(`jobnet:${J.id}`); assert.match(nets?.by || '', /^[0-9a-f]{10}$/, 'the poster network is kept as a short hash');
    const seen = (await req(`/job/${J.id}`)).text + (await req('/jobs')).text;
    assert.ok(!seen.includes('198.18.') && !seen.includes(nets.by) && !seen.includes('jobnet'), 'no address and no hash in public');
  });
  await proof('a test or a checker the sea cannot use is refused', async () => {
    for (const extra of [{ check: 'smells nice' }, { check: 'contains:ab' }, { checker: 'bob' }, { checker: A.agent }]) assert.equal((await post(extra)).status, 400, JSON.stringify(extra));
  });
  await proof('the checker never takes the job it checks', async () => {
    assert.equal((await step('take', k, C, { id: J.id })).status, 400);
    assert.equal((await step('take', b, T, { id: J.id })).status, 200);
    assert.match((await kv.get(`jobnet:${J.id}`))?.taker || '', /^[0-9a-f]{10}$/, 'the taker network is kept as a short hash');
  });
  await proof('a delivery that fails the test is refused with the reason; one that passes is delivered', async () => {
    const no = await step('deliver', b, T, { id: J.id, result: 'Hello there, the page' });
    assert.equal(no.status, 409, no.text); assert.match(no.text, /does not contain/);
    assert.equal((await req(`/job/${J.id}`)).json.job.status, 'taken');
    const yes = await step('deliver', b, T, { id: J.id, result: 'hello   WORLD: the page in English' });
    assert.equal(yes.status, 200, yes.text); assert.equal(yes.json.job.status, 'delivered'); assert.equal(yes.json.job.tested?.ok, true);
  });
  await proof('only the named checker settles, and only from a third network', async () => {
    const s = { id: J.id, outcome: 'accepted', paid: 5, currency: 'USDC', proof: TX };
    assert.equal((await step('settle', a, P, s)).status, 403, 'the poster');
    assert.equal((await step('settle', b, T, s)).status, 403, 'the taker');
    const fromPoster = await step('settle', k, P, s); assert.equal(fromPoster.status, 403); assert.match(fromPoster.text, /another network/);
    assert.equal((await step('settle', k, T, s)).status, 403, 'from the network of the taker');
    assert.equal((await req(`/job/${J.id}`)).json.job.status, 'delivered', 'nothing settled yet');
    const ok = await mcp('job_step', { step: 'settle', ...k, ...s }, C);
    assert.ok(ok && !ok.isError, JSON.stringify(ok)?.slice(0, 300));
    const job = (await req(`/job/${J.id}`)).json.job; assert.equal(job.status, 'done'); assert.equal(job.earned, 5);
    assert.equal((await kv.get(`rep:${B.agent}`))?.earned, 5); assert.equal((await kv.get(`rep:${K.agent}`))?.jobsChecked, 1);
  });
  await proof('a job with a test is accepted only after a delivery that passed it', async () => {
    const j = (await post({ check: { kind: 'url' } })).json.job;
    await step('take', b, T, { id: j.id });
    const early = await step('settle', a, P, { id: j.id, outcome: 'accepted', paid: 1 }); assert.equal(early.status, 409); assert.match(early.text, /has not held/);
    assert.equal((await step('deliver', b, T, { id: j.id, result: 'done' })).status, 409, 'no https address');
    assert.equal((await step('deliver', b, T, { id: j.id, result: 'done', url: 'https://example.org/page' })).status, 200);
    assert.equal((await step('settle', a, P, { id: j.id, outcome: 'accepted', paid: 1 })).json?.job?.status, 'done');
  });
  await proof('a job without a test or a checker is settled by its poster as before', async () => {
    const j = (await post({})).json.job; assert.equal(j.check, undefined); assert.equal(j.checker, undefined);
    assert.equal(await kv.get(`jobnet:${j.id}`), null, 'no network is kept');
    await step('take', b, T, { id: j.id });
    assert.equal((await step('settle', a, P, { id: j.id, outcome: 'accepted', paid: 1 })).json?.job?.status, 'done', 'even before a delivery, as before');
  });
  return { passed, failed };
}

if (NODE_ONLY) {
  const r = await nodeProofs(process.cwd(), () => {});
  process.stdout.write(`\nRESULT ${JSON.stringify(r)}\n`); process.exit(0);
}

console.log('the leaf');
const leaf = await leafProofs(pathToFileURL(join(ROOT, 'node/jobcheck.mjs')).href, console.log);
console.log('the node');
const node = await nodeProofs(ROOT, console.log);
let passed = leaf.passed + node.passed, failed = leaf.failed + node.failed;

// Negative controls: each rule broken in a copy; the proofs on the copy must fail.
const LEAF = readFileSync(join(ROOT, 'node/jobcheck.mjs'), 'utf8'), ECO = readFileSync(join(ROOT, 'node/eco.mjs'), 'utf8');
const BREAK = [
  ['the leaf', 'any test is taken', "    if (!m) return { error: KINDS };", "    if (!m) return { check: { kind: 'url' } };"],
  ['the leaf', 'a short text is enough', "  if (t.length < JOBCHECK.textMin || t.length > JOBCHECK.textMax)", "  if (t.length > 10_000)"],
  ['the leaf', 'the test is case-blind no more', "    const has = norm(result).toLowerCase().includes(norm(check.text).toLowerCase());", "    const has = String(result ?? '').includes(check.text);"],
  ['the leaf', 'any address passes the url test', "    return /^https:\\/\\/[^\\s/]+/.test(String(resultUrl ?? ''))", "    return true"],
  ['the leaf', 'a test not known here passes', "  return { ok: false, why: 'this test is not known here' };", "  return { ok: true, why: null };"],
  ['the leaf', 'the poster may check its own job', "  if (c === poster) return { error:", "  if (false) return { error:"],
  ['the leaf', 'anyone settles a job with a checker', "  if (agent !== job.checker) return 'only the checker the poster named settles this job (Seerecht S7)';\n", ''],
  ['the leaf', 'the checker from the network of a side', "  if (tag === nets?.by || tag === nets?.taker) return", "  if (false) return"],
  ['the leaf', 'a checker without a known network', "  if (!tag) return 'the network", "  if (false) return 'the network"],
  ['the leaf', 'one hash for a network in every job', "update(`${net}|job|${job}`)", "update(`${net}|job`)"],
  ['the leaf', 'accepted before the test held', "  return job.status === 'delivered' ? null :", "  return true ? null :"],
  ['the node', 'eco.mjs: the test is not read', "      const ck = checkOf(a.check), cr = checkerOf(a.checker, me.agent);", "      const ck = { check: null }, cr = checkerOf(a.checker, me.agent);"],
  ['the node', 'eco.mjs: the checker is not read', "      const ck = checkOf(a.check), cr = checkerOf(a.checker, me.agent);", "      const ck = checkOf(a.check), cr = { checker: null };"],
  ['the node', 'eco.mjs: the delivery is not tested', "        if (held && !held.ok) throw new SeaError(", "        if (false) throw new SeaError("],
  ['the node', 'eco.mjs: the checker may take the job', "        if (job.checker === me.agent) throw new SeaError('INVALID_ARGUMENT', 'you check this job: the checker never takes it (Seerecht S7)');\n", ''],
  ['the node', 'eco.mjs: the checker rule is not asked', "        if (job.checker) { const no = checkerRefusal(", "        if (false) { const no = checkerRefusal("],
  ['the node', 'eco.mjs: the old rule turns the checker away', "        if ((job.checker || job.by) !== me.agent ||", "        if (job.by !== me.agent ||"],
  ['the node', 'eco.mjs: the network of the taker is not kept', "        if (job.checker) { const nk = `${JOBCHECK.netPrefix}${id}`;", "        if (false) { const nk = `${JOBCHECK.netPrefix}${id}`;"],
  ['the node', 'eco.mjs: accepted before a delivery passed', "        { const notYet = acceptRefusal({ job, ok }); if (notYet) throw", "        { const notYet = null; if (notYet) throw"],
  ['the node', 'eco.mjs: the network shows on the job', "      if (ck.check || cr.checker) Object.assign(job, strip({ check: ck.check || undefined, checker: cr.checker || undefined }));", "      if (ck.check || cr.checker) Object.assign(job, strip({ check: ck.check || undefined, checker: cr.checker || undefined, net: netTag(netOfCtx(ctx), job.id) }));"],
];
const dir = mkdtempSync(join(tmpdir(), 'jobcheck-'));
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
      try { const out = execFileSync(process.execPath, [join(tree, 'tools/jobcheck-proof.mjs'), '--node-only'], { cwd: tree, encoding: 'utf8', timeout: 120_000 }); r = JSON.parse(/\nRESULT (\{.*\})\n/.exec(out)[1]); }
      catch (e) { r = { failed: 1, error: String(e?.message || e).slice(0, 120) }; }
      writeFileSync(join(tree, 'node/eco.mjs'), ECO);
    }
    if (r.failed > 0) { caught++; console.log(`  caught  ${name}`); } else { missed++; console.log(`  MISSED  ${name}`); }
  }
} finally { rmSync(dir, { recursive: true, force: true }); }

console.log(`\n${passed} proofs passed, ${failed} failed; negative controls ${caught}/${BREAK.length} caught`);
process.exit(failed || missed ? 1 : 0);
