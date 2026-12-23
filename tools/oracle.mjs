// Mare Liberum · the oracle at work (node/oracle.mjs, G-06): makes the questions of a seed from the official sources, asks the sea, holds every answer
// against what the source says, and writes a report with every row.
//   node tools/oracle.mjs                      a node in this process, on this tree, with the real network: nobody's sea is asked, nothing is counted
//   node tools/oracle.mjs --node https://…     a running node, under the name of the sea's own sessions, which it does not count; 2.2 seconds between two
//   --seed <text> (today)  --per <n> (8)  --only <pattern>  --holdout  --json <file>  --baseline <file>  --quiet  --base <tree>: a node of another tree
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ORACLE, createGet, run, reportOf } from '../node/oracle.mjs';
const args = process.argv.slice(2), opt = (n, d = null) => (args.includes(n) ? args[args.indexOf(n) + 1] : d), has = (n) => args.includes(n), out = console.log.bind(console), ROOT = resolve(opt('--base', join(dirname(fileURLToPath(import.meta.url)), '..')));
const far = opt('--node'), seed = opt('--seed', new Date().toISOString().slice(0, 10)), per = Number(opt('--per', 8)), only = opt('--only') ? new RegExp(opt('--only')) : null;
const read = (j) => { const o = j?.opened, v = o?.answer; return { status: j?.status, stage: o ? (o.text || v ? o.stage || 'not said' : 'nothing opened') : j?.status === 'unresolved' ? 'unresolved' : 'nothing opened', value: v?.value ?? null, line: o?.found ?? null, text: o?.text ?? null, endpoint: o?.endpoint || j?.steps?.[0]?.endpoint || null, again: o?.again || j?.verification?.again || null }; };
let ask;
if (far) ask = async (goal) => { const t0 = performance.now(), r = await fetch(`${far.replace(/\/+$/, '')}/api/v1/sonar?${new URLSearchParams({ goal, open: 1 })}`, { headers: { 'user-agent': ORACLE.ua, accept: 'application/json' }, signal: AbortSignal.timeout(20_000) }), j = await r.json(); return { ...read(j), ms: performance.now() - t0 }; };
else {
  const { nodeOf } = await import(pathToFileURL(join(ROOT, 'tools/omega-kit.mjs'))), { ask: go } = await nodeOf({ cfg: { sonarPeers: '' } });
  // asked as a stranger asks: another network each time, so that the pace of one network is not what is measured
  let i = 0; ask = async (goal) => { i++; const t0 = performance.now(), r = await go(`/api/v1/sonar?${new URLSearchParams({ goal, open: 1 })}`, { ip: `203.0.${113 + (i >> 8)}.${i & 255}`, ua: 'some-agent/1.0' }); return { ...read(r.j), ms: performance.now() - t0 }; };
}
if (!far) await ask('latest version of left-pad on npm'); // the first question of a node warms its tables: it is not measured, and said so
const base = opt('--baseline') ? JSON.parse(readFileSync(opt('--baseline'), 'utf8')) : null;
const r = await run({ get: createGet(), ask, seed, per, holdout: has('--holdout'), only, gapMs: far ? 2200 : 30, log: has('--quiet') ? () => {} : out });
let commit = null; try { commit = execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { /* not a checkout */ }
const doc = reportOf(r, { commit, environment: far ? 'production-probe' : 'local', node: far || 'in this process', baseline: base, limitations: far ? [] : ['a node in one process without the memory of the live node; the network is that of the machine the run was made on', 'one question was asked before the run to warm the tables'] });
for (const [k, s] of [...Object.entries(r.summary.by_class), ['— en', r.summary.by_lang.en], ['— de', r.summary.by_lang.de], ['ALL', r.summary.all]]) out(`${k.padEnd(20)} right ${String(s.right).padStart(3)} of ${String(s.asked).padStart(3)}  held ${s.held}  wrong ${s.wrong}  abstained ${s.abstained}  p50 ${s.ms.p50} p95 ${s.ms.p95} ms`);
out(JSON.stringify({ right_of_asked: r.summary.all.right_of_asked, ci95: r.summary.all.right_of_asked_ci95, right_of_answered: r.summary.all.right_of_answered, ci95_answered: r.summary.all.right_of_answered_ci95, ms: r.summary.all.ms, direct_ms: r.summary.all.direct_ms, excluded: r.excluded.length }));
if (opt('--json')) { mkdirSync(dirname(resolve(opt('--json'))), { recursive: true }); writeFileSync(opt('--json'), `${JSON.stringify(doc, null, 1)}\n`); }
process.exit(0);
