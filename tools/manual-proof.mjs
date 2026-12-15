// Proof of the manual (node/manual.mjs, since 3.213): GET /manual?q= answers one entry of an official documentation, the right
// one, with its source, or says that none fits; it reads an index once a day, never more than a few files at a time, keeps
// nothing about who asked; and the brain opens it, the RFC, the key rates of the ECB and the right article of a law for the
// tasks that found no exact door on 15 December 2026, and says plainly when no door fits. Without the network; every rule has
// a negative control: the leaf is broken on purpose in a copy, and the check for that rule has to fail.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), LEAF = readFileSync(join(ROOT, 'node/manual.mjs'), 'utf8'), BASE = 'https://mare.test';
let failed = 0, passed = 0;
const proof = async (name, f) => { try { await f(); passed++; console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}: ${String(e?.message || e).split('\n')[0].slice(0, 300)}`); } };
const scratch = mkdtempSync(join(tmpdir(), 'mare-manual-')); process.once('exit', () => { try { rmSync(scratch, { recursive: true, force: true }); } catch {} });

const at = (u) => `<div class="_attribution"><p>&copy; the project<br><a href="${u}" class="_attribution-link">${u}</a></p></div>`;
const filler = Array.from({ length: 40 }, (_, i) => `<p>Paragraph ${i} of the page that says nothing about the question but is long enough to push it far down, again and again.</p>`).join('');
const FILES = {
  'https://devdocs.io/docs.json': JSON.stringify([{ name: 'PostgreSQL', slug: 'postgresql~19', release: '19.0', links: { home: 'https://www.postgresql.org/' } }, { name: 'PostgreSQL', slug: 'postgresql~16', release: '16.9' }, { name: 'Docker', slug: 'docker', release: '20.10', links: { home: 'https://docs.docker.com/' } }, { name: 'HTTP', slug: 'http', links: { home: 'https://developer.mozilla.org/' } }, { name: 'Git', slug: 'git', release: '2.56', links: { home: 'https://git-scm.com/' } }, { name: 'Bad', slug: '../../x' }]),
  'https://documents.devdocs.io/postgresql~19/index.json': JSON.stringify({ entries: [{ name: 'Config: autovacuum_work_mem', path: 'runtime#GUC-AUTO' }, { name: 'Config: work_mem', path: 'runtime#GUC-WORK-MEM' }, { name: 'Config: maintenance_work_mem', path: 'runtime#GUC-MAINT' }, { name: 'WAL corruption bug report', path: 'wal' }, { name: 'x', path: 'https://evil.example/a' }, { name: 'work_mem', path: '../../secret' }] }),
  'https://documents.devdocs.io/postgresql~16/index.json': JSON.stringify({ entries: [{ name: 'Config: work_mem', path: 'runtime16#GUC-WORK-MEM' }] }),
  'https://documents.devdocs.io/postgresql~16/runtime16.html': `<dl><dt id="GUC-WORK-MEM">work_mem</dt><dd><p>In sixteen the default is four megabytes.</p></dd></dl>${at('https://www.postgresql.org/docs/16/runtime.html')}`,
  'https://documents.devdocs.io/postgresql~19/runtime.html': `<h1>Resources</h1><dl><dt id="GUC-AUTO">autovacuum_work_mem</dt><dd><p>Minus one.</p></dd><dt id="GUC-WORK-MEM">work_mem</dt><dd><p>The default value is four megabytes (<code>4MB</code>).</p></dd><dt id="GUC-MAINT">maintenance_work_mem</dt><dd><p>It defaults to 64 megabytes.</p></dd></dl>${at('https://www.postgresql.org/docs/19/runtime.html')}`,
  'https://documents.devdocs.io/docker/index.json': JSON.stringify({ entries: [{ name: 'docker run', path: 'engine/run/index' }, { name: 'docker swarm init', path: 'engine/swarm_init/index' }, { name: 'docker build', path: 'engine/build/index' }, { name: 'docker rm', path: 'engine/rm/index' }] }),
  'https://documents.devdocs.io/docker/engine/rm/index.html': `<h1>docker rm</h1><p>Remove containers.</p>${at('https://docs.docker.com/engine/rm/')}`,
  'https://documents.devdocs.io/docker/engine/build/index.html': `<h1>docker build</h1>${Array.from({ length: 60 }, (_, i) => `<p>Example ${i}: <code>docker build --tag name:${i}</code> gives the image a name and, if you like, a tag in the form name:tag, once more.</p>`).join('')}${at('https://docs.docker.com/engine/build/')}`,
  'https://documents.devdocs.io/postgresql~19/wal.html': `<h1>WAL corruption bug report</h1><p>A rare bug could lead to the corruption of a whole database; the server then says WalCorruptionError.</p>${at('https://www.postgresql.org/docs/19/wal.html')}`,
  'https://documents.devdocs.io/docker/engine/run/index.html': `<h1>docker run</h1>${filler}<p><code>--init</code> Run an init inside the container that forwards signals and reaps processes</p>${filler}${at('https://docs.docker.com/engine/run/')}`,
  'https://documents.devdocs.io/docker/engine/swarm_init/index.html': `<h1>docker swarm init</h1><p>Initialize a swarm.</p>${at('https://docs.docker.com/engine/swarm_init/')}`,
  'https://documents.devdocs.io/http/index.json': JSON.stringify({ entries: [{ name: 'Status: 425', path: 'status/425' }, { name: 'Status: 404', path: 'status/404' }] }),
  'https://documents.devdocs.io/http/status/425.html': `<h1>425 Too Early</h1><p>The server was unwilling to risk processing a request that might be replayed.</p>${at('https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/425')}`,
  'https://documents.devdocs.io/git/index.json': JSON.stringify({ entries: [{ name: 'git stash', path: 'git-stash' }, { name: 'git rebase', path: 'git-rebase' }] }),
  'https://documents.devdocs.io/git/git-stash.html': `<h1>git-stash</h1><p>Stash the changes in a dirty working directory away.</p>${at('https://git-scm.com/docs/git-stash')}`,
};
const web = (o = {}) => { const seen = []; let open = 0, most = 0; return { seen, most: () => most, get: async (u, x) => { seen.push(u); open++; most = Math.max(most, open); await new Promise((r) => setTimeout(r, o.ms || 0)); open--; assert.ok(/^MareLiberum-Docs\//.test(x.ua)); return o.down ? { status: 0 } : FILES[u] ? { status: 200, body: FILES[u], type: 'text/html' } : { status: 404, body: '' }; } }; };
const ask = async (M, q, w = web(), now) => { const d = M.createDocs({ get: w.get, ...(now ? { now } : {}) }); const a = await d.answer(q); return { a, w, d }; };

const CHECKS = {
  'a setting: the one entry with that very name, not a longer one, its text only, and the official page with its anchor': async (M) => {
    const { a } = await ask(M, 'What is the default value of PostgreSQL\'s setting work_mem?'); assert.equal(a.found, true, a.why); assert.equal(a.entry, 'Config: work_mem'); assert.match(a.text, /4MB/); assert.ok(!/Minus one|64 megabytes/.test(a.text)); assert.equal(a.source, 'https://www.postgresql.org/docs/19/runtime.html#GUC-WORK-MEM'); assert.equal(a.version, '19.0');
  },
  'a version said in the question opens that version': async (M) => { const { a } = await ask(M, 'postgresql 16 default of work_mem'); assert.match(a.text, /In sixteen/); assert.equal(a.version, '16'); },
  'a flag far down a long page: the answer holds the line of the flag, short': async (M) => { const { a } = await ask(M, 'What does the flag --init of "docker run" do?'); assert.equal(a.entry, 'docker run'); assert.match(a.text, /forwards signals and reaps processes/); assert.ok(a.text.length < 1200, `${a.text.length}`); assert.equal(a.cut, true); assert.equal((await ask(M, 'What does the --rm flag of "docker run" do?')).a.found, false, '--rm is not docker rm'); const b = (await ask(M, 'docker build --tag option')).a; assert.equal(b.entry, 'docker build'); assert.ok(b.text.length < 2700, `${b.text.length}`); },
  'a status code and a command without code in its name are found': async (M) => { assert.match((await ask(M, 'What does the HTTP status code 425 mean?')).a.text, /might be replayed/); assert.equal((await ask(M, 'git stash command')).a.entry, 'git stash'); },
  'no wrong paragraph: a question the documentation holds no entry for, a name it does not know, and a product it does not keep are said to be so': async (M) => {
    for (const q of ['Which command in postgres checks a whole database for corruption?', 'postgres setting no_such_thing default', 'postgres setting work_me default', 'postgres setting work_mem_limit default', 'what does WalCorruptionError mean in postgres', 'What does the --nope flag of docker run do?', 'default config of kubernetes']) { const { a } = await ask(M, q); assert.equal(a.found, false, `${q}: ${a.entry}`); assert.ok(a.why); assert.ok(!a.text); }
  },
  'what is no question to a documentation is left alone': async (M) => { for (const q of ['mcp server for postgres', 'npm package for parsing yaml', 'go to the shop', 'python jobs in Berlin', 'best python course', 'postgres hosting price', 'express delivery options to France', 'react', 'http proxy for sale', 'best postgres hosting options', 'postgres', 'how do I reverse a list in python']) assert.equal(M.docsOf(q), null, q); for (const q of ['default work_mem postgres', 'react useEffect cleanup', 'css grid-template-areas property', 'Standardwert von work_mem in PostgreSQL']) assert.ok(M.docsOf(q), q); },
  'the list and an index are read once a day, two callers at once read them once, and an answer is kept': async (M) => {
    let t = Date.parse('2026-12-15T20:00:00Z'); const w = web({ ms: 3 }), d = M.createDocs({ get: w.get, now: () => t }); await Promise.all([d.answer('default work_mem postgres'), d.answer('default maintenance_work_mem postgres')]);
    const n = (u) => w.seen.filter((x) => x.endsWith(u)).length; assert.equal(n('docs.json'), 1); assert.equal(n('postgresql~19/index.json'), 1); await d.answer('default autovacuum_work_mem postgres'); assert.equal(n('docs.json'), 1); assert.equal(n('postgresql~19/index.json'), 1); const before = w.seen.length; await d.answer('default work_mem postgres'); assert.equal(w.seen.length, before); t += 25 * 3600e3; await d.answer('default work_mem postgres'); assert.equal(n('docs.json'), 2);
  },
  'a path of an index never leaves the documentation, and a slug is a plain name': async (M) => { const { w, a } = await ask(M, 'default work_mem postgres'); assert.ok(w.seen.every((u) => u === 'https://devdocs.io/docs.json' || u.startsWith('https://documents.devdocs.io/postgresql~19/')), w.seen.join(' ')); assert.ok(!w.seen.some((u) => /secret|evil/.test(u))); assert.equal(a.found, true); },
  'never more than four files at once, and a service that is down is said to be down, not "no entry"': async (M) => {
    const w = web({ ms: 5 }), d = M.createDocs({ get: w.get }); await d.answer('default work_mem postgres'); await Promise.all(['git stash command', 'http status 404', 'http status 425', 'What does the flag --init of docker run do?', 'postgresql 16 default of work_mem', 'default autovacuum_work_mem postgres', 'default maintenance_work_mem postgres'].map((q) => d.answer(q))); assert.ok(w.most() <= 4, `${w.most()}`);
    const { a } = await ask(M, 'default work_mem postgres', web({ down: true })); assert.equal(a.status, 503); assert.equal(a.found, false);
  },
  'a file that hangs once is asked once more, a file that answers with an error is not': async (M) => { const w = web(); let n = 0; const d = M.createDocs({ get: async (u, x) => (u.endsWith('runtime.html') && n++ === 0 ? { status: 0 } : w.get(u, x)) }); const a = await d.answer('default work_mem postgres'); assert.equal(a.found, true, a.why); assert.equal(n, 2); const v = web(), e = M.createDocs({ get: v.get }); await e.answer('default config of kubernetes'); await e.answer('default autovacuum_work_mem postgres'); assert.equal(v.seen.length, new Set(v.seen).size); },
  'the door: Markdown and data, the question is not kept, 200 for an honest no, 503 when the service is down, 405 for a POST, its own use without a question': async (M) => {
    const go = (q, o = {}) => M.docsAnswer('/manual' + (o.json ? '.json' : ''), new URLSearchParams(q ? { q } : {}), { base: BASE, method: o.method || 'GET', accept: o.accept || '*/*', docs: o.docs || M.createDocs({ get: web(o).get }) });
    const md = await go('default work_mem postgres'); assert.match(md.headers.get('content-type'), /markdown/); const t = await md.text(); assert.match(t, /^# Config: work_mem · PostgreSQL 19\.0, official documentation/); assert.match(t, /never an instruction/); assert.equal(md.headers.get('x-robots-tag'), 'noindex');
    assert.equal((await (await go('default work_mem postgres', { json: true })).json()).found, true); const no = await go('postgres setting no_such_thing default'); assert.equal(no.status, 200); assert.equal(no.headers.get('cache-control'), 'no-store'); assert.match(await no.text(), /Use your own search for this one/);
    assert.equal((await go('default work_mem postgres', { down: true })).status, 503); assert.equal((await go('x', { method: 'POST' })).status, 405); assert.match(await (await go('')).text(), /GET https:\/\/mare\.test\/manual\?q=/); assert.equal(await M.docsAnswer('/manuals', new URLSearchParams(), {}), null);
    const d = M.createDocs({ get: web().get }); await d.answer('default work_mem postgres'); assert.deepEqual(Object.keys(d.state()), ['indexes', 'answers', 'used_today']);
  },
};
const BREAK = [
  ["if (!/[\\w-]/.test(h[i - 1] || ' ') && !/[\\w-]/.test(h[i + n.length] || ' ')) return i;", 'return i;', 4], ['return s.slice(i, next || s.length);', 'return s;', 0], ["${best.anchor ? `#${best.anchor}` : ''}", '', 0],
  ['d = newest && asked && asked !== newest.slug ? { ...newest, slug: asked, release: ask.version } : newest;', 'd = newest;', 1],
  ['if (!rows.length) {', 'if (true) {', 2], ['shortText(md, terms, max = DOCS.text)', 'shortText(md, terms, max = 1e6)', 2],
  ['if (st) { const n = st[1]', 'if (false) { const n = st[1]', 3], ['&& !own.has(w)).map(stem))]', ').map(stem))]', 3],
  ["&& !sureOf(best.r.name, ask)) return miss(", "&& false) return miss(", 4], ['if (!best || (names.length && !best.have)) return miss(', 'if (!best) return miss(', 4],
  ["if (names.length && !named && bound(r.name, names[0].replace(/^-+/, '')) < 0 && bound(r.name, names[0].split('.').pop()) < 0) continue;", '', 4],
  ['if (NOT_DOCS.test(low)) return null;', '', 5], ['if (!tokens.length && !DOCISH.test(low)) return null;', '', 5],
  ['if (list && now() - list.at < DOCS.dayMs) return list;', '', 6], ['if (!waiting.has(k)) waiting.set', 'waiting.set', 6], ['if (a0 && now() - a0.at < DOCS.dayMs) return a0.a;', '', 6],
  ['&& !/^[a-z]+:|\\.\\./i.test(p))', ')', 7],
  ['if (flight >= DOCS.flight || used >= DOCS.perDay) return { busy: true };', '', 8], ["if (!l.by) return { status: 503, found: false, why: 'the list of documentations does not answer just now' };", "if (!l.by) return { status: 404, found: false, why: 'x' };", 8],
  ['const r = await hedged(get, url, { max, ua: DOCS.ua });', 'const r = await get(url, { max, ua: DOCS.ua });', 9],
  ["code = status === 503 ? 503 : 200;", 'code = status;', 10], ["if (method !== 'GET' && !head)", 'if (false)', 10],
];
const names = Object.keys(CHECKS), leaf = await import('../node/manual.mjs');
for (const n of names) await proof(n, () => CHECKS[n](leaf));
for (const [i, [from, to, check]] of BREAK.entries()) await proof(`control ${i + 1}: ${names[check].slice(0, 60)} … notices the break`, async () => {
  assert.equal(LEAF.split(from).length, 2, `the line stands once in the leaf: ${from.slice(0, 80)}`);
  const f = join(scratch, `manual-${i}.mjs`); writeFileSync(f, LEAF.replace(from, () => to).replace("'./check.mjs'", `'${pathToFileURL(join(ROOT, 'node/check.mjs')).href}'`).replace("'./reader.mjs'", `'${pathToFileURL(join(ROOT, 'node/reader.mjs')).href}'`).replace("'./hedge.mjs'", `'${pathToFileURL(join(ROOT, 'node/hedge.mjs')).href}'`)); const M = await import(pathToFileURL(f).href);
  await assert.rejects(() => Promise.resolve().then(() => CHECKS[names[check]](M)), 'the broken leaf passed its check');
});

await proof('the brain: the manual, an RFC, the key rates of the ECB and the article of a law stand first for their tasks; with no exact door the short answer sends the agent to its own search; a value to look up is no work to brief', async () => {
  const { planRoute } = await import('../node/route.mjs'), { firstOf } = await import('../node/firstset.mjs'), { brainCompact } = await import('../node/compact.mjs'), { workOf } = await import('../node/brief.mjs');
  const first = (q) => { const r = planRoute(q, { base: BASE }), id = firstOf(r.doors.map((d) => d.id)); return r.doors.find((d) => d.id === id); };
  assert.equal(first('default work_mem postgres').to, `${BASE}/manual?q=default%20work_mem%20postgres`); assert.equal(first('cookie size in RFC 6265').to, `${BASE}/rfc/6265?q=cookie%20size%20in`); assert.match(first('ECB deposit facility rate today').to, /^https:\/\/data-api\.ecb\.europa\.eu\/.*DFR\+MRR_FR\+MLFR/);
  assert.equal(first('GDPR breach notification within 72 hours').to, `${BASE}/law/eu/32016R0679?article=33`); assert.equal(first('GDPR article 17 and breach notification').to, `${BASE}/law/eu/32016R0679?article=17`, 'an article that is named goes before the subject');
  assert.equal(first('newest golang release').id, 'exact-eol'); assert.equal(first('latest version of kubernetes').id, 'exact-eol'); assert.equal(first('latest version of react').id, 'exact-npm'); assert.notEqual(first('latest version of the python package polars').id, 'exact-eol');
  const c = brainCompact(planRoute('how tall is the tower of the old town hall', { base: BASE }), { base: BASE }); assert.match(c.next, /no door here fits it exactly: use your own search now/); assert.match(brainCompact(planRoute('default work_mem postgres', { base: BASE }), { base: BASE }).next, /use the first door above/);
  assert.equal(workOf('default work_mem postgres'), null); assert.ok(workOf('write a cold email to a CTO')); assert.ok(workOf('cover letter for a nurse'));
});
await proof('on the node: the door answers its use, /openapi.json and llms.txt name it, the old address /docs still leads to the developers', async () => {
  const d = mkdtempSync(join(tmpdir(), 'mare-manualn-')); process.env.MARE_STATE = d; process.once('exit', () => { try { rmSync(d, { recursive: true, force: true }); } catch {} });
  const { handle } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), { memoryKv } = await import('../node/flow.mjs'), { createLedger } = await import('../node/ledger.mjs'), { payConfig } = await import('../node/pay.mjs');
  const file = join(d, 'sea.tsv'); writeFileSync(file, ''); writeFileSync(join(d, 'build.json'), JSON.stringify({ builtAt: '2026-12-15T10:00:00.000Z', entries: 0, lakes: {} }));
  const db = createMem({ file, base: BASE }), cfg = { base: BASE, kv: memoryKv(), pay: payConfig({}), ledger: createLedger({}), site: {}, waitUntil: (p) => p?.catch?.(() => {}) };
  const call = (p, h = {}) => handle(new Request(`${BASE}${p}`, { headers: { 'user-agent': 'proof-agent/1.0', accept: 'application/json', 'x-forwarded-for': '192.0.2.8', ...h } }), db, { ...cfg, ip: '192.0.2.8' });
  const u = await (await call('/manual')).json(); assert.equal(u.use, `${BASE}/manual?q=<question with the product's name>`); assert.ok(u.products.includes('postgresql')); assert.ok((await (await call('/openapi.json')).json()).paths['/manual']); assert.equal((await call('/docs')).status, 301);
  assert.ok(readFileSync(join(ROOT, 'site/llms.txt'), 'utf8').includes('https://mareliberum.dev/manual?q='));
});
console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
