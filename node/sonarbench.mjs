// Mare Liberum · the benchmark of the sonar, run by the node itself (since 3.243): the published set of goals (config/sonar-bench.json, CC0)
// once a day, each goal asked like an agent asks it, the first step opened, the answer held against what had to come out. The last run stands
// at /sonar/bench with every row, also the ones that failed. Anyone repeats it from outside: node tools/sonar-bench.mjs https://<node>
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const BENCH = Object.freeze({ path: '/sonar/bench', kv: 'sonar:bench', everyMs: 86_400e3, firstMs: 600e3, gapMs: 400 });
const SETS = {}; export const benchSet = (n = 1) => (SETS[n] ||= (() => { try { return JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), `../config/sonar-bench${n === 2 ? '-2' : ''}.json`), 'utf8')); } catch { return { goals: [] }; } })());
// one goal held against what came out: way (the first step leads where it has to) and says (the text that came back holds the fact)
export function judge(g, t, opened) {
  const s = t?.steps?.[0], row = { goal: g.goal, status: t?.status || 'none', to: s ? String(s.run || s.endpoint).slice(0, 160) : null };
  row.way = g.unresolved ? t?.status === 'unresolved' : g.unresolved_ok ? true : !!s && new RegExp(g.way, 'i').test(`${s.run || ''} ${s.endpoint || ''}`);
  if (g.says) Object.assign(row, { from: opened?.name || null, says: new RegExp(g.says).test(opened?.text || '') }); return row;
}
// (since 3.248) the second set (config/sonar-bench-2.json): a hundred goals of strangers' kind, asked with open=1. The first set says whether the
// known ways hold; this one says what a stranger gets, and whether the sonar knows itself how good it was. On 19 December 2026 the sonar called all
// hundred "resolved", and 64 of the 95 that can be answered were. solved: the text holds the answer and the stage says so. true_stage: the stage
// the answer carries is the one a person gave it beforehand (says), also where that is "not answered"
const recent = (now) => [0, 1].map((i) => new Date(Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth() - i, 1))).map((d) => { const y = d.getUTCFullYear(), m = String(d.getUTCMonth() + 1).padStart(2, '0'); return `${y}-?${m}|${d.toLocaleString('en', { month: 'short', timeZone: 'UTC' })}[a-z]*\\.? (?:\\d+, )?${y}|\\.${m}\\.${y}`; }).join('|');
export function judgeSecond(g, t, opened, now = Date.now()) {
  // (since 3.251) what came back is the line of the answer and the text below it: since 3.250 the value of an exact question stands in the line
  const text = [opened?.stage && opened.stage !== 'opened' ? opened.found : '', String(opened?.text || '').replace(/^# Results for: .*$/m, '')].filter(Boolean).join('\n'), s = t?.steps?.[0], at = opened?.endpoint || s?.endpoint || '', holds = !g.hard && !!text && ((g.class === 'service.find' && g.way && new RegExp(g.way, 'i').test(at)) || (!!g.says && new RegExp(g.says.replaceAll('{recent}', recent(now))).test(text)));
  // a node from before the stages claims an answer wherever it hands over a text
  const said = !!text && opened.stage !== 'opened'; return { goal: g.goal, class: t?.intent?.class, status: t?.status || 'none', stage: opened?.stage || (text ? 'not said' : t?.status === 'unresolved' ? 'unresolved' : 'nothing opened'), to: at ? String(at).slice(0, 160) : null, holds, solved: holds && said, true_stage: holds === said, ...(g.hard ? { hard: true } : {}) };
}
export function secondSummary(rows, more = {}) {
  const can = rows.filter((r) => !r.hard), n = (f, l = rows) => ({ held: l.filter(f).length, of: l.length }), by = {}; for (const r of rows) by[r.stage] = (by[r.stage] || 0) + 1;
  return { format: 'sonar-bench-2/1', ...more, set: { file: 'config/sonar-bench-2.json', goals: rows.length, license: benchSet(2).license }, solved: { ...n((r) => r.solved, can), what: 'the answer stands in what came back and the stage says so; goals no open source answers are left out' }, true_stage: { ...n((r) => r.true_stage), what: 'the stage the answer carries is the one a person gave it beforehand' }, stages: by, with_answer_ms: { p50: p(rows.map((r) => r.open_ms), 0.5), p95: p(rows.map((r) => r.open_ms), 0.95) }, rows };
}
const p = (l, x) => { const s = l.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * x))] : null; };
export function benchSummary(rows, more = {}) {
  const of = rows.filter((r) => r.says !== undefined);
  return { format: 'sonar-bench/1', ...more, set: { file: '/sonar/bench/set.json', goals: rows.length, license: benchSet().license }, right_way: { held: rows.filter((r) => r.way).length, of: rows.length, what: 'the first step leads where it has to' }, right_answer: { held: of.filter((r) => r.says).length, of: of.length, what: 'with open=1 the text that came back holds the expected fact' }, route_ms: { p50: p(rows.map((r) => r.ms), 0.5), p95: p(rows.map((r) => r.ms), 0.95) }, with_answer_ms: { p50: p(of.map((r) => r.open_ms), 0.5), p95: p(of.map((r) => r.open_ms), 0.95) }, rows };
}
// h: { resolve(goal) -> { ticket, ms }, open(ticket) -> opened, now, gap }
export async function runBench(h, { base = '', version = '' } = {}) {
  const rows = []; for (const g of benchSet().goals) { let row; try { const r = await h.resolve(g.goal), t0 = Date.now(), o = g.says && r?.ticket ? await h.open(r.ticket) : null; row = { ...judge(g, r?.ticket, o), ms: r?.ms, ...(g.says ? { open_ms: Math.round((r?.ms || 0) + Date.now() - t0) } : {}) }; } catch (e) { row = { goal: g.goal, way: false, ...(g.says ? { says: false } : {}), error: String(e?.message || e).slice(0, 80) }; } rows.push(row); if (h.gap) await new Promise((ok) => setTimeout(ok, h.gap)); }
  return benchSummary(rows, { node: base, version, at: new Date(h.now ? h.now() : Date.now()).toISOString(), by: 'the node itself, once a day; times are inside the node', repeat: `node tools/sonar-bench.mjs ${base}` });
}
export function benchBody(b, r, esc) {
  if (!r) return `<p>The first run of this node is on its way. It runs once a day.</p><p><a href="/sonar/bench/set.json">The goals</a></p>`;
  const n = (x) => Number(x || 0).toLocaleString('en-US'), mark = (x) => (x === undefined ? '' : x ? 'yes' : 'no');
  return `<p>${n(r.right_way.held)} of ${n(r.right_way.of)} goals led to the right place. For ${n(r.right_answer.held)} of ${n(r.right_answer.of)} the text that came back held the expected fact. The route took ${n(r.route_ms.p50)} ms in the middle and ${n(r.route_ms.p95)} ms at the 95th percentile inside the node, with the answer of the source ${n(r.with_answer_ms.p50)} and ${n(r.with_answer_ms.p95)} ms.</p><p><small>Run on ${esc(String(r.at).slice(0, 16).replace('T', ' '))} UTC by ${esc(r.by || 'a visitor')}, version ${esc(r.version || '')}. Every row stands here, also the ones that failed.</small></p><h2>Repeat it</h2><pre>git clone https://github.com/daoudandiaye98-alt/mare-liberum &amp;&amp; cd mare-liberum\nnode tools/sonar-bench.mjs ${esc(b)}</pre><h2>Every goal</h2><div style="overflow-x:auto"><table><thead><tr><th>Goal</th><th>Right place</th><th>Right fact</th><th>First step</th></tr></thead><tbody>${r.rows.map((x) => `<tr><td>${esc(x.goal)}</td><td>${mark(x.way)}</td><td>${mark(x.says)}</td><td><code>${esc(x.to || x.status || x.error || '')}</code></td></tr>`).join('')}</tbody></table></div><p><a href="/sonar/bench.json">As data</a> · <a href="/sonar/bench/set.json">the goals and what has to come out (CC0)</a></p>`;
}
