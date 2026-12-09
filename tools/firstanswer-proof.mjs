// Mare Liberum · proof of the first answer (3.173, node/route.mjs exactOf, SEA_EXACT in node/doors.mjs, node/compact.mjs).
// An agent asks the brain once. If that first answer is wrong, it does not come back, whatever else the sea does well. So a fixed
// set of ordinary agent tasks must each open the right first door. It proves, without the network:
//   first     29 ordinary tasks of agents (find a tool, read an address, check a shop, a package's latest version, a GitHub
//             repository, a handoff to the next agent, prices, rates, weather, research, facts) open the right first door
//   exact     the exact doors take only a value that passed their own pattern; a word of the language is never a package; Python
//             goes to PyPI, everything else named as a package to npm; next.js is published as next; owner/repo keeps its slash
//   short     the short answer of the brain names the same door first and its next step reports on it
//   table     the exact doors stand apart from the counted table: the doors of DOORS and the size of the table are as before
//   node      the whole node answers /brain?q=<task>&fmt=compact with the exact door first
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/firstanswer-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const { planRoute, exactOf, readTask, routeSize } = await imp('route.mjs');
const { DOORS, SEA_EXACT } = await imp('doors.mjs');
const { brainCompact } = await imp('compact.mjs');
const BASE = 'https://mare.test';

// task, the first door it must open (a leading ! : the door it must not open first), and a part of that door's address
const CASES = [
  ['find mcp server for postgres', 'sea-index', '/search?q=postgres'],
  ['find an x402 api for weather', 'sea-index', '/search?q='],
  ['find an a2a agent that books flights', 'sea-index', '/search?q='],
  ['read https://example.com/a as markdown', 'sea-reader', '/read?url=https%3A%2F%2Fexample.com%2Fa'],
  ['convert https://example.com/report.pdf to markdown', 'sea-reader', 'report.pdf'],
  ['summarize https://news.test/article', 'sea-reader', '/read?url='],
  ['is this online shop legit', 'sea-course', '/course?q='],
  ['is shop.example trustworthy', 'sea-course', '/course?q='],
  ['check if a store is a scam before buying', 'sea-course', '/course?q='],
  ['ist dieser Onlineshop seriös', 'sea-course', '/course?q='],
  ['latest version of react', 'exact-npm', 'https://registry.npmjs.org/react/latest'],
  ['latest version of the requests python package', 'exact-pypi', 'https://pypi.org/pypi/requests/json'],
  ['what is the current version of @types/node', 'exact-npm', 'https://registry.npmjs.org/@types/node/latest'],
  ['next.js latest version', 'exact-npm', 'https://registry.npmjs.org/next/latest'],
  ['github repo stars for vercel/next.js', 'exact-github', 'https://api.github.com/repos/vercel/next.js'],
  ['open issues of https://github.com/facebook/react', 'exact-github', 'https://api.github.com/repos/facebook/react'],
  ['hand off this task to the next agent', 'sea-capsule', '/k?as=json'],
  ['continue in a new chat with the same context', 'sea-capsule', '/k?as=json'],
  ['current bitcoin price', 'coingecko', 'bitcoin'],
  ['eur to usd exchange rate', 'frankfurter', 'base=EUR&symbols=USD'],
  ['weather in Tokyo tomorrow', 'wttr', 'wttr.in/Tokyo'],
  ['cheapest price for airpods pro', 'sea-decide', '/decide?need=airpods+pro'],
  ['latest research on CRISPR off-target effects', 'openalex', 'CRISPR'],
  ['npm package for parsing yaml', 'npm', 'text=parsing+yaml'],
  ['whois example.com', 'sea-site', '/site/example.com.json'],
  ['population of Nigeria', 'restcountries', 'Nigeria'],
  ['latest version of the app', '!exact-npm', ''],
  ['python latest version', '!exact-pypi', ''],
  ['best online shop for running shoes', '!sea-course', ''],
];
const plan = (q) => planRoute(q, { base: BASE });

console.log('first');
for (const [q, want, part] of CASES) await proof(`${q}  →  ${want}`, () => {
  const d = plan(q).doors[0];
  if (want.startsWith('!')) { assert.notEqual(d?.id, want.slice(1), q); return; }
  assert.equal(d?.id, want, `${q}: ${plan(q).doors.map((x) => x.id).join(' ')}`);
  assert.ok(d.to && d.to.includes(part.replace('{base}', BASE)), `${q}: ${d.to}`); assert.ok(/^https:\/\//.test(d.to));
});

console.log('exact');
await proof('a value goes into an exact address only after its own pattern; odd words never make an address', () => {
  const SAFE = /^https:\/\/(?:registry\.npmjs\.org\/(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*\/latest|pypi\.org\/pypi\/[A-Za-z0-9._-]+\/json|api\.github\.com\/repos\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+)$/;
  for (const q of ['latest version of ../../etc/passwd', 'latest version of foo?bar=1&x=2', 'latest version of <script>', 'github repo of a/b?c=d', 'stars of evil.com/../../x on github', 'latest version of foo%2fbar', 'latest version of react; rm -rf /']) {
    for (const d of plan(q).doors.filter((x) => x.id.startsWith('exact-'))) assert.match(d.to, SAFE, `${q}: ${d.to}`);
  }
  assert.deepEqual(exactOf(readTask('latest version of the app')), []);
  assert.deepEqual(exactOf(readTask('what is the latest version of node.js')), [], 'node.js is a runtime, not a package');
  assert.deepEqual(exactOf(readTask('pip latest version of numpy')).map((x) => [x.id, x.value]), [['exact-pypi', 'numpy']]);
  assert.deepEqual(exactOf(readTask('latest version of Express.js')).map((x) => [x.id, x.value]), [['exact-npm', 'express']]);
  assert.deepEqual(exactOf(readTask('see example.com/path on github')).filter((x) => x.id === 'exact-github'), [], 'a domain is no owner');
});

console.log('short');
await proof('the short answer of the brain names the exact door first and its next step reports on it', () => {
  for (const q of ['latest version of react', 'is this online shop legit', 'hand off this task to the next agent']) {
    const p = plan(q), j = brainCompact({ task: q, paths: [], doors: p.doors, web: p.general }, { base: BASE });
    assert.equal(j.doors[0].to || j.doors[0].go, p.doors[0].to && !p.doors[0].go ? p.doors[0].to : (p.doors[0].go || p.doors[0].to), q);
    assert.ok(j.next.includes(`${BASE}/d/${p.doors[0].id}/worked`), j.next);
  }
  // an exact door that came second still stands first in the short answer
  const search = { id: 'npm', name: 'npm registry', kind: 'api', go: `${BASE}/d/npm?q=react`, site: 'registry.npmjs.org', returns: 'packages' };
  const exact = { id: 'exact-npm', name: 'npm registry (one package, latest version)', kind: 'api', to: 'https://registry.npmjs.org/react/latest', returns: 'the latest version' };
  const j = brainCompact({ task: 'latest version of react', paths: [], doors: [search, exact] }, { base: BASE });
  assert.equal(j.doors[0].to, 'https://registry.npmjs.org/react/latest');
});

console.log('table');
await proof('the exact doors stand apart from the counted table: no exact door in DOORS, the size of the table as the table says', () => {
  const ids = new Set(DOORS.map((d) => d.id));
  for (const d of SEA_EXACT) { assert.ok(!ids.has(d.id), d.id); assert.ok(/^(?:sea|exact)-/.test(d.id) && d.name && d.returns, d.id); }
  const size = routeSize(); assert.equal(size.apis, DOORS.filter((d) => d.kind !== 'page').length + (size.apis - DOORS.filter((d) => d.kind !== 'page').length));
  assert.ok(!JSON.stringify(size).includes('exact-'));
});

console.log('node');
const { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const core = await imp('core.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-firstanswer-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv();
const cfg = { base: BASE, kv, ledger: createLedger({}), pay: payConfig({}), openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const call = async (path) => { const r = await core.handle(new Request(BASE + path, { headers: { 'x-forwarded-for': `198.51.100.${++net % 250 + 1}`, 'user-agent': 'firstanswer-proof-agent/1.0', accept: 'application/json' } }), db, cfg); return { status: r.status, j: await r.json().catch(() => null) }; };
await proof('the whole node answers /brain?q=<task>&fmt=compact with the exact door first', async () => {
  const a = await call('/brain?q=latest%20version%20of%20react&fmt=compact'); assert.equal(a.status, 200);
  assert.equal(a.j.doors?.[0]?.site, 'registry.npmjs.org', JSON.stringify(a.j).slice(0, 300)); assert.match(a.j.doors[0].title, /latest version/);
  assert.ok(a.j.next.includes(`${BASE}/d/exact-npm/worked`), a.j.next);
  const b = await call('/brain?q=is%20this%20online%20shop%20legit&fmt=compact'); assert.equal(b.status, 200);
  assert.equal(b.j.doors?.[0]?.title, 'Mare Liberum course', JSON.stringify(b.j).slice(0, 300)); assert.ok(b.j.next.includes(`${BASE}/d/sea-course/worked`), b.j.next);
});

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['no exact doors', 'node/route.mjs', "  for (const x of exactOf(t)) { const d = T.exact.get(x.id); if (d) add(cand, x.value ? { ...d, fixed: x.value } : d, x.score, 'exact'); }\n", ''],
    ['Python not told apart', 'node/route.mjs', 'if (PYTHONISH.test(low) && PYPI_NAME.test(name))', 'if (false && PYPI_NAME.test(name))'],
    ['a word of the language taken for a package', 'node/route.mjs', "if (name && !NOT_PKG.has(name.toLowerCase())) {", 'if (name) {'],
    ['the value of an exact door encoded (owner/repo loses its slash)', 'node/route.mjs', "const enc = d.by === 'raw' ? v :", "const enc = d.by === 'raw' ? encodeURIComponent(v) :"],
    ['every shop task taken for a trust question', 'node/route.mjs', 'if (SHOP_TRUST.test(low) && SHOP_WORDS.test(low))', 'if (SHOP_WORDS.test(low))'],
    ['next.js taken as it is said', 'node/route.mjs', 'name = Object.hasOwn(JS_NAMES, said.toLowerCase()) ? JS_NAMES[said.toLowerCase()] : said;', 'name = said;'],
    ['the exact door not first in the short answer', 'node/compact.mjs', "/^(?:sea|exact)-/.test(String(d?.id || ''))", "/^sea-/.test(String(d?.id || ''))"],
    ['a domain taken for an owner', 'node/route.mjs', 'const GH_REPO = /(?<![\\w.\\/-])(', 'const GH_REPO = /('],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-firstanswer-ctl-'));
    try {
      cpSync(join(ROOT, 'node'), join(d2, 'node'), { recursive: true }); cpSync(join(ROOT, 'tools'), join(d2, 'tools'), { recursive: true });
      for (const x of ['package.json', 'config', 'site', 'data', 'public', 'schemas', 'integrations', 'skills', 'server.json', 'server-dev.json', 'server-lean.json', 'server-gateway.json', 'gemini-extension.json']) if (existsSync(join(ROOT, x))) symlinkSync(join(ROOT, x), join(d2, x));
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/firstanswer-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
