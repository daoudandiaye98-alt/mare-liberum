#!/usr/bin/env node
// Mare Liberum · tries every entry of the reef chart (tools/reef-seed.mjs) on this machine and writes config/reef.json (since 3.250, G-03).
//   node tools/reef-verify.mjs [id …] [--dry]    bad has to end in exactly this error, good has to end with 0, each in an empty folder of its own
// An entry whose trial fails is written without "tried", or left out when it has no source either. Needs node, npm, python3, git, jq, openssl; the network only for npm and PyPI.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEED as SEED1 } from './reef-seed.mjs';
import { SEED2 } from './reef-seed-2.mjs';
import { SEED3 } from './reef-seed-3.mjs';
import { SEED4 } from './reef-seed-4.mjs';
import { SEED5 } from './reef-seed-5.mjs';
const SEED = [...SEED1, ...SEED2, ...SEED3, ...SEED4, ...SEED5];
// (since 3.262) an official page is opened and has to hold the words the entry leans on; curl, because it goes through whatever stands between here and the web
const opened = new Map(), pageOf = (u) => { const a = u.split('#')[0]; if (!opened.has(a)) opened.set(a, spawnSync('curl', ['-sL', '-m', '40', '--compressed', '-A', 'Mozilla/5.0 (compatible; MareLiberum-reef/1.0; +https://mareliberum.dev/reef)', a], { encoding: 'utf8', maxBuffer: 4e7 }).stdout.replace(/<(script|style)[^]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&#x27;|&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ')); return opened.get(a); };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'config/reef.json'), args = process.argv.slice(2), dry = args.includes('--dry'), only = args.filter((a) => !a.startsWith('--'));
const run = (script) => { const dir = mkdtempSync(join(tmpdir(), 'mare-reef-')); try { const env = { ...process.env, GIT_AUTHOR_NAME: 'reef', GIT_AUTHOR_EMAIL: 'reef@example.com', GIT_COMMITTER_NAME: 'reef', GIT_COMMITTER_EMAIL: 'reef@example.com', GIT_CONFIG_NOSYSTEM: '1', LC_ALL: 'C.UTF-8', NO_COLOR: '1', npm_config_update_notifier: 'false' }; const r = spawnSync('bash', ['-c', script], { cwd: dir, env, encoding: 'utf8', timeout: 120_000, maxBuffer: 8e6 }); return { code: r.status, out: `${r.stdout}\n${r.stderr}` }; } finally { rmSync(dir, { recursive: true, force: true }); } };
const v = (c, a) => { try { return spawnSync(c, a, { encoding: 'utf8' }).stdout.trim().split('\n')[0]; } catch { return ''; } };
const on = { node: v('node', ['-v']), npm: v('npm', ['-v']), python: v('python3', ['--version']).replace('Python ', ''), git: v('git', ['--version']).replace('git version ', ''), bash: v('bash', ['--version']).replace(/^.*version (\S+).*$/, '$1') }, today = new Date().toISOString().slice(0, 10), old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { entries: [] };
const entries = []; let bad = 0; for (const [id, area, match, cause, ways, avoid, t] of SEED) {
  const e = { id, area, match, cause, ways, ...(avoid ? { avoid } : {}) }; if (typeof t === 'string') { entries.push({ ...e, source: t }); continue; }
  const was = old.entries.find((x) => x.id === id); if (only.length && !only.includes(id)) { if (was) entries.push({ ...e, ...(was.tried ? { tried: was.tried } : {}), ...(was.source ? { source: was.source, read: was.read } : {}), ...(was.example ? { example: was.example } : {}) }); continue; }
  if (t.source) { const text = pageOf(t.source), ok = text.toLowerCase().includes(t.holds.toLowerCase()); console.log(`${ok ? 'read' : 'FAIL'} ${id}${ok ? '' : ` ${t.source} (${text.length} characters) does not hold "${t.holds}"`}`); if (ok) entries.push({ ...e, source: t.source, read: today }); else { bad++; if (was?.source) entries.push({ ...e, source: was.source, read: was.read }); } continue; }
  const a = run(t.bad), re = new RegExp(match, 'i'), hit = a.out.split('\n').find((l) => re.test(l)), b = run(t.good), ok = !!hit && b.code === 0; if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${id}${ok ? '' : `\n     bad: ${hit ? 'as expected' : a.out.trim().slice(-260).replace(/\n/g, ' | ')}\n     good: ${b.code}${b.code ? ` ${b.out.trim().slice(-260).replace(/\n/g, ' | ')}` : ''}`}`);
  if (ok) entries.push({ ...e, tried: { at: today, on: area === 'typescript' ? `TypeScript 5.9, Node ${on.node}` : area === 'python' ? `Python ${on.python}` : area === 'git' ? `git ${on.git}` : area === 'npm' ? `npm ${on.npm}` : area === 'node' ? `Node ${on.node}` : `bash ${on.bash}` }, example: hit.trim().replace(/\/tmp\/mare-reef-\w+/g, '/work').slice(0, 200) });
}
for (const e of old.entries) if (!entries.some((x) => x.id === e.id)) { entries.push(e); console.log(`kept ${e.id}: it stands in the chart alone, not in a seed`); } // (since 3.282) until then a run of this tool dropped such an entry
if (!dry) writeFileSync(OUT, `${JSON.stringify({ format: 'mare.reef/1', at: today, tried_on: on, entries }, null, 1)}\n`);
console.log(`\n${entries.filter((e) => e.tried).length} tried, ${entries.filter((e) => e.source).length} with a source, ${bad} failed${dry ? '' : `; written to ${OUT}`}`); process.exit(bad ? 1 : 0);
