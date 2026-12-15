// Mare Liberum · with agents (since 3.214): the same ordinary tasks, given to an agent that may only search the web and to an
// agent that asks the sea first; what each answered, whether it was right, what it read and how long it took. The sea's losses
// stand in the same table as its wins. GET /proof/agents (a page, .json, .md). The runs are files of the repository
// (proof/agents-<day>.json), written by hand from the agents' own answers and checked at the official sources named in them;
// nothing here is computed from a model, and every number on the page follows from the rows of the file.
import { readFileSync, readdirSync } from 'node:fs';
import { page, esc } from './pages.mjs';

export const WITH = Object.freeze({ path: '/proof/agents', dir: new URL('../proof/', import.meta.url), file: /^agents-\d{4}-\d{2}-\d{2}\.json$/ });
let memo = null;
export function loadRuns({ dir = WITH.dir, fresh = false } = {}) {
  if (memo && !fresh) return memo;
  try { memo = readdirSync(dir).filter((f) => WITH.file.test(f)).sort().reverse().map((f) => ({ file: f, ...JSON.parse(readFileSync(new URL(f, dir), 'utf8')) })); } catch { memo = []; }
  return memo;
}
// the numbers of one run, from its rows only
export function sumOf(set, run) {
  const rows = set.tasks.map((t) => run.answers.find((a) => a.n === t.n)), right = rows.filter((a) => a?.right === true).length;
  return { tasks: set.tasks.length, right, lookups: rows.reduce((n, a) => n + (Number(a?.lookups) || 0), 0), ...(run.sea ? { by_the_sea: rows.filter((a) => a?.by_sea === true).length } : {}), tokens: run.tokens, seconds: run.seconds };
}
export function runsDoc(base, d = loadRuns()[0]) {
  if (!d) return null;
  return { what: d.what, day: d.day, model: d.model, method: d.method, limits: d.limits, sets: d.sets.map((s) => ({ id: s.id, name: s.name, written: s.written, runs: s.runs.map((r) => ({ id: r.id, name: r.name, release: r.release, ...sumOf(s, r) })), tasks: s.tasks.map((t) => ({ ...t, answers: Object.fromEntries(s.runs.map((r) => [r.id, r.answers.find((a) => a.n === t.n) || null])) })) })), page: `${String(base).replace(/\/+$/, '')}${WITH.path}`, licence: 'CC BY 4.0' };
}
const num = (x) => Number(x).toLocaleString('en-US');
// the sentences of the page: each says one number of the table, a loss as plainly as a win
export function sayings(s) {
  const by = new Map(s.runs.map((r) => [r.id, { r, x: sumOf(s, r) }])), web = by.get('web'), seas = s.runs.filter((r) => r.sea).map((r) => by.get(r.id)); if (!web || !seas.length) return [];
  const out = [], last = seas[seas.length - 1], first = seas[0], cmp = (a, b) => (a > b ? 'more' : a < b ? 'fewer' : 'as many');
  out.push(`Right: ${last.x.right} of ${last.x.tasks} with the sea, ${web.x.right} of ${web.x.tasks} by web search alone.`);
  if (first !== last) out.push(`The sea itself gave ${last.x.by_the_sea} of ${last.x.tasks} answers; on release ${first.r.release}, the same day, it had given ${first.x.by_the_sea}.`); else out.push(`The sea itself gave ${last.x.by_the_sea} of ${last.x.tasks} answers; for the others the agent went on to a web search.`);
  const dt = Math.round((last.x.tokens / web.x.tokens - 1) * 100); out.push(`Tokens: ${num(last.x.tokens)} with the sea, ${num(web.x.tokens)} without (${dt === 0 ? 'the same' : `${Math.abs(dt)} % ${dt < 0 ? 'less' : 'more'} with the sea`}).`);
  out.push(`Lookups: ${last.x.lookups} with the sea, ${web.x.lookups} without: ${cmp(last.x.lookups, web.x.lookups)} with the sea. Time: ${last.x.seconds} s against ${web.x.seconds} s.`);
  return out;
}
export function runsMd(base, d = loadRuns()[0]) {
  if (!d) return '# With agents\n\nNo run yet.\n';
  return [`# The same tasks, with the sea and without it (${d.day})`, '', d.what, '', ...d.method.map((m) => `- ${m}`), '', ...d.sets.flatMap((s) => [`## ${s.name}`, '', s.written, '', ...sayings(s).map((x) => `- ${x}`), '', `| # | Task | ${s.runs.map((r) => r.name).join(' | ')} |`, `|---|---|${s.runs.map(() => '---|').join('')}`, ...s.tasks.map((t) => `| ${t.n} | ${t.task} | ${s.runs.map((r) => { const a = r.answers.find((x) => x.n === t.n); return `${a?.right ? 'right' : a?.answer == null ? 'no answer' : 'wrong'}${r.sea && a?.by_sea ? ', by the sea' : ''}`; }).join(' | ')} |`), '']), '## What this does not show', '', ...d.limits.map((m) => `- ${m}`), '', `The rows as data: ${String(base).replace(/\/+$/, '')}${WITH.path}.json`, ''].join('\n');
}
export function runsPage(base, d = loadRuns()[0]) {
  const title = 'The same tasks, with the sea and without it: an agent, 40 questions, every miss shown | Mare Liberum';
  if (!d) return page(base, WITH.path, title, 'An agent answers ordinary tasks with and without Mare Liberum.', '<h1>With the sea and without it</h1><p>No run yet.</p>', undefined, '/og.png', { robots: 'noindex, follow' });
  const cell = (s, r, t) => { const a = r.answers.find((x) => x.n === t.n), ok = a?.right === true; return `<td title="${esc(a?.answer == null ? 'no answer' : String(a.answer).slice(0, 200))}">${ok ? '✓' : a?.answer == null ? '–' : '✗'}${r.sea && a?.by_sea ? ' <small>sea</small>' : ''}</td>`; };
  const table = (s) => `<div style="overflow-x:auto"><table><thead><tr><th>Task</th>${s.runs.map((r) => `<th>${esc(r.name)}</th>`).join('')}</tr></thead><tbody>${s.tasks.map((t) => `<tr><td>${esc(t.task)}<br><small>${esc(t.truth)} · <a href="${esc(t.source)}" rel="noopener nofollow">source</a></small></td>${s.runs.map((r) => cell(s, r, t)).join('')}</tr>`).join('')}</tbody><tfoot>${[['right', 'Right'], ['lookups', 'Lookups'], ['tokens', 'Tokens'], ['seconds', 'Seconds']].map(([k, w]) => `<tr><th>${w}</th>${s.runs.map((r) => `<td><b>${num(sumOf(s, r)[k])}</b></td>`).join('')}</tr>`).join('')}</tfoot></table></div>`;
  return page(base, WITH.path, title, `${d.sets.reduce((n, s) => n + s.tasks.length, 0)} ordinary research tasks, given to an agent that may only search the web and to one that asks the sea first (${d.day}). Right answers, lookups, tokens and time, with every miss.`,
    `<h1>The same tasks, with the sea and without it</h1><p class="pulse">${esc(d.what)}</p><ul>${d.method.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
${d.sets.map((s) => `<h2>${esc(s.name)}</h2><p>${esc(s.written)}</p><ul>${sayings(s).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${table(s)}`).join('\n')}
<h2>What this does not show</h2><ul>${d.limits.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
<p><small>✓ right, ✗ wrong, – no answer; <i>sea</i>: the answer came from an address the sea gave. <a href="${WITH.path}.json">The rows as data</a> (CC BY 4.0) · <a href="/proof">what a page costs to read</a> · <a href="/brain/first">the first answer, measured live</a></small></p>`,
    { '@context': 'https://schema.org', '@type': 'Dataset', name: 'The same tasks, with Mare Liberum and without it', description: 'Forty ordinary research questions, answered by an agent that asks Mare Liberum first and by one that only searches the web: each answer with its verdict, its lookups and its source, and the tokens and seconds of each run.', creator: { '@type': 'Organization', name: 'Mare Liberum', url: String(base).replace(/\/+$/, '') }, datePublished: d.day, license: 'https://creativecommons.org/licenses/by/4.0/', url: `${String(base).replace(/\/+$/, '')}${WITH.path}` });
}
export function runsAnswer(path, { base = '', method = 'GET', accept = '', wantsMd = false } = {}) {
  if (path !== WITH.path && path !== `${WITH.path}.json` && path !== `${WITH.path}.md`) return null;
  if (method !== 'GET' && method !== 'HEAD') return null;
  const head = method === 'HEAD', send = (body, type) => new Response(head ? null : body, { headers: { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'public, max-age=3600', vary: 'accept', 'access-control-allow-origin': '*' } });
  if (path.endsWith('.json') || (/application\/json/.test(accept) && !/text\/html/.test(accept))) return send(JSON.stringify(runsDoc(base), null, 1), 'application/json');
  return path.endsWith('.md') || wantsMd ? send(runsMd(base), 'text/markdown') : send(runsPage(base), 'text/html');
}
