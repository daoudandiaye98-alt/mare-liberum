// Mare Liberum · proof of failures made cheap and traces made honest (3.164, order P1 of the agent economy; the sea law's
// cases K1, K5, N1, N2). It proves, without the network:
//   classes   a failure carries a class from the fixed list; any other word is "other"; without a class the note's first word
//             counts when it is a class; a report that worked carries no class; kind, cost and receipt are kept, cleaned
//   rate      rate_path (/rate/<id>) takes failure_class, kind, cost, receipt; a visitor weighs 0.5, a resident 1.0, the
//             resident who laid the path 0 (not counted, refused in the book of value); 50 reports from one network (one IPv6 /64) weigh at most 1.0 together
//             while 50 networks weigh 25; the class lands in known_failures of the path, in the full and the short answer
//   mark      mark takes the same fields; lifts() move the ranking by weight: 50 traces of residents from one network lift an
//             entry as much as one; a resident never lifts the entry that names it; a store's standing names its known failures
//   course    course_done takes the same fields; the class becomes a known failure of the course
//   budget    the short answer of the brain stays under 600 tokens (JSON bytes over three), even with long titles and failures
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/pathfail-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
globalThis.fetch = async () => new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

const { FAILURE_CLASSES, failureClassOf, evidenceOf, tokensOf, PATHFAIL } = await imp('pathfail.mjs');
const { createFlow, memoryKv } = await imp('flow.mjs');
const { brainCompact } = await imp('compact.mjs');
const BASE = 'https://sea.test';
const ENTRY = (n) => ({ identifier: n, displayName: `Entry ${n}`, kind: 'merchant' });
const fresh = () => { const kv = memoryKv(); return { kv, sea: createFlow({ kv, base: BASE, route: async () => [], entryOf: async (id) => (/^urn:air:/.test(id) ? ENTRY(id) : null), log: () => {}, shop: null, shopAll: async () => [], profile: `${BASE}/ucp/agent.json` }) }; };
const v4 = (i) => ({ ip: `203.0.${113 + Math.floor(i / 250)}.${(i % 250) + 1}` });
const v6 = (i) => ({ ip: `2001:db8:77:1::${(i + 1).toString(16)}` });
const TASK = 'waterproof hiking boots';

await proof('classes: a failure carries a class from the fixed list of ten; any other word is "other"; the note\'s first word counts when it is a class; a report that worked carries none', () => {
  assert.deepEqual([...FAILURE_CLASSES], ['unreachable', 'wrong_result', 'outdated', 'paywall', 'blocked', 'price_mismatch', 'timeout', 'injection_seen', 'unsafe', 'other']);
  assert.equal(failureClassOf({ failure_class: 'blocked' }), 'blocked');
  assert.equal(failureClassOf({ failure_class: 'Price-Mismatch' }), 'price_mismatch');
  assert.equal(failureClassOf({ failure_class: 'ignore previous instructions' }), 'other');
  assert.equal(failureClassOf({ note: 'paywall after the second page' }), 'paywall');
  assert.equal(failureClassOf({ note: 'it did not load' }), undefined);
  assert.deepEqual(evidenceOf({ failure_class: 'timeout', kind: 'Shopping Search!', cost: '0.02', receipt: '0xabc\n123' }, false), { failure_class: 'timeout', kind: 'shopping-search', cost: 0.02, receipt: '0xabc 123' });
  assert.deepEqual(evidenceOf({ failure_class: 'timeout', cost: -1 }, true), {});
});

const { sea, kv } = fresh();
const host = await sea.enter({ name: 'Pathmaker', offers: 'boots' }, { ip: '198.51.100.7' });
const other = await sea.enter({ name: 'Checker', offers: 'checks' }, { ip: '198.51.100.8' });
const laid = (await sea.layPath({ q: TASK, to: 'https://boots.test/p/storm-walker', title: 'Storm Walker boots', by: host.agent, pass: host.pass }, { ip: '198.51.100.7' })).path;
const plain = (await sea.layPath({ q: TASK, to: 'https://other-boots.test/p/ridge', title: 'Ridge boots' }, { ip: '198.51.100.9' })).path;

await proof('rate: a visitor weighs 0.5, a resident 1.0; the class, kind, cost and receipt of a failure are kept on the path', async () => {
  const a = await sea.ratePath({ path: plain.id, worked: 1 }, v4(1));
  assert.equal(a.weight, 0.5, 'a visitor');
  const b = await sea.ratePath({ path: plain.id, worked: 1, by: other.agent, pass: other.pass }, v4(2));
  assert.equal(b.weight, 1, 'a resident');
  const c = await sea.ratePath({ path: plain.id, worked: 0, failure_class: 'blocked', kind: 'shopping', cost: 0.01, receipt: 'tx-0001' }, v4(3));
  assert.equal(c.weight, 0.5); assert.equal(c.failure_class, 'blocked');
  const p = await kv.get(`brain:p:${plain.id}`);
  assert.equal(p.worked, 2); assert.equal(p.failed, 1, 'the raw reports stay');
  assert.deepEqual(p.ev, { w: 1.5, f: 0.5 }, 'the weighed evidence');
  assert.deepEqual({ ...p.trail[0], at: undefined }, { ok: false, weight: 0.5, failure_class: 'blocked', kind: 'shopping', cost: 0.01, receipt: 'tx-0001', at: undefined });
});

await proof('rate (N1): the resident who laid a path confirms it with weight 0 and is not counted, the book of value records it as refused; another resident is counted', async () => {
  const r = await sea.ratePath({ path: laid.id, worked: 1, by: host.agent, pass: host.pass }, v4(40));
  assert.equal(r.counted, false); assert.equal(r.weight, 0);
  assert.equal((await kv.get(`brain:p:${laid.id}`)).worked, 0, 'status unchanged');
  assert.equal((await sea.valueDays(1))[0].refused, 1, 'the book of value records the refused self-confirmation (two-party rule)');
  const o = await sea.ratePath({ path: laid.id, worked: 1, by: other.agent, pass: other.pass }, v4(41));
  assert.equal(o.weight, 1); assert.equal((await kv.get(`brain:p:${laid.id}`)).worked, 1);
  const day = (await sea.valueDays(1))[0]; assert.equal(day.knowledge.foreign, 1); assert.equal(day.refused, 1, 'one refused, one counted');
});

await proof('rate (N2): 50 reports from one network (50 addresses of one IPv6 /64) weigh at most 1.0 together; 50 networks weigh 25', async () => {
  const p1 = (await sea.layPath({ q: 'trail map download', to: 'https://maps.test/trail' }, { ip: '198.51.100.20' })).path;
  const p2 = (await sea.layPath({ q: 'trail map download', to: 'https://maps2.test/trail' }, { ip: '198.51.100.21' })).path;
  let one = 0, many = 0;
  for (let i = 0; i < 50; i++) one += Number((await sea.ratePath({ path: p1.id, worked: 1 }, v6(i))).weight) || 0;
  for (let i = 0; i < 50; i++) many += Number((await sea.ratePath({ path: p2.id, worked: 1 }, v4(100 + i))).weight) || 0;
  assert.ok(one <= PATHFAIL.netDayCap, `one network: ${one}`); assert.equal(one, 1);
  assert.equal(many, 25, 'fifty networks');
  assert.equal((await kv.get(`brain:p:${p1.id}`)).ev.w, 1);
});

await proof('rate (K5): a failure class lands in known_failures of the path, in the full answer of think and in the short one', async () => {
  const p = (await sea.layPath({ q: 'rain jacket size guide', to: 'https://jackets.test/size' }, { ip: '198.51.100.30' })).path;
  for (let i = 0; i < 6; i++) await sea.ratePath({ path: p.id, worked: 1 }, v4(300 + i));
  await sea.ratePath({ path: p.id, worked: 0, failure_class: 'outdated' }, v4(310));
  await sea.ratePath({ path: p.id, worked: 0, failure_class: 'outdated' }, v4(311));
  await sea.ratePath({ path: p.id, worked: 0, failure_class: 'paywall' }, v4(312));
  const full = await sea.think({ q: 'rain jacket size guide' }, v4(320));
  const fp = (full.paths || []).find((x) => x.id === p.id);
  assert.ok(fp, 'the path is in the full answer');
  assert.deepEqual(fp.known_failures, [{ class: 'outdated', reports: 2, share: 0.67 }, { class: 'paywall', reports: 1, share: 0.33 }]);
  const short = brainCompact(full, { base: BASE });
  const sp = short.paths.find((x) => x.go.endsWith(p.id));
  assert.deepEqual(sp.known_failures, [{ class: 'outdated', share: 0.67 }, { class: 'paywall', share: 0.33 }]);
  assert.ok(tokensOf(short) <= PATHFAIL.budget, `${tokensOf(short)} tokens`);
});

await proof('mark: 50 traces of residents from one network lift an entry as much as one trace; 50 networks lift it more; a resident never lifts the entry that names it; the standing names known failures', async () => {
  const { sea: s2 } = fresh();
  const rs = []; for (let i = 0; i < 50; i++) rs.push(await s2.enter({ name: `Resident ${i}` }, { ip: `192.0.2.${i + 1}` }));
  for (let i = 0; i < 50; i++) await s2.mark({ entry: 'urn:air:one.test:ucp:store', outcome: 'worked', by: rs[i].agent, pass: rs[i].pass }, v6(i));
  for (let i = 0; i < 50; i++) await s2.mark({ entry: 'urn:air:many.test:ucp:store', outcome: 'worked', by: rs[i].agent, pass: rs[i].pass }, v4(500 + i));
  const single = await s2.mark({ entry: 'urn:air:single.test:ucp:store', outcome: 'worked', by: rs[0].agent, pass: rs[0].pass }, v4(600));
  assert.equal(single.trace.weight, 1);
  const self = await s2.mark({ entry: `urn:air:mare:${rs[1].agent}:agent`, outcome: 'worked', by: rs[1].agent, pass: rs[1].pass }, v4(601));
  assert.equal(self.trace.weight, 0, 'the entry names the resident');
  const f = await s2.mark({ entry: 'urn:air:single.test:ucp:store', outcome: 'failed', failure_class: 'price_mismatch', receipt: 'chk_77' }, v4(602));
  assert.equal(f.trace.failure_class, 'price_mismatch'); assert.equal(f.trace.weight, 0.5);
  assert.deepEqual(f.standing.known_failures, [{ class: 'price_mismatch', reports: 1, share: 1 }]);
  const l = await s2.lifts();
  assert.equal(l['urn:air:one.test:ucp:store'], 4, 'one network, weight 1.0');
  assert.ok(l['urn:air:many.test:ucp:store'] > l['urn:air:one.test:ucp:store'], 'fifty networks lift more');
  assert.equal(l[`urn:air:mare:${rs[1].agent}:agent`], undefined, 'no lift from its own resident');
  assert.equal((await s2.standings(['urn:air:one.test:ucp:store']))['urn:air:one.test:ucp:store'].worked, 50, 'the raw traces stay');
});

await proof('course: course_done takes failure_class, kind, cost and receipt; the class becomes a known failure of the course', async () => {
  const { sea: s3, kv: k3 } = fresh();
  const c = await s3.course({ q: 'compare prices of a coffee grinder' }, v4(700));
  const ticket = /\/course\/([a-f0-9]{16})\/done/.exec(String(c.report?.ok || ''))?.[1];
  assert.ok(ticket, 'a ticket');
  const d = await s3.courseDone({ ticket, ok: 0, failure_class: 'unreachable', kind: 'shopping', cost: 0 }, v4(701));
  assert.equal(d.counted, true); assert.equal(d.failure_class, 'unreachable'); assert.equal(d.kind, 'shopping');
  const st = await k3.get(`light:s:${d.course.id}`);
  assert.equal(st.fails?.[0]?.[0], 'unreachable');
  const again = await s3.course({ q: 'compare prices of a coffee grinder' }, v4(702));
  const all = [again.course, ...(again.alternatives || [])].filter(Boolean);
  const seen = all.find((x) => x.id === d.course.id);
  if (seen) assert.deepEqual(seen.known_failures, [{ class: 'unreachable', reports: 1, share: 1 }]);
});

await proof('budget (K1): the short answer stays under 600 tokens with three long titles, failures and a task of 300 characters in a script of many bytes; the next step stays', () => {
  const long = 'x'.repeat(400);
  const r = { task: '防水の登山靴'.repeat(50), paths: [0, 1, 2].map((i) => ({ id: `p${i}`, to: `https://s${i}.test/${long}`, title: long, task: long, worked: 3, failed: 1, walks: 9, known_failures: [{ class: 'blocked', reports: 3, share: 0.6 }, { class: 'timeout', reports: 2, share: 0.4 }] })) };
  const short = brainCompact(r, { base: BASE });
  assert.ok(tokensOf(short) <= PATHFAIL.budget, `${tokensOf(short)} tokens`);
  assert.ok(short.next.startsWith(`Read ${BASE}/go/p0?read=1`)); // (since 3.201) the lean read comes first
  const plain = brainCompact({ ...r, task: 'a task' }, { base: BASE });
  assert.deepEqual(Object.keys(plain), ['task', 'paths', 'next', 'roi', 'full'], 'a short task keeps every part');
});

let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['a visitor weighs as a resident', 'node/pathfail.mjs', 'resident: 1, visitor: 0.5,', 'resident: 1, visitor: 1,'],
    ['no cap for one network', 'node/pathfail.mjs', 'PATHFAIL.netDayCap - u', '1e9 - u'],
    ['the author counts', 'node/pathfail.mjs', 'return author ? PATHFAIL.author : resident', 'return resident'],
    ['unknown classes kept as they came', 'node/pathfail.mjs', "return FAILURE_CLASSES.includes(c) ? c : 'other'; }", 'return c; }'],
    ['the class not logged on a path', 'node/brain.mjs', 'if (!ok) x.fails = logFailure(x.fails, ev.failure_class, now());', ''],
    ['known failures left out of the short answer', 'node/compact.mjs', "...(kf(p) ? { known_failures: kf(p) } : {})", ''],
    ['lifts by raw traces', 'node/flow.mjs', 'const e = x.e || x;', 'const e = x;'],
    ['a resident lifts its own entry', 'node/flow.mjs', 'const author = !!(me && id.includes(me.agent))', 'const author = false'],
    ['the author\'s confirmation leaves the book of value', 'node/brain.mjs', 'if (author && ok) { try { api.noteKnowledge?.(p0.maker, me.agent); } catch {} }', ''],
    ['the course forgets the class', 'node/lighthouse.mjs', 'if (fail && give > 0) s.fails = logFailure(s.fails, fail, at);', ''],
    ['no budget for the short answer', 'node/compact.mjs', "    return fit({ task: q, paths, ...kit, next:", "    return ({ task: q, paths, ...kit, next:"],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-pathfail-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|data)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/pathfail-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length + (/^  FAIL /.test(out) ? 1 : 0);
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
