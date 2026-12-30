// Mare Liberum · which month the models live in that this place asked itself (since 3.283; node/whatyear.mjs). The page shows them, so that a visitor sees what the twenty questions are good for.
//   node tools/what-year-study.mjs pool > pool.json                 every question of the pool with what was right when, read now at deps.dev and endoflife.date
//   node tools/what-year-study.mjs count pool.json answers.json     → config/what-year.json, and how far twenty of the questions are off the month that all of them give
// answers.json: [{ "name": "GLM 5.3", "by": "Z.ai", "out": "2026-08-25", "runs": [["15", …], …] }], each run all answers in the order of the pool, asked in a new order every time, from memory and without tools.
import { readFileSync, writeFileSync } from 'node:fs';
import { createChanged } from '../node/changed.mjs';
import { WHATYEAR, createWhatYear, livesIn, monthSaid } from '../node/whatyear.mjs';
const UA = 'MareLiberum-session/1.0 (+https://mareliberum.dev)', get = async (u, o = {}) => { try { const r = await fetch(u, { headers: { 'user-agent': UA, accept: 'application/json' }, signal: AbortSignal.timeout(o.ms || 15_000) }); return { status: r.status, text: await r.text() }; } catch { return null; } };
const [op, a, b] = process.argv.slice(2);
if (op === 'pool') { const kv = new Map(), W = createWhatYear({ changed: createChanged({ get }), kv: { get: async (k) => kv.get(k), set: async (k, v) => { kv.set(k, v); } } }); console.log(JSON.stringify(await W.pool(), null, 1)); process.exit(0); }
if (op !== 'count') { console.log('pool > pool.json, or count pool.json answers.json'); process.exit(1); }
const pool = JSON.parse(readFileSync(a, 'utf8')), said = JSON.parse(readFileSync(b, 'utf8')), Q = pool.questions, rowsOf = (run, l = Q) => l.map((q) => ({ ...q, you: run[q.n - 1] })), one = (x) => Math.round(x * 10) / 10;
const apart = (x, y) => Math.abs((Number(x.slice(0, 4)) - Number(y.slice(0, 4))) * 12 + Number(x.slice(5, 7)) - Number(y.slice(5, 7)));
let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, draw = (kind, n) => { const l = Q.filter((q) => q.kind === kind); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, n); };
const off = [], offAll = [], models = said.map((m) => {
  // all runs together give the month; the numbers beside it are those of one run, on average
  const n = m.runs.length, x = livesIn(m.runs.flatMap((r) => rowsOf(r)), pool.day); if (!x.month) return null; const each = m.runs.map((r) => livesIn(rowsOf(r), pool.day).month).filter(Boolean), e = [];
  // how far off are twenty questions, drawn as the sheet of a day is drawn, a hundred times from each run?
  for (const r of m.runs) for (let i = 0; i < 100; i++) { const y = livesIn(rowsOf(r, [...draw('major', WHATYEAR.packs), ...draw('line', WHATYEAR.lines), ...draw('model', 1)]), pool.day); if (y.month) e.push(apart(y.month, x.month)); }
  e.sort((p, q) => p - q); off.push(...e); offAll.push(...each.map((y) => apart(y, x.month))); console.log(m.name.padEnd(16), 'lives in', monthSaid(x.month).padEnd(16), one(x.right_then / n), 'right then,', one(x.right_today / n), 'today, of', Q.length, '| its runs:', each.join(' '), '| twenty questions are off by', one(e.reduce((p, q) => p + q, 0) / e.length), 'months, nine of ten within', e[Math.floor(e.length * 0.9)], '| told', one((100 * e.length) / (100 * n)), '%');
  return { name: m.name, by: m.by, out: m.out, month: x.month, then: Math.round(x.right_then / n), today: Math.round(x.right_today / n), of: Q.length, runs: n, months_of_its_runs: each, curve: x.curve.filter(([k]) => k >= '2022-01').map(([k, v]) => [k, one(v / n)]) };
}).filter(Boolean);
off.sort((x, y) => x - y); const all = { average: one(off.reduce((x, y) => x + y, 0) / off.length), nine_of_ten_within: off[Math.floor(off.length * 0.9)] }; console.log('twenty questions, all:', JSON.stringify(all), '| all questions, run by run:', one(offAll.reduce((x, y) => x + y, 0) / offAll.length), 'at most', Math.max(...offAll), '|', Q.length, 'questions', pool.day);
writeFileSync(new URL('../config/what-year.json', import.meta.url), `${JSON.stringify({ format: 'mare.what-year-study/1', asked_on: pool.day, questions: Q.length, runs: Math.max(...models.map((m) => m.runs)), how: 'Asked through the interface of a data centre in the EU that runs open models, at temperature 0, in a new order each time. The numbers are those of one run, on average. When a model came out is the day its weights appeared at Hugging Face.', twenty_are_off_by: all, models }, null, 1)}\n`);
