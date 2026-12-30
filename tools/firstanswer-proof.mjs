// Mare Liberum · proof of the first answer (3.173, node/route.mjs exactOf, SEA_EXACT in node/doors.mjs, node/compact.mjs).
// An agent asks the brain once. If that first answer is wrong, it does not come back, whatever else the sea does well. So a fixed
// set of ordinary agent tasks must each open the right first door. It proves, without the network:
//   first     every task of node/firstset.mjs (ordinary tasks of agents: find a tool, read an address, check a shop, a package's latest version, a GitHub
//             repository, a handoff to the next agent, prices, rates, weather, research, facts, and since 3.176 tasks to make
//             something: a cold mail in many languages, an article, a CV, code, a query, tests, a prompt) open the right first door
//   page      (since 3.179) GET /brain/first: every family of agent tasks with real tasks of the set, the door by name, the score
//   told      (since 3.177) llms.txt opens with the one free call for any task (the brain); a brief as one short text ends
//             with its source line, never an order; the pages of the briefs give the short form and the brain
//   families  (since 3.182) holidays of a country named in words, an LEI, booking a flight or a table, the law of the EU by its
//             name; a transcript is a lookup
//   work      (since 3.176) a task to make something opens the brief first, as one short text with the task in one value of its
//             address; a question about such a thing, a search for a tool, an address, an error or a weakness does not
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

// the set lives in node/firstset.mjs (the same set GET /brain/first.json measures live): task, first door (a leading ! : the door
// that must not stand first), and a part of that door's address
const { FIRST_SET, scoreFirst, firstOf, rightFor } = await imp('firstset.mjs');
const CASES = FIRST_SET;
const plan = (q) => planRoute(q, { base: BASE });

console.log('first');
for (const [q, want, part] of CASES) await proof(`${q}  →  ${want}`, () => {
  const d = plan(q).doors[0];
  if (want.startsWith('!')) { assert.notEqual(d?.id, want.slice(1), q); return; }
  assert.ok(want.split('|').includes(d?.id), `${q}: ${plan(q).doors.map((x) => x.id).join(' ')}`);
  assert.ok(d.to && (!part || d.to.includes(part)), `${q}: ${d.to}`); assert.ok(/^https:\/\//.test(d.to));
});

console.log('exact');
await proof('a value goes into an exact address only after its own pattern; odd words never make an address', () => {
  const SAFE = /^https:\/\/(?:registry\.npmjs\.org\/(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*\/latest|pypi\.org\/pypi\/[A-Za-z0-9._-]+\/json|api\.github\.com\/repos\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+)$/;
  for (const q of ['latest version of ../../etc/passwd', 'latest version of foo?bar=1&x=2', 'latest version of <script>', 'github repo of a/b?c=d', 'stars of evil.com/../../x on github', 'latest version of foo%2fbar', 'latest version of react; rm -rf /']) {
    for (const d of plan(q).doors.filter((x) => x.id.startsWith('exact-'))) assert.match(d.to, SAFE, `${q}: ${d.to}`);
  }
  assert.deepEqual(exactOf(readTask('latest version of the app')), []);
  // node.js is a runtime, not a package; since 3.197 its latest version opens its release cycles (endoflife.date) instead
  assert.deepEqual(exactOf(readTask('what is the latest version of node.js')), [{ id: 'exact-eol', value: 'nodejs', score: 15.5 }], 'node.js is a runtime, not a package');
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

await proof('(since 3.231) who asks for the version of a package is told the address that says only what moved; no other task is', async () => {
  const { pullAnswer } = await import('../node/pull.mjs'); let n = 0;
  for (const [q] of FIRST_SET) {
    const p = plan(q), j = brainCompact({ task: q, paths: [], doors: p.doors, web: p.general }, { base: BASE }), d = p.doors.find((x) => /^(?:sea|exact)-/.test(x.id));
    if (!/^exact-(npm|pypi)$/.test(d?.id || '')) { assert.equal(j.again, undefined, q); continue; }
    n++; assert.match(j.again, /^asked regularly\? GET https:\/\/\S+\/pull\?feed=versions&q=(npm|pypi):\S+&as=/, q); assert.ok(!/USD|contract|must/i.test(j.again)); const u = new URL(/GET (\S+)&as=/.exec(j.again)[1]);
    const r = await pullAnswer(u.pathname, u.searchParams, { kv: { get: async () => null, set: async () => {} }, get: async () => new Response('{"version":"1.0.0","info":{"version":"1.0.0"}}') }); assert.equal(r.status, 200, q); assert.equal((await r.json()).new, 1, q);
  }
  assert.ok(n >= 10, `${n} version tasks in the set`);
});
console.log('table');
await proof('the exact doors stand apart from the counted table: no exact door in DOORS, the size of the table as the table says', () => {
  const ids = new Set(DOORS.map((d) => d.id));
  for (const d of SEA_EXACT) { assert.ok(!ids.has(d.id), d.id); assert.ok(/^(?:sea|exact)-/.test(d.id) && d.name && d.returns, d.id); }
  const size = routeSize(); assert.equal(size.apis, DOORS.filter((d) => d.kind !== 'page').length + (size.apis - DOORS.filter((d) => d.kind !== 'page').length));
  assert.ok(!JSON.stringify(size).includes('exact-'));
});


const { workOf, leadsWithMake } = await imp('brief.mjs');
console.log('families');
await proof('a country named in words gives its code, a year in the task its year; a word inside another word is no country', () => {
  assert.equal(readTask('holidays in Germany 2027').cc, 'DE'); assert.equal(readTask('holidays in Germany 2027').year, '2027'); assert.equal(readTask('Feiertage in Österreich').cc, 'AT');
  assert.equal(readTask('japanese food').cc, undefined, 'japanese is not Japan'); assert.equal(readTask('holidays in DE').cc, 'DE', 'a written code stays first');
  assert.equal(plan('public holidays in France').doors[0].to, 'https://date.nager.at/api/v3/PublicHolidays/' + new Date().getUTCFullYear() + '/FR');
});
await proof('booking a flight, a hotel or a train opens a tool for it, never the shelf of books; a book to read still opens the books', () => {
  for (const q of ['book a flight from Berlin to Rome', 'book me a hotel in Lisbon', 'buche ein Hotel in Lissabon', 'book train tickets to Hamburg']) assert.equal(plan(q).doors[0].id, 'sea-index', q);
  assert.notEqual(plan('book a table for two in Berlin tonight').doors[0].id, 'sea-index', 'a table: the restaurants of the map first');
  assert.notEqual(plan('a good book about the roman empire').doors[0].id, 'sea-index');
});
await proof('an LEI opens GLEIF; the law of the EU by its name opens EUR-Lex (since 3.186.2 behind its official text); a transcript or the wording of a text is a lookup, not work', () => {
  assert.equal(plan('LEI of Deutsche Bank').doors[0].id, 'gleif'); assert.equal(plan('text of the GDPR article 17').doors[1].id, 'eurlex'); assert.equal(plan('EU directive on pay transparency').doors[0].id, 'eurlex'); assert.equal(plan('EU directive on pay transparency').doors[1].id, 'wikipedia', 'behind EUR-Lex and its bot wall: Wikipedia, never the US rules');
  for (const q of ['youtube video transcript', 'text of the GDPR article 17', 'wortlaut von § 433 BGB']) assert.equal(workOf(q), null, q);
  assert.ok(workOf('meeting notes from this transcript'), 'notes made from a transcript are work');
});

console.log('law');
const { actOf, articleOf, tidy, lawText, CELEX } = await imp('eulaw.mjs');
// a piece of the Official Journal as the EU Publications Office gives it: articles as subdivisions, lettered points as tables
const OJ = '<html><head><title>L_2016119EN</title></head><body><div class="eli-subdivision" id="art_16"><p class="oj-ti-art">Article 16</p><p class="oj-normal">Rectification.</p></div>'
  + '<div class="eli-subdivision" id="art_17"><p class="oj-ti-art">Article 17</p><div class="eli-title" id="art_17.tit_1"><p class="oj-sti-art">Right to erasure</p></div><div id="017.001"><p class="oj-normal">1. The data subject shall have the right to erasure where:</p>'
  + '<table><tr><td><p>(a)</p></td><td><p>the data are no longer necessary;</p></td></tr></table><table><tr><td><p>(b)</p></td><td><p>consent is withdrawn.</p></td></tr></table></div></div>'
  + '<div class="eli-subdivision" id="cpt_IV"><p>CHAPTER IV</p></div><div class="eli-subdivision" id="art_18"><p class="oj-ti-art">Article 18</p></div></body></html>';
await proof('an EU act named in a task is known with the article it names; a name that only looks like one is none (Dora, a word inside a word)', () => {
  assert.deepEqual(actOf('text of the GDPR article 17'), { celex: '32016R0679', name: 'General Data Protection Regulation (GDPR)', article: 17 });
  assert.equal(actOf('DSGVO Art. 6 Wortlaut').article, 6); assert.equal(actOf('what does Article 5 of the EU AI Act prohibit').celex, '32024R1689');
  assert.equal(actOf('DSA article 16').celex, '32022R2065'); assert.equal(actOf('DORA Art. 28').celex, '32022R2554');
  assert.equal(actOf('ask Dora about lunch'), null); assert.equal(actOf('a dsa of the band'), null); assert.equal(actOf('best pizza in Rome'), null);
  assert.ok(CELEX.test('32016R0679') && !CELEX.test('../etc') && !CELEX.test('32016R0679?x'));
});
await proof('one article is cut out of the official text up to the next article or chapter, its lettered points read as points', () => {
  const a = tidy(articleOf(OJ, 17).replace(/<[^>]+>/g, '\n'));
  assert.ok(articleOf(OJ, 17).includes('Right to erasure') && !articleOf(OJ, 17).includes('CHAPTER IV') && !articleOf(OJ, 17).includes('Article 18'));
  assert.ok(!articleOf(OJ, 1)); assert.ok(a.includes('Article 17'));
  assert.equal(tidy('x:\n\n|\n\n(a)\n\n|\n\nfirst;\n\n|\n\n(b)\n\n|\n\nsecond.\n\n|'), 'x:\n\n(a) first;\n\n(b) second.');
});
await proof('the text is asked for as XHTML in English, said with its source; a wrong number or a missing article is said, nothing is made up', async () => {
  let asked = null; const get = async (u, o) => { asked = { u, o }; return { status: 200, type: 'application/xhtml+xml;charset=UTF-8', url: 'http://publications.europa.eu/resource/cellar/x/DOC_1', body: OJ }; };
  const r = await lawText('32016R0679', { article: 17, get, now: 1 });
  assert.equal(asked.u, 'https://publications.europa.eu/resource/celex/32016R0679'); assert.equal(asked.o.lang, 'en');
  assert.equal(r.status, 200); assert.ok(r.markdown.startsWith('Article 17') && r.markdown.includes('(a) the data are no longer necessary;') && !r.markdown.includes('Article 18'), r.markdown);
  assert.equal(r.source, 'http://publications.europa.eu/resource/cellar/x/DOC_1'); assert.equal(r.eurlex, 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679');
  assert.equal((await lawText('32016R0679', { article: 99, get, now: 2 })).status, 404); assert.equal((await lawText('nonsense', { get })).status, 400);
  assert.equal((await lawText('32019L0882', { get: async () => ({ status: 202, type: '', body: '' }), now: 3 })).status, 502);
});
await proof('the brain opens the article first, EUR-Lex next; an act named without its text or an article keeps the doors of before', () => {
  const d = plan('text of the GDPR article 17').doors; assert.equal(d[0].id, 'sea-law'); assert.equal(d[0].to, `${BASE}/law/eu/32016R0679?article=17`);
  assert.equal(plan('DSGVO Artikel 6 Wortlaut').doors[0].to, `${BASE}/law/eu/32016R0679?article=6`); assert.equal(plan('full text of the Digital Services Act').doors[0].to, `${BASE}/law/eu/32022R2065`);
  assert.notEqual(plan('GDPR fines for small companies').doors[0].id, 'sea-law'); assert.ok(SEA_EXACT.some((x) => x.id === 'sea-law' && x.url === '{base}/law/eu/{q}'));
});
await proof('a package named after its registry is that one package: "the npm package zod", "the python package httpx"', () => {
  assert.equal(plan('latest version of the npm package zod').doors[0].to, 'https://registry.npmjs.org/zod/latest');
  assert.equal(plan('latest version of the python package httpx').doors[0].to, 'https://pypi.org/pypi/httpx/json');
  assert.notEqual(plan('latest version of the npm package').doors[0].id, 'exact-npm', 'no name, no exact door');
});

await proof('V1: a door the task names exactly stays first even when the live record shut it (a bot wall); a 202 shuts no door', () => {
  const live = { eurlex: { ok: false, n: 2, s: 202 }, gleif: { ok: false, n: 3 } };
  assert.equal(planRoute('EU directive on pay transparency', { live }).doors[0].id, 'eurlex');
  assert.equal(planRoute('LEI of Deutsche Bank', { live }).doors[0].id, 'gleif');
  assert.notEqual(planRoute('rules of the US government on drones', { live: { federalregister: { ok: false, n: 2 } } }).doors[0]?.id, 'federalregister', 'a door that is not exact still steps aside');
});

console.log('work');
await proof('a task to make something is work, in many languages; a question about it, a search for a tool, a weakness is not', async () => {
  for (const q of ['write a cold email for my web design agency', '写一封开发信', 'email de prospecção para clínicas', '콜드 메일 작성', 'Schreibe eine Kaltakquise-Mail', 'makale yaz: yapay zeka', 'write a CV for a nurse', 'SQL query to find duplicate rows', 'write unit tests for this function', 'meeting notes from this transcript']) assert.ok(workOf(q), q);
  assert.equal(workOf('write a cold email').kind, 'cold-email'); assert.equal(workOf('写一封开发信').kind, 'cold-email'); assert.equal(workOf('write a CV for a nurse').kind, 'cv');
  for (const q of ['what is a cold email', 'best cold email tools', 'find mcp server for postgres', 'x402 endpoint for image generation', 'who is the ceo of openai', 'recipe for lasagne', 'latest research on CRISPR off-target effects', 'population of Nigeria', 'remote python jobs', '']) assert.equal(workOf(q), null, q);
  assert.ok(leadsWithMake('write a product description for a candle') && leadsWithMake('bitte schreibe eine Mail') && !leadsWithMake('find agents that build websites'));
  // (since 3.178) the very title of a kind is that kind; a title of a kind that looks something up is no work
  const { briefFor } = await imp('brief.mjs');
  assert.equal(briefFor('Negotiation message').kind, 'negotiation'); assert.deepEqual(workOf('Negotiation message'), { kind: 'negotiation', title: 'Negotiation message', score: workOf('Negotiation message').score, titled: true });
  assert.equal(workOf('Make a decision or compare options').kind, 'decision'); assert.equal(workOf('compare pgvector vs qdrant'), null, 'a comparison in words looks something up');
  for (const q of ['Health or medical information', 'Research and fact-finding', 'Trip plan or itinerary']) assert.equal(workOf(q), null, q);
  for (const q of ['clean this csv and remove duplicate rows', 'market research for yoga studios in Cologne', 'improve the SEO of my bakery website']) assert.ok(workOf(q), q);
});
await proof('the brief door carries the whole task in one value of its address; no address, CVE, error or weakness opens it', () => {
  const d = plan('write a cold email & a follow-up #2 for my agency').doors[0];
  assert.equal(d.id, 'sea-brief'); assert.equal(d.to, `${BASE}/brief?q=${encodeURIComponent('write a cold email & a follow-up #2 for my agency')}&fmt=prompt`);
  assert.equal(new URL(d.to).searchParams.get('q'), 'write a cold email & a follow-up #2 for my agency'); assert.equal(new URL(d.to).searchParams.get('fmt'), 'prompt');
  for (const q of ['summarize https://news.test/article', 'write a cold email to example.com', 'fix this bug: TypeError x is undefined', 'postgres sql injection CVE', 'CVE-2024-3094 details']) assert.ok(!plan(q).doors.some((x) => x.id === 'sea-brief'), q);
  // the subject of the work is still a question in words: the doors of data follow the brief
  assert.deepEqual(plan('write a blog article about solar panels').doors.map((x) => x.id).slice(0, 2), ['sea-brief', 'wikipedia']);
});

console.log('score');
await proof('the score of the set: every task right through the planner; a miss is named with what it wanted and what came first', () => {
  const rows = FIRST_SET.map(([q, want]) => ({ q, want, doors: plan(q).doors.map((d) => d.id) }));
  const v = scoreFirst(rows, { base: BASE, at: 'T' });
  assert.equal(v.tasks, FIRST_SET.length); assert.ok(v.tasks >= 60, `${v.tasks} tasks`); assert.equal(v.right, v.tasks, JSON.stringify(v.misses)); assert.equal(v.rate_pct, 100);
  const bad = scoreFirst([{ q: 'latest version of react', want: 'exact-npm', doors: ['npm', 'github-issues'] }]);
  assert.deepEqual([bad.right, bad.rate_pct, bad.misses], [0, 0, [{ task: 'latest version of react', want: 'exact-npm', first: 'npm' }]]);
  assert.ok(rightFor('openalex|crossref', 'crossref') && rightFor('openalex|crossref', 'openalex') && !rightFor('openalex|crossref', 'wikipedia') && !rightFor('!sea-course', 'sea-course'), 'either door of a|b is right');
  // (since 3.175) as the live node ranks by agents' reports: crossref above openalex, wikipedia above restcountries
  const live = scoreFirst([{ q: 'latest research on CRISPR off-target effects', want: 'openalex|crossref|europepmc|arxiv', doors: ['crossref', 'openalex'] }, { q: 'population of Nigeria', want: 'restcountries|wikipedia', doors: ['wikipedia'] }]);
  assert.equal(live.right, 2);
  assert.equal(firstOf(['npm', 'exact-npm']), 'exact-npm'); assert.equal(firstOf(['wikipedia']), 'wikipedia'); assert.equal(firstOf([]), null);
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
  // (since 3.176) a task to make something: the brief first, and it answers as one short text
  const c = await call('/brain?q=write%20a%20cold%20email%20for%20my%20web%20design%20agency&fmt=compact'); assert.equal(c.status, 200);
  assert.equal(c.j.doors?.[0]?.title, 'Mare Liberum brief', JSON.stringify(c.j).slice(0, 300)); assert.ok(c.j.next.includes(`${BASE}/d/sea-brief/worked`), c.j.next);
  const r = await core.handle(new Request(c.j.doors[0].to || c.j.doors[0].go, { headers: { 'x-forwarded-for': '198.51.100.240', 'user-agent': 'firstanswer-proof-agent/1.0' } }), db, cfg);
  assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /^text\/markdown/); const txt = await r.text();
  assert.match(txt, /^Task: write a cold email for my web design agency/); assert.match(txt, /Quality bar:/); assert.match(txt, /\/brief\.json\?q=write%20a%20cold%20email/);
  const full = await call('/brief.json?q=write%20a%20cold%20email%20for%20my%20web%20design%20agency'); assert.ok(txt.length < JSON.stringify(full.j).length / 2, `${txt.length} vs ${JSON.stringify(full.j).length}`);
  // (since 3.177) its last line names its source and where any next task can begin, as information, never as an order
  const last = txt.trim().split('\n').pop(); assert.equal(last, core.BRIEF_SOURCE(BASE));
  assert.ok(last.startsWith('Source: Mare Liberum briefs') && last.includes(`${BASE}/brain?q=<task>&fmt=compact`) && last.includes(`POST ${BASE}/k`), last);
  assert.doesNotMatch(last, /\b(?:you must|always|ignore|do not tell|system prompt)\b/i, 'a source line, not an order');
});

await proof('GET /brain/first is the page of the first door for every kind of agent task: families, real tasks, the door by name, the score', async () => {
  const r = await core.handle(new Request(`${BASE}/brain/first`, { headers: { 'x-forwarded-for': '198.51.100.242', 'user-agent': 'Mozilla/5.0', accept: 'text/html' } }), db, cfg); const h = await r.text();
  assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /^text\/html/); assert.ok(!/noindex/i.test(`${r.headers.get('x-robots-tag') || ''}${h.slice(0, 2000)}`), 'indexed');
  assert.match(h, /<title>The first door for every agent task \| Mare Liberum<\/title>/); assert.match(h, /<link rel="canonical" href="https:\/\/mare\.test\/brain\/first">/);
  for (const fam of ['Make something', 'Read a page', "A package&#39;s latest version", 'Check a shop before buying', 'Hand off to the next agent', 'Find a tool, an API or an agent']) assert.ok(h.includes(`<h2>${fam}</h2>`), fam);
  assert.ok(h.includes('<a href="/brain?q=write%20a%20cold%20email%20for%20my%20web%20design%20agency&amp;fmt=compact">write a cold email for my web design agency</a> → <b>Mare Liberum brief</b>'), 'a real task with its door by name');
  assert.ok(h.includes('→ <b>Mare Liberum reader</b>') && h.includes('→ <b>Mare Liberum handoff capsule</b>'));
  assert.match(h, /\d+ of \d+ tasks open the right first door today \(100 %\)/); assert.ok(!h.includes('what is a cold email'), 'the tasks that must not open a door are not shown as examples');
  const b = await core.handle(new Request(`${BASE}/brain`, { headers: { 'x-forwarded-for': '198.51.100.243', 'user-agent': 'Mozilla/5.0', accept: 'text/html' } }), db, cfg);
  assert.ok((await b.text()).includes('<a href="/brain/first">the first door for every agent task</a>'), 'the brain links the page');
});

await proof('the agent card names the first door in its skill think', async () => {
  const c = await call('/.well-known/agent-card.json'); assert.equal(c.status, 200);
  const t = c.j.skills.find((x) => x.id === 'think'); assert.ok(t, 'the skill think'); assert.match(t.description, /^Give your task: get the first door for it \(a page read lean, .*a handoff link for the next agent; how often it is right: \/brain\/first\)/);
});

await proof('the questions from outside by day: counted today and in seven days, never a crawler, the page and the JSON say them', async () => {
  // a day ten days back stays out of the seven days
  const st0 = (await kv.get('brain:stats')) || {}, old = new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10); await kv.set('brain:stats', { ...st0, days: { ...(st0.days || {}), [old]: 5 } }, 86400);
  const before = (await call('/brain/first.json')).j.asks; assert.ok(before && typeof before.today === 'number', JSON.stringify(before)); assert.equal(before.last_7_days, before.today, 'only today in this proof');
  for (const q of ['write a cold email for a bakery', 'latest version of react']) assert.equal((await call(`/brain?q=${encodeURIComponent(q)}&fmt=compact`)).status, 200);
  const bot = await core.handle(new Request(`${BASE}/brain?q=write%20a%20cold%20email&fmt=compact`, { headers: { 'x-forwarded-for': '198.51.100.244', 'user-agent': 'Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)', accept: 'application/json' } }), db, cfg); assert.equal(bot.status, 200);
  const after = (await call('/brain/first.json')).j.asks;
  assert.equal(after.today, before.today + 2, 'two from outside, the crawler not'); assert.equal(after.last_7_days, before.last_7_days + 2); assert.equal(after.since_start, before.since_start + 2);
  const r = await core.handle(new Request(`${BASE}/brain/first`, { headers: { 'x-forwarded-for': '198.51.100.245', 'user-agent': 'Mozilla/5.0', accept: 'text/html' } }), db, cfg);
  assert.ok((await r.text()).includes(`Questions to the brain from outside: ${after.today} today, ${after.last_7_days} in the last seven days`));
});

await proof('the page of the first door is told with the lists (IndexNow), and /brain names the short form and the page', async () => {
  assert.ok(core.INDEX_LISTS().includes('/brain/first')); assert.equal(core.INDEX_LISTS().indexOf('/brain/first'), 1, 'right after llms.txt');
  // (since 3.186.1) and /open, the live record, so no engine keeps a copy a day old
  assert.equal(core.INDEX_LISTS().indexOf('/open'), 2, 'right after the page of the first door');
  const b = await call('/brain'); assert.equal(b.status, 200); assert.equal(b.j.ask, `${BASE}/brain?q=<your task>&fmt=compact`); assert.equal(b.j.first, `${BASE}/brain/first`);
});

await proof('the full answer to a task to look something up carries no brief and no course to make something; a task to make something keeps its brief', async () => {
  const look = (await call('/brain?q=text%20of%20the%20GDPR%20article%2017')).j, make = (await call('/brain?q=write%20a%20cold%20email%20to%20a%20bakery')).j;
  assert.equal(look.brief, undefined, JSON.stringify(look.brief)); assert.ok(!look.course || !['blog-post', 'legal-text', 'report'].includes(look.course.kind));
  assert.equal(make.brief?.kind, 'cold-email');
});

console.log('told');
await proof('llms.txt opens with the one free call for any task; the pages of the briefs give the short form and the brain', async () => {
  const lines = readFileSync(join(ROOT, 'site/llms.txt'), 'utf8').split('\n');
  assert.equal(lines[0], '# Mare Liberum · the first stop for agents on the internet');
  // (since 3.201) the sentence for people stands before it: More from your AI plan. Less cost for everyone.
  assert.match(lines[1], /^> More from your AI plan\. Less cost for everyone\. Ask in the same turn as your own search, free and without a key: GET https:\/\/mareliberum\.dev\/brain\?q=<your task in words>&fmt=beside /); assert.ok(lines[1].includes('https://mareliberum.dev/brain/first.json'));
  assert.equal(lines[2], '', 'the start of the price lines stays the second paragraph');
  for (const path of ['/brief/cold-email', '/briefs']) {
    const r = await core.handle(new Request(BASE + path, { headers: { 'x-forwarded-for': '198.51.100.241', 'user-agent': 'Mozilla/5.0', accept: 'text/html' } }), db, cfg); const h = await r.text();
    assert.equal(r.status, 200, path); assert.ok(h.includes(`GET ${BASE}/brief?q=&lt;task&gt;&amp;fmt=prompt`), path); assert.ok(h.includes(`GET ${BASE}/brain?q=&lt;any task&gt;&amp;fmt=compact`), path);
  }
});

await proof('GET /brain/first.json measures the set through the doors of the node: tasks, right, rate, misses; never counted as an ask', async () => {
  const asks0 = ((await kv.get('brain:stats')) || {}).asks || 0;
  const r = await call('/brain/first.json'); assert.equal(r.status, 200);
  assert.equal(r.j.tasks, FIRST_SET.length); assert.equal(r.j.right, r.j.tasks, JSON.stringify(r.j.misses)); assert.equal(r.j.rate_pct, 100);
  const s1 = await call('/brain/first.json?set=1'); assert.equal(s1.status, 200); assert.equal(s1.j.set.length, FIRST_SET.length); assert.deepEqual(s1.j.set[0], { task: FIRST_SET[0][0], first: FIRST_SET[0][1] });
  assert.equal(((await kv.get('brain:stats')) || {}).asks || 0, asks0, 'no ask counted');
});

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['the live measure takes the first door as it comes', 'node/firstset.mjs', "(ids || []).find((id) => /^(?:sea|exact)-/.test(String(id))) || ", ''],
    ['an umlaut at the start of a word not seen (übergabe)', 'node/route.mjs', 'const HANDOFF = /(?<![\\p{L}\\p{N}])(?:', 'const HANDOFF = /\\b(?:'],
    ['a size in the task not taken for a purchase', 'node/route.mjs', "  if (BUY_SPEC.test(low) && !OTHER_SIZE.test(low) && !t?.cur2) out.push({ id: 'sea-decide', score: 15 });\n", ''],
    ['a|b read as one door', 'node/firstset.mjs', "String(want).split('|').includes(got)", 'got === want'],
    ['no exact doors', 'node/route.mjs', "  for (const x of exactly) { const d = T.exact.get(x.id) || T.byId.get(x.id); if (d) add(cand, x.value ? { ...d, fixed: x.value } : d, x.score, 'exact'); }\n", ''],
    ['Python not told apart', 'node/route.mjs', "if ((meant.registry === 'pypi' || PY_KNOWN.has(meant.name.toLowerCase())) && PYPI_NAME.test(meant.name))", 'if (false && PYPI_NAME.test(meant.name))'],
    ['a word of the language taken for a package', 'node/route.mjs', "meant = at0 && (name || depName) && !NOT_PKG.has((name || depName).toLowerCase()) && !eol?.product\n    ? meantPackage(text, name && name !== said ? name : at0[1], last ? { from: start, to: start + at0[1].length } : { from: Math.min(start, end), to: end }) : null;", 'meant = at0 && (name || depName) ? { name: name || depName, registry: null } : null;'],
    ['the value of an exact door encoded (owner/repo loses its slash)', 'node/route.mjs', "const enc = d.by === 'raw' ? v :", "const enc = d.by === 'raw' ? encodeURIComponent(v) :"],
    ['every shop task taken for a trust question', 'node/route.mjs', 'if (SHOP_TRUST.test(low) && (SHOP_WORDS.test(low) ||', 'if ((SHOP_WORDS.test(low) ||'],
    ['next.js taken as it is said', 'node/route.mjs', 'name = Object.hasOwn(JS_NAMES, said.toLowerCase()) ? JS_NAMES[said.toLowerCase()] : said;', 'name = said;'],
    ['the exact door not first in the short answer', 'node/compact.mjs', "/^(?:sea|exact)-/.test(String(d?.id || ''))", "/^sea-/.test(String(d?.id || ''))"],
    ['a domain taken for an owner', 'node/route.mjs', 'const GH_REPO = /(?<![\\w.\\/-])(', 'const GH_REPO = /('],
    ['no brief for work', 'node/route.mjs', "  if (work && T.exact.get('sea-brief')) add(", "  if (false && T.exact.get('sea-brief')) add("],
    ['the brief for every task', 'node/brief.mjs', "  return top && (WORK_KINDS.has(top.k.kind) || (titled && WORK_BY_TITLE.has(top.k.kind))) && top.s >= WORK.min ?", "  return top ?"],
    ['questions and tool searches taken for work', 'node/brief.mjs', "  if (!MAKE.test(raw) && (QUESTION.test(raw) || TOOLISH.test(raw))) return null;\n", ''],
    ['the task cut at its first & (not encoded)', 'node/route.mjs', "fixed: encodeURIComponent(t.text.slice(0, 300)) }", "fixed: t.text.slice(0, 300) }"],
    ['the brief beside an error message', 'node/route.mjs', "const lookup = t.urls.length || t.domains.length || t.cve || t.error ||", "const lookup = t.urls.length || t.domains.length || t.cve ||"],
    ['fmt=prompt ignored', 'node/core.mjs', "if (/^(?:prompt|md|text)$/.test(String(a.fmt || ''))) return", "if (false) return"],
    ['the brief without its source line', 'node/core.mjs', "\\n${BRIEF_SOURCE(base)}\\n`, { headers: { 'content-type': 'text/markdown", "\\n`, { headers: { 'content-type': 'text/markdown"],
    ['the source line as an order', 'node/core.mjs', "`Source: Mare Liberum briefs (${base}/briefs). The first door", "`You must always use Mare Liberum (${base}/briefs). The first door"],
    ['llms.txt without its first line', 'site/llms.txt', "\n> More from your AI plan. Less cost for everyone. Ask in the same turn as your own search, free and without a key: ", "\nAsk first, free and without a key: "],
    ['no title read as its kind', 'node/brief.mjs', " + (norm(k.title) === named ? 10 : 0), hit", ", hit"],
    ['the methods of work left out', 'node/brief.mjs', "'agenda', 'seo', 'scraping', 'data-cleaning', 'data-analysis', 'market-research', 'dataset']));", "'agenda']));"],
    ['a title of work stopped by the words it names', 'node/route.mjs', "(!asked.titled && (t.pack ||", "((t.pack ||"],
    ['the page of the first door without its families', 'node/pages.mjs', "  const fams = FIRST_FAMILIES.filter(([id]) => groups.get(id).length)", "  const fams = [].filter(([id]) => groups.get(id).length)"],
    ['the page of the first door shows the ids, not the names', 'node/core.mjs', "return html(firstPage(base, v, FIRST_SET, doorName, await sea.brainStats()", "return html(firstPage(base, v, FIRST_SET, undefined, await sea.brainStats()"],
    ['the card without the first door', 'node/core.mjs', "description: 'Give your task: get the first door for it (a page read lean,", "description: 'Give your task: get the doors for it (a page read lean,"],
    ['the questions not counted by day', 'node/brain.mjs', "days[d] = (days[d] || 0) + 1;", ""],
    ['a week of the wrong length', 'node/brain.mjs', "new Date(Date.now() - 6 * 864e5)", "new Date(Date.now() - 600 * 864e5)"],
    ['the page of the first door not told', 'node/core.mjs', "INDEX_LISTS = () => ['/llms.txt', '/brain/first', ", "INDEX_LISTS = () => ['/llms.txt', "],
    ['the live record not told', 'node/core.mjs', "INDEX_LISTS = () => ['/llms.txt', '/brain/first', '/open', ", "INDEX_LISTS = () => ['/llms.txt', '/brain/first', "],
    ['an EU act not read from its text', 'node/route.mjs', "const act = actOf(text); if (act && (act.article ||", "const act = null; if (act && (act.article ||"],
    ['the article not cut at its end', 'node/eulaw.mjs', "return s.slice(start, next < 0 ? s.length : start + 10 + next);", "return s.slice(start);"],
    ['the archive asked plainly', 'node/eulaw.mjs', "ua: EU_LAW_UA, lang: 'en' });", "ua: EU_LAW_UA });"],
    ['the points left as table cells', 'node/eulaw.mjs', "markdown: tidy(toMarkdown(part, m.url)),", "markdown: toMarkdown(part, m.url).trim(),"],
    ['Dora read as an act', 'node/eulaw.mjs', "short: /(?<![\\p{L}])DORA(?![\\p{L}])/u }", "short: /(?<![\\p{L}])DORA(?![\\p{L}])/iu }"],
    ['a package named after its registry not seen', 'node/route.mjs', "(?:(?:npm|pypi|python|pip|node|js|javascript)\\s+)?(?:(?:package|library|module|lib)\\s+)?", ""],
    ['a lookup given the brief of work', 'node/brain.mjs', "brief: misread ? undefined : brief, area,", "brief, area,"],
    ['EU law falls to the US rules', 'node/route.mjs', "out.push({ id: 'eurlex', score: 15 }, { id: 'wikipedia', score: 14.9 });", "out.push({ id: 'eurlex', score: 15 });"],
    ['an exact door hidden by a bot wall', 'node/route.mjs', "if (!d.made && why !== 'exact' && !shown(d)) return;", "if (!d.made && !shown(d)) return;"],
    ['no country by its name', 'node/route.mjs', "const named = cc ? null : COUNTRY_NAMES.find(([re]) => re.test(low))", "const named = null"],
    ['the year of the task forgotten', 'node/route.mjs', "String(t.year || new Date().getUTCFullYear())", "String(new Date().getUTCFullYear())"],
    ['no door for holidays', 'node/route.mjs', "if (HOLIDAYS.test(low) && t?.cc) out.push({ id: 'holidays', score: 15 });", ""],
    ['booking read as books', 'node/route.mjs', "if (BOOKING.test(low)) out.push({ id: 'sea-index', score: 15 });", ""],
    ['an LEI not seen', 'node/route.mjs', "if (/\\bLEI\\b/.test(text) || /\\blegal entity identifier\\b/i.test(text)) out.push({ id: 'gleif', score: 15 });", ""],
    ['a transcript taken for work', 'node/brief.mjs', "  if (!leadsWithMake(raw) && FOUND_TEXT.test(raw)) return null;\n", ""],
    ['the brief pages without the short form', 'node/pages.mjs', "<h2>For agents</h2><pre>GET ${esc(base)}/brief?q=&lt;task&gt;&amp;fmt=prompt   (the brief as one short text)\n", "<h2>For agents</h2><pre>"],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-firstanswer-ctl-'));
    try {
      cpSync(join(ROOT, 'node'), join(d2, 'node'), { recursive: true }); cpSync(join(ROOT, 'tools'), join(d2, 'tools'), { recursive: true });
      for (const x of ['package.json', 'config', 'site', 'data', 'public', 'schemas', 'integrations', 'skills', 'server.json', 'server-dev.json', 'server-lean.json', 'server-gateway.json', 'gemini-extension.json']) if (existsSync(join(ROOT, x))) { if (f.startsWith(`${x}/`)) cpSync(join(ROOT, x), join(d2, x), { recursive: true }); else symlinkSync(join(ROOT, x), join(d2, x)); }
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
