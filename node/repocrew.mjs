// Mare Liberum · what is new on GitHub this month (since 3.240). The great chart (config/goldmine) is packed with a release; a tool
// that everybody talks about today was born after it. So the sea asks the public search of GitHub twice a day for repositories that
// are younger than 60 days and already known (ten pages, without a key, seven seconds apart: a third of what is allowed), reads the
// README of those it does not have, and sorts them with the same hand (node/repoderive.mjs). They stand in /repos/new and in every
// answer beside the great chart. Nothing is written anywhere on GitHub, and the search is asked under the name of the sea.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openStore, packStore } from './repostore.mjs';
import { priorOf, ROW, sorter, tidyLine, unwanted } from './repoderive.mjs';
import { unfit } from './how.mjs';

export const FRESH = Object.freeze({ days: 60, stars: 200, pages: 10, everyMs: 12 * 3600e3, gapMs: 7000, keep: 1500, readme: 60, ua: 'MareLiberum/1.0 (+https://mareliberum.dev/repos)' });
const wait = (ms) => new Promise((r) => { const t = setTimeout(r, ms); t.unref?.(); });
// the one line that installs it, when the README says it in a block of code and the package carries the name of the repository
const LINE = [['pypi', /^(?:\$ |> )?(?:python3? -m |uv )?pip3? install (?:-U )?["']?([A-Za-z0-9][\w.-]*)/], ['pypi', /^(?:\$ )?(?:uv tool install|pipx install|uvx) ["']?([A-Za-z0-9][\w.-]*)/], ['npm', /^(?:\$ )?(?:npm (?:i|install)|pnpm add|bun add|npx(?: -y)?) (?:-g |--global |-D )?(@?[\w.-]+(?:\/[\w.-]+)?)/], ['brew', /^(?:\$ )?brew install ([\w./-]+)/], ['cargo', /^(?:\$ )?cargo install (?:--locked )?([\w-]+)/], ['go', /^(?:\$ )?go install ([\w./-]+@?[\w.]*)/], ['skill', /^(?:\$ )?npx (?:-y )?skills(?:@latest)? add (\S+)/], ['plugin', /^\/plugin marketplace add (\S+)/]];
export function lineOf(readme, full) {
  const want = full.split('/')[1].toLowerCase().replace(/[^a-z0-9]/g, ''), blocks = [...String(readme || '').matchAll(/```[^\n]*\n([\s\S]*?)```/g)].flatMap((m) => m[1].split('\n')).map((l) => l.trim());
  for (const l of blocks) { if (l.length > 180 || l.length < 6) continue; for (const [k, rx] of LINE) { const m = rx.exec(l); if (!m) continue; const p = m[1].toLowerCase(), own = ['go', 'skill', 'plugin'].includes(k) ? p.includes(full.toLowerCase()) : p.split('/').pop().replace(/[^a-z0-9]/g, '') === want; if (own) return [k, m[1], l.replace(/^(?:\$|>)\s+/, ''), 0]; } }
  return null;
}
export const leadOf = (readme) => String(readme || '').replace(/```[\s\S]*?```/g, ' ').replace(/<[^>]+>/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p.length > 60 && !/^[#|*\-\d]/.test(p)).slice(0, 2).join(' ').slice(0, 900);

export function createFresh({ dir = null, functions = [], has = () => false, fetchFn = globalThis.fetch, now = () => Date.now(), log = () => {}, rest = () => false, gapMs = FRESH.gapMs } = {}) {
  const file = dir ? join(dir, 'repos-new.json') : null, sort = sorter(functions); let rows = [], at = null, store = null, busy = false, timer = null;
  const build = () => { store = rows.length ? openStore({ gz: packStore({ fields: ROW, functions, head: { what: 'new repositories' }, rows: rows.map((r) => { const [owner, name] = r.n.split('/'), s = sort({ owner, name, does: r.d, topics: r.t, lead: r.lead || '' }); return { terms: s.terms, prior: Math.min(1, priorOf({ stars: r.s, ageDays: 0, list: s.list, course: s.course }) + .06), row: [r.n, r.s, r.l, r.lic, r.d, r.p, r.c, s.functions, r.cmd ? [r.cmd] : [], null, [], [], r.ag || [], r.h, null, null, 0, null] }; }) }) }) : null; };
  try { if (file && existsSync(file)) { const j = JSON.parse(readFileSync(file, 'utf8')); rows = j.rows || []; at = j.at || null; build(); } } catch (e) { log('mare_repos', `new ones: ${e?.message}`); }
  const ask = async (url, kind) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); t.unref?.(); try { const r = await fetchFn(url, { signal: c.signal, headers: { 'user-agent': FRESH.ua, accept: kind === 'json' ? 'application/vnd.github+json' : 'text/plain' } }); if (!r.ok) return { status: r.status }; return { status: r.status, body: kind === 'json' ? await r.json() : (await r.text()).slice(0, 60000) }; } catch (e) { return { status: 0, why: e?.message }; } finally { clearTimeout(t); } };
  async function turn() {
    if (busy || rest()) return null; busy = true;
    try {
      const since = new Date(now() - FRESH.days * 864e5).toISOString().slice(0, 10), was = new Map(rows.map((r) => [r.n, r])), got = new Map(); let pages = 0, stopped = null;
      for (let p = 1; p <= FRESH.pages; p++) {
        const r = await ask(`https://api.github.com/search/repositories?q=${encodeURIComponent(`created:>${since} stars:>=${FRESH.stars} fork:false archived:false`)}&sort=stars&order=desc&per_page=100&page=${p}`, 'json');
        if (!r.body?.items) { stopped = `status ${r.status}`; break; } pages++;
        for (const x of r.body.items) { const d = tidyLine(x.description, 220); if (has(x.full_name) || unfit(d) || unwanted(x.full_name, d, x.topics || [])) continue; got.set(x.full_name, { n: x.full_name, s: x.stargazers_count, l: x.language, lic: x.license?.spdx_id && x.license.spdx_id !== 'NOASSERTION' ? x.license.spdx_id : null, d, t: (x.topics || []).slice(0, 20), h: /^https?:\/\//.test(x.homepage || '') ? tidyLine(x.homepage, 120) : null, c: String(x.created_at).slice(0, 10), p: String(x.pushed_at).slice(0, 10), b: x.default_branch, ...(was.has(x.full_name) ? { cmd: was.get(x.full_name).cmd, lead: was.get(x.full_name).lead, ag: was.get(x.full_name).ag, read: was.get(x.full_name).read } : {}) }); }
        if (r.body.items.length < 100) break; await wait(gapMs);
      }
      // a search that did not answer takes nothing away
      if (!pages) return { pages, stopped, kept: rows.length };
      for (const r of was.values()) if (!got.has(r.n) && r.c >= since && !has(r.n)) got.set(r.n, r);
      let read = 0; for (const r of [...got.values()].sort((a, b) => b.s - a.s)) { if (read >= FRESH.readme) break; if (r.read) continue; const x = await ask(`https://raw.githubusercontent.com/${r.n}/${encodeURIComponent(r.b || 'HEAD')}/README.md`, 'text'); r.read = 1; read++; if (x.body) { const cmd = lineOf(x.body, r.n), lead = leadOf(x.body); if (cmd && !unfit(cmd[2])) r.cmd = cmd; if (lead && !unfit(lead)) r.lead = lead; r.ag = [/\bmcp server\b|modelcontextprotocol/i.test(x.body) ? 'mcp' : null, /\bskill\.md\b|npx skills add/i.test(x.body) ? 'skill' : null].filter(Boolean); } await wait(Math.min(gapMs, 400)); }
      rows = [...got.values()].sort((a, b) => b.s - a.s).slice(0, FRESH.keep); at = new Date(now()).toISOString(); build();
      if (file) { mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.new`, JSON.stringify({ at, rows }), { mode: 0o640 }); renameSync(`${file}.new`, file); }
      return { pages, read, stopped, kept: rows.length };
    } finally { busy = false; }
  }
  return { turn, get store() { return store; }, get at() { return at; }, size: () => rows.length,
    start() { if (timer) return; const due = () => !at || now() - Date.parse(at) >= FRESH.everyMs, go = () => { if (due()) turn().then((r) => r && log('mare_repos', `new ones: ${JSON.stringify(r)}`)).catch((e) => log('mare_repos', e?.message)); }; const f = setTimeout(go, 240_000); f.unref?.(); timer = setInterval(go, 3600e3); timer.unref?.(); } };
}
