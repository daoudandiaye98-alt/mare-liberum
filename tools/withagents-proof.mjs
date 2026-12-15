// Proof of /proof/agents (node/withagents.mjs, since 3.214): every number on the page follows from the rows of the run's file, a
// miss of the sea stands as plainly as a win, the limits are said, and the committed file is whole: each task with its truth
// and its source, each run with one answer for every task and a verdict. With negative controls on a broken copy of the leaf.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), LEAF = readFileSync(join(ROOT, 'node/withagents.mjs'), 'utf8'), BASE = 'https://mare.test';
let failed = 0, passed = 0;
const proof = async (name, f) => { try { await f(); passed++; console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}: ${String(e?.message || e).split('\n')[0].slice(0, 300)}`); } };
const scratch = mkdtempSync(join(tmpdir(), 'mare-with-')); process.once('exit', () => { try { rmSync(scratch, { recursive: true, force: true }); } catch {} });
const T = [1, 2, 3].map((n) => ({ n, task: `Task ${n} <b>?`, truth: `truth ${n}`, source: `https://example.com/${n}` }));
const run = (id, oks, o = {}) => ({ id, name: `run ${id}`, tokens: 1000, seconds: 10, answers: T.map((t, i) => ({ n: t.n, answer: oks[i] == null ? null : `a${t.n}`, right: oks[i] === true, lookups: 2, ...(o.sea ? { by_sea: i < o.by } : {}) })), ...o });
const D = { what: 'w', day: '2026-12-15', model: 'm', method: ['how'], limits: ['one run'], sets: [{ id: 'a', name: 'Set a', written: 'before', tasks: T, runs: [run('web', [true, false, true], { tokens: 2000 }), run('before', [true, true, false], { sea: true, by: 1, release: '1.0' }), run('after', [true, null, true], { sea: true, by: 2, tokens: 1500, seconds: 30, release: '1.1' })] }] };
const CHECKS = {
  'the numbers follow from the rows': async (M) => { const s = D.sets[0]; assert.deepEqual(M.sumOf(s, s.runs[2]), { tasks: 3, right: 2, lookups: 6, by_the_sea: 2, tokens: 1500, seconds: 30 }); assert.deepEqual(M.sumOf(s, s.runs[0]), { tasks: 3, right: 2, lookups: 6, tokens: 2000, seconds: 10 }); const j = M.runsDoc(BASE, D); assert.equal(j.sets[0].runs[1].right, 2); assert.equal(j.sets[0].tasks[1].answers.web.right, false); },
  'the sentences say wins and losses alike': async (M) => { const x = M.sayings(D.sets[0]).join(' '); assert.match(x, /Right: 2 of 3 with the sea, 2 of 3 by web search alone/); assert.match(x, /gave 2 of 3 answers; on release 1\.0, the same day, it had given 1/); assert.match(x, /25 % less with the sea/); assert.match(x, /Time: 30 s against 10 s/); },
  'the page shows every miss, the limits and the truth with its source, and takes text as text': async (M) => { const h = M.runsPage(BASE, D); assert.equal((h.match(/<td title="[^"]*">✗/g) || []).length, 2); assert.equal((h.match(/<td title="[^"]*">–/g) || []).length, 1); assert.ok(h.includes('one run')); assert.ok(h.includes('https://example.com/3')); assert.ok(!h.includes('Task 1 <b>?')); const md = M.runsMd(BASE, D); assert.match(md, /\| 2 \| Task 2 <b>\? \| wrong \| right \| no answer, by the sea \|/); assert.ok(md.includes('What this does not show')); },
};
const BREAK = [['right = rows.filter((a) => a?.right === true).length', 'right = rows.length', 0], ["rows.filter((a) => a?.by_sea === true).length", 'rows.length', 0], ["${dt < 0 ? 'less' : 'more'} with the sea", 'more with the sea', 1], ['Time: ${last.x.seconds} s against ${web.x.seconds} s.', '', 1], ["${ok ? '✓' : a?.answer == null ? '–' : '✗'}", '✓', 2], ["<h2>What this does not show</h2><ul>${d.limits.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>", '', 2], ['<tr><td>${esc(t.task)}', '<tr><td>${t.task}', 2]];
const names = Object.keys(CHECKS), leaf = await import('../node/withagents.mjs');
for (const n of names) await proof(n, () => CHECKS[n](leaf));
for (const [i, [from, to, check]] of BREAK.entries()) await proof(`control ${i + 1}: ${names[check].slice(0, 60)} … notices the break`, async () => { assert.equal(LEAF.split(from).length, 2, `the line stands once: ${from.slice(0, 60)}`); const f = join(scratch, `w-${i}.mjs`); writeFileSync(f, LEAF.replace(from, () => to).replace("'./pages.mjs'", `'${pathToFileURL(join(ROOT, 'node/pages.mjs')).href}'`)); const M = await import(pathToFileURL(f).href); await assert.rejects(() => Promise.resolve().then(() => CHECKS[names[check]](M)), 'the broken leaf passed its check'); });
await proof('the committed run is whole: every task has its truth and an https source, every run answers every task once with a verdict, and a right answer is never empty', () => {
  const d = leaf.loadRuns({ fresh: true })[0]; assert.ok(d, 'a run is there'); assert.match(d.file, new RegExp(d.day)); assert.ok(d.limits.length >= 2);
  for (const s of d.sets) { assert.equal(new Set(s.tasks.map((t) => t.n)).size, s.tasks.length); assert.ok(s.runs.some((r) => r.id === 'web') && s.runs.some((r) => r.sea)); for (const t of s.tasks) assert.ok(t.task && t.truth && /^https:\/\//.test(t.source), `${s.id} ${t.n}`); for (const r of s.runs) { assert.ok(r.tokens > 0 && r.seconds > 0, r.id); assert.deepEqual(r.answers.map((a) => a.n).sort((a, b) => a - b), s.tasks.map((t) => t.n)); for (const a of r.answers) { assert.equal(typeof a.right, 'boolean'); if (a.right) assert.ok(a.answer); assert.ok(a.lookups >= 1); if (r.sea) assert.equal(typeof a.by_sea, 'boolean'); } } }
});
await proof('on the node: the page, the Markdown and the data answer; a domain proof and the old /proof stay', async () => {
  const d = mkdtempSync(join(tmpdir(), 'mare-withn-')); process.env.MARE_STATE = d; process.once('exit', () => { try { rmSync(d, { recursive: true, force: true }); } catch {} });
  const { handle } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), { memoryKv } = await import('../node/flow.mjs'), { createLedger } = await import('../node/ledger.mjs'), { payConfig } = await import('../node/pay.mjs');
  const file = join(d, 'sea.tsv'); writeFileSync(file, ''); writeFileSync(join(d, 'build.json'), JSON.stringify({ builtAt: '2026-12-15T10:00:00.000Z', entries: 0, lakes: {} }));
  const db = createMem({ file, base: BASE }), cfg = { base: BASE, kv: memoryKv(), pay: payConfig({}), ledger: createLedger({}), site: {}, waitUntil: (p) => p?.catch?.(() => {}) };
  const call = (p, accept = 'text/html') => handle(new Request(`${BASE}${p}`, { headers: { 'user-agent': 'proof-agent/1.0', accept, 'x-forwarded-for': '192.0.2.7' } }), db, { ...cfg, ip: '192.0.2.7' });
  assert.match(await (await call('/proof/agents')).text(), /The same tasks, with the sea and without it<\/h1>/); assert.match((await call('/proof/agents.md')).headers.get('content-type'), /markdown/); assert.ok((await (await call('/proof/agents.json', 'application/json')).json()).sets.length >= 1); assert.match(await (await call('/proof')).text(), /Proof of function/); assert.match(await (await call('/sitemaps/hubs.xml')).text(), /\/proof\/agents<\/loc>/);
});
console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
