// Mare Liberum · the benchmark of the sonar from outside (since 3.243): the published set of goals (config/sonar-bench.json, CC0), asked one by
// one at a node you name, with what had to come out. Anyone can repeat it: node tools/sonar-bench.mjs https://mareliberum.dev [--json <file>]
// The same judge as the node's own daily run (node/sonarbench.mjs, shown at /sonar/bench); here the times hold the network too.
import { writeFileSync } from 'node:fs';
import { benchSet, judge, benchSummary } from '../node/sonarbench.mjs';
const args = process.argv.slice(2), node = (args.find((a) => /^https?:/.test(a)) || 'https://mareliberum.dev').replace(/\/+$/, ''), file = args.includes('--json') ? args[args.indexOf('--json') + 1] : null, rows = [];
const ask = async (goal, more = {}) => { const t = performance.now(), r = await fetch(`${node}/api/v1/sonar?${new URLSearchParams({ goal, ...more })}`, { headers: { 'user-agent': process.env.BENCH_UA || 'sonar-bench/1.0', accept: 'application/json' }, signal: AbortSignal.timeout(20_000) }); return { j: await r.json(), ms: Math.round(performance.now() - t) }; };
for (const g of benchSet().goals) {
  let row; try { const a = await ask(g.goal), b = g.says ? await ask(g.goal, { open: 1 }) : null; row = { ...judge(g, a.j, b?.j.opened), ms: a.ms, ...(b ? { open_ms: b.ms } : {}) }; } catch (e) { row = { goal: g.goal, way: false, ...(g.says ? { says: false } : {}), error: String(e?.message || e).slice(0, 80) }; }
  rows.push(row); console.log(`${row.way ? 'ok ' : 'NO '} ${row.says === undefined ? '  ' : row.says ? 'ok' : 'NO'} ${String(row.ms ?? '').padStart(5)} ms  ${g.goal}  →  ${row.to || row.status || row.error}${row.says === false ? ` | ${row.from}` : ''}`);
}
const out = benchSummary(rows, { node, at: new Date().toISOString(), by: 'a run from outside; times hold the network' }); console.log(JSON.stringify({ ...out, rows: undefined }, null, 1)); if (file) writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`);
