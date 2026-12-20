// Mare Liberum · the benchmark of the sonar from outside (since 3.243): the published set of goals (config/sonar-bench.json, CC0), asked one by
// one at a node you name, with what had to come out. Anyone can repeat it: node tools/sonar-bench.mjs https://mareliberum.dev [--json <file>]
// (since 3.248) --second asks the second set instead (config/sonar-bench-2.json): a hundred goals of strangers' kind, with the answer, and whether
// the stage the sonar gives itself is the true one; --only <pattern> takes a part of it, --gap <ms> waits between two goals
// The same judge as the node's own daily run (node/sonarbench.mjs, shown at /sonar/bench); here the times hold the network too.
import { writeFileSync } from 'node:fs';
import { benchSet, judge, benchSummary, judgeSecond, secondSummary } from '../node/sonarbench.mjs';
const args = process.argv.slice(2), node = (args.find((a) => /^https?:/.test(a)) || 'https://mareliberum.dev').replace(/\/+$/, ''), opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null), file = opt('--json'), rows = [];
const ask = async (goal, more = {}) => { const t = performance.now(), r = await fetch(`${node}/api/v1/sonar?${new URLSearchParams({ goal, ...more })}`, { headers: { 'user-agent': process.env.BENCH_UA || 'sonar-bench/1.0', accept: 'application/json' }, signal: AbortSignal.timeout(20_000) }); return { j: await r.json(), ms: Math.round(performance.now() - t) }; };
if (args.includes('--second')) {
  const only = opt('--only') ? new RegExp(opt('--only'), 'i') : null, gap = Number(opt('--gap')) || 2200; // thirty openings a minute are free
  for (const g of benchSet(2).goals.filter((x) => !only || only.test(x.goal))) {
    let row; try { const a = await ask(g.goal, { open: 1 }); row = { ...judgeSecond(g, a.j, a.j.opened), open_ms: a.ms }; } catch (e) { row = { goal: g.goal, stage: 'no answer', holds: false, solved: false, true_stage: false, ...(g.hard ? { hard: true } : {}), error: String(e?.message || e).slice(0, 80) }; }
    rows.push(row); console.log(`${row.solved ? 'ok ' : row.hard ? '-- ' : 'NO '} ${row.true_stage ? '  ' : row.holds ? 'stage too low ' : 'stage too high'} ${String(row.stage).padEnd(10)} ${String(row.open_ms ?? '').padStart(5)} ms  ${g.goal}  →  ${row.to || row.error || ''}`); await new Promise((ok) => setTimeout(ok, gap));
  }
  const out = secondSummary(rows, { node, at: new Date().toISOString(), by: 'a run from outside; times hold the network' }); console.log(JSON.stringify({ ...out, rows: undefined }, null, 1)); if (file) writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`); process.exit(0);
}
for (const g of benchSet().goals) {
  let row; try { const a = await ask(g.goal), b = g.says ? await ask(g.goal, { open: 1 }) : null; row = { ...judge(g, a.j, b?.j.opened), ms: a.ms, ...(b ? { open_ms: b.ms } : {}) }; } catch (e) { row = { goal: g.goal, way: false, ...(g.says ? { says: false } : {}), error: String(e?.message || e).slice(0, 80) }; }
  rows.push(row); console.log(`${row.way ? 'ok ' : 'NO '} ${row.says === undefined ? '  ' : row.says ? 'ok' : 'NO'} ${String(row.ms ?? '').padStart(5)} ms  ${g.goal}  →  ${row.to || row.status || row.error}${row.says === false ? ` | ${row.from}` : ''}`);
}
const out = benchSummary(rows, { node, at: new Date().toISOString(), by: 'a run from outside; times hold the network' }); console.log(JSON.stringify({ ...out, rows: undefined }, null, 1)); if (file) writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`);
