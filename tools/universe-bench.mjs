// Mare Liberum · does the search find what a stranger's list describes? (since 3.252, OMEGA-06: 95 % recall in a fixed universe)
// The universe is not ours: every line of an open list of MCP servers (punkpeye/awesome-mcp-servers) names a repository and says in the words of
// whoever added it what it does. A line is in the universe when the sea's index holds an entry with that repository. The question is the first
// sentence of the line without the name; found is the entry with the same repository, so the label is an address and nobody's opinion.
//   node tools/universe-bench.mjs <list.md> [--n 400] [--seed 1] [--base https://mareliberum.dev] [--out dir] [--part tune|hold] [--by repo|host] [--kind mcp] [--pause 250]
// A second kind of list (public-apis/public-apis, a table) names the site of an API instead of a repository: --by host, and found is any entry of that
// domain. Shared hosts (github.com, rapidapi.com and the like) name nobody and are left out.
// The list is split by a hash of the repository: "tune" may be looked at while building, "hold" only counts. Our own calls are marked and counted nowhere.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const repoOf = (u) => { const m = /github\.com\/([\w.-]+)\/([\w.-]+)/i.exec(String(u || '')); return m ? `${m[1]}/${m[2].replace(/\.git$/i, '')}`.toLowerCase() : null; };
// one line of the list: { repo, name, text }, or null
export function lineOf(l) {
  const m = /^\s*[-*]\s*\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)(.*)$/.exec(l); if (!m) return null;
  const repo = repoOf(m[2]); if (!repo) return null;
  const rest = m[3].replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '');
  const dash = rest.search(/\s[-–—:]\s/); const text = (dash >= 0 ? rest.slice(dash + 3) : rest).replace(/^[^\p{L}\p{N}"]+/u, '').replace(/\s+/g, ' ').trim();
  return text.length >= 20 ? { repo, name: m[1].trim(), text } : null;
}
// the domain that belongs to whoever runs it: two names, three where the second is a public one (co.uk, com.au)
export const domainOf = (u) => { let h; try { h = new URL(String(u)).hostname.toLowerCase(); } catch { return null; } const p = h.split('.'); return p.length < 2 ? null : p.slice(p.length > 2 && /^(?:co|com|org|net|gov|ac|edu|gob|gouv)$/.test(p[p.length - 2]) && p[p.length - 1].length === 2 ? -3 : -2).join('.'); };
const SHARED = new Set(['github.com', 'github.io', 'gitlab.com', 'rapidapi.com', 'google.com', 'glama.ai', 'herokuapp.com', 'vercel.app', 'netlify.app', 'postman.com', 'modelcontextprotocol.io', 'readthedocs.io', 'microsoft.com', 'amazon.com', 'pages.dev', 'workers.dev', 'onrender.com', 'readme.io', 'apify.com', 'npmjs.com', 'smithery.ai', 'mcp.so']);
// one row of a table: | [Name](site) | what it does | …
export function rowOf(l) {
  const m = /^\|\s*\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)\s*\|\s*([^|]+)\|/.exec(l); if (!m) return null;
  const d = domainOf(m[2]), text = m[3].replace(/[`*]/g, '').replace(/\s+/g, ' ').trim(); return d && !SHARED.has(d) && text.length >= 20 ? { repo: `host ${d}`, name: m[1].trim(), text } : null;
}
// the question: the first sentence without the words of the name, at most 160 letters, cut between words
export function questionOf({ repo, text, name = '' }) {
  const s = (/^.{20,}?[.!?](?=\s|$)/.exec(text)?.[0] || text).replace(/[.!?]$/, ''), own = new Set((repo.startsWith('host ') ? `${repo.slice(5).split('.')[0]} ${name}`.toLowerCase() : repo).split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !/^(?:mcp|server|servers|tool|tools|agent|agents|with|from|data|search|github|code|file|files|memory|browser|docs)$/.test(w)));
  const kept = s.split(' ').filter((w) => !own.has(w.toLowerCase().replace(/[^a-z0-9]/g, ''))).join(' '); let cut = kept.slice(0, 160); if (kept.length > 160) cut = cut.slice(0, cut.lastIndexOf(' '));
  return cut.split(' ').filter((w) => /\p{L}/u.test(w)).length >= 4 ? cut.trim() : null;
}
export const partOf = (repo) => (createHash('sha256').update(`universe-1:${repo}`).digest()[0] < 128 ? 'tune' : 'hold');
export const wilson = (k, n) => { if (!n) return [0, 1]; const z = 1.96, p = k / n, d = 1 + z * z / n, m = p + z * z / (2 * n), w = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(m - w) / d, (m + w) / d]; };
const pct = (x) => Math.round(x * 1000) / 10;

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
  const base = arg('base', 'https://mareliberum.dev'), n = Number(arg('n', 400)), seed = arg('seed', '1'), part = arg('part', 'tune'), by = arg('by', 'repo'), kind = arg('kind', by === 'repo' ? 'mcp' : ''), pause = Number(arg('pause', 250)), out = arg('out', '');
  const seen = new Map(); for (const l of readFileSync(process.argv[2], 'utf8').split('\n')) { const x = by === 'host' ? rowOf(l) : lineOf(l), q = x && questionOf(x); if (q && !seen.has(x.repo)) seen.set(x.repo, { ...x, q }); }
  const order = (r) => createHash('sha256').update(`${seed}:${r}`).digest('hex'), all = [...seen.values()].filter((x) => partOf(x.repo) === part).sort((a, b) => (order(a.repo) < order(b.repo) ? -1 : 1));
  const get = async (q, limit) => { for (let i = 0; i < 3; i++) { try { const r = await fetch(`${base}/api/search?q=${encodeURIComponent(q)}${kind ? `&kind=${kind}` : ''}&limit=${limit}`, { headers: { 'user-agent': 'MareLiberum-session/1.0' }, signal: AbortSignal.timeout(30_000) }); if (r.ok) return (await r.json()).results || []; if (r.status !== 429 && r.status < 500) return null; } catch {} await new Promise((s) => setTimeout(s, 3000)); } return null; };
  const has = (e, repo) => by === 'host' ? [e.url, ...(e.metadata?.endpoints || []).map((x) => x.url), `https://${String(e.metadata?.publisher || '').toLowerCase()}`].some((u) => domainOf(u) === repo.slice(5)) : [e.url, ...(e.metadata?.endpoints || []).map((x) => x.url)].some((u) => repoOf(u) === repo) || String(e.metadata?.lakeRef || '').toLowerCase() === `io.github.${repo}`;
  const rows = []; let looked = 0, absent = 0, broken = 0;
  for (const x of all) {
    if (rows.length >= n) break; looked++;
    const byName = await get(by === 'host' ? x.repo.slice(5) : x.repo.replace('/', ' '), 20); if (!byName) { broken++; continue; }
    await new Promise((s) => setTimeout(s, pause)); const t0 = Date.now(), r = await get(x.q, 20), ms = Date.now() - t0; if (!r) { broken++; continue; }
    const rank = r.findIndex((e) => has(e, x.repo)) + 1; if (!rank && !byName.some((e) => has(e, x.repo))) { absent++; continue; }
    rows.push({ repo: x.repo, q: x.q, rank: rank || null, ms }); if (rows.length % 50 === 0) console.log(`${rows.length} asked, ${rows.filter((y) => y.rank && y.rank <= 10).length} among ten`);
    await new Promise((s) => setTimeout(s, pause));
  }
  const at = (k) => { const c = rows.filter((x) => x.rank && x.rank <= k).length, w = wilson(c, rows.length); return { found: c, of: rows.length, pct: pct(c / (rows.length || 1)), wilson95: [pct(w[0]), pct(w[1])] }; }, ms = rows.map((x) => x.ms).sort((a, b) => a - b);
  const report = { what: 'the entry a stranger\'s line describes, looked for with that line\'s first sentence', by, kind: kind || 'any', base, list: process.argv[2].split('/').pop(), lines: seen.size, part, seed, at: new Date().toISOString(), looked, not_in_the_index: absent, no_answer: broken, recall: { 1: at(1), 5: at(5), 10: at(10), 20: at(20) }, p50_ms: ms[Math.floor(ms.length / 2)], p95_ms: ms[Math.floor(ms.length * 0.95)] };
  console.log(JSON.stringify(report, null, 1)); if (out) { mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'report.json'), `${JSON.stringify({ ...report, rows }, null, 1)}\n`); }
}
