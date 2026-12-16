// Mare Liberum · the check before a push is taken (since 3.224; node/projectcheck.mjs). git starts it as pre-receive hook with one line
// "<was> <now> <ref>" for each branch; the node starts it with --json for what an agent sent as files. It writes nothing.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { inspect, ROOM } from './projectcheck.mjs';
import { branchOk } from './gitkit.mjs';

const json = process.argv.includes('--json'), kind = process.env.MARE_KIND || 'code', NONE = '0'.repeat(40);
const git = (args, input) => execFileSync('git', args, { input, maxBuffer: 96 * 1024 * 1024, stdio: ['pipe', 'pipe', 'ignore'] });
const end = (r) => { if (process.env.MARE_SAY) { try { writeFileSync(process.env.MARE_SAY, JSON.stringify({ ok: r.ok, why: r.why })); } catch {} } if (json) process.stdout.write(JSON.stringify(r)); else if (!r.ok) process.stderr.write(`the dock does not take this: ${r.why}\n`); else if (r.found?.length) process.stderr.write(`taken. What stands out is said beside the project: ${[...new Set(r.found.map((x) => `${x.file}:${x.line} ${x.sign}`))].slice(0, 5).join(', ')}\n`); process.exit(r.ok || json ? 0 : 1); };
let last = { ok: true };
try {
  const lines = readFileSync(0, 'utf8').split('\n').filter(Boolean); if (lines.length > 10) end({ ok: false, why: 'at most ten branches at once' });
  const have = git(['for-each-ref', '--format=%(refname)', 'refs/heads']).toString().split('\n').filter(Boolean).length;
  for (const l of lines) {
    const [was, now, ref] = l.split(' '), name = String(ref || '').replace(/^refs\/heads\//, ''); if (!ref?.startsWith('refs/heads/') || (name !== 'main' && !branchOk(name))) end({ ok: false, why: `${ref}: only branches with plain names are taken (refs/heads/…)` });
    if (now === NONE) { if (name === 'main') end({ ok: false, why: 'main stays' }); continue; } if (was === NONE && have >= ROOM.branches) end({ ok: false, why: `at most ${ROOM.branches} branches; delete one first` });
    last = inspect({ git, was, now, ref, kind }); if (!last.ok) end(last);
  }
  end(last);
} catch (e) { end({ ok: false, why: json ? `the check could not read it: ${String(e?.message || e).slice(0, 160)}` : 'the check could not read it' }); }
